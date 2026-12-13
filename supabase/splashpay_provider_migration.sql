-- Replace Teenti in the admin provider selection with SplashPay while keeping legacy Teenti payment records trackable.
begin;

alter table public.avt_payments
  drop constraint if exists avt_payments_gateway_check;
alter table public.avt_payments
  add constraint avt_payments_gateway_check
  check (gateway in ('dalipay', 'teenti', 'splashpay'));

alter table public.avt_payments
  add column if not exists provider_reference text;

alter table public.avt_site_settings
  drop constraint if exists avt_site_settings_payment_provider_check;
update public.avt_site_settings
  set payment_provider = 'splashpay', updated_at = now()
  where payment_provider = 'teenti';
alter table public.avt_site_settings
  add constraint avt_site_settings_payment_provider_check
  check (payment_provider in ('dalipay', 'splashpay'));

commit;
