begin;

create table public.landing_foods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text not null default '',
  price numeric(10, 2) check (price is null or price >= 0),
  currency text not null default 'ZAR' check (currency ~ '^[A-Z]{3}$'),
  image_path text,
  image_alt text not null default '',
  action_label text,
  action_url text,
  is_available boolean not null default true,
  is_published boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((action_label is null) = (action_url is null)),
  check (action_url is null or action_url ~* '^https://')
);

create table public.landing_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  image_path text,
  image_alt text not null default '',
  action_label text,
  action_url text,
  is_published boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at),
  check ((action_label is null) = (action_url is null)),
  check (action_url is null or action_url ~* '^https://')
);

create table public.landing_media (
  media_key text primary key,
  image_path text not null,
  alt_text text not null,
  object_position text not null default 'center',
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

create index landing_foods_public_order_idx
  on public.landing_foods (display_order, name)
  where is_published;

create index landing_events_public_date_idx
  on public.landing_events (starts_at, display_order)
  where is_published;

alter table public.landing_foods enable row level security;
alter table public.landing_events enable row level security;
alter table public.landing_media enable row level security;

grant usage on schema public to anon, authenticated;

revoke all on table public.landing_foods from anon, authenticated;
revoke all on table public.landing_events from anon, authenticated;
revoke all on table public.landing_media from anon, authenticated;

grant select on table public.landing_foods to anon, authenticated;
grant select on table public.landing_events to anon, authenticated;
grant select on table public.landing_media to anon, authenticated;

create policy "Public can read published food"
  on public.landing_foods
  for select
  to anon, authenticated
  using (is_published);

create policy "Public can read published events"
  on public.landing_events
  for select
  to anon, authenticated
  using (is_published);

create policy "Public can read published landing media"
  on public.landing_media
  for select
  to anon, authenticated
  using (is_published);

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'chill-zone-landing-media',
  'chill-zone-landing-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

commit;
