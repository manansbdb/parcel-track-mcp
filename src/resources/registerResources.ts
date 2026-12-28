import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AppContext } from "../context.js";
import { CARRIERS, serializeCarrier } from "../data/carriers.js";

export function registerResources(server: McpServer, ctx: AppContext): void {
  server.registerResource(
    "carriers",
    "parcel://carriers",
    {
      title: "Supported carriers",
      description: "Read-only catalog of Europe, South America, and global carriers.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              total: CARRIERS.length,
              carriers: CARRIERS.map(serializeCarrier),
            },
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.registerResource(
    "watchlist-active",
    "parcel://watchlist/active",
    {
      title: "Active watchlist",
      description: "Read-only snapshot of active (non-archived) watched shipments.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              total: ctx.watchlist.active().length,
              shipments: ctx.watchlist.active(),
            },
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.registerResource(
    "server-status",
    "parcel://status",
    {
      title: "Server status",
      description: "Read-only server mode, providers, and watchlist counts.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              demo: ctx.config.demo,
              providers: ctx.tracking.configuredProviders(),
              active_shipments: ctx.watchlist.active().length,
            },
            null,
            2,
          ),
        },
      ],
    }),
  );
}
