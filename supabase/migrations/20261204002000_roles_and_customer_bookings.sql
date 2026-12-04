begin;

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('customer', 'admin', 'super_admin'));

create or replace function public.is_chill_zone_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role in ('admin', 'super_admin')
  );
$$;

create or replace function public.is_chill_zone_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'super_admin'
  );
$$;

revoke all on function public.is_chill_zone_admin() from public, anon;
revoke all on function public.is_chill_zone_super_admin() from public, anon;
grant execute on function public.is_chill_zone_admin() to authenticated;
grant execute on function public.is_chill_zone_super_admin() to authenticated;

drop policy if exists "Users can update their own name" on public.profiles;
revoke update on table public.profiles from anon, authenticated;
revoke update (full_name) on table public.profiles from authenticated;

create or replace function public.assign_chill_zone_role(
  target_user_id uuid,
  requested_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_chill_zone_super_admin() then
    raise exception 'Only the core administrator can assign account roles.';
  end if;

  if requested_role is null or requested_role not in ('customer', 'admin') then
    raise exception 'The requested role is not assignable.';
  end if;

  if target_user_id = (select auth.uid()) then
    raise exception 'The core administrator role cannot be changed from this function.';
  end if;

  update public.profiles
    set role = requested_role,
        updated_at = now()
    where id = target_user_id
      and role <> 'super_admin';

  if not found then
    raise exception 'The profile was not found or is protected as a core administrator.';
  end if;
end;
$$;

revoke all on function public.assign_chill_zone_role(uuid, text) from public, anon;
grant execute on function public.assign_chill_zone_role(uuid, text) to authenticated;

create policy "Admins can read all profiles"
  on public.profiles
  for select
  to authenticated
  using ((select public.is_chill_zone_admin()));

create or replace function public.chill_zone_create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case
      when lower(coalesce(new.email, '')) = 'neweratechnologyaxis@gmail.com'
        and new.email_confirmed_at is not null
        then 'super_admin'
      else 'customer'
    end
  );
  return new;
end;
$$;

insert into public.profiles as existing_profile (id, full_name, role)
  select
    u.id,
    coalesce(u.raw_user_meta_data ->> 'full_name', ''),
    case
      when lower(coalesce(u.email, '')) = 'neweratechnologyaxis@gmail.com'
        and u.email_confirmed_at is not null
        then 'super_admin'
      else 'customer'
    end
  from auth.users u
  on conflict (id) do update
    set full_name = case
          when existing_profile.full_name = '' then excluded.full_name
          else existing_profile.full_name
        end,
        role = case
          when excluded.role = 'super_admin' then 'super_admin'
          else existing_profile.role
        end,
        updated_at = now();

