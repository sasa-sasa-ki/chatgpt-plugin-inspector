import assert from "node:assert/strict";
import test from "node:test";
import { inspectAppIdentity } from "../src/app-identity.js";

const sharedId = "asdk_app_sites_32b9c889c580819198e71fd41f396d80";
const expected = [
  { pluginName: "chatgpt-development-toolkit-plugin", appId: sharedId },
  { pluginName: "chatgpt-progress-plugin", appId: sharedId },
];

test("共有ASDK IDを独立直接露出とは判定しない", () => {
  const result = inspectAppIdentity({ pluginName: "chatgpt-plugin-inspector", appId: sharedId }, expected);
  assert.equal(result.state, "shared-app");
  assert.equal(result.reuseDetected, true);
  assert.equal(result.directlyExposed, "unconfirmed");
  assert.deepEqual(result.reusedBy, ["chatgpt-development-toolkit-plugin", "chatgpt-progress-plugin"]);
});

test("専用IDがあってもChatGPT露出は未確認とする", () => {
  const result = inspectAppIdentity({ pluginName: "chatgpt-plugin-inspector", appId: "asdk_app_unique123" }, expected);
  assert.equal(result.state, "unique-unverified");
  assert.equal(result.directlyExposed, "unconfirmed");
});

test("不正なApp IDを登録済みとして扱わない", () => {
  const result = inspectAppIdentity({ pluginName: "chatgpt-plugin-inspector", appId: "invented" }, expected);
  assert.equal(result.state, "invalid");
});
