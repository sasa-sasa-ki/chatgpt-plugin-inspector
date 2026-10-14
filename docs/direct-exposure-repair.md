# Plugin Inspectorの直接ツール露出を成立させる

## 2026-10-14 検証済みの問題

`chatgpt-plugin-inspector`、`chatgpt-development-toolkit-plugin`、`chatgpt-progress-plugin` は3つとも同じ `asdk_app_sites_32b9c889c580819198e71fd41f396d80` を参照している（Plugin Creator current release readback）。

`.app.json` は既存registered Appの参照であり、新しいASDK identityを生成しない。shared gatewayに`inspector.status`を追加しただけではInspector専用のChatGPTツールnamespaceを生成できない。ユーザーによるTools refresh後もInspector専用ツールが見えないことを確認した。

## 既に実装・検証済み

- 独立Cloudflare Worker: `chatgpt-plugin-inspector-app`
- production path: `https://workspace.sasanoha.dev/apps/plugin-inspector/mcp`
- MCP tools: `inspector.status`, `inspector.inventory`, `inspector.compare`, `inspector.connection`
- Gateway内部からの4ツール実行、CIは成功
- Plugin Creator: private personal release `plugins_6acf2193932881918d7868aad7ace109` (0.1.0)
- **未達:** Inspector専用のregistered ASDK App技術ID、ChatGPT Inspector namespaceの直接呼び出し

## 解決への正規手順

1. ChatGPT側の正式な「Appを作成・接続」機能、または現在利用できるASDK Site bootstrapで**新規の専用App identity**を発行。既存共有Appの再利用は禁止。
2. AppのMCP endpointを上記 `/apps/plugin-inspector/mcp` に接続。Cloudflare Accessの認証方式は現在の公開Gatewayと整合させ、ツールスキャンで4件が出ることを確認する。
3. 新たに発行された技術IDを、ChatGPTの登録結果から読み戻す。**IDを推測してはいけない。**
4. `.app.json` の `apps["plugin-inspector"].id` のみを、その実在する専用IDに変更する。既存のDevelopment Toolkit・Progress・共有Appは変更しない。
5. `npm run check:direct-exposure` で既知の共有Appとの衝突がないことを確認。正常終了は**専用Appの実在やChatGPT直接露出の証明ではない**ことに留意。
6. 型検査/テスト、workspace-ci、Git commit/push、Private Plugin Creatorの **既存plugin ID** `plugins_6acf2193932881918d7868aad7ace109` を current release ID guardで **update** する。新たな重複pluginは作らない。
7. Plugin releaseのUSER/PRIVATEとApp bindingをreadbackし、新しいChatからDevelopment Toolkitを使わず `inspector.status` を直接実行する。

## 現環境での制約

現在接続できるPlugin Creatorは既存App identityを参照するPluginをcreate/updateできるが、**新しいregistered ASDK App identityを生成するactionは提供しない**。そのため、専用IDが発行されるまでは共有IDを書き換えず、既存リリースを壊さない。

`npm run check:direct-exposure` は現行共有IDを検出するため、現時点では**終了コード2を返すのが正しい**。これをrelease gateとみなす。

参考: https://developers.openai.com/plugins/deploy/connect-chatgpt
