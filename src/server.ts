import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SERVER_NAME, SERVER_VERSION } from "./constants.js";
import type { AppContext } from "./context.js";
import { registerResources } from "./resources/registerResources.js";
import { registerTools } from "./tools/registerTools.js";

export function createParcelTrackServer(ctx: AppContext): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });
  registerTools(server, ctx);
  registerResources(server, ctx);
  return server;
}
