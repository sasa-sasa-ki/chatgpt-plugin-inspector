import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import { z } from "zod";
import { compareInventories, diagnoseConnection, inspectInventory, type ToolSnapshot } from "./diagnostics.js";

const toolSnapshot = z.object({
  name: z.string().min(1),
  title: z.string().optional(),
  description: z.string().optional(),
  inputSchema: z.unknown().optional(),
  _meta: z.unknown().optional(),
  annotations: z.unknown().optional(),
});

const readonly = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

/** JSON結果と自然文要約を両方返す。 */
const result = (data: Record<string, unknown>, summary: string): CallToolResult => ({
  content: [{ type: "text", text: summary }],
  structuredContent: data,
});

/** MCP protocolに依存する範囲をこのファイルに隔離する。 */
export const createInspectorServer = (): McpServer => {
  const server = new McpServer({ name: "plugin-inspector", title: "Plugin Inspector", version: "0.1.0" });

  server.registerTool("inspector.status", {
    title: "Plugin Inspector status",
    description: "診断器のversionと機能を返す。外部の接続状態は検証しない。",
    inputSchema: {},
    annotations: readonly,
  }, async () => result({
    ok: true, version: "0.1.0", capabilities: ["inventory", "compare", "connection"],
  }, "Plugin Inspector v0.1.0: pure diagnostic tools ready."));

  server.registerTool("inspector.inventory", {
    title: "Validate MCP tools inventory",
    description: "MCP tools/listのスナップショットを静的に解析し、重複、schema、UI metadataの問題候補を抽出する。",
    inputSchema: { source: z.string().min(1), tools: z.array(toolSnapshot).max(512) },
    annotations: readonly,
  }, async ({ source, tools }) => {
    const report = inspectInventory(source, tools as ToolSnapshot[]);
    return result({ report }, `${report.unique}種類のツールを解析。指摘${report.findings.length}件。`);
  });

  server.registerTool("inspector.compare", {
    title: "Compare MCP inventories",
    description: "期待したtool inventoryと現在観測したinventoryの追加・欠落・定義差分を比較する。",
    inputSchema: {
      expectedSource: z.string().min(1), expected: z.array(toolSnapshot).max(512),
      actualSource: z.string().min(1), actual: z.array(toolSnapshot).max(512),
    },
    annotations: readonly,
  }, async ({ expectedSource, expected, actualSource, actual }) => {
    const report = compareInventories(expectedSource, expected as ToolSnapshot[], actualSource, actual as ToolSnapshot[]);
    return result({ report }, `欠落${report.missing.length}件、追加${report.added.length}件、定義変更${report.changed.length}件。`);
  });

  server.registerTool("inspector.connection", {
    title: "Diagnose connection observations",
    description: "HTTP/認証/MCP初期化/tools/list/ChatGPT露出/UI描画の実測結果を分離し未観測を明示する。",
    inputSchema: {
      httpStatus: z.number().int().min(100).max(599).optional(),
      authForwarded: z.boolean().optional(),
      initialized: z.boolean().optional(),
      toolsListed: z.boolean().optional(),
      visibleInChat: z.boolean().optional(),
      uiRendered: z.boolean().optional(),
    },
    annotations: readonly,
  }, async input => {
    const report = diagnoseConnection(input);
    return result({ report }, report.nextCheck);
  });

  return server;
};
