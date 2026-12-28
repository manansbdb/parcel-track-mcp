const UPS_LETTER_MAP: Record<string, number> = {
  A: 2,
  B: 3,
  C: 4,
  D: 5,
  E: 6,
  F: 7,
  G: 8,
  H: 9,
  I: 0,
  J: 1,
  K: 2,
  L: 3,
  M: 4,
  N: 5,
  O: 6,
  P: 7,
  Q: 8,
  R: 9,
  S: 0,
  T: 1,
  U: 2,
  V: 3,
  W: 4,
  X: 5,
  Y: 6,
  Z: 7,
};

const S10_WEIGHTS = [8, 6, 4, 2, 3, 5, 9, 7] as const;

export function normalizeTrackingNumber(value: string): string {
  return value.replace(/[\s-]/g, "").toUpperCase();
}

export function s10CheckDigit(eightDigits: string): number {
  if (!/^\d{8}$/.test(eightDigits)) {
    throw new Error("S10 check digit requires exactly 8 digits");
  }
  let sum = 0;
  for (let i = 0; i < 8; i += 1) {
    const digit = Number(eightDigits[i]);
    const weight = S10_WEIGHTS[i];
    if (weight === undefined) {
      throw new Error("Invalid S10 weight index");
    }
    sum += digit * weight;
  }
  const remainder = sum % 11;
  const check = 11 - remainder;
  if (check === 10) {
    return 0;
  }
  if (check === 11) {
    return 5;
  }
  return check;
}

export function isValidS10(trackingNumber: string): boolean {
  const normalized = normalizeTrackingNumber(trackingNumber);
  const match = /^([A-Z]{2})(\d{8})(\d)([A-Z]{2})$/.exec(normalized);
  if (!match) {
    return false;
  }
  const serial = match[2];
  const check = match[3];
  if (serial === undefined || check === undefined) {
    return false;
  }
  return s10CheckDigit(serial) === Number(check);
}

export function upsCheckDigit(body15: string): number {
  if (!/^[0-9A-Z]{15}$/.test(body15)) {
    throw new Error("UPS body must be 15 alphanumeric characters");
  }
  let sum = 0;
  for (let i = 0; i < 15; i += 1) {
    const char = body15[i];
    if (char === undefined) {
      throw new Error("Invalid UPS character");
    }
    const numeric = /[0-9]/.test(char) ? Number(char) : UPS_LETTER_MAP[char];
    if (numeric === undefined) {
      throw new Error("Invalid UPS letter");
    }
    sum += i % 2 === 0 ? numeric : numeric * 2;
  }
  return (10 - (sum % 10)) % 10;
}

export function isValidUps(trackingNumber: string): boolean {
  const normalized = normalizeTrackingNumber(trackingNumber);
  if (!/^1Z[0-9A-Z]{16}$/.test(normalized)) {
    return false;
  }
  const body = normalized.slice(2, 17);
  const check = normalized.slice(17);
  return upsCheckDigit(body) === Number(check);
}

export function mod10CheckDigit(digitsWithoutCheck: string): number {
  if (!/^\d+$/.test(digitsWithoutCheck)) {
    throw new Error("MOD10 requires digits");
  }
  let sum = 0;
  const reversed = digitsWithoutCheck.split("").reverse();
  for (let i = 0; i < reversed.length; i += 1) {
    const digit = Number(reversed[i]);
    sum += i % 2 === 0 ? digit * 3 : digit;
  }
  return (10 - (sum % 10)) % 10;
}

export function isValidUspsImpb(trackingNumber: string): boolean {
  const normalized = normalizeTrackingNumber(trackingNumber);
  if (!/^\d{20,22}$/.test(normalized)) {
    return false;
  }
  const body = normalized.slice(0, -1);
  const check = Number(normalized.slice(-1));
  return mod10CheckDigit(body) === check;
}

export function isValidFedex12(trackingNumber: string): boolean {
  const normalized = normalizeTrackingNumber(trackingNumber);
  if (!/^\d{12}$/.test(normalized)) {
    return false;
  }
  const weights = [1, 3, 7];
  let sum = 0;
  for (let i = 0; i < 11; i += 1) {
    const digit = Number(normalized[i]);
    const weight = weights[i % 3];
    if (weight === undefined) {
      return false;
    }
    sum += digit * weight;
  }
  const check = (sum % 11) % 10;
  return check === Number(normalized[11]);
}

export function luhnValid(digits: string): boolean {
  if (!/^\d{12,19}$/.test(digits)) {
    return false;
  }
  let sum = 0;
  let alternate = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (alternate) {
      n *= 2;
      if (n > 9) {
        n -= 9;
      }
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}
