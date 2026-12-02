import { useEffect, useState } from 'react';
import { startOfMonth, startOfYear, format } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useOrg } from '../context/OrgContext';

export function useDashboardStats() {
  const { organization } = useOrg();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!organization) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      const [{ data: invoices }, { data: payments }, { count: clientCount }] = await Promise.all([
        supabase
          .from('invoices')
          .select('id, status, total_minor, paid_minor, due_date, created_at, client:clients(full_name)')
          .eq('organization_id', organization.id),
        supabase
          .from('payments')
          .select('amount_minor, payment_date, created_at')
          .eq('organization_id', organization.id)
          .eq('is_reversed', false)
          .order('payment_date', { ascending: true }),
        supabase
          .from('clients')
          .select('id', { count: 'exact', head: true })
          .eq('organization_id', organization.id)
          .eq('is_archived', false),
      ]);
      if (cancelled) return;

      const invs = invoices ?? [];
      const pays = payments ?? [];
      const monthStart = startOfMonth(new Date());
      const yearStart = startOfYear(new Date());

      const collectedThisMonth = pays
        .filter((p) => new Date(p.payment_date) >= monthStart)
        .reduce((sum, p) => sum + p.amount_minor, 0);

      const outstandingDebt = invs
        .filter((i) => !['paid', 'cancelled', 'draft'].includes(i.status))
        .reduce((sum, i) => sum + Math.max(0, i.total_minor - i.paid_minor), 0);

      const overdueAmount = invs
        .filter((i) => i.status === 'overdue')
        .reduce((sum, i) => sum + Math.max(0, i.total_minor - i.paid_minor), 0);

      const totalInvoiced = invs.reduce((sum, i) => sum + i.total_minor, 0);
      const totalPaid = invs.reduce((sum, i) => sum + i.paid_minor, 0);
      const collectionRate = totalInvoiced > 0 ? Math.round((totalPaid / totalInvoiced) * 100) : 0;

      const monthlyRevenueMap = new Map();
      for (const p of pays) {
        if (new Date(p.payment_date) < yearStart) continue;
        const key = format(new Date(p.payment_date), 'yyyy-MM');
        monthlyRevenueMap.set(key, (monthlyRevenueMap.get(key) ?? 0) + p.amount_minor);
      }
      const monthlyRevenue = Array.from(monthlyRevenueMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, amount]) => ({ month: format(new Date(`${key}-01`), 'MMM'), amount }));

      const overdueInvoices = invs
        .filter((i) => i.status === 'overdue')
        .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));

      const revenueByClient = new Map();
      for (const i of invs) {
        const name = i.client?.full_name ?? 'Noma\'lum';
        revenueByClient.set(name, (revenueByClient.get(name) ?? 0) + i.paid_minor);
      }
      const topClients = Array.from(revenueByClient.entries())
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5);

      setStats({
        collectedThisMonth,
        outstandingDebt,
        overdueAmount,
        totalClients: clientCount ?? 0,
        totalInvoices: invs.length,
        collectionRate,
        monthlyRevenue,
        overdueInvoices,
        topClients,
      });
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [organization]);

  return { stats, loading };
}
