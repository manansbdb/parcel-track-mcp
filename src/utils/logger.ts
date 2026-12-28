const SECRET_PATTERNS: RegExp[] = [
  /(?:api[_-]?key|token|authorization|bearer)\s*[:=]\s*["']?[^\s"']+/gi,
  /\b(?:TRACK17_API_KEY|SHIP24_API_KEY|AFTERSHIP_API_KEY|TRACKINGMORE_API_KEY)\b\s*[:=]\s*\S+/gi,
];

export function redactSecrets(value: string): string {
  let redacted = value;
  for (const pattern of SECRET_PATTERNS) {
    redacted = redacted.replace(pattern, (match) => {
      const separatorIndex = Math.max(match.indexOf(":"), match.indexOf("="));
      if (separatorIndex === -1) {
        return "[redacted]";
      }
      return `${match.slice(0, separatorIndex + 1)} [redacted]`;
    });
  }
  return redacted;
}

export function logInfo(message: string): void {
  process.stderr.write(`[parcel-track] ${redactSecrets(message)}\n`);
}

export function logWarn(message: string): void {
  process.stderr.write(`[parcel-track] WARN ${redactSecrets(message)}\n`);
}

export function logError(message: string): void {
  process.stderr.write(`[parcel-track] ERROR ${redactSecrets(message)}\n`);
}
