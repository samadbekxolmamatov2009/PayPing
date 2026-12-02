import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useOrg } from '../context/OrgContext';

const INVOICE_SELECT = '*, client:clients(id, full_name, phone, email)';

export function useInvoices() {
  const { organization } = useOrg();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!organization) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('invoices')
      .select(INVOICE_SELECT)
      .eq('organization_id', organization.id)
      .order('created_at', { ascending: false });
    if (!error) setInvoices(data ?? []);
    setLoading(false);
  }, [organization]);

  useEffect(() => {
    reload();
  }, [reload]);

  async function createInvoice({ clientId, invoiceNumber, title, description, issueDate, dueDate, currency, notes, items, finalize }) {
    const { data, error } = await supabase.rpc('create_invoice_with_items', {
      p_organization_id: organization.id,
      p_client_id: clientId,
      p_invoice_number: invoiceNumber,
      p_title: title,
      p_description: description,
      p_issue_date: issueDate,
      p_due_date: dueDate,
      p_currency: currency || 'UZS',
      p_notes: notes,
      p_items: items,
      p_finalize: !!finalize,
    });
    if (error) throw error;
    await reload();
    return data;
  }

  async function updateInvoiceItems(invoiceId, items) {
    const { error } = await supabase.rpc('update_invoice_items', {
      p_invoice_id: invoiceId,
      p_items: items,
    });
    if (error) throw error;
    await reload();
  }

  async function updateInvoiceHeader(invoiceId, payload) {
    const { error } = await supabase.from('invoices').update(payload).eq('id', invoiceId);
    if (error) throw error;
    await reload();
  }

  async function finalizeInvoice(invoiceId) {
    await updateInvoiceHeader(invoiceId, { status: 'unpaid' });
  }

  async function cancelInvoice(invoiceId) {
    await updateInvoiceHeader(invoiceId, { status: 'cancelled' });
  }

  async function deleteDraftInvoice(invoiceId) {
    const { error } = await supabase.from('invoices').delete().eq('id', invoiceId).eq('status', 'draft');
    if (error) throw error;
    await reload();
  }

  async function duplicateInvoice(invoice) {
    const { data: items } = await supabase
      .from('invoice_items')
      .select('description, quantity, unit_price_minor')
      .eq('invoice_id', invoice.id)
      .order('position');
    return createInvoice({
      clientId: invoice.client_id,
      invoiceNumber: `${invoice.invoice_number}-COPY`,
      title: invoice.title,
      description: invoice.description,
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: invoice.due_date,
      currency: invoice.currency,
      notes: invoice.notes,
      items: items ?? [],
      finalize: false,
    });
  }

  return {
    invoices,
    loading,
    reload,
    createInvoice,
    updateInvoiceItems,
    updateInvoiceHeader,
    finalizeInvoice,
    cancelInvoice,
    deleteDraftInvoice,
    duplicateInvoice,
  };
}

export function useInvoice(invoiceId) {
  const [invoice, setInvoice] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!invoiceId) return;
    setLoading(true);
    const [{ data: inv }, { data: its }] = await Promise.all([
      supabase.from('invoices').select(INVOICE_SELECT).eq('id', invoiceId).single(),
      supabase.from('invoice_items').select('*').eq('invoice_id', invoiceId).order('position'),
    ]);
    setInvoice(inv ?? null);
    setItems(its ?? []);
    setLoading(false);
  }, [invoiceId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { invoice, items, loading, reload };
}

export async function nextInvoiceNumber(organizationId) {
  const { count } = await supabase
    .from('invoices')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', organizationId);
  const n = (count ?? 0) + 1;
  return `INV-${String(n).padStart(4, '0')}`;
}
