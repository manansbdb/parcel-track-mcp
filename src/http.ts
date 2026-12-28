import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express, { type Request, type Response } from "express";
import type { AppContext } from "./context.js";
import { createParcelTrackServer } from "./server.js";
import { logError, logInfo } from "./utils/logger.js";

export function createHttpApp(ctx: AppContext): express.Express {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      server: "parcel-track-mcp-server",
      demo: ctx.config.demo,
      providers: ctx.tracking.configuredProviders(),
    });
  });

  const handleMcp = async (req: Request, res: Response): Promise<void> => {
    const server = createParcelTrackServer(ctx);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    res.on("close", () => {
      void transport.close();
      void server.close();
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      const message = error instanceof Error ? error.message : "MCP request failed";
      logError(message);
      if (!res.headersSent) {
        res.status(500).json({ error: "MCP request failed" });
      }
    }
  };

  app.post("/mcp", (req, res) => {
    void handleMcp(req, res);
  });
  app.get("/mcp", (req, res) => {
    void handleMcp(req, res);
  });
  app.delete("/mcp", (req, res) => {
    void handleMcp(req, res);
  });

  return app;
}

export function startHttpServer(ctx: AppContext): void {
  const app = createHttpApp(ctx);
  app.listen(ctx.config.port, ctx.config.host, () => {
    logInfo(`HTTP MCP listening on http://${ctx.config.host}:${ctx.config.port}/mcp`);
    logInfo(`Health check: http://${ctx.config.host}:${ctx.config.port}/health`);
  });
}
