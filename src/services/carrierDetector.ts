import { CARRIERS, buildOfficialUrl, getCarrierByCode } from "../data/carriers.js";
import type { CarrierDefinition, CarrierMatch, CarrierRegion } from "../types.js";
import { isValidS10, normalizeTrackingNumber } from "../utils/checksums.js";

export interface DetectCarrierInput {
  tracking_number: string;
  sender?: string;
  text?: string;
  url?: string;
}

function clampConfidence(value: number): number {
  return Math.max(0, Math.min(0.99, Number(value.toFixed(2))));
}

function haystackFrom(input: DetectCarrierInput): string {
  return [input.sender ?? "", input.text ?? "", input.url ?? ""].join(" ").toLowerCase();
}

function patternMatches(carrier: CarrierDefinition, trackingNumber: string): boolean {
  return carrier.patterns.some((pattern) => {
    const flags = pattern.flags.replace("g", "");
    const anchored = new RegExp(`^(?:${pattern.source})$`, flags);
    return anchored.test(trackingNumber);
  });
}

function checksumOk(carrier: CarrierDefinition, trackingNumber: string): boolean | null {
  if (!carrier.validate) {
    return null;
  }
  return carrier.validate(trackingNumber);
}

function scoreCarrier(
  carrier: CarrierDefinition,
  trackingNumber: string,
  haystack: string,
): CarrierMatch | null {
  const reasons: string[] = [];
  let score = 0;

  if (patternMatches(carrier, trackingNumber)) {
    score += 0.45;
    reasons.push("tracking_format");
  } else if (isValidS10(trackingNumber) && carrier.patterns.some((p) => p.source.includes("[A-Z]{2}"))) {
    const country = trackingNumber.slice(-2);
    if (carrier.countries.includes(country)) {
      score += 0.4;
      reasons.push("s10_country");
    }
  }

  if (isValidS10(trackingNumber) && carrier.countries.includes(trackingNumber.slice(-2))) {
    score += 0.3;
    reasons.push("s10_national_post");
  }

  const checksum = checksumOk(carrier, trackingNumber);
  if (checksum === true) {
    score += 0.25;
    reasons.push("checksum");
  } else if (checksum === false && reasons.includes("tracking_format")) {
    score -= 0.35;
    reasons.push("checksum_failed");
  }

  if (carrier.senderDomains.some((domain) => haystack.includes(domain))) {
    score += 0.25;
    reasons.push("sender_domain");
  }
  if (carrier.urlHosts.some((host) => haystack.includes(host))) {
    score += 0.2;
    reasons.push("tracking_url");
  }
  if (carrier.keywords.some((keyword) => haystack.includes(keyword))) {
    score += 0.15;
    reasons.push("keyword");
  }

  if (score < 0.4) {
    return null;
  }

  return {
    carrier_code: carrier.code,
    carrier_name: carrier.name,
    confidence: clampConfidence(score),
    reasons,
    official_url: buildOfficialUrl(carrier.code, trackingNumber),
    regions: carrier.regions,
    countries: carrier.countries,
  };
}

export function detectCarriers(input: DetectCarrierInput): CarrierMatch[] {
  const trackingNumber = normalizeTrackingNumber(input.tracking_number);
  const haystack = haystackFrom(input);
  const matches = CARRIERS.map((carrier) => scoreCarrier(carrier, trackingNumber, haystack)).filter(
    (match): match is CarrierMatch => match !== null,
  );

  matches.sort((a, b) => b.confidence - a.confidence || a.carrier_name.localeCompare(b.carrier_name));
  return matches;
}

export function bestCarrier(input: DetectCarrierInput): CarrierMatch | null {
  return detectCarriers(input)[0] ?? null;
}

export function resolveCarrier(
  trackingNumber: string,
  carrierCode?: string,
  context?: Omit<DetectCarrierInput, "tracking_number">,
): { code: string; name: string; official_url: string } {
  if (carrierCode) {
    const known = getCarrierByCode(carrierCode);
    if (known) {
      return {
        code: known.code,
        name: known.name,
        official_url: buildOfficialUrl(known.code, trackingNumber),
      };
    }
  }
  const detected = bestCarrier({ tracking_number: trackingNumber, ...context });
  if (detected) {
    return {
      code: detected.carrier_code,
      name: detected.carrier_name,
      official_url: detected.official_url,
    };
  }
  return {
    code: "unknown",
    name: "Unknown carrier",
    official_url: buildOfficialUrl("unknown", trackingNumber),
  };
}

export function carriersByRegion(region?: CarrierRegion): CarrierDefinition[] {
  if (!region) {
    return CARRIERS;
  }
  return CARRIERS.filter((carrier) => carrier.regions.includes(region));
}
