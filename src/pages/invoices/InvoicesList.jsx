import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useInvoices } from '../../hooks/useInvoices';
import { Table, Thead, Th, Tbody, Td } from '../../components/ui/Table';
import { Input, Select } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { formatMoney, formatDate, STATUS_LABELS_UZ, STATUS_COLORS } from '../../lib/format';

export default function InvoicesList() {
  const { invoices, loading } = useInvoices();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  const filtered = useMemo(() => {
    return invoices.filter((i) => {
      const matchesSearch =
        i.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
        (i.client?.full_name || '').toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === 'all' || i.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [invoices, search, status]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">Hisob-fakturalar</h1>
        <Link to="/invoices/new">
          <Button>
            <Plus className="h-4 w-4" /> Yangi hisob-faktura
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input placeholder="Qidirish..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto">
          <option value="all">Barchasi</option>
          {Object.entries(STATUS_LABELS_UZ).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <p className="text-ink-muted">Yuklanmoqda...</p>
      ) : filtered.length === 0 ? (
        <EmptyState title="Hisob-fakturalar topilmadi" />
      ) : (
        <Table>
          <Thead>
            <tr>
              <Th>№</Th>
              <Th>Mijoz</Th>
              <Th>Summa</Th>
              <Th>Muddati</Th>
              <Th>Holat</Th>
            </tr>
          </Thead>
          <Tbody>
            {filtered.map((inv) => (
              <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                <Td>
                  <Link to={`/invoices/${inv.id}`} className="font-medium text-ink hover:text-accent dark:text-ink-dark">
                    {inv.invoice_number}
                  </Link>
                </Td>
                <Td className="text-ink-muted">{inv.client?.full_name}</Td>
                <Td>{formatMoney(inv.total_minor, inv.currency)}</Td>
                <Td className="text-ink-muted">{formatDate(inv.due_date)}</Td>
                <Td>
                  <Badge className={STATUS_COLORS[inv.status]}>{STATUS_LABELS_UZ[inv.status]}</Badge>
                </Td>
              </tr>
            ))}
          </Tbody>
        </Table>
      )}
    </div>
  );
}
