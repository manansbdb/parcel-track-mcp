import { describe, expect, it, vi } from "vitest";
import { HttpError, httpRequest } from "../../src/utils/http.js";

describe("HTTP client retry and error handling", () => {
  it("retries 429 and 5xx responses with backoff", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("nope", { status: 429 }))
      .mockResolvedValueOnce(new Response("fail", { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const result = await httpRequest<{ ok: boolean }>("https://example.test/track", {
      fetchImpl,
      retries: 3,
    });
    expect(result.ok).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("does not retry 404 errors", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("missing", { status: 404 }));
    await expect(
      httpRequest("https://example.test/missing", {
        fetchImpl,
        retries: 3,
      }),
    ).rejects.toBeInstanceOf(HttpError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("retries network failures", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error("ECONNRESET"))
      .mockResolvedValueOnce(new Response(JSON.stringify({ recovered: true }), { status: 200 }));
    const result = await httpRequest<{ recovered: boolean }>("https://example.test/track", {
      fetchImpl,
      retries: 2,
    });
    expect(result.recovered).toBe(true);
  });
});
