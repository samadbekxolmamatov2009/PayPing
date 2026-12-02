import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useInvoices } from '../../hooks/useInvoices';
import { Table, Thead, Th, Tbody, Td } from '../../components/ui/Table';
import { Select } from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { formatMoney, formatDate, STATUS_LABELS_UZ, STATUS_COLORS } from '../../lib/format';
import { remainingBalance, isPastDue } from '../../lib/money';

function overdueDays(dueDate) {
  if (!dueDate || !isPastDue(dueDate)) return 0;
  const diff = Date.now() - new Date(dueDate).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export default function DebtTracker() {
  const { invoices, loading } = useInvoices();
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('balance');

  const debts = useMemo(() => {
    let list = invoices
      .filter((i) => !['draft', 'cancelled', 'paid'].includes(i.status))
      .map((i) => ({ ...i, balance: remainingBalance(i.total_minor, i.paid_minor), overdueDays: overdueDays(i.due_date) }))
      .filter((i) => i.balance > 0);

    if (filter === 'unpaid') list = list.filter((i) => i.status === 'unpaid');
    if (filter === 'partially_paid') list = list.filter((i) => i.status === 'partially_paid');
    if (filter === 'overdue') list = list.filter((i) => i.status === 'overdue');
    if (filter === 'due_soon') {
      const soon = Date.now() + 7 * 24 * 60 * 60 * 1000;
      list = list.filter((i) => i.due_date && new Date(i.due_date).getTime() <= soon && i.status !== 'overdue');
    }

    if (sort === 'balance') list.sort((a, b) => b.balance - a.balance);
    if (sort === 'oldest') list.sort((a, b) => b.overdueDays - a.overdueDays);
    if (sort === 'deadline') list.sort((a, b) => new Date(a.due_date || 0) - new Date(b.due_date || 0));

    return list;
  }, [invoices, filter, sort]);

  const totalOutstanding = debts.reduce((s, d) => s + d.balance, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">Qarzdorlik</h1>
          <p className="text-sm text-ink-muted">Jami qolgan qarz: {formatMoney(totalOutstanding)}</p>
        </div>
        <div className="flex gap-2">
          <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="w-auto">
            <option value="all">Barchasi</option>
            <option value="unpaid">To'lanmagan</option>
            <option value="partially_paid">Qisman to'langan</option>
            <option value="overdue">Muddati o'tgan</option>
            <option value="due_soon">Tez orada</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} className="w-auto">
            <option value="balance">Eng katta qarz</option>
            <option value="oldest">Eng eski muddati o'tgan</option>
            <option value="deadline">Eng yaqin muddat</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <p className="text-ink-muted">Yuklanmoqda...</p>
      ) : debts.length === 0 ? (
        <EmptyState title="Qarzdorlik yo'q" description="Barcha mijozlar hisob-fakturalarini to'liq to'lagan." />
      ) : (
        <Table>
          <Thead>
            <tr>
              <Th>Mijoz</Th>
              <Th>№</Th>
              <Th>Jami</Th>
              <Th>To'langan</Th>
              <Th>Qolgan</Th>
              <Th>Muddati</Th>
              <Th>Kechikish</Th>
              <Th>Holat</Th>
            </tr>
          </Thead>
          <Tbody>
            {debts.map((d) => (
              <tr key={d.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                <Td>
                  <Link to={`/clients/${d.client_id}`} className="font-medium text-ink hover:text-accent dark:text-ink-dark">
                    {d.client?.full_name}
                  </Link>
                </Td>
                <Td>
                  <Link to={`/invoices/${d.id}`} className="text-ink-muted hover:text-accent">
                    {d.invoice_number}
                  </Link>
                </Td>
                <Td>{formatMoney(d.total_minor, d.currency)}</Td>
                <Td className="text-emerald-600">{formatMoney(d.paid_minor, d.currency)}</Td>
                <Td className="font-medium text-red-600">{formatMoney(d.balance, d.currency)}</Td>
                <Td className="text-ink-muted">{formatDate(d.due_date)}</Td>
                <Td className="text-ink-muted">{d.overdueDays > 0 ? `${d.overdueDays} kun` : '—'}</Td>
                <Td>
                  <Badge className={STATUS_COLORS[d.status]}>{STATUS_LABELS_UZ[d.status]}</Badge>
                </Td>
              </tr>
            ))}
          </Tbody>
        </Table>
      )}
    </div>
  );
}
