import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { Users, FileText, AlertCircle, Wallet, Plus, UserPlus } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { useDashboardStats } from '../hooks/useDashboardStats';
import { useRecentPayments } from '../hooks/usePayments';
import { formatMoney, formatDate, STATUS_LABELS_UZ, STATUS_COLORS } from '../lib/format';

function StatCard({ label, value, hint }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-ink dark:text-ink-dark">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </Card>
  );
}

export default function Dashboard() {
  const { stats, loading } = useDashboardStats();
  const { payments: recentPayments, loading: paymentsLoading } = useRecentPayments(5);

  if (loading || !stats) {
    return <div className="text-ink-muted">Yuklanmoqda...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">Boshqaruv paneli</h1>
          <p className="text-sm text-ink-muted">Moliyangizga umumiy nazar</p>
        </div>
        <div className="flex gap-2">
          <Link to="/clients?new=1">
            <Button variant="secondary">
              <UserPlus className="h-4 w-4" /> Mijoz qo'shish
            </Button>
          </Link>
          <Link to="/invoices/new">
            <Button>
              <Plus className="h-4 w-4" /> Hisob-faktura yaratish
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Bu oy yig'ilgan" value={formatMoney(stats.collectedThisMonth)} />
        <StatCard label="Qolgan qarzdorlik" value={formatMoney(stats.outstandingDebt)} />
        <StatCard label="Muddati o'tgan" value={formatMoney(stats.overdueAmount)} />
        <StatCard label="Undirish darajasi" value={`${stats.collectionRate}%`} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <p className="mb-4 text-sm font-medium text-ink dark:text-ink-dark">Oylik daromad</p>
          {stats.monthlyRevenue.length === 0 ? (
            <EmptyState icon={Wallet} title="Hali to'lovlar yo'q" description="Birinchi to'lov qayd etilgach bu yerda grafik paydo bo'ladi." />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthlyRevenue}>
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v) => formatMoney(v)} contentStyle={{ fontSize: 12 }} />
                  <Bar dataKey="amount" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-4">
          <p className="mb-4 text-sm font-medium text-ink dark:text-ink-dark">Eng ko'p to'lagan mijozlar</p>
          {stats.topClients.length === 0 ? (
            <p className="text-sm text-ink-muted">Ma'lumot yo'q</p>
          ) : (
            <ul className="space-y-3">
              {stats.topClients.map((c) => (
                <li key={c.name} className="flex items-center justify-between text-sm">
                  <span className="text-ink dark:text-ink-dark">{c.name}</span>
                  <span className="font-medium text-ink-muted">{formatMoney(c.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-ink dark:text-ink-dark">Muddati o'tgan hisob-fakturalar</p>
            <Link to="/debts" className="text-xs text-accent hover:underline">
              Barchasi
            </Link>
          </div>
          {stats.overdueInvoices.length === 0 ? (
            <EmptyState icon={AlertCircle} title="Muddati o'tgan hisob-fakturalar yo'q" />
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {stats.overdueInvoices.slice(0, 5).map((i) => (
                <li key={i.id} className="flex items-center justify-between py-2 text-sm">
                  <div>
                    <p className="font-medium text-ink dark:text-ink-dark">{i.client?.full_name}</p>
                    <p className="text-xs text-ink-muted">Muddati: {formatDate(i.due_date)}</p>
                  </div>
                  <Badge className={STATUS_COLORS.overdue}>{formatMoney(i.total_minor - i.paid_minor)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-ink dark:text-ink-dark">So'nggi to'lovlar</p>
            <Link to="/payments" className="text-xs text-accent hover:underline">
              Barchasi
            </Link>
          </div>
          {paymentsLoading ? (
            <p className="text-sm text-ink-muted">Yuklanmoqda...</p>
          ) : recentPayments.length === 0 ? (
            <EmptyState icon={Wallet} title="Hali to'lovlar yo'q" />
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {recentPayments.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2 text-sm">
                  <div>
                    <p className="font-medium text-ink dark:text-ink-dark">{p.client?.full_name}</p>
                    <p className="text-xs text-ink-muted">
                      {p.invoice?.invoice_number} · {formatDate(p.payment_date)}
                    </p>
                  </div>
                  <span className="font-medium text-emerald-600">{formatMoney(p.amount_minor)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-ink dark:text-ink-dark">Tezkor amallar</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/clients?new=1" className="flex flex-col items-center gap-2 rounded-lg border border-gray-200 p-4 text-sm hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800">
              <Users className="h-5 w-5 text-accent" /> Mijoz qo'shish
            </Link>
            <Link to="/invoices/new" className="flex flex-col items-center gap-2 rounded-lg border border-gray-200 p-4 text-sm hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800">
              <FileText className="h-5 w-5 text-accent" /> Hisob-faktura
            </Link>
            <Link to="/invoices" className="flex flex-col items-center gap-2 rounded-lg border border-gray-200 p-4 text-sm hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800">
              <Wallet className="h-5 w-5 text-accent" /> To'lov qayd etish
            </Link>
            <Link to="/reminders" className="flex flex-col items-center gap-2 rounded-lg border border-gray-200 p-4 text-sm hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800">
              <AlertCircle className="h-5 w-5 text-accent" /> Eslatma yaratish
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
