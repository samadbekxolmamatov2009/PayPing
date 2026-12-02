import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { formatMoney, formatDate, STATUS_LABELS_UZ } from '../lib/format';

export default function PublicInvoice() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    supabase
      .rpc('get_public_invoice', { p_token: token })
      .then(({ data, error }) => {
        if (error || !data) {
          setNotFound(true);
        } else {
          setData(data);
        }
        setLoading(false);
      });
  }, [token]);

  if (loading) return <div className="flex min-h-screen items-center justify-center text-ink-muted">Yuklanmoqda...</div>;
  if (notFound || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-ink-muted">
        Hisob-faktura topilmadi.
      </div>
    );
  }

  const { invoice, organization, client, items } = data;
  const remaining = Math.max(0, invoice.total_minor - invoice.paid_minor);

  return (
    <div className="min-h-screen bg-surface-soft px-4 py-10 dark:bg-surface-dark">
      <div className="mx-auto max-w-2xl rounded-xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-surface-dark-soft">
        <div className="mb-6 flex items-center justify-between">
          <span className="text-lg font-semibold text-accent">PayPing</span>
          <span className="text-sm text-ink-muted">№{invoice.invoice_number}</span>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-ink-muted">Kimdan</p>
            <p className="font-medium text-ink dark:text-ink-dark">{organization.name}</p>
          </div>
          <div>
            <p className="text-ink-muted">Kimga</p>
            <p className="font-medium text-ink dark:text-ink-dark">{client.full_name}</p>
          </div>
          <div>
            <p className="text-ink-muted">Chiqarilgan sana</p>
            <p className="text-ink dark:text-ink-dark">{formatDate(invoice.issue_date)}</p>
          </div>
          <div>
            <p className="text-ink-muted">Muddati</p>
            <p className="text-ink dark:text-ink-dark">{formatDate(invoice.due_date)}</p>
          </div>
        </div>

        <table className="mb-6 w-full text-left text-sm">
          <thead className="border-b border-gray-200 text-xs uppercase text-ink-muted dark:border-gray-800">
            <tr>
              <th className="py-2">Tavsif</th>
              <th className="py-2">Miqdor</th>
              <th className="py-2">Narx</th>
              <th className="py-2 text-right">Jami</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {items.map((it, i) => (
              <tr key={i}>
                <td className="py-2">{it.description}</td>
                <td className="py-2">{it.quantity}</td>
                <td className="py-2">{formatMoney(it.unit_price_minor, invoice.currency)}</td>
                <td className="py-2 text-right">{formatMoney(it.total_minor, invoice.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="space-y-1 border-t border-gray-200 pt-4 text-right text-sm dark:border-gray-800">
          <p className="text-ink-muted">
            Jami: <span className="font-medium text-ink dark:text-ink-dark">{formatMoney(invoice.total_minor, invoice.currency)}</span>
          </p>
          <p className="text-ink-muted">
            To'langan: <span className="font-medium text-emerald-600">{formatMoney(invoice.paid_minor, invoice.currency)}</span>
          </p>
          <p className="text-ink-muted">
            Qolgan: <span className="font-medium text-red-600">{formatMoney(remaining, invoice.currency)}</span>
          </p>
          <p className="mt-2 text-xs uppercase tracking-wide text-ink-muted">{STATUS_LABELS_UZ[invoice.status]}</p>
        </div>

        {invoice.notes && <p className="mt-6 text-sm text-ink-muted">{invoice.notes}</p>}
      </div>
    </div>
  );
}
