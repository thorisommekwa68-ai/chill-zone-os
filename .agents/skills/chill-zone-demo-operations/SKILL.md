---
name: chill-zone-demo-operations
description: Start, debug, verify, and build the Chill Zone customer and admin demo apps while preserving their mock data and separate deployment targets.
---

# Chill Zone demo operations

Use this skill when working on local development, troubleshooting, verification, or builds for the Chill Zone Car Wash interfaces.

## Applications

- Customer app: `apps/customer`, Vite dev URL `http://localhost:5173`, preview port `4173`.
- Admin app: `apps/admin`, Vite dev URL `http://localhost:5174`, preview port `4174`.
- Each app has its own React entry point, styles, package manifest, and Vite config. There is no shared package or client-side router; navigation is handled inside the app.

## Commands

- Install: `npm install`
- Start customer: `npm run dev:customer`
- Start admin: `npm run dev:admin`
- Start both: `npm run dev:all`
- Build customer or admin: `npm run build:customer` or `npm run build:admin`
- Build both: `npm run build`
- Preview a built app: `npm run preview:customer` or `npm run preview:admin`
- Type-check customer or admin: `npx tsc --noEmit -p apps/customer/tsconfig.json` or `npx tsc --noEmit -p apps/admin/tsconfig.json`

Use the app-specific scripts to isolate startup or build errors. The `dev:all` command labels output by app and stops both servers if one exits.

## Demo-data rules

- The interfaces use in-memory local mock data. Keep existing sample customers, services, bookings, payments, statuses, metrics, and workflows intact.
- Do not add Supabase, a database, SQL, external APIs, or payment services unless the user explicitly asks in a future task.
- Preserve the existing design and application behavior. Keep customer and admin code separate unless genuinely shared code is introduced.
- React-state edits reset on page reload unless the specific interaction already uses local persistence; do not claim the two apps synchronize.

## Verification and debugging

- Check the selected app's `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `vite.config.ts`, and `package.json` first.
- Confirm both ports are available and run `npm run dev:all` when checking them together.
- Run `npm run build:customer`, `npm run build:admin`, and TypeScript checks when changing app code. Exercise the relevant customer booking or admin walk-in, queue, and daily-report flows in a browser.
- AppDeploy `tests/tests.json` files describe demo scenarios; they are not connected to a test runner. For a browser smoke check, submit a customer demo booking, add an admin walk-in, update its job status, update a cash payment, and confirm the daily report separates walk-in from digital arrivals.
- Keep deployment targets separate: `deploy/chill-zone-customer` builds `apps/customer/dist`; `deploy/chill-zone-admin` builds `apps/admin/dist`. Do not force-push or rewrite `main`.
