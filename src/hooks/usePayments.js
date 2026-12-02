import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useOrg } from '../context/OrgContext';

export function usePaymentsForInvoice(invoiceId) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!invoiceId) return;
    setLoading(true);
    const { data } = await supabase
      .from('payments')
      .select('*')
      .eq('invoice_id', invoiceId)
      .order('payment_date', { ascending: false });
    setPayments(data ?? []);
    setLoading(false);
  }, [invoiceId]);

  useEffect(() => {
    reload();
  }, [reload]);

  // All validation (positive amount, not exceeding outstanding balance,
  // idempotency) happens server-side in record_payment(); this never
  // trusts the client's own math.
  async function recordPayment({ amountMinor, paymentDate, method, reference, note }) {
    const idempotencyKey = crypto.randomUUID();
    const { data, error } = await supabase.rpc('record_payment', {
      p_invoice_id: invoiceId,
      p_amount_minor: amountMinor,
      p_payment_date: paymentDate,
      p_method: method,
      p_reference: reference,
      p_note: note,
      p_idempotency_key: idempotencyKey,
    });
    if (error) throw error;
    await reload();
    return data;
  }

  return { payments, loading, reload, recordPayment };
}

export function useRecentPayments(limit = 5) {
  const { organization } = useOrg();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!organization) return;
    setLoading(true);
    supabase
      .from('payments')
      .select('*, invoice:invoices(invoice_number), client:clients(full_name)')
      .eq('organization_id', organization.id)
      .eq('is_reversed', false)
      .order('created_at', { ascending: false })
      .limit(limit)
      .then(({ data }) => {
        setPayments(data ?? []);
        setLoading(false);
      });
  }, [organization, limit]);

  return { payments, loading };
}
