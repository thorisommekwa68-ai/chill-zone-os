# Chill Zone Car Wash

Two independent React demos live in this npm-workspace monorepo:

- Customer booking app: `apps/customer`
- Business admin dashboard: `apps/admin`

Both use preserved local mock data. They do not connect to a backend, database, payment gateway, or one another.

## Quick start

```sh
npm install
npm run dev:all
```

Open the customer demo at `http://localhost:5173` and the admin dashboard at `http://localhost:5174`.

For individual app commands, production builds, and previews, see [the local demo guide](./docs/LOCAL-DEMO-GUIDE.md). The repository layout and downloaded AppDeploy source mapping are in [the project structure guide](./docs/PROJECT-STRUCTURE.md). Future Cloudflare Pages branch targets are in [the deployment branch guide](./docs/DEPLOYMENT-BRANCHES.md). Codex MCP settings and authentication notes are in [the MCP setup guide](./docs/MCP-SETUP.md).
