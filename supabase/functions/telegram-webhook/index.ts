// Receives updates from Telegram (set as the bot's webhook URL). Its only
// job here is the /start <code> linking handshake: a PayPing user opens
// https://t.me/<bot>?start=<their org's link code> from Settings, Telegram
// sends that as a /start command to this webhook, and we match the code
// to an organization and remember its chat_id so the daily reminder job
// knows where to send that organization's messages.
import { createClient } from 'npm:@supabase/supabase-js@2';

async function sendTelegramMessage(chatId: number | string, text: string) {
  const token = Deno.env.get('TELEGRAM_BOT_TOKEN');
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set');
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
  });
  if (!res.ok) throw new Error(`Telegram sendMessage failed: ${res.status} ${await res.text()}`);
  return res.json();
}

Deno.serve(async (req) => {
  const expectedSecret = Deno.env.get('TELEGRAM_WEBHOOK_SECRET');
  const gotSecret = req.headers.get('x-telegram-bot-api-secret-token');
  if (expectedSecret && gotSecret !== expectedSecret) {
    return new Response('forbidden', { status: 403 });
  }

  try {
    const update = await req.json().catch(() => null);
    const message = update?.message;
    const text: string | undefined = message?.text;
    const chatId = message?.chat?.id;
    console.log('incoming update', JSON.stringify({ text, chatId }));

    if (!text || !chatId) {
      return new Response('ok');
    }

    const match = text.match(/^\/start\s+([a-zA-Z0-9]+)/);
    if (!match) {
      return new Response('ok');
    }
    const code = match[1];

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SB_SECRET_KEY');
    console.log('env check', { hasUrl: Boolean(supabaseUrl), hasServiceKey: Boolean(serviceKey) });

    const supabase = createClient(supabaseUrl!, serviceKey!);

    const { data: org, error } = await supabase
      .from('organizations')
      .update({ telegram_chat_id: chatId })
      .eq('telegram_link_code', code)
      .select('id, name')
      .maybeSingle();

    console.log('update result', JSON.stringify({ org, error, code }));

    if (error || !org) {
      try {
        await sendTelegramMessage(
          chatId,
          "Havola eskirgan yoki noto'g'ri. PayPing ilovasidagi Sozlamalar sahifasidan qaytadan urinib ko'ring."
        );
      } catch (sendErr) {
        console.error('failed to send invalid-code reply', sendErr);
      }
      return new Response('ok');
    }

    try {
      await sendTelegramMessage(
        chatId,
        `✅ <b>${org.name}</b> PayPing'ga ulandi!\n\nEndi to'lov muddati yaqinlashgan yoki o'tgan hisob-fakturalar haqida shu yerga eslatma kelib turadi.`
      );
    } catch (sendErr) {
      console.error('org linked but confirmation send failed', sendErr);
    }

    return new Response('ok');
  } catch (err) {
    console.error('webhook handler crashed', err);
    return new Response('ok'); // always 200 so Telegram doesn't hammer retries
  }
});
