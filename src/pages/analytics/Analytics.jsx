import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import Card from '../../components/ui/Card';
import { useInvoices } from '../../hooks/useInvoices';
import { useDashboardStats } from '../../hooks/useDashboardStats';
import { formatMoney, STATUS_LABELS_UZ } from '../../lib/format';

const COLORS = ['#2563eb', '#f59e0b', '#ef4444', '#94a3b8', '#10b981', '#64748b'];

export default function Analytics() {
  const { invoices } = useInvoices();
  const { stats, loading } = useDashboardStats();

  const byStatus = Object.entries(
    invoices.reduce((acc, i) => {
      acc[i.status] = (acc[i.status] ?? 0) + 1;
      return acc;
    }, {})
  ).map(([status, count]) => ({ name: STATUS_LABELS_UZ[status] ?? status, value: count }));

  if (loading || !stats) return <p className="text-ink-muted">Yuklanmoqda...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">Tahlil</h1>
        <p className="text-sm text-ink-muted">
          Bu yerda yig'ilgan daromad va hisob-fakturalar holati bo'yicha asosiy ko'rsatkichlar. To'liq moliyaviy hisobot va CSV eksport
          keyingi bosqichda qo'shiladi.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-sm text-ink-muted">Jami undirilgan</p>
          <p className="mt-1 text-xl font-semibold text-ink dark:text-ink-dark">
            {formatMoney(stats.monthlyRevenue.reduce((s, m) => s + m.amount, 0))}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-muted">Qolgan qarzdorlik</p>
          <p className="mt-1 text-xl font-semibold text-red-600">{formatMoney(stats.outstandingDebt)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-muted">Muddati o'tgan</p>
          <p className="mt-1 text-xl font-semibold text-red-600">{formatMoney(stats.overdueAmount)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-muted">Undirish darajasi</p>
          <p className="mt-1 text-xl font-semibold text-ink dark:text-ink-dark">{stats.collectionRate}%</p>
        </Card>
      </div>

      <Card className="p-4">
        <p className="mb-4 text-sm font-medium text-ink dark:text-ink-dark">Holat bo'yicha hisob-fakturalar</p>
        {byStatus.length === 0 ? (
          <p className="text-sm text-ink-muted">Ma'lumot yo'q</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80}>
                  {byStatus.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
