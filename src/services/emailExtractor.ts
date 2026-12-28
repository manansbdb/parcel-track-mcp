import { CARRIERS } from "../data/carriers.js";
import { detectMerchants } from "../data/merchants.js";
import type { EmailExtractionResult, ExtractedTrackingNumber, Shipment } from "../types.js";
import { isValidS10, isValidUps, normalizeTrackingNumber } from "../utils/checksums.js";
import { extractUrls, stripHtml } from "../utils/html.js";
import { detectCarriers } from "./carrierDetector.js";
import { hasTrackingContext, isFalsePositiveCandidate, isGenericNumeric } from "./falsePositives.js";
import type { WatchlistService } from "./watchlist.js";

export interface EmailExtractInput {
  subject: string;
  from: string;
  body: string;
  auto_save?: boolean;
}

const LABELED_TRACKING =
  /(?:tracking(?:\s*(?:code|number|no|id))?|track(?:ing)?\s*#|awb|waybill|rastreio|rastreamento|c[oó]digo(?:\s+de)?\s+rastreio|n[uú]mero\s+de\s+(?:rastreio|rastreamento|seguimiento)|seguimiento|gu[ií]a|objet[oa]).{0,48}?([A-Z0-9][A-Z0-9-]{7,34})/gi;

const ORDER_PATTERNS: RegExp[] = [
  /\b\d{3}-\d{7}-\d{7}\b/g,
  /(?:order(?:\s*(?:id|number|no|#))?|pedido(?:\s*(?:n[ºo°.]|número|numero))?|orden(?:\s*(?:n[ºo°.]|número|numero))?)\s*[:#-]?\s*([A-Z0-9-]{5,32})/gi,
];

const CANDIDATE_PATTERNS: RegExp[] = [
  /\b1Z[0-9A-Z]{16}\b/gi,
  /\b[A-Z]{2}\d{9}[A-Z]{2}\b/gi,
  /\b3S[A-Z0-9]{11,15}\b/gi,
  /\bLP\d{14}\b/gi,
  /\bYT\d{16}\b/gi,
  /\bYW[A-Z0-9]{8,18}\b/gi,
  /\b4PX[A-Z0-9]{8,20}\b/gi,
  /\bJD\d{18}\b/gi,
  /\bJJD\d{18}\b/gi,
  /\bH\d{2}[A-Z0-9]{12,16}\b/gi,
  /\b9[1-5]\d{18,20}\b/g,
  /\b00\d{18}\b/g,
  /\b\d{24}\b/g,
  /\b\d{20,22}\b/g,
  /\b\d{14,16}\b/g,
  /\b\d{10,13}\b/g,
  /\bP[A-Z0-9]{15,22}\b/gi,
  /\bME[A-Z0-9]{8,16}\b/gi,
];

const URL_TRACKING_PARAMS = [
  "tracking-id",
  "tracking_id",
  "tracking-number",
  "trackingNumber",
  "tracknum",
  "trknbr",
  "tLabels",
  "item",
  "itemCode",
  "code",
  "objeto",
  "mailNoList",
  "consignmentNumber",
  "match",
  "nums",
  "id",
  "l",
  "snr",
  "guia",
  "codigos",
  "DATA",
  "cte",
  "shipmentId",
  "formattedParcelCodes",
  "piececode",
  "number",
  "numer",
];

function languageHints(text: string): string[] {
  const lower = text.toLowerCase();
  const hints: string[] = [];
  if (/\b(the|your|order|tracking|package|shipped)\b/.test(lower)) {
    hints.push("en");
  }
  if (/\b(seu|sua|pedido|rastreio|encomenda|obrigad[oa]|você|voce)\b/.test(lower)) {
    hints.push("pt");
  }
  if (/\b(su|pedido|seguimiento|env[ií]o|paquete|gracias)\b/.test(lower)) {
    hints.push("es");
  }
  return hints.length > 0 ? hints : ["en"];
}

function trackingFromUrl(url: string): { trackingNumber: string; carrierCode: string | null } | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  const carrier = CARRIERS.find((item) => item.urlHosts.some((known) => host === known || host.endsWith(`.${known}`)));

  for (const param of URL_TRACKING_PARAMS) {
    const value = parsed.searchParams.get(param);
    if (value && normalizeTrackingNumber(value).length >= 8) {
      return {
        trackingNumber: normalizeTrackingNumber(value),
        carrierCode: carrier?.code ?? null,
      };
    }
  }

  const pathBits = parsed.pathname.split("/").filter(Boolean);
  for (const bit of pathBits.reverse()) {
    const normalized = normalizeTrackingNumber(decodeURIComponent(bit));
    if (/^[A-Z0-9]{8,34}$/.test(normalized) && (isValidS10(normalized) || isValidUps(normalized) || /\d/.test(normalized))) {
      return { trackingNumber: normalized, carrierCode: carrier?.code ?? null };
    }
  }

  const hash = parsed.hash.replace(/^#\/?/, "");
  const hashMatch = /(?:tracking-results\/|nums=)?([A-Z0-9]{8,34})/i.exec(hash);
  if (hashMatch?.[1]) {
    return {
      trackingNumber: normalizeTrackingNumber(hashMatch[1]),
      carrierCode: carrier?.code ?? null,
    };
  }

  return null;
}

function collectOrderIds(text: string): string[] {
  const ids = new Set<string>();
  for (const pattern of ORDER_PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags);
    let match: RegExpExecArray | null = regex.exec(text);
    while (match) {
      const value = (match[1] ?? match[0]).trim();
      if (!/^(total|amount|price)$/i.test(value)) {
        ids.add(value);
      }
      match = regex.exec(text);
    }
  }
  return [...ids];
}

function addCandidate(
  map: Map<string, ExtractedTrackingNumber>,
  trackingNumber: string,
  source: ExtractedTrackingNumber["source"],
  context: { from: string; text: string; url?: string },
): void {
  const normalized = normalizeTrackingNumber(trackingNumber);
  if (normalized.length < 8 || normalized.length > 34 || !/\d/.test(normalized)) {
    return;
  }
  const carriers = detectCarriers({
    tracking_number: normalized,
    sender: context.from,
    text: context.text,
    url: context.url,
  });
  const topCarrier = carriers[0];
  const official = topCarrier?.official_url ?? null;
  const existing = map.get(normalized);
  if (existing) {
    if (source === "url" || (source === "labeled" && existing.source === "pattern")) {
      existing.source = source;
    }
    if (carriers.length > existing.carriers.length) {
      existing.carriers = carriers;
      existing.official_url = official;
    }
    return;
  }
  map.set(normalized, {
    tracking_number: normalized,
    carriers,
    official_url: official,
    source,
  });
}

export function extractFromEmail(
  input: EmailExtractInput,
  watchlist?: WatchlistService,
): EmailExtractionResult {
  const subject = stripHtml(input.subject);
  const from = stripHtml(input.from);
  const body = stripHtml(input.body);
  const combined = `${subject}\n${from}\n${body}`;
  const warnings: string[] = [];
  const found = new Map<string, ExtractedTrackingNumber>();

  const urls = extractUrls(`${input.body}\n${body}`);
  for (const url of urls) {
    const extracted = trackingFromUrl(url);
    if (extracted) {
      addCandidate(found, extracted.trackingNumber, "url", { from, text: combined, url });
    }
  }

  const labeled = new RegExp(LABELED_TRACKING.source, LABELED_TRACKING.flags);
  let labeledMatch: RegExpExecArray | null = labeled.exec(combined);
  while (labeledMatch) {
    const value = labeledMatch[1];
    if (value && /\d/.test(value)) {
      addCandidate(found, value, "labeled", { from, text: combined });
    }
    labeledMatch = labeled.exec(combined);
  }

  for (const pattern of CANDIDATE_PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags);
    let match: RegExpExecArray | null = regex.exec(combined);
    while (match) {
      const raw = match[0];
      const index = match.index;
      if (!isFalsePositiveCandidate(raw, combined, index)) {
        const normalized = normalizeTrackingNumber(raw);
        const uniqueFormat =
          isValidS10(normalized) ||
          isValidUps(normalized) ||
          /^(3S|LP|YT|YW|4PX|JD|JJD|1Z)/.test(normalized);
        const contextOk = hasTrackingContext(combined, index, raw.length);
        const senderLooksLikeCarrier = CARRIERS.some((carrier) =>
          carrier.senderDomains.some((domain) => from.toLowerCase().includes(domain)),
        );
        if (uniqueFormat || contextOk || senderLooksLikeCarrier || !isGenericNumeric(normalized)) {
          addCandidate(found, raw, "pattern", { from, text: combined });
        }
      }
      match = regex.exec(combined);
    }
  }

  const trackingNumbers = [...found.values()].filter((item) => {
    if (item.carriers.length > 0) {
      return true;
    }
    if (item.source === "url" || item.source === "labeled") {
      return true;
    }
    warnings.push(`Ignored low-confidence candidate ${item.tracking_number}`);
    return false;
  });

  const saved: Shipment[] = [];
  if (input.auto_save && watchlist) {
    const merchant = detectMerchants(combined, from)[0] ?? null;
    const orderId = collectOrderIds(combined)[0] ?? null;
    for (const item of trackingNumbers) {
      const carrier = item.carriers[0];
      saved.push(
        watchlist.addShipment({
          tracking_number: item.tracking_number,
          carrier_code: carrier?.carrier_code,
          merchant,
          order_id: orderId,
          label: merchant ? `${merchant} ${item.tracking_number}` : item.tracking_number,
          source: "email",
        }),
      );
    }
  }

  return {
    language_hints: languageHints(combined),
    tracking_numbers: trackingNumbers,
    merchants: detectMerchants(combined, from),
    order_ids: collectOrderIds(combined),
    saved_shipments: saved,
    warnings,
  };
}
