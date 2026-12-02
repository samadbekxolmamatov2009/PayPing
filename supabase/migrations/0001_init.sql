-- PayPing MVP schema: organizations, clients, invoices, payments, debt
-- tracking. Money is always stored as integer minor units (for UZS that is
-- just the whole so'm amount) — never numeric/float — so every balance
-- calculation below is exact integer arithmetic.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data->>'full_name', new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- organizations / organization_members
-- ---------------------------------------------------------------------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  business_type text not null default 'other'
    check (business_type in ('freelancer', 'agency', 'small_business', 'other')),
  phone text,
  default_currency text not null default 'UZS',
  language text not null default 'uz',
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_organizations_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);
create index if not exists idx_org_members_user on public.organization_members(user_id);

-- SECURITY DEFINER helper: runs as the table owner, so it reads
-- organization_members directly instead of going back through this same
-- table's own RLS policies (which would otherwise recurse).
create or replace function public.is_org_member(org_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id and m.user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------
-- clients
-- ---------------------------------------------------------------------
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  full_name text not null,
  phone text,
  email text,
  business_name text,
  address text,
  notes text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_clients_org on public.clients(organization_id);
create trigger trg_clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- invoices / invoice_items
-- ---------------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete restrict,
  invoice_number text not null,
  title text,
  description text,
  issue_date date not null default current_date,
  due_date date,
  currency text not null default 'UZS',
  status text not null default 'draft'
    check (status in ('draft', 'unpaid', 'partially_paid', 'paid', 'overdue', 'cancelled')),
  subtotal_minor bigint not null default 0,
  total_minor bigint not null default 0,
  paid_minor bigint not null default 0,
  notes text,
  public_token text not null default encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, invoice_number),
  unique (public_token)
);
create index if not exists idx_invoices_org on public.invoices(organization_id);
create index if not exists idx_invoices_client on public.invoices(client_id);
create index if not exists idx_invoices_status on public.invoices(organization_id, status);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null,
  quantity numeric not null default 1 check (quantity > 0),
  unit_price_minor bigint not null default 0 check (unit_price_minor >= 0),
  total_minor bigint not null default 0,
  position int not null default 0
);
create index if not exists idx_invoice_items_invoice on public.invoice_items(invoice_id);

-- Keep invoice_items.total_minor as an exact integer product; never let
-- the client compute and send this value.
create or replace function public.recalc_invoice_item_total() returns trigger
language plpgsql as $$
begin
  new.total_minor := round(new.quantity * new.unit_price_minor)::bigint;
  return new;
end;
$$;
create trigger trg_invoice_item_total before insert or update on public.invoice_items
  for each row execute function public.recalc_invoice_item_total();

-- Roll item totals up into the parent invoice's subtotal/total.
create or replace function public.recalc_invoice_from_items() returns trigger
language plpgsql as $$
declare
  v_invoice_id uuid := coalesce(new.invoice_id, old.invoice_id);
  v_subtotal bigint;
begin
  select coalesce(sum(total_minor), 0) into v_subtotal
  from public.invoice_items where invoice_id = v_invoice_id;

  update public.invoices
  set subtotal_minor = v_subtotal, total_minor = v_subtotal
  where id = v_invoice_id;

  return null;
end;
$$;
create trigger trg_recalc_invoice_after_items
  after insert or update or delete on public.invoice_items
  for each row execute function public.recalc_invoice_from_items();

-- Single source of truth for an invoice's derived status. draft/cancelled
-- are terminal states a human must explicitly leave; everything else is
-- derived fresh from amounts + due date on every write.
create or replace function public.compute_invoice_status(
  p_total bigint, p_paid bigint, p_due_date date, p_current_status text
) returns text language plpgsql immutable as $$
begin
  if p_current_status in ('draft', 'cancelled') then
    return p_current_status;
  end if;
  if p_total > 0 and p_paid >= p_total then
    return 'paid';
  end if;
  if p_paid > 0 then
    if p_due_date is not null and p_due_date < current_date then
      return 'overdue';
    end if;
    return 'partially_paid';
  end if;
  if p_due_date is not null and p_due_date < current_date then
    return 'overdue';
  end if;
  return 'unpaid';
end;
$$;

