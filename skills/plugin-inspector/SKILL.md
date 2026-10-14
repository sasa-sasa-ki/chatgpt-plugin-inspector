---
name: plugin-inspector
description: Private Plugin、MCP backend、ASDK gatewayの不一致・tool inventory・露出差分を調べる。実測と未観測を分離して報告する。
---

# Plugin Inspector

## 用途
MCP tools/listで得たtool snapshotに対して以下を用いる。
- `inspector.inventory`: 重複、inputSchema、UIメタデータの静的検査
- `inspector.compare`: backend側・gateway側・ChatGPT側のtool定義差分
- `inspector.connection`: HTTP / 認証 / MCP初期化 / tools/list / ChatGPT露出 / UI描画の観測分類
- `inspector.status`: Inspector自身の稼働と機能一覧

## 診断原則
- HTTPが200でもChatGPTへの露出成功とは見なさない。
- tool inventoryが返ってもUI表示は保証されない。
- ChatGPTのツールsnapshotやUIの実状態をツールから観測できなければ「未観測」と明記する。
- 認証情報、private key、Cookieを出力・保存しない。
- Development Toolkitを新規Pluginの作成経路、Plugin Inspectorを検証経路として分離する。
- 個人用Private Pluginとして扱い、他ユーザーに公開しない。

## 配置
MCP backendはPlugin packageと分離し、`workspace.sasanoha.dev/apps/plugin-inspector/mcp` に配置する。shared ASDK AppのIDだけを配置してもPlugin固有ツールが自動露出するわけではないため、gatewayのtool登録と通常Chat E2Eを別途確認する。
