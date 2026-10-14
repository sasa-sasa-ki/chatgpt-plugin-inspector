import assert from "node:assert/strict";
import test from "node:test";
import { compareInventories, diagnoseConnection, inspectInventory } from "../src/diagnostics.js";

test("重複ツールとrequiredの不足を検出", () => {
  const report = inspectInventory("fixture", [
    { name: "sample.a", description: "ok", inputSchema: { type: "object", properties: {}, required: ["missing"] } },
    { name: "sample.a" },
  ]);
  assert.equal(report.total, 2);
  assert.equal(report.unique, 1);
  assert.ok(report.findings.some(f => f.code === "duplicate-name"));
  assert.ok(report.findings.some(f => f.code === "undefined-required-property"));
});

test("アプリ専用UI metadataの混在を検出", () => {
  const report = inspectInventory("test", [{
    name: "sample.ui",
    description: "UI helper",
    inputSchema: { type: "object", properties: {} },
    _meta: { ui: { visibility: ["app"], resourceUri: "ui://sample/view" } },
  }]);
  assert.equal(report.findings.filter(f => f.code === "app-only-resource-uri").length, 1);
});

test("schemaのプロパティ順は差分としない", () => {
  const a = [{ name: "one", description: "same", inputSchema: { type: "object", properties: { a: { type: "string" }, b: { type: "number" } } } }];
  const b = [{ name: "one", description: "same", inputSchema: { properties: { b: { type: "number" }, a: { type: "string" } }, type: "object" } }];
  assert.deepEqual(compareInventories("before", a, "after", b).changed, []);
});

test("露出欠落を比較", () => {
  const diff = compareInventories("backend", [{ name: "a" }, { name: "b" }], "chat", [{ name: "a" }, { name: "c" }]);
  assert.deepEqual(diff.missing, ["b"]);
  assert.deepEqual(diff.added, ["c"]);
});

test("未観測を勝手に失敗と断定しない", () => {
  const report = diagnoseConnection({ httpStatus: 200, toolsListed: true });
  assert.equal(report.stages.find(s => s.stage === "http")?.state, "ok");
  assert.equal(report.stages.find(s => s.stage === "chat-exposure")?.state, "unknown");
});

test("観測された失敗箇所を優先", () => {
  const report = diagnoseConnection({ httpStatus: 200, initialized: false });
  assert.match(report.nextCheck, /mcp-initialize/);
});
