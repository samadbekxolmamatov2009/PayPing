import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient';
import { useOrg } from '../../context/OrgContext';
import { Table, Thead, Th, Tbody, Td } from '../../components/ui/Table';
import EmptyState from '../../components/ui/EmptyState';
import { formatMoney, formatDate, PAYMENT_METHOD_LABELS_UZ } from '../../lib/format';

export default function PaymentsList() {
  const { organization } = useOrg();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!organization) return;
    supabase
      .from('payments')
      .select('*, invoice:invoices(id, invoice_number, currency), client:clients(id, full_name)')
      .eq('organization_id', organization.id)
      .order('payment_date', { ascending: false })
      .then(({ data }) => {
        setPayments(data ?? []);
        setLoading(false);
      });
  }, [organization]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">To'lovlar</h1>

      {loading ? (
        <p className="text-ink-muted">Yuklanmoqda...</p>
      ) : payments.length === 0 ? (
        <EmptyState title="Hali to'lovlar yo'q" description="Hisob-faktura sahifasidan to'lov qayd eting." />
      ) : (
        <Table>
          <Thead>
            <tr>
              <Th>Sana</Th>
              <Th>Mijoz</Th>
              <Th>Hisob-faktura</Th>
              <Th>Usul</Th>
              <Th>Summa</Th>
            </tr>
          </Thead>
          <Tbody>
            {payments.map((p) => (
              <tr key={p.id} className={p.is_reversed ? 'opacity-50 line-through' : ''}>
                <Td className="text-ink-muted">{formatDate(p.payment_date)}</Td>
                <Td>
                  <Link to={`/clients/${p.client?.id}`} className="font-medium text-ink hover:text-accent dark:text-ink-dark">
                    {p.client?.full_name}
                  </Link>
                </Td>
                <Td>
                  <Link to={`/invoices/${p.invoice?.id}`} className="text-ink-muted hover:text-accent">
                    {p.invoice?.invoice_number}
                  </Link>
                </Td>
                <Td className="text-ink-muted">{PAYMENT_METHOD_LABELS_UZ[p.method]}</Td>
                <Td className="font-medium text-emerald-600">{formatMoney(p.amount_minor, p.invoice?.currency)}</Td>
              </tr>
            ))}
          </Tbody>
        </Table>
      )}
    </div>
  );
}
