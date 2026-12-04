# Chill Zone landing page

The landing page is a Vite app that can be built independently from the customer and admin demos.

## Run and build

From the repository root:

```sh
npm install
npm run dev:landing
npm run build:landing
npm run preview:landing
```

The dev server uses `http://localhost:5175/landing-page.html`. The production build is written to `apps/landing/dist` and serves the page from `index.html`.

## Connect Supabase

1. Create a Supabase project and copy its Project URL and **publishable** key.
2. Copy `.env.example` to `.env.local` in `apps/landing` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Apply `supabase/migrations/20261204000000_landing_content.sql` to the project in the SQL editor, or deploy it with the Supabase CLI:

   ```sh
   npx supabase login
   npx supabase link
   npx supabase db push --remote
   ```
4. Upload approved, public-ready images to the `chill-zone-landing-media` Storage bucket.
5. Add rows to `landing_media`, `landing_foods`, and `landing_events` using the table editor. Keep new content unpublished until it is ready for the public page.

The publishable key is intended for browser use. Never place a Supabase secret or `service_role` key in a `VITE_` variable or any browser bundle. The migration exposes only published content to anonymous visitors; it grants no anonymous write access. The public Storage bucket serves image files by URL but does not allow browser uploads.

### Content fields

- `landing_foods`: set `name`, `category`, and `description`; `price` is in major currency units (for example `45.00`) with an ISO currency code such as `ZAR`. Use `is_available` for sold-out items, `is_published` to show/hide them, and `display_order` to control their order. `action_label` and an HTTPS `action_url` are optional and must be set together.
- `landing_events`: set `title`, `starts_at` with a timezone (for example `2026-12-20T15:00:00+02:00`), and a description. `ends_at`, `location`, image fields, and the optional paired action are available. Upcoming/past filters are based on `starts_at`.
- `landing_media`: add one published row per placement using the `media_key` list below, with an `image_path` and descriptive `alt_text`. `object_position` accepts CSS object-position values such as `center` or `50% 35%`.

All three tables default to unpublished. Upload each file first, then enter its bucket-relative path in the row, check the preview, and publish it when ready.

### Image paths

Store paths relative to the bucket root, for example `site/hero.webp` or `menu/iced-coffee.jpg`. Do not paste a full Supabase URL into an `image_path` field. The page builds the public URL from the bucket and path.

`landing_media.media_key` values used by the page:

| Key | Placement |
| --- | --- |
| `hero` | Main landing hero |
| `about` | About section |
| `service-express-exterior` | Express Exterior service |
| `service-standard-wash` | Standard Wash service |
| `service-full-valet` | Full Valet service |
| `service-premium-detail` | Premium Detail service |
| `experience-main` | Main experience photo |
| `experience-detail` | Detail experience photo |

Food and event rows use their own `image_path` and `image_alt` fields. `action_url` is optional; when set to an HTTPS URL, the page shows the row's `action_label` as a link.

## Deploy

Set the three `VITE_SUPABASE_*` variables in the static host's build environment, then run `npm run build:landing`. Deploy `apps/landing/dist` as the site root. The customer and admin apps keep their separate build and deployment targets.
