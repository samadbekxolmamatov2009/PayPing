import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Search, Archive, ArchiveRestore } from 'lucide-react';
import { useClients } from '../../hooks/useClients';
import { Table, Thead, Th, Tbody, Td } from '../../components/ui/Table';
import { Input } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ClientForm from './ClientForm';

export default function ClientsList() {
  const [params, setParams] = useSearchParams();
  const { clients, loading, createClient, archiveClient } = useClients({ includeArchived: true });
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const formOpen = params.get('new') === '1';

  const filtered = useMemo(() => {
    let list = clients.filter((c) => c.full_name.toLowerCase().includes(search.toLowerCase()));
    if (sort === 'name') list = [...list].sort((a, b) => a.full_name.localeCompare(b.full_name));
    return list;
  }, [clients, search, sort]);

  async function handleCreate(payload) {
    await createClient(payload);
    toast.success('Mijoz qo\'shildi');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">Mijozlar</h1>
        <Button onClick={() => setParams({ new: '1' })}>
          <Plus className="h-4 w-4" /> Mijoz qo'shish
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input placeholder="Qidirish..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-surface-dark"
        >
          <option value="newest">Eng yangi</option>
          <option value="name">Ism bo'yicha</option>
        </select>
      </div>

      {loading ? (
        <p className="text-ink-muted">Yuklanmoqda...</p>
      ) : filtered.length === 0 ? (
        <EmptyState title="Hali mijozlar yo'q" description="Birinchi mijozingizni qo'shing." />
      ) : (
        <Table>
          <Thead>
            <tr>
              <Th>Ism</Th>
              <Th>Telefon</Th>
              <Th>Biznes</Th>
              <Th>Holat</Th>
              <Th />
            </tr>
          </Thead>
          <Tbody>
            {filtered.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                <Td>
                  <Link to={`/clients/${c.id}`} className="font-medium text-ink hover:text-accent dark:text-ink-dark">
                    {c.full_name}
                  </Link>
                </Td>
                <Td className="text-ink-muted">{c.phone || '—'}</Td>
                <Td className="text-ink-muted">{c.business_name || '—'}</Td>
                <Td>
                  {c.is_archived ? (
                    <span className="text-xs text-ink-muted">Arxivlangan</span>
                  ) : (
                    <span className="text-xs text-emerald-600">Faol</span>
                  )}
                </Td>
                <Td>
                  <button
                    onClick={() => archiveClient(c.id, !c.is_archived)}
                    className="flex items-center gap-1 text-xs text-ink-muted hover:text-accent"
                  >
                    {c.is_archived ? (
                      <>
                        <ArchiveRestore className="h-3.5 w-3.5" /> Tiklash
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" /> Arxivlash
                      </>
                    )}
                  </button>
                </Td>
              </tr>
            ))}
          </Tbody>
        </Table>
      )}

      <ClientForm open={formOpen} onClose={() => setParams({})} onSubmit={handleCreate} />
    </div>
  );
}
