import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Input, Select } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useOrg } from '../../context/OrgContext';

const BUSINESS_TYPES = [
  { value: 'freelancer', label: 'Frilanser' },
  { value: 'agency', label: 'Agentlik' },
  { value: 'small_business', label: 'Kichik biznes' },
  { value: 'other', label: 'Boshqa' },
];

export default function Onboarding() {
  const { user, loading: authLoading } = useAuth();
  const { reload } = useOrg();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    businessType: 'freelancer',
    phone: '+998',
    currency: 'UZS',
    language: 'uz',
  });
  const [loading, setLoading] = useState(false);

  if (authLoading) {
    return <div className="flex h-screen items-center justify-center text-ink-muted">Yuklanmoqda...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: org, error: orgError } = await supabase
        .from('organizations')
        .insert({
          name: form.name,
          business_type: form.businessType,
          phone: form.phone,
          default_currency: form.currency,
          language: form.language,
          owner_id: user.id,
        })
        .select()
        .single();
      if (orgError) throw orgError;

      const { error: memberError } = await supabase
        .from('organization_members')
        .insert({ organization_id: org.id, user_id: user.id, role: 'owner' });
      if (memberError) throw memberError;

      await reload();
      toast.success('Ish maydoni tayyor!');
      navigate('/');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-soft px-4 dark:bg-surface-dark">
      <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-surface-dark-soft">
        <h1 className="text-lg font-semibold text-ink dark:text-ink-dark">Ish maydoningizni sozlang</h1>
        <p className="mt-1 text-sm text-ink-muted">Bu PayPing'dagi barcha mijozlar va hisob-fakturalaringiz joyi.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="Biznes yoki shaxsiy ish maydoni nomi"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Select
            label="Faoliyat turi"
            value={form.businessType}
            onChange={(e) => setForm((f) => ({ ...f, businessType: e.target.value }))}
          >
            {BUSINESS_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
          <Input
            label="Telefon raqami"
            placeholder="+998901234567"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
          <Select label="Asosiy valyuta" value={form.currency} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}>
            <option value="UZS">UZS — O'zbekiston so'mi</option>
            <option value="USD">USD</option>
          </Select>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Yaratilmoqda...' : 'Boshlash'}
          </Button>
        </form>
      </div>
    </div>
  );
}
