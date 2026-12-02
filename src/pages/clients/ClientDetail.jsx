import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Pencil } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useClient, useClients } from '../../hooks/useClients';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Table, Thead, Th, Tbody, Td } from '../../components/ui/Table';
import EmptyState from '../../components/ui/EmptyState';
import ClientForm from './ClientForm';
import { formatMoney, formatDate, STATUS_LABELS_UZ, STATUS_COLORS } from '../../lib/format';

export default function ClientDetail() {
  const { id } = useParams();
  const { client, reload } = useClient(id);
  const { updateClient } = useClients({ includeArchived: true });
  const [invoices, setInvoices] = useState([]);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase
      .from('invoices')
      .select('*')
      .eq('client_id', id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setInvoices(data ?? []));
  }, [id]);

  if (!client) return <p className="text-ink-muted">Yuklanmoqda...</p>;

  const totalInvoiced = invoices.reduce((s, i) => s + i.total_minor, 0);
  const totalPaid = invoices.reduce((s, i) => s + i.paid_minor, 0);
  const outstanding = Math.max(0, totalInvoiced - totalPaid);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">{client.full_name}</h1>
          <p className="text-sm text-ink-muted">{client.business_name || client.phone || client.email}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" /> Tahrirlash
          </Button>
          <Link to={`/invoices/new?client=${client.id}`}>
            <Button>
              <Plus className="h-4 w-4" /> Hisob-faktura
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-sm text-ink-muted">Jami hisoblangan</p>
          <p className="mt-1 text-xl font-semibold text-ink dark:text-ink-dark">{formatMoney(totalInvoiced)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-muted">To'langan</p>
          <p className="mt-1 text-xl font-semibold text-emerald-600">{formatMoney(totalPaid)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-muted">Qolgan qarz</p>
          <p className="mt-1 text-xl font-semibold text-red-600">{formatMoney(outstanding)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-muted">Hisob-fakturalar soni</p>
          <p className="mt-1 text-xl font-semibold text-ink dark:text-ink-dark">{invoices.length}</p>
        </Card>
      </div>

      <Card className="p-4">
        <p className="mb-3 text-sm font-medium text-ink dark:text-ink-dark">Hisob-fakturalar</p>
        {invoices.length === 0 ? (
          <EmptyState title="Hali hisob-fakturalar yo'q" />
        ) : (
          <Table>
            <Thead>
              <tr>
                <Th>№</Th>
                <Th>Sana</Th>
                <Th>Summa</Th>
                <Th>Holat</Th>
              </tr>
            </Thead>
            <Tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                  <Td>
                    <Link to={`/invoices/${inv.id}`} className="font-medium text-ink hover:text-accent dark:text-ink-dark">
                      {inv.invoice_number}
                    </Link>
                  </Td>
                  <Td className="text-ink-muted">{formatDate(inv.issue_date)}</Td>
                  <Td>{formatMoney(inv.total_minor, inv.currency)}</Td>
                  <Td>
                    <Badge className={STATUS_COLORS[inv.status]}>{STATUS_LABELS_UZ[inv.status]}</Badge>
                  </Td>
                </tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Card>

      {client.notes && (
        <Card className="p-4">
          <p className="mb-1 text-sm font-medium text-ink dark:text-ink-dark">Izoh</p>
          <p className="text-sm text-ink-muted">{client.notes}</p>
        </Card>
      )}

      <ClientForm
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initial={client}
        onSubmit={async (payload) => {
          await updateClient(client.id, payload);
          await reload();
          toast.success('Saqlandi');
        }}
      />
    </div>
  );
}
