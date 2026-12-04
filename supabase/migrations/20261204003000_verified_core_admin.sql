begin;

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
  )
  on conflict (id) do update
    set role = case
          when lower(coalesce(new.email, '')) = 'neweratechnologyaxis@gmail.com'
            and new.email_confirmed_at is not null
            then 'super_admin'
          when lower(coalesce(new.email, '')) = 'neweratechnologyaxis@gmail.com'
            and new.email_confirmed_at is null
            then 'customer'
          else public.profiles.role
        end,
        updated_at = now();
  return new;
end;
$$;

update public.profiles p
  set role = 'customer',
      updated_at = now()
  from auth.users u
  where u.id = p.id
    and lower(coalesce(u.email, '')) = 'neweratechnologyaxis@gmail.com'
    and u.email_confirmed_at is null
    and p.role = 'super_admin';

drop trigger if exists chill_zone_sync_core_admin_verification on auth.users;
create trigger chill_zone_sync_core_admin_verification
  after update of email, email_confirmed_at on auth.users
  for each row execute function public.chill_zone_create_profile_for_auth_user();

commit;
