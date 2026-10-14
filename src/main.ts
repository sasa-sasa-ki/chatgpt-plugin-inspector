import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import type { Request, Response } from "express";
import { createInspectorServer } from "./server.js";

/** stdioはローカル検証用。HTTPは独立したMCP backendとして公開する。 */
const startStdio = async (): Promise<void> => {
  await createInspectorServer().connect(new StdioServerTransport());
};

const startHttp = async (): Promise<void> => {
  const port = Number.parseInt(process.env.PORT ?? "3017", 10);
  const app = createMcpExpressApp({ host: "127.0.0.1" });
  app.get("/health", (_req: Request, res: Response) => {
    res.json({ ok: true, service: "plugin-inspector", version: "0.1.0" });
  });
  app.all("/mcp", async (req: Request, res: Response) => {
    const server = createInspectorServer();
    const transport = new NodeStreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => {
      void transport.close().catch(() => {});
      void server.close().catch(() => {});
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error("Inspector MCP:", error);
      if (!res.headersSent) res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
    }
  });
  app.listen(port, "127.0.0.1", () => {
    console.log(`Plugin Inspector listening at http://127.0.0.1:${port}/mcp`);
  });
};

if (process.argv.includes("--stdio")) await startStdio();
else await startHttp();