create or replace function public.apply_invoice_status() returns trigger
language plpgsql as $$
begin
  new.status := public.compute_invoice_status(new.total_minor, new.paid_minor, new.due_date, new.status);
  return new;
end;
$$;
create trigger trg_apply_invoice_status before update on public.invoices
  for each row execute function public.apply_invoice_status();
create trigger trg_invoices_updated_at before update on public.invoices
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- payments / payment_adjustments
-- ---------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  client_id uuid not null references public.clients(id),
  amount_minor bigint not null check (amount_minor > 0),
  payment_date date not null default current_date,
  method text not null default 'cash'
    check (method in ('cash', 'bank_transfer', 'click', 'payme', 'card', 'other')),
  reference text,
  note text,
  -- A payment marked received here is a manually recorded fact, never to
  -- be confused with a provider-verified Click/Payme callback.
  is_reversed boolean not null default false,
  idempotency_key uuid not null default gen_random_uuid(),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (idempotency_key)
);
create index if not exists idx_payments_invoice on public.payments(invoice_id);
create index if not exists idx_payments_org on public.payments(organization_id);

-- Payments are never edited or deleted once recorded. A correction is a
-- separate, auditable adjustment row (typically a negative amount).
create table if not exists public.payment_adjustments (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  amount_minor bigint not null,
  reason text not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_adjustments_invoice on public.payment_adjustments(invoice_id);

create or replace function public.recalc_invoice_paid() returns trigger
language plpgsql as $$
declare
  v_invoice_id uuid := coalesce(new.invoice_id, old.invoice_id);
  v_paid bigint;
begin
  select coalesce(sum(p.amount_minor) filter (where not p.is_reversed), 0)
       + coalesce((select sum(amount_minor) from public.payment_adjustments where invoice_id = v_invoice_id), 0)
    into v_paid
  from public.payments p
  where p.invoice_id = v_invoice_id;

  update public.invoices set paid_minor = greatest(v_paid, 0) where id = v_invoice_id;
  return null;
end;
$$;
create trigger trg_recalc_paid_after_payment
  after insert or update on public.payments
  for each row execute function public.recalc_invoice_paid();
create trigger trg_recalc_paid_after_adjustment
  after insert on public.payment_adjustments
  for each row execute function public.recalc_invoice_paid();

-- ---------------------------------------------------------------------
-- reminders
-- ---------------------------------------------------------------------
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  channel text not null default 'manual' check (channel in ('whatsapp', 'telegram', 'manual')),
  message text not null,
  status text not null default 'created' check (status in ('created', 'sent', 'dismissed')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_reminders_org on public.reminders(organization_id);

-- ---------------------------------------------------------------------
-- Stub tables for later phases (schema reserved now, no UI yet):
-- recurring invoices, notifications, PayPing's own subscription billing,
-- and an audit log. Kept org-scoped and RLS-protected like everything else.
-- ---------------------------------------------------------------------
create table if not exists public.recurring_invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null references public.clients(id),
  template jsonb not null default '{}'::jsonb,
  frequency text not null check (frequency in ('weekly', 'monthly', 'quarterly', 'yearly')),
  start_date date not null default current_date,
  end_date date,
  status text not null default 'active' check (status in ('active', 'paused', 'cancelled')),
  last_generated_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.profiles(id),
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'starter', 'pro', 'business')),
  status text not null default 'trial' check (status in ('trial', 'active', 'past_due', 'cancelled', 'expired')),
  current_period_end date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscription_transactions (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  -- PayPing's own SaaS billing, deliberately separate from the
  -- organization's customer-facing invoices/payments tables above.
  amount_minor bigint not null,
  provider text,
  provider_reference text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
create policy "profiles self access" on public.profiles for select using (id = auth.uid());
create policy "profiles self update" on public.profiles for update using (id = auth.uid());

alter table public.organizations enable row level security;
create policy "org members can view organization" on public.organizations
  for select using (public.is_org_member(id));
create policy "owner can update organization" on public.organizations
  for update using (owner_id = auth.uid());
create policy "authenticated users can create an organization" on public.organizations
  for insert with check (owner_id = auth.uid());

alter table public.organization_members enable row level security;
create policy "members can view membership rows" on public.organization_members
  for select using (public.is_org_member(organization_id));
create policy "owner can add members" on public.organization_members
  for insert with check (
    exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = auth.uid())
    or public.is_org_member(organization_id)
  );
