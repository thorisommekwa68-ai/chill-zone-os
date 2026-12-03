# Project structure

## Original AppDeploy layout

The repository contained two application source folders and two matching AppDeploy build-manifest folders (four AppDeploy folders total):

| Original folder | Interface | Contents |
| --- | --- | --- |
| `source/` | Customer | Vite/React source, `index.html`, package manifest, Vite/Tailwind/PostCSS/TypeScript config, and demo scenario JSON |
| `build_manifest/` | Customer | AppDeploy build manifest and CycloneDX SBOM |
| `ADMIN-APP/source/` | Admin | Vite/React source, `index.html`, package manifest, Vite/Tailwind/PostCSS/TypeScript config, and demo scenario JSON |
| `ADMIN-APP/build_manifest/` | Admin | AppDeploy build manifest and CycloneDX SBOM |

There were no `package-lock.json`, npm/yarn/pnpm/bun lockfiles, public directories, image files, or shared source modules. The downloaded build manifests record Bun builds and generated locks, but those lockfiles were not included in the repository. The source manifests are npm-compatible, so the reorganized project uses npm workspaces and creates a root `package-lock.json` on install.

The customer AppDeploy manifest's dependency projection also lists `axios`, but neither app's checked-in `package.json` declares it and neither source tree imports it. It was not added because there is no API client in the current demos.

## Current layout

```text
apps/
  customer/
    index.html
    src/
    tests/tests.json
    package.json
    vite.config.ts
    build_manifest/
  admin/
    index.html
    src/
    tests/tests.json
    package.json
    vite.config.ts
    build_manifest/
docs/
  PROJECT-STRUCTURE.md
  LOCAL-DEMO-GUIDE.md
  DEPLOYMENT-BRANCHES.md
  MCP-SETUP.md
.codex/config.toml
.agents/skills/chill-zone-demo-operations/SKILL.md
AGENTS.md
package.json
package-lock.json
```

The customer entry document is `apps/customer/index.html` (title “Chill Zone | My Wash”). The admin entry document is `apps/admin/index.html` (title “Chill Zone | Admin Operations”). Each loads its own `src/main.tsx`, which mounts its React `App` component and stylesheet.

## Framework and dependencies

Both interfaces use React 19, TypeScript, Vite 8, Tailwind CSS 3, PostCSS, and Lucide React icons. Each has its own `package.json` and configuration, now managed as an npm workspace. There is no React Router dependency. Customer tabs and admin dashboard pages are switched by React state, so the apps currently use their root URL rather than addressable page routes.

## Data, assets, and AppDeploy assumptions

- Demo records are hardcoded in the app components and held in local React state. There are no API calls, database connections, or uses of `localStorage` or `sessionStorage`.
- The customer app contains sample wash packages and a demo booking flow. The admin app contains sample customers/bookings and local walk-in, queue, payment, and report interactions.
- The AppDeploy `tests/tests.json` files describe scenarios; no test runner or test command was included.
- No image or font files were downloaded. Each stylesheet imports its existing Google Fonts from Google Fonts over the network.
- Vite configs retain the optional `APPDEPLOY_VITE_OUT_DIR` and `APPDEPLOY_VITE_SOURCEMAP` build variables. Neither is required for local development; defaults write to that app's `dist/` directory.
- AppDeploy-generated manifests/SBOMs are retained under each app. Their generated deployment files are not part of the editable source tree.

## Shared code

No shared library was introduced: the downloaded apps do not currently import common implementation files. The root package only coordinates independent app commands and the concurrent dev-server process.
