-- AI Video Training: only create avt_profiles for signups made from this app.
-- Run this whole file in Supabase SQL Editor. It replaces only the trigger function;
-- it does not delete any existing rows.

create or replace function public.avt_handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  -- This Supabase project is shared with other sites. Only signups made from this app get a profile here.
  if new.raw_user_meta_data->>'app' is distinct from 'avt' then
    return new;
  end if;

  insert into public.avt_profiles(id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.raw_user_meta_data->>'phone')
  on conflict (id) do update set full_name = excluded.full_name, phone = excluded.phone;
  return new;
end;
$$;

-- Legacy check (read-only, review before changing anything): profiles created before this migration
-- whose auth account was not created from this app.
-- select p.id, u.email, p.created_at
-- from public.avt_profiles p
-- join auth.users u on u.id = p.id
-- where u.raw_user_meta_data->>'app' is distinct from 'avt';
