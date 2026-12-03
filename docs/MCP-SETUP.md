# Codex MCP setup

This repository uses Codex's project-scoped TOML format at `.codex/config.toml`. Codex loads project MCP settings only for trusted repositories. The Codex CLI, desktop app, and IDE extension share the configured MCP server definitions; restart the Codex client after changing them. See the [Codex MCP documentation](https://developers.openai.com/codex/extend/mcp) for supported fields and trust behavior.

## Configured local servers

- **Context7** starts via `npx -y @upstash/context7-mcp@latest` and provides current library/framework documentation. Node and npm must be installed. The config forwards `CONTEXT7_API_KEY` from the environment if supplied; no key is stored in the repository. Context7 documents `CONTEXT7_API_KEY` as the stdio authentication variable in its [developer setup guide](https://context7.com/docs/resources/developer).
- **Playwright** starts via `npx @playwright/mcp@latest` and can drive a browser for local app checks. The Playwright MCP server requires Node.js 20 or newer; see the [upstream Playwright MCP guide](https://github.com/microsoft/playwright-mcp#readme).

The current environment has Node.js 24. Both definitions are project-local and do not change `~/.codex/config.toml`. On first use, `npx` may download the server package into the local npm cache. Restart Codex and inspect `/mcp` in the Codex UI/TUI to confirm the servers initialize. A prompt can request a server, but the server must be running and its tools exposed in that Codex session.

## Optional GitHub server

The GitHub server definition is commented out in `.codex/config.toml`, so it is not enabled until authentication is available. If needed, uncomment it and provide `GITHUB_PAT_TOKEN` to the Codex process through a local environment variable or secret manager. Do not create a token for this project, paste one into chat, add one to TOML, or commit one to Git. GitHub documents the remote endpoint and Codex environment-variable setting in its [Codex installation guide](https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-codex.md).

No database, Supabase, payment, or unrelated MCP servers are configured.
