import { CHARACTER_LIMIT } from "../constants.js";

export interface ToolTextResult {
  [key: string]: unknown;
  content: Array<{ type: "text"; text: string }>;
  structuredContent: Record<string, unknown>;
  isError?: boolean;
}

function truncatePayload(payload: Record<string, unknown>): Record<string, unknown> {
  const serialized = JSON.stringify(payload);
  if (serialized.length <= CHARACTER_LIMIT) {
    return payload;
  }

  const clone: Record<string, unknown> = { ...payload, truncated: true };
  if (Array.isArray(clone.items)) {
    const items = [...clone.items];
    while (items.length > 1 && JSON.stringify({ ...clone, items }).length > CHARACTER_LIMIT) {
      items.pop();
    }
    clone.items = items;
    clone.truncation_message =
      "Response truncated to stay within the 25K character safety limit. Use offset/limit or narrower filters.";
    return clone;
  }

  const text = serialized.slice(0, CHARACTER_LIMIT - 120);
  return {
    truncated: true,
    truncation_message:
      "Response truncated to stay within the 25K character safety limit. Request a smaller page or fewer events.",
    preview: text,
  };
}

export function toolSuccess(payload: Record<string, unknown>): ToolTextResult {
  const safe = truncatePayload(payload);
  return {
    content: [{ type: "text", text: JSON.stringify(safe, null, 2) }],
    structuredContent: safe,
  };
}

export function toolError(message: string, suggestion?: string): ToolTextResult {
  const text = suggestion ? `Error: ${message}. ${suggestion}` : `Error: ${message}`;
  const payload = { error: message, suggestion: suggestion ?? null };
  return {
    isError: true,
    content: [{ type: "text", text }],
    structuredContent: payload,
  };
}

export function safeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message.replace(/(?:api[_-]?key|token|authorization)\s*[:=]\s*\S+/gi, "[redacted]");
  }
  return "Unexpected error";
}
