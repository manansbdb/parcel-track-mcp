import {
  HTTP_INITIAL_DELAY_MS,
  HTTP_MAX_DELAY_MS,
  HTTP_MAX_RETRIES,
  HTTP_TIMEOUT_MS,
} from "../constants.js";
import { logWarn, redactSecrets } from "./logger.js";

export class HttpError extends Error {
  readonly status: number | null;
  readonly retryable: boolean;

  constructor(message: string, status: number | null, retryable: boolean) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.retryable = retryable;
  }
}

export interface HttpRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  headers?: Record<string, string>;
  body?: unknown;
  timeoutMs?: number;
  retries?: number;
  fetchImpl?: typeof fetch;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

function backoffDelay(attempt: number): number {
  const delay = HTTP_INITIAL_DELAY_MS * 2 ** attempt;
  return Math.min(delay, HTTP_MAX_DELAY_MS);
}

function sanitizeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return redactSecrets(error.message);
  }
  return "Unknown network error";
}

export async function httpRequest<T>(url: string, options: HttpRequestOptions = {}): Promise<T> {
  const method = options.method ?? "GET";
  const timeoutMs = options.timeoutMs ?? HTTP_TIMEOUT_MS;
  const maxRetries = options.retries ?? HTTP_MAX_RETRIES;
  const fetchImpl = options.fetchImpl ?? fetch;

  let lastError: HttpError | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);

    try {
      const headers: Record<string, string> = {
        Accept: "application/json",
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      };

      const response = await fetchImpl(url, {
        method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      if (!response.ok) {
        const retryable = isRetryableStatus(response.status);
        const error = new HttpError(
          `Request failed with status ${response.status}`,
          response.status,
          retryable,
        );
        if (retryable && attempt < maxRetries) {
          lastError = error;
          logWarn(`Retrying ${method} request after HTTP ${response.status} (attempt ${attempt + 1})`);
          await sleep(backoffDelay(attempt));
          continue;
        }
        throw error;
      }

      const text = await response.text();
      if (!text) {
        return {} as T;
      }
      try {
        return JSON.parse(text) as T;
      } catch {
        throw new HttpError("Provider returned a non-JSON response", response.status, false);
      }
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      const aborted = error instanceof Error && error.name === "AbortError";
      const wrapped = new HttpError(
        aborted ? `Request timed out after ${timeoutMs}ms` : sanitizeErrorMessage(error),
        null,
        true,
      );
      if (attempt < maxRetries) {
        lastError = wrapped;
        logWarn(`Retrying ${method} request after network error (attempt ${attempt + 1})`);
        await sleep(backoffDelay(attempt));
        continue;
      }
      throw wrapped;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new HttpError("Request failed", null, true);
}

export function redactHeaders(headers: Record<string, string>): Record<string, string> {
  const redacted: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (/authorization|api[-_]?key|token|17token|as-api-key/i.test(key)) {
      redacted[key] = "[redacted]";
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
}
