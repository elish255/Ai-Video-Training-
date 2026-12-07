-- AI Video Training admin messaging migration. Safe/additive and isolated to avt_ objects.
-- Existing signup does not request a phone number. SMS uses profile.phone first, then the latest payment phone.
-- Run this file in the Supabase SQL Editor for the AI Video Training project.

create index if not exists avt_payments_user_created_idx on public.avt_payments(user_id, created_at desc);
create index if not exists avt_payments_success_user_idx on public.avt_payments(user_id, created_at desc) where status = 'success';
create index if not exists avt_profiles_created_idx on public.avt_profiles(created_at desc);

-- Admin APIs use SUPABASE_SERVICE_ROLE_KEY on the server and verify avt_profiles.role='admin' first.
-- Students retain access only to their own notifications through existing RLS policies.
-- No Moxera tables, policies, functions, or data are modified.
