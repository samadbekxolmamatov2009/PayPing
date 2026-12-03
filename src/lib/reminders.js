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
  // Telegram has no WhatsApp-style "message this phone number" deep link —
  // the best any integration can do is open the app's own share sheet,
  // pre-filled, and let the person pick who to forward it to. The
  // https://t.me/share/url form routes through telegram.org in a desktop
  // browser (it only works reliably inside Telegram's own web client), so
  // use the tg:// scheme instead: on any device that has the Telegram app
  // installed — the overwhelming majority of this market — the OS hands
  // this straight to the app instead of opening a browser tab at all.
  return `tg://msg_url?url=&text=${encodeURIComponent(message)}`;
}
