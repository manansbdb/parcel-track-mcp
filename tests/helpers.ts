import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createAppContext, type AppContext } from "../src/context.js";
import { createParcelTrackServer } from "../src/server.js";

export function tempDataDir(): string {
  return mkdtempSync(join(tmpdir(), "parcel-track-"));
}

export async function createTestClient(options: {
  demo?: boolean;
  dataDir?: string;
}): Promise<{ client: Client; ctx: AppContext; close: () => Promise<void> }> {
  const ctx = createAppContext({
    demo: options.demo ?? false,
    dataDir: options.dataDir ?? tempDataDir(),
    track17ApiKey: null,
    ship24ApiKey: null,
    aftershipApiKey: null,
    trackingmoreApiKey: null,
  });
  const server = createParcelTrackServer(ctx);
  const client = new Client({ name: "parcel-track-test", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return {
    client,
    ctx,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

export function parseToolJson(result: { content?: Array<{ type: string; text?: string }>; structuredContent?: unknown }): Record<string, unknown> {
  if (result.structuredContent && typeof result.structuredContent === "object") {
    return result.structuredContent as Record<string, unknown>;
  }
  const text = result.content?.find((item) => item.type === "text")?.text;
  if (!text) {
    throw new Error("Tool returned no text content");
  }
  return JSON.parse(text) as Record<string, unknown>;
}
