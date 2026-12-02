-- Base table-level privileges for the `authenticated` role.
--
-- Row Level Security policies only ever narrow access that the underlying
-- SQL grant already allows; with "Grant API access to new tables
-- automatically" turned off when this project was created, PostgREST
-- requests were rejected before RLS even ran ("permission denied for
-- table ..."). This grants the baseline access and leaves RLS (defined in
-- 0001_init.sql) as the real per-organization authorization layer.
grant usage on schema public to authenticated, anon;

grant select, insert, update, delete on
  public.profiles,
  public.organizations,
  public.organization_members,
  public.clients,
  public.invoices,
  public.invoice_items,
  public.payments,
  public.payment_adjustments,
  public.reminders,
  public.recurring_invoices,
  public.notifications,
  public.subscriptions,
  public.subscription_transactions,
  public.audit_logs
to authenticated;

-- So a future migration's new table isn't silently locked out the same way.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
