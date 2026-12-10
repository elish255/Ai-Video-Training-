-- Adds a switchable payment provider (DaliPay or Teenti). Run once in the Supabase SQL Editor.

alter table public.avt_site_settings
  add column if not exists payment_provider text not null default 'dalipay'
  check (payment_provider in ('dalipay','teenti'));

-- Each payment remembers the gateway that created it, so status checks stay with that gateway.
alter table public.avt_payments
  add column if not exists gateway text not null default 'dalipay'
  check (gateway in ('dalipay','teenti'));
