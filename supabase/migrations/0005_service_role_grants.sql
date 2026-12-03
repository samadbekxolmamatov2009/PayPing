-- Same root cause as 0002_grants.sql, but for `service_role`: this project
-- was created with automatic API-access grants off, which turned out to
-- have skipped service_role's baseline table privileges too, not just
-- authenticated's. service_role bypasses Row Level Security (it has the
-- BYPASSRLS attribute), but RLS bypass is a separate thing from the base
-- SQL-level GRANT system — Postgres still checks that before RLS ever
-- comes into it, and without it every service_role query (e.g. from the
-- Edge Functions) fails with "permission denied for table ...".
grant usage on schema public to service_role;

grant all on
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
to service_role;

grant select on public.invoices_needing_reminder to service_role;

alter default privileges in schema public
  grant all on tables to service_role;
