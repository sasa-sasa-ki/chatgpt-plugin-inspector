import { createMcpHandler } from "@modelcontextprotocol/server";
import { createInspectorServer } from "../server.js";

/** Cloudflare Worker用の独立MCP実装。Node専用のExpressとは別にWeb標準Requestを処理する。 */
const mcpHandler = createMcpHandler(createInspectorServer);

export default {
  async fetch(request: Request): Promise<Response> {
    const pathname = new URL(request.url).pathname;
    if (pathname === "/health") {
      return Response.json({ ok: true, service: "chatgpt-plugin-inspector-app", version: "0.1.0" });
    }
    if (pathname !== "/mcp") return new Response("Not found", { status: 404 });
    return await mcpHandler.fetch(request);
  },
};
