// Runs on a daily schedule (configured in the Supabase dashboard's Cron
// integration, pointed at this function). For every organization that has
// linked Telegram, sends one consolidated message listing invoices that
// are due within 2 days or already overdue, and logs each as a reminder
// row so it shows up in the app's "Eslatmalar tarixi" next to manually
// sent ones.
import { createClient } from 'npm:@supabase/supabase-js@2';

async function sendTelegramMessage(chatId: number | string, text: string) {
  const token = Deno.env.get('TELEGRAM_BOT_TOKEN');
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set');
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
  });
  if (!res.ok) throw new Error(`Telegram sendMessage failed: ${res.status} ${await res.text()}`);
  return res.json();
}

function formatSom(amountMinor: number) {
  return `${Math.round(amountMinor).toLocaleString('en-US').replace(/,/g, ' ')} so'm`;
}

function formatDate(d: string) {
  const date = new Date(d + 'T00:00:00');
  return date.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

Deno.serve(async (_req) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const { data: rows, error } = await supabase.from('invoices_needing_reminder').select('*');
  if (error) {
    console.error('query failed', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  const today = new Date().toISOString().slice(0, 10);

  // Skip invoices a reminder has already gone out for today, in case the
  // schedule ever fires twice (manual re-run, misconfigured cron, etc).
  const { data: alreadySent } = await supabase
    .from('reminders')
    .select('invoice_id')
    .eq('channel', 'telegram')
    .gte('created_at', `${today}T00:00:00Z`);
  const alreadySentIds = new Set((alreadySent ?? []).map((r: any) => r.invoice_id));

  const pending = (rows ?? []).filter((r: any) => !alreadySentIds.has(r.invoice_id));

  const byOrg = new Map<string, any[]>();
  for (const row of pending) {
    const list = byOrg.get(row.organization_id) ?? [];
    list.push(row);
    byOrg.set(row.organization_id, list);
  }

  let sentOrgs = 0;
  let sentInvoices = 0;

  for (const [organizationId, invoices] of byOrg) {
    const chatId = invoices[0].telegram_chat_id;
    if (!chatId) continue;

    const lines = invoices.map((inv) => {
      const isOverdue = inv.due_date < today;
      const tag = isOverdue ? "🔴 Muddati o'tgan" : '🟡 Muddati yaqin';
      return `${tag} — <b>${inv.invoice_number}</b> (${inv.client_name})\n${formatSom(inv.balance_minor)}, muddat: ${formatDate(inv.due_date)}`;
    });

    const message =
      `📋 <b>${invoices.length} ta hisob-faktura diqqat talab qiladi</b>\n\n` +
      lines.join('\n\n') +
      `\n\nBatafsil: PayPing ilovasi → Qarzdorlik`;

    try {
      await sendTelegramMessage(chatId, message);
      sentOrgs += 1;
      sentInvoices += invoices.length;

      await supabase.from('reminders').insert(
        invoices.map((inv) => ({
          organization_id: organizationId,
          invoice_id: inv.invoice_id,
          client_id: inv.client_id,
          channel: 'telegram',
          status: 'sent',
          message: `(avtomatik) ${inv.invoice_number} — ${formatSom(inv.balance_minor)}`,
        }))
      );
    } catch (err) {
      console.error('failed to notify organization', organizationId, err);
    }
  }

  return new Response(
    JSON.stringify({ organizations_notified: sentOrgs, invoices_included: sentInvoices }),
    { headers: { 'content-type': 'application/json' } }
  );
});
