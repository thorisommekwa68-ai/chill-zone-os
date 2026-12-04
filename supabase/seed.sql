-- The verified-email role migration promotes this account after email
-- confirmation. This seed can also promote an already-confirmed account.

do $$
declare
  core_admin_id uuid;
begin
  select id
    into core_admin_id
    from auth.users
    where lower(email) = 'neweratechnologyaxis@gmail.com'
      and email_confirmed_at is not null;

  if core_admin_id is null then
    raise notice 'No confirmed core admin account found; its verified email will receive super_admin after confirmation.';
  else
    update public.profiles
      set role = 'super_admin',
          updated_at = now()
      where id = core_admin_id;
  end if;
end;
$$;
