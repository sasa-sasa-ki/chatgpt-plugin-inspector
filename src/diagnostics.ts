/** Plugin Inspector の純粋な解析ロジック。通信やUIの推測は行わない。 */

export type Severity = "error" | "warning" | "info";
export interface Finding {
  code: string;
  severity: Severity;
  tool?: string;
  message: string;
  evidence: string;
  suggestion?: string;
}
export interface ToolSnapshot {
  name: string;
  title?: string;
  description?: string;
  inputSchema?: unknown;
  _meta?: unknown;
  annotations?: unknown;
}
export interface InventoryReport {
  source: string;
  total: number;
  unique: number;
  findings: Finding[];
}
export interface InventoryComparison {
  expectedSource: string;
  actualSource: string;
  added: string[];
  missing: string[];
  changed: string[];
}
export interface ConnectionObservation {
  httpStatus?: number;
  initialized?: boolean;
  toolsListed?: boolean;
  visibleInChat?: boolean;
  uiRendered?: boolean;
  authForwarded?: boolean;
}
export interface ConnectionReport {
  stages: Array<{ stage: string; state: "ok" | "failed" | "unknown"; evidence: string }>;
  nextCheck: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const canonical = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (!isRecord(value)) return JSON.stringify(value) ?? "undefined";
  return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(",")}}`;
};

/** JSON Schema の範囲内で、静的な不整合を検出する。 */
export const inspectInventory = (source: string, tools: ToolSnapshot[]): InventoryReport => {
  const findings: Finding[] = [];
  const seen = new Set<string>();

  for (const tool of tools) {
    const name = tool.name;
    if (seen.has(name)) findings.push({
      code: "duplicate-name", severity: "error", tool: name,
      message: "同じツール名が複数回宣言されています。",
      evidence: `name=${name}`,
      suggestion: "MCP tools/list の重複登録を解消してください。",
    });
    seen.add(name);

    if (!tool.description?.trim()) findings.push({
      code: "missing-description", severity: "warning", tool: name,
      message: "ツールの説明がありません。", evidence: "description 未設定",
    });

    if (tool.inputSchema === undefined) {
      findings.push({
        code: "missing-input-schema", severity: "warning", tool: name,
        message: "inputSchema がありません。", evidence: "inputSchema 未設定",
      });
    } else if (!isRecord(tool.inputSchema) || tool.inputSchema.type !== "object") {
      findings.push({
        code: "invalid-input-schema", severity: "error", tool: name,
        message: "inputSchema は object 形式のJSON Schemaが必要です。",
        evidence: `schemaType=${isRecord(tool.inputSchema) ? String(tool.inputSchema.type) : typeof tool.inputSchema}`,
      });
    } else {
      const schema = tool.inputSchema;
      const props = isRecord(schema.properties) ? schema.properties : {};
      if (Array.isArray(schema.required)) {
        for (const required of schema.required) {
          if (typeof required === "string" && !(required in props)) findings.push({
            code: "undefined-required-property", severity: "error", tool: name,
            message: "required の名前が properties にありません。",
            evidence: `required=${required}`,
          });
        }
      }
    }

    const meta = isRecord(tool._meta) ? tool._meta : {};
    const ui = isRecord(meta.ui) ? meta.ui : {};
    const visibility = Array.isArray(ui.visibility) ? ui.visibility : [];
    if (visibility.includes("app") && typeof ui.resourceUri === "string") {
      findings.push({
        code: "app-only-resource-uri", severity: "warning", tool: name,
        message: "アプリ専用ツールにUI起動用resourceUriも宣言されています。",
        evidence: `resourceUri=${ui.resourceUri}`,
        suggestion: "UI起動ツールとアプリ専用補助ツールの役割を確認してください。",
      });
    }
  }

  return { source, total: tools.length, unique: seen.size, findings };
};

/** 並び順に依存しないinventory比較。 */
export const compareInventories = (
  expectedSource: string,
  expected: ToolSnapshot[],
  actualSource: string,
  actual: ToolSnapshot[],
): InventoryComparison => {
  const a = new Map(expected.map(tool => [tool.name, tool]));
  const b = new Map(actual.map(tool => [tool.name, tool]));
  const missing = [...a.keys()].filter(name => !b.has(name)).sort();
  const added = [...b.keys()].filter(name => !a.has(name)).sort();
  const changed = [...a.keys()].filter(name => b.has(name)).filter(name => {
    const oldTool = a.get(name)!;
    const newTool = b.get(name)!;
    return canonical({
      description: oldTool.description,
      inputSchema: oldTool.inputSchema,
      _meta: oldTool._meta,
      annotations: oldTool.annotations,
    }) !== canonical({
      description: newTool.description,
      inputSchema: newTool.inputSchema,
      _meta: newTool._meta,
      annotations: newTool.annotations,
    });
  }).sort();
  return { expectedSource, actualSource, added, missing, changed };
};

/** 各層を別々に判定し、未観測を成功/失敗へ昇格しない。 */
export const diagnoseConnection = (input: ConnectionObservation): ConnectionReport => {
  const stages: ConnectionReport["stages"] = [];
  const add = (stage: string, checked: boolean | undefined, evidence: string) => {
    stages.push({ stage, state: checked === undefined ? "unknown" : checked ? "ok" : "failed", evidence });
  };
  const http = input.httpStatus === undefined ? undefined : input.httpStatus >= 200 && input.httpStatus < 300;
  add("http", http, input.httpStatus === undefined ? "HTTP未観測" : `HTTP ${input.httpStatus}`);
  add("authentication", input.authForwarded, input.authForwarded === undefined ? "認証伝播未観測" : String(input.authForwarded));
  add("mcp-initialize", input.initialized, input.initialized === undefined ? "MCP初期化未観測" : String(input.initialized));
  add("tools-list", input.toolsListed, input.toolsListed === undefined ? "tools/list未観測" : String(input.toolsListed));
  add("chat-exposure", input.visibleInChat, input.visibleInChat === undefined ? "ChatGPT実画面未観測" : String(input.visibleInChat));
  add("ui-render", input.uiRendered, input.uiRendered === undefined ? "UI実描画未観測" : String(input.uiRendered));

  const failed = stages.find(stage => stage.state === "failed");
  const unknown = stages.find(stage => stage.state === "unknown");
  return {
    stages,
    nextCheck: failed
      ? `${failed.stage} の実測結果・ログを確認してください。`
      : unknown
        ? `${unknown.stage} を実測し、結果を入力してください。`
        : "報告された各層の観測は正常です。実装変更後に再測定してください。",
  };
};
