import { jsPDF } from 'jspdf';
import { formatMoney, formatDate } from './format';

// Generates a simple, professional PayPing-branded invoice PDF and
// triggers a browser download. No external assets are required.
export function downloadInvoicePdf({ invoice, organization, client, items }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const left = 48;
  let y = 56;

  doc.setFontSize(20);
  doc.setTextColor(37, 99, 235);
  doc.text('PayPing', left, y);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text("To'lovlarni unutmang.", left, y + 16);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text(`Hisob-faktura №${invoice.invoice_number}`, 400, y, { align: 'right' });
  doc.setFontSize(9);
  doc.text(`Sana: ${formatDate(invoice.issue_date)}`, 400, y + 14, { align: 'right' });
  doc.text(`Muddati: ${formatDate(invoice.due_date)}`, 400, y + 26, { align: 'right' });

  y += 56;
  doc.setDrawColor(226, 232, 240);
  doc.line(left, y, 547, y);
  y += 24;

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('KIMDAN', left, y);
  doc.text('KIMGA', 300, y);
  y += 14;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text(organization?.name || '—', left, y);
  doc.text(client?.full_name || '—', 300, y);
  y += 14;
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  if (organization?.phone) doc.text(organization.phone, left, y);
  if (client?.phone) doc.text(client.phone, 300, y);

  y += 30;
  doc.setFillColor(246, 247, 249);
  doc.rect(left, y, 499, 20, 'F');
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.text('Tavsif', left + 8, y + 14);
  doc.text('Miqdor', 340, y + 14);
  doc.text('Narx', 410, y + 14);
  doc.text('Jami', 500, y + 14, { align: 'right' });
  y += 30;

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  for (const item of items) {
    doc.text(item.description, left + 8, y);
    doc.text(String(item.quantity), 340, y);
    doc.text(formatMoney(item.unit_price_minor, invoice.currency), 410, y);
    doc.text(formatMoney(item.total_minor, invoice.currency), 500, y, { align: 'right' });
    y += 20;
  }

  y += 10;
  doc.line(left, y, 547, y);
  y += 24;

  const remaining = Math.max(0, invoice.total_minor - invoice.paid_minor);
  const rows = [
    ['Jami summa', invoice.total_minor],
    ["To'langan", invoice.paid_minor],
    ['Qolgan qarz', remaining],
  ];
  for (const [label, value] of rows) {
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(label, 380, y);
    doc.setTextColor(15, 23, 42);
    doc.text(formatMoney(value, invoice.currency), 500, y, { align: 'right' });
    y += 18;
  }

  if (invoice.notes) {
    y += 20;
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(doc.splitTextToSize(invoice.notes, 499), left, y);
  }

  doc.save(`PayPing-${invoice.invoice_number}.pdf`);
}
