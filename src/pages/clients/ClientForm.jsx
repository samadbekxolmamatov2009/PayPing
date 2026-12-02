import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import Dialog from '../../components/ui/Dialog';
import { Input, Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';

const EMPTY = { full_name: '', phone: '', email: '', business_name: '', address: '', notes: '' };

export default function ClientForm({ open, onClose, onSubmit, initial }) {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setForm(initial ? { ...EMPTY, ...initial } : EMPTY);
  }, [initial, open]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={initial ? 'Mijozni tahrirlash' : "Yangi mijoz qo'shish"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <Input
          label="To'liq ism / kompaniya nomi"
          required
          value={form.full_name}
          onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
        />
        <Input
          label="Telefon"
          placeholder="+998901234567"
          value={form.phone}
          onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
        />
        <Input label="Email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
        <Input
          label="Biznes nomi"
          value={form.business_name}
          onChange={(e) => setForm((f) => ({ ...f, business_name: e.target.value }))}
        />
        <Input label="Manzil" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
        <Textarea label="Izoh" rows={3} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? 'Saqlanmoqda...' : 'Saqlash'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
