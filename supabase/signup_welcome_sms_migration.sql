-- One-time welcome SMS log for AI Video Training.
-- Uses the project's avt_ prefix to avoid collisions with other sites sharing this Supabase database.
create table if not exists public.avt_signup_sms_log (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text not null,
  status text not null check (status in ('sending', 'sent')),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.avt_signup_sms_log enable row level security;

-- No client policies are created: only the server service-role client can access this table.
