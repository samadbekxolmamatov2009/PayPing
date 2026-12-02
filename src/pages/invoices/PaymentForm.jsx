import { useState } from 'react';
import { toast } from 'sonner';
import Dialog from '../../components/ui/Dialog';
import { Input, Select } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { formatMoney } from '../../lib/format';

const METHODS = [
  { value: 'cash', label: 'Naqd' },
  { value: 'bank_transfer', label: "Bank o'tkazmasi" },
  { value: 'click', label: 'Click' },
  { value: 'payme', label: 'Payme' },
  { value: 'card', label: 'Karta' },
  { value: 'other', label: 'Boshqa' },
];

export default function PaymentForm({ open, onClose, outstandingMinor, currency, onSubmit }) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return; // guards against double-click / duplicate submits
    setSubmitting(true);
    try {
      await onSubmit({
        amountMinor: Math.round(Number(amount)),
        method,
        paymentDate,
        reference,
        note,
      });
      toast.success("To'lov qayd etildi");
      setAmount('');
      setReference('');
      setNote('');
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title="To'lovni qayd etish">
      <form onSubmit={handleSubmit} className="space-y-3">
        <p className="text-sm text-ink-muted">
          Qolgan qarz: <strong className="text-ink dark:text-ink-dark">{formatMoney(outstandingMinor, currency)}</strong>
        </p>
        <Input
          label="Summa"
          type="number"
          min="1"
          max={outstandingMinor}
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Select label="Usul" value={method} onChange={(e) => setMethod(e.target.value)}>
          {METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </Select>
        <Input label="Sana" type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
        <Input label="Tranzaksiya raqami (ixtiyoriy)" value={reference} onChange={(e) => setReference(e.target.value)} />
        <Input label="Izoh (ixtiyoriy)" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saqlanmoqda...' : "To'lovni saqlash"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
