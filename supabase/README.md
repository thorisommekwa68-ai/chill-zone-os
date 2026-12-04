# Supabase authentication and booking setup

The customer app uses Supabase Auth and stores submitted wash bookings in Supabase. The admin app checks roles from the protected `profiles` table. Queue, payment, customer-directory, and report screens that are not backed by the booking table remain demo data.

## Configure the apps

The Supabase MCP login and the app's Supabase credentials are separate: MCP OAuth lets your editor connect to Supabase, but does not configure the Vite apps.

In Supabase **Project Settings → API**, copy the Project URL and the **publishable** key (`sb_publishable_...`). The legacy `anon` key is also accepted by customer and admin. These browser keys are public; access must be protected by the migrations' row-level security (RLS) policies.

Create local environment files from the examples:

```sh
cp apps/customer/.env.example apps/customer/.env.local
cp apps/admin/.env.example apps/admin/.env.local
cp apps/landing/.env.example apps/landing/.env.local
```

Edit each `.env.local` and set:

| File | Required variables |
| --- | --- |
| `apps/customer/.env.local` | `VITE_SUPABASE_URL`, and one of `VITE_SUPABASE_PUBLISHABLE_KEY` or `VITE_SUPABASE_ANON_KEY` |
| `apps/admin/.env.local` | `VITE_SUPABASE_URL`, and one of `VITE_SUPABASE_PUBLISHABLE_KEY` or `VITE_SUPABASE_ANON_KEY` |
| `apps/landing/.env.local` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`; keep `VITE_SUPABASE_STORAGE_BUCKET=chill-zone-landing-media` |

Use the same project URL/key in each app if they share the same Supabase project. `.env.local` files are ignored by Git. Never put a service-role or secret key in a `VITE_` variable, source file, or committed file. After saving, restart the Vite processes (`npm run dev:customer`, `npm run dev:admin`, or `npm run dev:landing`) so the new values are loaded.

For production, add the same app-specific variables in the Cloudflare Pages project's **Settings → Environment variables** for each deployment target, then trigger a new build. Customer and admin are separate Pages projects and each needs its own variables.

## Apply the schema and deploy account deletion

Install the Supabase CLI if needed, then from the repository root authenticate, link the project, and apply the migrations:

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Find `YOUR_PROJECT_REF` in the Supabase project URL (`https://YOUR_PROJECT_REF.supabase.co`) or **Project Settings → General**. `db push` creates the Auth profile role rules, service catalogue, booking table, and row-level security policies. It does not configure the app's Vite environment variables; do both steps.

The core-admin email is promoted only after Supabase confirms ownership of that email address. The follow-up seed in [`seed.sql`](./seed.sql) also promotes the core admin when the account exists; only run it for an account whose email is confirmed. It safely skips when the account has not been created yet.

### Role and database rules

- New Auth users receive the `customer` role. Customers cannot set or change their role.
- `neweratechnologyaxis@gmail.com` receives the protected `super_admin` role after its email is confirmed. It can read and manage service, booking, and landing-content records, read customer profiles, and is the only role allowed to assign `admin` roles through `public.assign_chill_zone_role(target_user_id, requested_role)`.
- Admins can manage service and landing content, review all bookings and update booking status.
- Customers can read available wash services and their own bookings, and submit bookings for their own account. They cannot update or delete submitted bookings or edit profiles, roles, prices, statuses, or other customers' records.
- Booking prices and status are set by a database trigger. The customer app submits the selected service and booking details; the database calculates the amount from `wash_services`.

## Deploy account deletion

The customer Settings page asks for the account password again, then calls the authenticated [`delete-account` Edge Function](./functions/delete-account/index.ts). Deploy it after linking the project:

```sh
npx supabase functions deploy delete-account
```

The function needs server-side admin credentials. Supabase Edge Functions provide `SUPABASE_URL` and `SUPABASE_ANON_KEY`; configure `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`) only as an Edge Function secret if your project does not already provide one. Set it in Supabase **Edge Functions → Secrets**. Never put this privileged key in either app's `.env.local`, Cloudflare Pages variables, or any `VITE_` variable. The function verifies the caller's JWT, requires a password sign-in within the last five minutes, and deletes only the signed-in customer's Auth user.

The Auth user references the profile with `ON DELETE CASCADE`, and each booking references that profile with `ON DELETE CASCADE`. Deleting the Auth user therefore removes the profile and all bookings linked to it. Any future customer-owned table must reference `public.profiles(id) ON DELETE CASCADE` to join this deletion chain.

## Configure Auth redirects

In **Authentication → URL Configuration**, allow the customer and admin origins. For local development, add `http://localhost:5173` and `http://localhost:5174`, then add both production app origins. Password reset and confirmation links return to the app that sent the email.

Enable email confirmation in Supabase **Authentication → Sign In / Providers → Email** before allowing public signups. Supabase treats email addresses as confirmed immediately when this setting is disabled, which would otherwise let someone registering the core-admin email receive the protected role without proving ownership. Customers must confirm their address before signing in and submitting a booking.

The public landing site has separate content/media settings in [`apps/landing/.env.example`](../apps/landing/.env.example). Its published content remains publicly readable; customer accounts cannot edit it.
