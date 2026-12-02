import { formatMoney, formatDate } from './format';

export const DEFAULT_REMINDER_TEMPLATE =
  "Assalomu alaykum! Sizning PayPing hisob-fakturangiz bo'yicha [AMOUNT] to'lov qoldig'i mavjud. Iltimos, to'lovni [DUE_DATE] sanasigacha amalga oshirishingizni so'raymiz. Rahmat!";

export function renderReminderMessage(template, { amountMinor, currency, dueDate }) {
  return template
    .replaceAll('[AMOUNT]', formatMoney(amountMinor, currency))
    .replaceAll('[DUE_DATE]', formatDate(dueDate));
}

export function normalizePhoneForWhatsapp(phone) {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  return digits;
}

export function buildWhatsappLink(phone, message) {
  const digits = normalizePhoneForWhatsapp(phone);
  const text = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function buildTelegramLink(message) {
  // Telegram's share deep-link does not support a phone-number target for
  // non-contacts, so we open the share sheet with the message pre-filled.
  return `https://t.me/share/url?url=&text=${encodeURIComponent(message)}`;
}
