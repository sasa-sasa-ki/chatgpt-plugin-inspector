import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { inspectAppIdentity } from "../dist/src/app-identity.js";

const readJson = async (file) => JSON.parse(await readFile(resolve(file), "utf8"));
const packageBinding = await readJson(".app.json");
const [alias, entry] = Object.entries(packageBinding.apps ?? {})[0] ?? [];
const evidence = await readJson("docs/app-identity-evidence.json");

if (!alias || !entry?.id) {
  console.error("No registered App binding in .app.json");
  process.exitCode = 3;
} else {
  const report = inspectAppIdentity(
    { pluginName: "chatgpt-plugin-inspector", appId: entry.id },
    evidence.otherBindings,
  );
  console.log(JSON.stringify({
    checkedAt: new Date().toISOString(),
    alias,
    ...report,
    evidenceCapturedAt: evidence.capturedAt,
    note: "App IDの重複検査であり、実際のChatGPT tool exposureを観測するものではありません。",
  }, null, 2));
  if (report.state !== "unique-unverified") process.exitCode = 2;
}
