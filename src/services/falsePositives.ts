import { luhnValid, normalizeTrackingNumber } from "../utils/checksums.js";

const TRACKING_CONTEXT =
  /\b(track(?:ing)?(?:\s*(?:code|number|no|id))?|shipment|parcel|package|consignment|awb|waybill|rastreio|rastreamento|encomenda|c[oó]digo(?:\s+de)?\s+rastreio|seguimiento|env[ií]o|paquete|gu[ií]a|remessa|n[uú]mero\s+de\s+(?:seguimiento|rastreio|rastreamento)|objet[oa])\b/i;

const PHONE_CONTEXT = /\b(phone|tel(?:ephone)?|mobile|cell|telefone|telem[oó]vel|celular|m[oó]vil|whats?app)\b/i;
const PRICE_CONTEXT = /\b(total|amount|price|pre[cç]o|valor|importe|eur|usd|brl|gbp|€|\$|r\$)\b/i;
const DATE_CONTEXT = /\b(date|data|fecha|ordered|pedido em)\b/i;

export function hasTrackingContext(text: string, index: number, length: number): boolean {
  const start = Math.max(0, index - 80);
  const end = Math.min(text.length, index + length + 80);
  return TRACKING_CONTEXT.test(text.slice(start, end));
}

function windowAround(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 40);
  const end = Math.min(text.length, index + length + 40);
  return text.slice(start, end);
}

export function isLikelyDate(value: string): boolean {
  const compact = value.replace(/[\s./-]/g, "");
  if (/^\d{8}$/.test(compact)) {
    const yearFirst = Number(compact.slice(0, 4));
    const yearLast = Number(compact.slice(4));
    if (yearFirst >= 1990 && yearFirst <= 2100) {
      return true;
    }
    if (yearLast >= 1990 && yearLast <= 2100) {
      return true;
    }
  }
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) ||
    /^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(value) ||
    /^\d{1,2}\.\d{1,2}\.\d{2,4}$/.test(value)
  );
}

export function isLikelyPostalCode(value: string): boolean {
  const normalized = value.replace(/\s+/g, "").toUpperCase();
  return (
    /^[A-Z]\d{2}[A-Z0-9]{4}$/.test(normalized) ||
    /^\d{5}-?\d{3}$/.test(value) ||
    /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(normalized) ||
    /^\d{4}-\d{3}$/.test(value) ||
    /^\d{5}$/.test(normalized)
  );
}

export function isLikelyPhone(value: string, context: string): boolean {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) {
    return false;
  }
  if (PHONE_CONTEXT.test(context)) {
    return true;
  }
  return /^\+?\d[\d\s().-]{7,}\d$/.test(value) && /[+()]/.test(value);
}

export function isLikelyPrice(value: string, context: string): boolean {
  if (/^\d+[.,]\d{2}$/.test(value)) {
    return true;
  }
  const digits = value.replace(/\D/g, "");
  return PRICE_CONTEXT.test(context) && digits.length <= 8;
}

export function isLikelyPaymentCard(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 13 && digits.length <= 19 && luhnValid(digits);
}

export function isFalsePositiveCandidate(
  raw: string,
  fullText: string,
  index: number,
): boolean {
  const value = raw.trim();
  const normalized = normalizeTrackingNumber(value);
  const context = windowAround(fullText, index, raw.length);

  if (normalized.length < 8) {
    return true;
  }
  if (isLikelyDate(value) || isLikelyDate(normalized)) {
    return true;
  }
  if (isLikelyPostalCode(value) && !hasTrackingContext(fullText, index, raw.length)) {
    return true;
  }
  if (isLikelyPhone(value, context) && !hasTrackingContext(fullText, index, raw.length)) {
    return true;
  }
  if (isLikelyPrice(value, context)) {
    return true;
  }
  if (isLikelyPaymentCard(normalized)) {
    return true;
  }
  if (DATE_CONTEXT.test(context) && /^\d{8}$/.test(normalized)) {
    return true;
  }
  return false;
}

export function isGenericNumeric(trackingNumber: string): boolean {
  return /^\d{8,22}$/.test(normalizeTrackingNumber(trackingNumber));
}
