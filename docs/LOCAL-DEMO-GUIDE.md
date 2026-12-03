# Local demo guide

## Requirements

- Node.js 20 or newer (the current project environment uses Node 24).
- npm, included with Node.js.

## Install

From the repository root, run:

```sh
npm install
```

The root npm workspace installs the customer app, admin app, and `concurrently` development tool. Both app manifests remain independent.

## Start locally

Start one interface:

```sh
npm run dev:customer
npm run dev:admin
```

The customer demo is at `http://localhost:5173`; the admin demo is at `http://localhost:5174`.

Start both together in one terminal:

```sh
npm run dev:all
```

The command labels each server's output and stops both when either server exits. `strictPort` is enabled, so startup fails clearly if a configured port is occupied rather than silently changing the URL.

## Build and preview

Build either app independently or both apps:

```sh
npm run build:customer
npm run build:admin
npm run build
```

The output directories are `apps/customer/dist` and `apps/admin/dist`. After building, preview each app in a separate terminal:

```sh
npm run preview:customer
npm run preview:admin
```

The previews use `http://localhost:4173` and `http://localhost:4174` respectively. Each preview command serves its app's existing build output.

## Demo behavior

Both interfaces open with sample data. The customer app can navigate service options, enter demo vehicle/booking details, and show the resulting in-session tracking state. The admin app can view sample customers and bookings, create local walk-ins, update local queue/payment state, and view daily arrival/report information.

All mutations stay in each app's client state. They do not synchronize between the customer and admin apps and reset after a reload. No database, backend, payment gateway, or API is required. The external Google Fonts imports still need network access to fetch those fonts; the apps otherwise bundle their UI code locally.

The JSON files in each app's `tests/` folder are descriptive AppDeploy scenarios rather than executable tests.
