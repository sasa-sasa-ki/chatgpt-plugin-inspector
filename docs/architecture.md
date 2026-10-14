# Plugin Inspector 0.1 — architecture

## Responsibilities

```text
ChatGPT normal conversation
  -> thin Plugin (plugin.json, .app.json, skills/)
  -> existing registered shared ASDK App identity
  -> Development Toolkit shared gateway / tool registration [integration pending]
  -> /apps/plugin-inspector/mcp  [deployment pending]
  -> Inspector MCP server
       - inspector.status
       - inspector.inventory
       - inspector.compare
       - inspector.connection
```

The backend source resides in the repository but is **not included** in the plugin package release.
Its runtime listens at localhost by default; production exposure requires existing Cloudflare route/gateway integration. No new subdomain.

## Evidence boundary

Inventory analysis only validates **provided** snapshots. No function purports to introspect ChatGPT UI, registered App internals, or arbitrary networks.
Observed layer classification: HTTP, auth forwarding, initialize, tools/list, chat visibility, UI render.

## Verification

`npm ci && npm run verify` checks TypeScript + unit tests + build.
Use `npm run serve` for localhost HTTP, `/health` for process readiness, and `/mcp` for MCP Streamable HTTP requests.
Use workspace-ci rather than GitHub Actions for CI.

## Release gates (not completed until evidenced)

1. local tests/TypeScript
2. workspace-ci targeted success
3. repository commit/push and HEAD reconciliation
4. deploy `/apps/plugin-inspector/mcp` via existing gateway/routing
5. shared ASDK gateway registration for inspector tools
6. USER/PRIVATE package release and fresh normal Chat E2E

Do not infer release success from local tests.
