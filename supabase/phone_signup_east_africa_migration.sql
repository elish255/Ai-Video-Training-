-- Run once in Supabase SQL Editor before deploying phone-only registration.
alter table public.avt_profiles add column if not exists country text not null default 'Tanzania';

create or replace function public.avt_handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.avt_profiles(id, full_name, phone, country)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), nullif(new.raw_user_meta_data->>'phone',''), coalesce(new.raw_user_meta_data->>'country','Tanzania'))
  on conflict (id) do update set full_name = excluded.full_name, phone = excluded.phone, country = excluded.country;
  return new;
end;
$$;

-- Existing email-based accounts are not automatically converted to phone authentication.
-- Migrate existing users' auth phone identities before switching their login to phone/password.
