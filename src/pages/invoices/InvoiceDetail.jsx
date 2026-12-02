import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Download, Share2, Wallet, Copy, Trash2, Ban, Send } from 'lucide-react';
import { useInvoice, useInvoices } from '../../hooks/useInvoices';
import { usePaymentsForInvoice } from '../../hooks/usePayments';
import { useOrg } from '../../context/OrgContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Table, Thead, Th, Tbody, Td } from '../../components/ui/Table';
import PaymentForm from './PaymentForm';
import { downloadInvoicePdf } from '../../lib/pdf';
import { formatMoney, formatDate, STATUS_LABELS_UZ, STATUS_COLORS, PAYMENT_METHOD_LABELS_UZ } from '../../lib/format';
import { remainingBalance } from '../../lib/money';

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { organization } = useOrg();
  const { invoice, items, reload } = useInvoice(id);
  const { finalizeInvoice, cancelInvoice, deleteDraftInvoice, duplicateInvoice } = useInvoices();
  const { payments, recordPayment } = usePaymentsForInvoice(id);
  const [payOpen, setPayOpen] = useState(false);

  if (!invoice) return <p className="text-ink-muted">Yuklanmoqda...</p>;

  const outstanding = remainingBalance(invoice.total_minor, invoice.paid_minor);
  const publicUrl = `${window.location.origin}/invoice/${invoice.public_token}`;

  async function handlePayment(payload) {
    await recordPayment(payload);
    await reload();
  }

  async function copyShareLink() {
    await navigator.clipboard.writeText(publicUrl);
    toast.success('Havola nusxalandi');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">{invoice.invoice_number}</h1>
            <Badge className={STATUS_COLORS[invoice.status]}>{STATUS_LABELS_UZ[invoice.status]}</Badge>
          </div>
          <p className="text-sm text-ink-muted">
            <Link to={`/clients/${invoice.client_id}`} className="hover:text-accent">
              {invoice.client?.full_name}
            </Link>{' '}
            uchun
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {invoice.status === 'draft' && (
            <>
              <Button variant="secondary" onClick={() => navigate(`/invoices/${invoice.id}/edit`)}>
                Tahrirlash
              </Button>
              <Button
                variant="secondary"
                onClick={async () => {
                  await finalizeInvoice(invoice.id);
                  await reload();
                  toast.success('Yuborildi');
                }}
              >
                <Send className="h-4 w-4" /> Yuborish
              </Button>
              <Button
                variant="danger"
                onClick={async () => {
                  await deleteDraftInvoice(invoice.id);
                  toast.success("O'chirildi");
                  navigate('/invoices');
                }}
              >
                <Trash2 className="h-4 w-4" /> O'chirish
              </Button>
            </>
          )}
          {!['cancelled', 'paid'].includes(invoice.status) && invoice.status !== 'draft' && (
            <Button
              variant="secondary"
              onClick={async () => {
                await cancelInvoice(invoice.id);
                await reload();
                toast.success('Bekor qilindi');
              }}
            >
              <Ban className="h-4 w-4" /> Bekor qilish
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={async () => {
              const dup = await duplicateInvoice(invoice);
              navigate(`/invoices/${dup.id}`);
            }}
          >
            <Copy className="h-4 w-4" /> Nusxalash
          </Button>
          <Button variant="secondary" onClick={() => downloadInvoicePdf({ invoice, organization, client: invoice.client, items })}>
            <Download className="h-4 w-4" /> PDF
          </Button>
          <Button variant="secondary" onClick={copyShareLink}>
            <Share2 className="h-4 w-4" /> Ulashish
          </Button>
          {outstanding > 0 && invoice.status !== 'draft' && invoice.status !== 'cancelled' && (
            <Button onClick={() => setPayOpen(true)}>
              <Wallet className="h-4 w-4" /> To'lov qayd etish
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-sm text-ink-muted">Jami summa</p>
          <p className="mt-1 text-xl font-semibold text-ink dark:text-ink-dark">{formatMoney(invoice.total_minor, invoice.currency)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-muted">To'langan</p>
          <p className="mt-1 text-xl font-semibold text-emerald-600">{formatMoney(invoice.paid_minor, invoice.currency)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-muted">Qolgan qarz</p>
          <p className="mt-1 text-xl font-semibold text-red-600">{formatMoney(outstanding, invoice.currency)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-muted">Muddati</p>
          <p className="mt-1 text-xl font-semibold text-ink dark:text-ink-dark">{formatDate(invoice.due_date)}</p>
        </Card>
      </div>

      <Card className="p-4">
        <p className="mb-3 text-sm font-medium text-ink dark:text-ink-dark">Xizmat/mahsulotlar</p>
        <Table>
          <Thead>
            <tr>
              <Th>Tavsif</Th>
              <Th>Miqdor</Th>
              <Th>Narx</Th>
              <Th>Jami</Th>
            </tr>
          </Thead>
          <Tbody>
            {items.map((it) => (
              <tr key={it.id}>
                <Td>{it.description}</Td>
                <Td>{it.quantity}</Td>
                <Td>{formatMoney(it.unit_price_minor, invoice.currency)}</Td>
                <Td>{formatMoney(it.total_minor, invoice.currency)}</Td>
              </tr>
            ))}
          </Tbody>
        </Table>
      </Card>

      <Card className="p-4">
        <p className="mb-3 text-sm font-medium text-ink dark:text-ink-dark">To'lovlar tarixi</p>
        {payments.length === 0 ? (
          <p className="text-sm text-ink-muted">Hali to'lovlar yo'q</p>
        ) : (
          <Table>
            <Thead>
              <tr>
                <Th>Sana</Th>
                <Th>Usul</Th>
                <Th>Summa</Th>
                <Th>Izoh</Th>
              </tr>
            </Thead>
            <Tbody>
              {payments.map((p) => (
                <tr key={p.id} className={p.is_reversed ? 'opacity-50 line-through' : ''}>
                  <Td>{formatDate(p.payment_date)}</Td>
                  <Td>{PAYMENT_METHOD_LABELS_UZ[p.method]}</Td>
                  <Td>{formatMoney(p.amount_minor, invoice.currency)}</Td>
                  <Td className="text-ink-muted">{p.note || p.reference || '—'}</Td>
                </tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Card>

      <PaymentForm
        open={payOpen}
        onClose={() => setPayOpen(false)}
        outstandingMinor={outstanding}
        currency={invoice.currency}
        onSubmit={handlePayment}
      />
    </div>
  );
}
