-- Keep payment-provider selection public, but expose the support phone only through the paid-user server route.
revoke select on table public.avt_site_settings from public, anon, authenticated;
revoke select (customer_whatsapp) on table public.avt_site_settings from public, anon, authenticated;
grant select (payment_provider) on table public.avt_site_settings to anon, authenticated;
