# Codex MCP setup

This repository uses Codex's project-scoped TOML format at `.codex/config.toml`. Codex loads project MCP settings only for trusted repositories. The Codex CLI, desktop app, and IDE extension share the configured MCP server definitions; restart the Codex client after changing them. See the [Codex MCP documentation](https://developers.openai.com/codex/extend/mcp) for supported fields and trust behavior.

## Configured local servers

- **Context7** starts via `npx -y @upstash/context7-mcp@latest` and provides current library/framework documentation. Node and npm must be installed. The config forwards `CONTEXT7_API_KEY` from the environment if supplied; no key is stored in the repository. Context7 documents `CONTEXT7_API_KEY` as the stdio authentication variable in its [developer setup guide](https://context7.com/docs/resources/developer).
- **Playwright** starts via `npx @playwright/mcp@latest` and can drive a browser for local app checks. The Playwright MCP server requires Node.js 20 or newer; see the [upstream Playwright MCP guide](https://github.com/microsoft/playwright-mcp#readme).
- **Chrome DevTools** starts via `npx -y chrome-devtools-mcp@latest --no-usage-statistics`. It requires Node.js LTS, npm, and Google Chrome or Chrome for Testing. This Codespace has Node.js 24, npm, and Google Chrome Stable 158.0.8127.107 installed; a headless `about:blank` launch succeeded. The usage-statistics flag disables the MCP server's optional telemetry. Chrome DevTools and Playwright provide overlapping browser control through separate browser sessions.
- **Supabase** uses Supabase's hosted MCP endpoint in read-only mode and requests only `organizations:read`, `projects:read`, and `database:read` OAuth scopes. It has no `project_ref` and no credentials in this repo. Supabase authentication and selecting a project are still required before project data is available. Do not use its database tools for this demo unless the user separately asks to connect to or inspect a specific project. If the consent page requests write scopes, cancel rather than approve.

The current environment has Node.js 24. These definitions are project-local and do not change `~/.codex/config.toml`. On first use, `npx` may download local server packages into the npm cache; the Supabase endpoint may request OAuth authentication. Restart Codex and inspect `/mcp` in the Codex UI/TUI to confirm the servers initialize. A prompt can request a server, but the server must be running and its tools exposed in that Codex session.

## Optional GitHub server

The GitHub server definition is commented out in `.codex/config.toml`, so it is not enabled until authentication is available. If needed, uncomment it and provide `GITHUB_PAT_TOKEN` to the Codex process through a local environment variable or secret manager. Do not create a token for this project, paste one into chat, add one to TOML, or commit one to Git. GitHub documents the remote endpoint and Codex environment-variable setting in its [Codex installation guide](https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-codex.md).

The application itself remains mock-data-only and has no Supabase SDK, database connection, or payment integration. No database mutations, SQL, or migrations were run while configuring this MCP server.

## VS Code MCP setup

The workspace root [`.mcp.json`](../.mcp.json) configures the hosted Supabase and GitHub MCP servers plus the local Playwright MCP server for VS Code. Supabase is intentionally limited to read-only mode and is not pinned to a project; authenticate and choose a project in VS Code when prompted. GitHub uses its hosted OAuth endpoint, so do not add a PAT to this file.

Open the workspace in VS Code 1.101 or newer, trust the workspace, then use **MCP: List Servers** from the Command Palette to start each server. Choose **Authenticate** for Supabase and GitHub when prompted. Playwright starts locally through `npx` and requires Node.js 20 or newer. If the servers do not appear after editing, reload the VS Code window and list servers again.