create table public.wash_services (
  slug text primary key check (slug in ('express', 'standard', 'full', 'premium')),
  name text not null,
  description text not null default '',
  duration_label text not null,
  price numeric(10, 2) not null check (price >= 0),
  currency text not null default 'ZAR' check (currency ~ '^[A-Z]{3}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.wash_services (slug, name, description, duration_label, price, currency)
values
  ('express', 'Express Exterior', 'A quick refresh for the outside of your vehicle.', '20–25 min', 60, 'ZAR'),
  ('standard', 'Standard Wash', 'Exterior wash, wheels and a clean finish.', '30–35 min', 90, 'ZAR'),
  ('full', 'Full Valet', 'A thorough interior and exterior clean.', '45–60 min', 180, 'ZAR'),
  ('premium', 'Premium Detail', 'Extra attention for a showroom-ready finish.', '60–90 min', 280, 'ZAR')
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      duration_label = excluded.duration_label,
      price = excluded.price,
      currency = excluded.currency,
      is_active = true,
      updated_at = now();

alter table public.wash_services enable row level security;
revoke all on table public.wash_services from anon, authenticated;
grant select, insert, update, delete on table public.wash_services to authenticated;

create policy "Signed-in customers can read available wash services"
  on public.wash_services
  for select
  to authenticated
  using (is_active or (select public.is_chill_zone_admin()));

create policy "Admins can add wash services"
  on public.wash_services
  for insert
  to authenticated
  with check ((select public.is_chill_zone_admin()));

create policy "Admins can update wash services"
  on public.wash_services
  for update
  to authenticated
  using ((select public.is_chill_zone_admin()))
  with check ((select public.is_chill_zone_admin()));

create policy "Admins can delete wash services"
  on public.wash_services
  for delete
  to authenticated
  using ((select public.is_chill_zone_admin()));

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid default auth.uid()
    references public.profiles (id) on delete cascade,
  service_slug text not null
    references public.wash_services (slug) on update cascade on delete restrict,
  vehicle_name text not null check (length(trim(vehicle_name)) between 1 and 120),
  registration_number text not null check (length(trim(registration_number)) between 1 and 24),
  preferred_date date not null,
  preferred_time time not null check (preferred_time >= time '09:00' and preferred_time <= time '15:00'),
  refreshment_selected boolean not null default false,
  wash_price numeric(10, 2) not null default 0 check (wash_price >= 0),
  refreshment_price numeric(10, 2) not null default 0 check (refreshment_price >= 0),
  total_amount numeric(10, 2) not null default 0 check (total_amount >= 0),
  currency text not null default 'ZAR' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'received'
    check (status in ('received', 'confirmed', 'waiting', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index bookings_customer_created_idx
  on public.bookings (customer_id, created_at desc)
  where customer_id is not null;

create index bookings_preferred_date_idx
  on public.bookings (preferred_date, preferred_time);

create or replace function public.set_chill_zone_booking_values()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_service public.wash_services%rowtype;
begin
  if auth.uid() is null then
    raise exception 'A signed-in account is required to submit a booking.';
  end if;

  if not public.is_chill_zone_admin() and new.customer_id is distinct from (select auth.uid()) then
    raise exception 'Customers can only submit bookings for their own account.';
  end if;

  if new.customer_id is null and not public.is_chill_zone_admin() then
    new.customer_id := (select auth.uid());
  end if;

  if tg_op = 'INSERT' then
    if new.preferred_date < current_date then
      raise exception 'The preferred booking date cannot be in the past.';
    end if;

    select *
      into selected_service
      from public.wash_services s
      where s.slug = new.service_slug
        and s.is_active;

    if not found then
      raise exception 'The selected wash service is not available.';
    end if;

    new.vehicle_name := trim(new.vehicle_name);
    new.registration_number := upper(trim(new.registration_number));
    new.wash_price := selected_service.price;
    new.refreshment_price := case when new.refreshment_selected then 35 else 0 end;
    new.total_amount := new.wash_price + new.refreshment_price;
    new.currency := selected_service.currency;

    if not public.is_chill_zone_admin() then
      new.status := 'received';
    end if;
  elsif not public.is_chill_zone_admin() then
    raise exception 'Customers cannot edit a submitted booking.';
  end if;

  return new;
end;
$$;

revoke all on function public.set_chill_zone_booking_values() from public, anon, authenticated;

create trigger set_chill_zone_booking_values_before_write
  before insert or update on public.bookings
  for each row execute function public.set_chill_zone_booking_values();

alter table public.bookings enable row level security;
revoke all on table public.bookings from anon, authenticated;
grant select, delete on table public.bookings to authenticated;
grant insert (
  service_slug,
  vehicle_name,
  registration_number,
  preferred_date,
  preferred_time,
  refreshment_selected
) on table public.bookings to authenticated;
grant update (status) on table public.bookings to authenticated;

create policy "Customers can read their own bookings"
  on public.bookings
  for select
  to authenticated
  using (customer_id = (select auth.uid()));

create policy "Admins can read all bookings"
  on public.bookings
  for select
  to authenticated
  using ((select public.is_chill_zone_admin()));

create policy "Customers can submit their own bookings"
  on public.bookings
  for insert
  to authenticated
  with check (
    customer_id = (select auth.uid())
    and not (select public.is_chill_zone_admin())
  );

create policy "Admins can submit bookings"
  on public.bookings
  for insert
  to authenticated
  with check ((select public.is_chill_zone_admin()));

create policy "Admins can update booking status"
  on public.bookings
  for update
  to authenticated
  using ((select public.is_chill_zone_admin()))
  with check ((select public.is_chill_zone_admin()));

create policy "Admins can delete bookings"
  on public.bookings
  for delete
  to authenticated
  using ((select public.is_chill_zone_admin()));

alter table public.landing_foods enable row level security;
alter table public.landing_events enable row level security;
alter table public.landing_media enable row level security;

grant insert, update, delete on table public.landing_foods to authenticated;
grant insert, update, delete on table public.landing_events to authenticated;
grant insert, update, delete on table public.landing_media to authenticated;

create policy "Admins manage landing foods"
  on public.landing_foods
  for all
  to authenticated
  using ((select public.is_chill_zone_admin()))
  with check ((select public.is_chill_zone_admin()));

create policy "Admins manage landing events"
  on public.landing_events
  for all
  to authenticated
  using ((select public.is_chill_zone_admin()))
  with check ((select public.is_chill_zone_admin()));

create policy "Admins manage landing media records"
  on public.landing_media
  for all
  to authenticated
  using ((select public.is_chill_zone_admin()))
  with check ((select public.is_chill_zone_admin()));

create policy "Admins upload landing media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'chill-zone-landing-media'
    and (select public.is_chill_zone_admin())
  );

create policy "Admins update landing media files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'chill-zone-landing-media'
    and (select public.is_chill_zone_admin())
  )
  with check (
    bucket_id = 'chill-zone-landing-media'
    and (select public.is_chill_zone_admin())
  );

create policy "Admins delete landing media files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'chill-zone-landing-media'
    and (select public.is_chill_zone_admin())
  );

commit;