create policy "owner can remove members" on public.organization_members
  for delete using (
    exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = auth.uid())
  );

alter table public.clients enable row level security;
create policy "org members can manage clients" on public.clients
  for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));

alter table public.invoices enable row level security;
create policy "org members can manage invoices" on public.invoices
  for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));

alter table public.invoice_items enable row level security;
create policy "org members can manage invoice items" on public.invoice_items
  for all using (
    exists (select 1 from public.invoices i where i.id = invoice_items.invoice_id and public.is_org_member(i.organization_id))
  ) with check (
    exists (select 1 from public.invoices i where i.id = invoice_items.invoice_id and public.is_org_member(i.organization_id))
  );

alter table public.payments enable row level security;
create policy "org members can view payments" on public.payments
  for select using (public.is_org_member(organization_id));
-- Inserts go through the record_payment() RPC below, which validates and
-- then inserts using elevated privileges; this policy covers that path
-- plus any direct insert attempt from an org member.
create policy "org members can record payments" on public.payments
  for insert with check (public.is_org_member(organization_id));

alter table public.payment_adjustments enable row level security;
create policy "org members can manage adjustments" on public.payment_adjustments
  for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));

alter table public.reminders enable row level security;
create policy "org members can manage reminders" on public.reminders
  for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));

alter table public.recurring_invoices enable row level security;
create policy "org members can manage recurring invoices" on public.recurring_invoices
  for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));

alter table public.notifications enable row level security;
create policy "org members can view notifications" on public.notifications
  for select using (public.is_org_member(organization_id));

alter table public.subscriptions enable row level security;
create policy "org members can view subscription" on public.subscriptions
  for select using (public.is_org_member(organization_id));

alter table public.subscription_transactions enable row level security;
create policy "org members can view subscription transactions" on public.subscription_transactions
  for select using (
    exists (select 1 from public.subscriptions s where s.id = subscription_transactions.subscription_id and public.is_org_member(s.organization_id))
  );

alter table public.audit_logs enable row level security;
create policy "org members can view audit logs" on public.audit_logs
  for select using (public.is_org_member(organization_id));

-- ---------------------------------------------------------------------
-- RPCs: the only supported way to create an invoice (with items) or
-- record a payment, so money math and authorization always happen on
-- the server inside one transaction.
-- ---------------------------------------------------------------------
create or replace function public.create_invoice_with_items(
  p_organization_id uuid,
  p_client_id uuid,
  p_invoice_number text,
  p_title text,
  p_description text,
  p_issue_date date,
  p_due_date date,
  p_currency text,
  p_notes text,
  p_items jsonb,
  p_finalize boolean default false
) returns public.invoices
language plpgsql security definer set search_path = public as $$
declare
  v_invoice public.invoices%rowtype;
  v_item jsonb;
  v_position int := 0;
begin
  if not public.is_org_member(p_organization_id) then
    raise exception 'Ruxsat yo''q';
  end if;

  insert into public.invoices (
    organization_id, client_id, invoice_number, title, description,
    issue_date, due_date, currency, notes, status
  ) values (
    p_organization_id, p_client_id, p_invoice_number, p_title, p_description,
    coalesce(p_issue_date, current_date), p_due_date, coalesce(p_currency, 'UZS'), p_notes,
    case when p_finalize then 'unpaid' else 'draft' end
  ) returning * into v_invoice;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    insert into public.invoice_items (invoice_id, description, quantity, unit_price_minor, position)
    values (
      v_invoice.id,
      v_item->>'description',
      coalesce((v_item->>'quantity')::numeric, 1),
      coalesce((v_item->>'unit_price_minor')::bigint, 0),
      v_position
    );
    v_position := v_position + 1;
  end loop;

  select * into v_invoice from public.invoices where id = v_invoice.id;
  return v_invoice;
end;
$$;
grant execute on function public.create_invoice_with_items(
  uuid, uuid, text, text, text, date, date, text, text, jsonb, boolean
) to authenticated;

create or replace function public.update_invoice_items(
  p_invoice_id uuid, p_items jsonb
) returns public.invoices
language plpgsql security definer set search_path = public as $$
declare
  v_invoice public.invoices%rowtype;
  v_item jsonb;
  v_position int := 0;
