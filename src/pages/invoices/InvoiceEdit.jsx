import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { useClients } from '../../hooks/useClients';
import { useInvoice, useInvoices } from '../../hooks/useInvoices';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { multiplyQuantityPrice, addMinor } from '../../lib/money';
import { formatMoney } from '../../lib/format';

const EMPTY_ITEM = () => ({ description: '', quantity: 1, unit_price_minor: 0 });

export default function InvoiceEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { invoice, items: loadedItems, loading } = useInvoice(id);
  const { clients } = useClients();
  const { updateInvoiceHeader, updateInvoiceItems } = useInvoices();

  const [clientId, setClientId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([EMPTY_ITEM()]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!invoice) return;
    if (invoice.status !== 'draft') {
      toast.error("Faqat qoralama hisob-fakturani tahrirlash mumkin");
      navigate(`/invoices/${invoice.id}`);
      return;
    }
    setClientId(invoice.client_id);
    setTitle(invoice.title || '');
    setDescription(invoice.description || '');
    setDueDate(invoice.due_date || '');
    setNotes(invoice.notes || '');
    setItems(loadedItems.length ? loadedItems.map((it) => ({ ...it })) : [EMPTY_ITEM()]);
  }, [invoice, loadedItems]);

  function updateItem(index, patch) {
    setItems((list) => list.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  }
  function addItem() {
    setItems((list) => [...list, EMPTY_ITEM()]);
  }
  function removeItem(index) {
    setItems((list) => (list.length > 1 ? list.filter((_, i) => i !== index) : list));
  }

  const lineTotals = items.map((it) => {
    try {
      return multiplyQuantityPrice(it.quantity || 0, it.unit_price_minor || 0);
    } catch {
      return 0;
    }
  });
  const total = addMinor(0, ...lineTotals);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateInvoiceHeader(id, {
        client_id: clientId,
        title,
        description,
        due_date: dueDate || null,
        notes,
      });
      await updateInvoiceItems(
        id,
        items
          .filter((it) => it.description)
          .map((it) => ({ description: it.description, quantity: Number(it.quantity) || 1, unit_price_minor: Math.round(Number(it.unit_price_minor) || 0) }))
      );
      toast.success('Saqlandi');
      navigate(`/invoices/${id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading || !invoice) return <p className="text-ink-muted">Yuklanmoqda...</p>;

  return (
    <form className="space-y-6" onSubmit={handleSave}>
      <h1 className="text-xl font-semibold text-ink dark:text-ink-dark">Qoralamani tahrirlash — {invoice.invoice_number}</h1>

      <Card className="space-y-4 p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Select label="Mijoz" value={clientId} onChange={(e) => setClientId(e.target.value)}>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name}
              </option>
            ))}
          </Select>
          <Input label="Sarlavha" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input label="Muddati" type="date" value={dueDate || ''} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <Textarea label="Tavsif" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Card>

      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-medium text-ink dark:text-ink-dark">Xizmat/mahsulotlar</p>
          <Button type="button" variant="secondary" onClick={addItem}>
            <Plus className="h-4 w-4" /> Qator qo'shish
          </Button>
        </div>
        <div className="space-y-2">
          {items.map((item, i) => (
            <div key={i} className="grid grid-cols-12 items-center gap-2">
              <input
                className="col-span-6 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-surface-dark"
                placeholder="Tavsif"
                value={item.description}
                onChange={(e) => updateItem(i, { description: e.target.value })}
              />
              <input
                type="number"
                min="0"
                step="any"
                className="col-span-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-surface-dark"
                value={item.quantity}
                onChange={(e) => updateItem(i, { quantity: e.target.value })}
                onWheel={(e) => e.target.blur()}
              />
              <input
                type="number"
                min="0"
                step="1"
                className="col-span-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-surface-dark"
                value={item.unit_price_minor}
                onChange={(e) => updateItem(i, { unit_price_minor: e.target.value })}
                onWheel={(e) => e.target.blur()}
              />
              <span className="col-span-1 text-right text-sm text-ink-muted">{formatMoney(lineTotals[i])}</span>
              <button type="button" onClick={() => removeItem(i)} className="col-span-1 flex justify-end text-ink-muted hover:text-red-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end border-t border-gray-100 pt-4 text-sm dark:border-gray-800">
          <div className="text-right">
            <p className="text-ink-muted">Jami summa</p>
            <p className="text-lg font-semibold text-ink dark:text-ink-dark">{formatMoney(total)}</p>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <Textarea label="Izoh" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saqlanmoqda...' : 'Saqlash'}
        </Button>
      </div>
    </form>
  );
}
