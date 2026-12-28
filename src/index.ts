#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createAppContext } from "./context.js";
import { startHttpServer } from "./http.js";
import { createParcelTrackServer } from "./server.js";
import { logError, logInfo } from "./utils/logger.js";

function wantsHttp(): boolean {
  return process.argv.includes("--http") || process.env.MCP_TRANSPORT === "http";
}

async function main(): Promise<void> {
  const ctx = createAppContext();
  if (wantsHttp()) {
    startHttpServer(ctx);
    return;
  }

  const server = createParcelTrackServer(ctx);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  logInfo(`stdio MCP ready (demo=${String(ctx.config.demo)})`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Failed to start server";
  logError(message);
  process.exit(1);
});

export { createAppContext } from "./context.js";
export { createParcelTrackServer } from "./server.js";
export { extractFromEmail } from "./services/emailExtractor.js";
export { detectCarriers } from "./services/carrierDetector.js";
