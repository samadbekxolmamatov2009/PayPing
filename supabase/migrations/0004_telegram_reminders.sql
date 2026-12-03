-- Telegram linking + automated daily due/overdue reminder support.
--
-- Each organization gets a short-lived link code shown in Settings; the
-- owner opens a t.me deep link with that code, the Telegram webhook Edge
-- Function reads the code from the bot's /start payload and stores the
-- resulting chat_id here. The daily reminder Edge Function then messages
-- that chat_id directly — no polling, no open browser required.
alter table public.organizations
  add column if not exists telegram_chat_id bigint,
  add column if not exists telegram_link_code text unique default encode(gen_random_bytes(6), 'hex');

-- Backfill link codes for organizations created before this migration.
update public.organizations set telegram_link_code = encode(gen_random_bytes(6), 'hex')
where telegram_link_code is null;

-- Every automatically-sent reminder is logged the same way a manually sent
-- one already is, so "Eslatmalar tarixi" shows both without special-casing.
-- (channel/status/message columns already allow this; nothing to add.)

-- Lets the Edge Functions, which run with the service role key and so
-- already bypass RLS, look up "which invoices need a reminder today"
-- in one query instead of reimplementing the status/due-date logic that
-- already lives in compute_invoice_status.
create or replace view public.invoices_needing_reminder as
select
  i.id as invoice_id,
  i.organization_id,
  i.invoice_number,
  i.due_date,
  i.currency,
  (i.total_minor - i.paid_minor) as balance_minor,
  i.status,
  c.id as client_id,
  c.full_name as client_name,
  o.name as organization_name,
  o.telegram_chat_id
from public.invoices i
join public.organizations o on o.id = i.organization_id
join public.clients c on c.id = i.client_id
where i.status in ('unpaid', 'partially_paid', 'overdue')
  and (i.total_minor - i.paid_minor) > 0
  and o.telegram_chat_id is not null
  and i.due_date is not null
  and i.due_date <= current_date + interval '2 days';
