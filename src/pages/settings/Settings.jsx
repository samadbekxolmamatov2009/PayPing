import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabaseClient';
import { useOrg } from '../../context/OrgContext';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';

export default function Settings() {
  const { organization, reload } = useOrg();
  const { updatePassword } = useAuth();
  const [form, setForm] = useState({
    name: organization?.name || '',
    phone: organization?.phone || '',
    default_currency: organization?.default_currency || 'UZS',
  });
  const [password, setPassword] = useState('');
  const [savingOrg, setSavingOrg] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleOrgSave(e) {
    e.preventDefault();
    setSavingOrg(true);
    const { error } = await supabase.from('organizations').update(form).eq('id', organization.id);
    setSavingOrg(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await reload();
    toast.success('Saqlandi');
  }

  async function handlePasswordSave(e) {
    e.preventDefault();
    setSavingPassword(true);
    const { error } = await updatePassword(password);
    setSavingPassword(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setPassword('');
    toast.success('Parol yangilandi');
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">Sozlamalar</h1>

      <Card className="max-w-lg space-y-4 p-4">
        <p className="text-sm font-medium text-ink dark:text-ink-dark">Ish maydoni</p>
        <form onSubmit={handleOrgSave} className="space-y-3">
          <Input label="Nomi" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <Input label="Telefon" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
          <Select
            label="Valyuta"
            value={form.default_currency}
            onChange={(e) => setForm((f) => ({ ...f, default_currency: e.target.value }))}
          >
            <option value="UZS">UZS</option>
            <option value="USD">USD</option>
          </Select>
          <Button type="submit" disabled={savingOrg}>
            {savingOrg ? 'Saqlanmoqda...' : 'Saqlash'}
          </Button>
        </form>
      </Card>

      <Card className="max-w-lg space-y-4 p-4">
        <p className="text-sm font-medium text-ink dark:text-ink-dark">Parolni almashtirish</p>
        <form onSubmit={handlePasswordSave} className="space-y-3">
          <Input label="Yangi parol" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" disabled={savingPassword || !password}>
            {savingPassword ? 'Saqlanmoqda...' : 'Yangilash'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
