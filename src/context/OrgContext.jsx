import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from './AuthContext';

const OrgContext = createContext(null);

export function OrgProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!user) {
      setOrganization(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: membership } = await supabase
      .from('organization_members')
      .select('organization_id, role, organizations(*)')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle();
    setOrganization(membership?.organizations ?? null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    // AuthContext resolves its session asynchronously too; until it does,
    // `user` can read as null even for someone who is actually logged in.
    // Reacting to that premature null here is what caused a freshly loaded
    // page to flash "needsOnboarding" and bounce a logged-in owner back to
    // /onboarding before the real session had a chance to load.
    if (authLoading) {
      setLoading(true);
      return;
    }
    reload();
  }, [authLoading, reload]);

  return (
    <OrgContext.Provider value={{ organization, loading, reload, needsOnboarding: !loading && !organization }}>
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error('useOrg must be used within OrgProvider');
  return ctx;
}