begin
  select * into v_invoice from public.invoices where id = p_invoice_id for update;
  if not found then
    raise exception 'Hisob-faktura topilmadi';
  end if;
  if not public.is_org_member(v_invoice.organization_id) then
    raise exception 'Ruxsat yo''q';
  end if;
  if v_invoice.status <> 'draft' then
    raise exception 'Faqat qoralama hisob-fakturani tahrirlash mumkin';
  end if;

  delete from public.invoice_items where invoice_id = p_invoice_id;
  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    insert into public.invoice_items (invoice_id, description, quantity, unit_price_minor, position)
    values (
      p_invoice_id, v_item->>'description', coalesce((v_item->>'quantity')::numeric, 1),
      coalesce((v_item->>'unit_price_minor')::bigint, 0), v_position
    );
    v_position := v_position + 1;
  end loop;

  select * into v_invoice from public.invoices where id = p_invoice_id;
  return v_invoice;
end;
$$;
grant execute on function public.update_invoice_items(uuid, jsonb) to authenticated;

create or replace function public.record_payment(
  p_invoice_id uuid,
  p_amount_minor bigint,
  p_payment_date date,
  p_method text,
  p_reference text,
  p_note text,
  p_idempotency_key uuid
) returns public.payments
language plpgsql security definer set search_path = public as $$
declare
  v_invoice public.invoices%rowtype;
  v_outstanding bigint;
  v_existing public.payments%rowtype;
  v_payment public.payments%rowtype;
begin
  select * into v_existing from public.payments where idempotency_key = p_idempotency_key;
  if found then
    return v_existing;
  end if;

  -- Row lock serializes concurrent payment attempts on the same invoice
  -- so two simultaneous requests can never both "succeed" past the
  -- outstanding balance.
  select * into v_invoice from public.invoices where id = p_invoice_id for update;
  if not found then
    raise exception 'Hisob-faktura topilmadi';
  end if;
  if not public.is_org_member(v_invoice.organization_id) then
    raise exception 'Ruxsat yo''q';
  end if;
  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'To''lov summasi musbat bo''lishi kerak';
  end if;

  v_outstanding := v_invoice.total_minor - v_invoice.paid_minor;
  if p_amount_minor > v_outstanding then
    raise exception 'To''lov summasi qolgan qarzdan (% so''m) oshmasligi kerak', v_outstanding;
  end if;

  insert into public.payments (
    organization_id, invoice_id, client_id, amount_minor, payment_date,
    method, reference, note, idempotency_key, created_by
  ) values (
    v_invoice.organization_id, v_invoice.id, v_invoice.client_id, p_amount_minor,
    coalesce(p_payment_date, current_date), coalesce(p_method, 'cash'), p_reference, p_note,
    p_idempotency_key, auth.uid()
  ) returning * into v_payment;

  return v_payment;
end;
$$;
grant execute on function public.record_payment(uuid, bigint, date, text, text, text, uuid) to authenticated;

-- Public, read-only, token-keyed invoice lookup for the shareable invoice
-- link. Bypasses RLS deliberately (SECURITY DEFINER) but only ever
-- returns the handful of fields a customer should see — never payments,
-- other invoices, or anything keyed by database id.
create or replace function public.get_public_invoice(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  result jsonb;
begin
  select jsonb_build_object(
    'invoice', jsonb_build_object(
      'invoice_number', i.invoice_number,
      'title', i.title,
      'description', i.description,
      'issue_date', i.issue_date,
      'due_date', i.due_date,
      'currency', i.currency,
      'status', i.status,
      'subtotal_minor', i.subtotal_minor,
      'total_minor', i.total_minor,
      'paid_minor', i.paid_minor,
      'notes', i.notes
    ),
    'organization', jsonb_build_object('name', o.name, 'phone', o.phone),
    'client', jsonb_build_object('full_name', c.full_name),
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'description', it.description,
        'quantity', it.quantity,
        'unit_price_minor', it.unit_price_minor,
        'total_minor', it.total_minor
      ) order by it.position), '[]'::jsonb)
      from public.invoice_items it where it.invoice_id = i.id
    )
  ) into result
  from public.invoices i
  join public.organizations o on o.id = i.organization_id
  join public.clients c on c.id = i.client_id
  where i.public_token = p_token;

  return result;
end;
$$;
grant execute on function public.get_public_invoice(text) to anon, authenticated;
