import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useOrg } from '../context/OrgContext';

export function useClients({ includeArchived = false } = {}) {
  const { organization } = useOrg();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!organization) return;
    setLoading(true);
    let query = supabase
      .from('clients')
      .select('*')
      .eq('organization_id', organization.id)
      .order('created_at', { ascending: false });
    if (!includeArchived) query = query.eq('is_archived', false);
    const { data, error } = await query;
    if (!error) setClients(data ?? []);
    setLoading(false);
  }, [organization, includeArchived]);

  useEffect(() => {
    reload();
  }, [reload]);

  async function createClient(payload) {
    const { data, error } = await supabase
      .from('clients')
      .insert({ ...payload, organization_id: organization.id })
      .select()
      .single();
    if (error) throw error;
    await reload();
    return data;
  }

  async function updateClient(id, payload) {
    const { error } = await supabase.from('clients').update(payload).eq('id', id);
    if (error) throw error;
    await reload();
  }

  async function archiveClient(id, archived = true) {
    await updateClient(id, { is_archived: archived });
  }

  return { clients, loading, reload, createClient, updateClient, archiveClient };
}

export function useClient(clientId) {
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    const { data } = await supabase.from('clients').select('*').eq('id', clientId).single();
    setClient(data ?? null);
    setLoading(false);
  }, [clientId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { client, loading, reload };
}
