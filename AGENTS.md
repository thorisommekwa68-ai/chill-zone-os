# Chill Zone Car Wash project guidance

## Architecture

- `apps/customer` is the public customer booking and service demo.
- `apps/admin` is the internal operations dashboard demo.
- Each app is an independent React, TypeScript, and Vite workspace with its own `index.html`, `src/`, Vite config, and package manifest.
- `apps/customer/build_manifest` and `apps/admin/build_manifest` preserve the corresponding AppDeploy build manifest and SBOM.
- There is no shared code package because the current interfaces do not share implementation modules.

## Local commands

- `npm install` installs both workspace apps and the root development tools.
- `npm run dev:customer` serves the customer app at `http://localhost:5173`.
- `npm run dev:admin` serves the admin app at `http://localhost:5174`.
- `npm run dev:all` starts both apps together.
- `npm run build:customer` and `npm run build:admin` build each app independently.
- `npm run build` builds both apps.
- `npm run preview:customer` and `npm run preview:admin` preview the builds at ports 4173 and 4174.

## Demo data and changes

- Both apps currently use local mock data and React state. They require no database or backend, and their records do not synchronize across apps.
- Do not add Supabase, a database, SQL migrations, external APIs, or payment gateways unless the user explicitly requests that in a future task.
- Preserve the current mock records, UI identity, and supported demo interactions when changing either interface. Do not remove functionality just because it uses sample data.
- Keep customer-facing and admin code separate. Add a shared package only if genuinely shared code is introduced.
- The only current remote visual resource is Google Fonts imported from each app's CSS. There are no local image assets or public directories in the downloaded source.

## Git and deployment branches

- `main` is the integrated source of truth and contains both interfaces.
- `deploy/chill-zone-customer` is the customer Cloudflare Pages deployment target; build with `npm run build:customer`, output `apps/customer/dist`.
- `deploy/chill-zone-admin` is the admin Cloudflare Pages deployment target; build with `npm run build:admin`, output `apps/admin/dist`.
- Do not force-push, reset `main`, delete existing branches, or overwrite remote history. Preserve unrelated working tree changes and stage only files for the requested task.
- Merge or cherry-pick verified `main` changes into deployment branches using normal Git operations.
