import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Send, Copy, MessageCircle } from 'lucide-react';
import { useInvoices } from '../../hooks/useInvoices';
import { useOrg } from '../../context/OrgContext';
import { supabase } from '../../lib/supabaseClient';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Input';
import EmptyState from '../../components/ui/EmptyState';
import { Table, Thead, Th, Tbody, Td } from '../../components/ui/Table';
import { remainingBalance } from '../../lib/money';
import { formatMoney, formatDate } from '../../lib/format';
import { DEFAULT_REMINDER_TEMPLATE, renderReminderMessage, buildWhatsappLink, buildTelegramLink } from '../../lib/reminders';

export default function Reminders() {
  const { organization } = useOrg();
  const { invoices } = useInvoices();
  const [template, setTemplate] = useState(() => localStorage.getItem('payping-reminder-template') || DEFAULT_REMINDER_TEMPLATE);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    localStorage.setItem('payping-reminder-template', template);
  }, [template]);

  useEffect(() => {
    if (!organization) return;
    supabase
      .from('reminders')
      .select('*, invoice:invoices(invoice_number), client:clients(full_name)')
      .eq('organization_id', organization.id)
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data }) => setHistory(data ?? []));
  }, [organization]);

  const due = useMemo(() => {
    return invoices
      .filter((i) => !['draft', 'cancelled', 'paid'].includes(i.status))
      .map((i) => ({ ...i, balance: remainingBalance(i.total_minor, i.paid_minor) }))
      .filter((i) => i.balance > 0);
  }, [invoices]);

  async function logReminder(invoice, channel, message) {
    await supabase.from('reminders').insert({
      organization_id: organization.id,
      invoice_id: invoice.id,
      client_id: invoice.client_id,
      channel,
      message,
    });
    toast.success('Eslatma tarixga saqlandi');
  }

  async function handleCopy(invoice) {
    const message = renderReminderMessage(template, { amountMinor: invoice.balance, currency: invoice.currency, dueDate: invoice.due_date });
    await navigator.clipboard.writeText(message);
    toast.success('Xabar nusxalandi');
    await logReminder(invoice, 'manual', message);
  }

  async function handleWhatsapp(invoice) {
    const message = renderReminderMessage(template, { amountMinor: invoice.balance, currency: invoice.currency, dueDate: invoice.due_date });
    window.open(buildWhatsappLink(invoice.client?.phone, message), '_blank');
    await logReminder(invoice, 'whatsapp', message);
  }

  async function handleTelegram(invoice) {
    const message = renderReminderMessage(template, { amountMinor: invoice.balance, currency: invoice.currency, dueDate: invoice.due_date });
    // tg:// is a custom protocol, not http(s) — window.open silently fails
    // on it in several browsers (opens a blank tab instead of handing off
    // to the installed app). Navigating the current page is what actually
    // triggers the OS/browser's "open in Telegram?" handoff reliably.
    window.location.href = buildTelegramLink(message);
    await logReminder(invoice, 'telegram', message);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">Eslatmalar</h1>
        <p className="text-sm text-ink-muted">
          Havolani ochish xabar yetib borganini bildirmaydi — bu yerda faqat xabar tayyorlanadi va qo'lda yuboriladi.
        </p>
      </div>

      <Card className="p-4">
        <p className="mb-2 text-sm font-medium text-ink dark:text-ink-dark">Xabar shabloni</p>
        <Textarea rows={3} value={template} onChange={(e) => setTemplate(e.target.value)} />
        <p className="mt-1 text-xs text-ink-muted">O'zgaruvchilar: [AMOUNT], [DUE_DATE]</p>
      </Card>

      <Card className="p-4">
        <p className="mb-3 text-sm font-medium text-ink dark:text-ink-dark">To'lov kutilayotgan hisob-fakturalar</p>
        {due.length === 0 ? (
          <EmptyState title="Eslatma kerak bo'lgan hisob-faktura yo'q" />
        ) : (
          <Table>
            <Thead>
              <tr>
                <Th>Mijoz</Th>
                <Th>№</Th>
                <Th>Qolgan</Th>
                <Th>Muddati</Th>
                <Th />
              </tr>
            </Thead>
            <Tbody>
              {due.map((i) => (
                <tr key={i.id}>
                  <Td className="font-medium text-ink dark:text-ink-dark">{i.client?.full_name}</Td>
                  <Td className="text-ink-muted">{i.invoice_number}</Td>
                  <Td>{formatMoney(i.balance, i.currency)}</Td>
                  <Td className="text-ink-muted">{formatDate(i.due_date)}</Td>
                  <Td>
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleCopy(i)} className="text-ink-muted hover:text-accent" title="Nusxalash">
                        <Copy className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleWhatsapp(i)} className="text-ink-muted hover:text-emerald-600" title="WhatsApp">
                        <MessageCircle className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleTelegram(i)} className="text-ink-muted hover:text-accent" title="Telegram">
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </Td>
                </tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Card>

      <Card className="p-4">
        <p className="mb-3 text-sm font-medium text-ink dark:text-ink-dark">Eslatmalar tarixi</p>
        {history.length === 0 ? (
          <p className="text-sm text-ink-muted">Hali eslatma yuborilmagan</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
            {history.map((h) => (
              <li key={h.id} className="flex items-center justify-between py-2">
                <span className="text-ink dark:text-ink-dark">
                  {h.client?.full_name} — {h.invoice?.invoice_number}
                </span>
                <span className="text-xs uppercase text-ink-muted">{h.channel}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
