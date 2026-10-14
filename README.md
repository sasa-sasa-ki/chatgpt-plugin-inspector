# ChatGPT Plugin Inspector

ChatGPT Private Plugin、shared ASDK App、MCP backendに関する障害の層を分離する診断ツールです。

## 主要機能（MVP）

- `inspector.inventory`：MCP tools/listの静的解析（重複、schema、UI metadata）
- `inspector.compare`：2つのtool inventory間での追加・欠落・定義差分
- `inspector.connection`：HTTP、認証、MCP初期化、tool列挙、ChatGPT露出、UI表示の実測分類
- `inspector.status`：診断器の稼働確認（他システムの稼働とは区別）

## 開発

```powershell
npm install
npm run verify
npm run serve
```

MCP endpoint: `http://127.0.0.1:3017/mcp`; local health: `http://127.0.0.1:3017/health`.

## 方針

- TypeScript / Node.js、テストにNode標準assert/testを利用
- 既存Development Toolkit、Workspace Core、Progress Pluginと責務を重複させない
- Plugin packageは `plugin.json`, `.codex-plugin/plugin.json`, `.app.json`, `skills/` のみ
- 独立backend予定: `https://workspace.sasanoha.dev/apps/plugin-inspector/mcp`
- **Plugin Inspectorの現在のApp IDはDevelopment Toolkit、Progressと共有されており、直接ツール露出は未成立**。Backendと共有Gatewayの成功だけでは直接露出を保証できない
- Inspector専用のregistered ASDK App IDが必要。App作成後に `.app.json` を専用IDへrebindし、既存Private Pluginを更新する
- USER / PRIVATE、monorepo不採用、CI=workspace-ci

直接露出の不具合、App ID衝突の検証および専用ID取得後の手順: [docs/direct-exposure-repair.md](docs/direct-exposure-repair.md)。

`npm run check:direct-exposure` は現時点で意図的に終了コード2（共有App ID）を返します。この検査の成功もChatGPT内での直接呼び出しを意味しません。

設計詳細: [docs/architecture.md](docs/architecture.md)
