# PayPing

**"To'lovlarni unutmang. Moliyangizni nazorat qiling."**

PayPing — O'zbekiston bozori uchun frilanserlar va kichik bizneslarga
mo'ljallangan to'lov, hisob-faktura va qarzdorlikni boshqarish platformasi.
Bu reponing hozirgi holati — **MVP**: invoice → payment → qolgan qarz
jarayoni to'liq va ishonchli ishlaydi, qolgan bosqichlar pastda yozilgan.

## Qurilgan narsalar (Phase 1 + Phase 2)

**Asos:**
- React 18 + Vite + Tailwind CSS + React Router, toza papka tuzilmasi
  (`pages/`, `components/`, `hooks/`, `context/`, `lib/`).
- Supabase (`@supabase/supabase-js`) orqali autentifikatsiya, ma'lumotlar
  bazasi va RLS.
- Ro'yxatdan o'tish, kirish, parolni tiklash, himoyalangan marshrutlar,
  sessiyani saqlash.
- Onboarding: ish maydoni (tashkilot) nomi, faoliyat turi, telefon,
  valyuta, til.
- Sidebar (desktop) + mobil navigatsiya, yorug'/qorong'u rejim, minimal
  fintech dizayn (Stripe/Linear uslubida).
- Boshqaruv paneli: bazadan hisoblangan haqiqiy statistika (hardcode
  qilinmagan) — bu oy yig'ilgan summa, qarzdorlik, muddati o'tgan summa,
  undirish darajasi, oylik daromad grafigi, eng ko'p to'lagan mijozlar,
  muddati o'tgan hisob-fakturalar, tezkor amallar.
- Mijozlar: qo'shish/tahrirlash/arxivlash, qidirish/saralash, mijoz
  profili (jami hisoblangan, to'langan, qolgan qarz, hisob-fakturalar
  tarixi).

**Moliyaviy yadro (eng muhim qism):**
- Hisob-faktura yaratuvchisi: qatorlar (miqdor × narx), qoralama →
  yuborilgan → to'langan/qisman to'langan/muddati o'tgan/bekor qilingan
  holatlari, nusxalash, qoralamani o'chirish, PDF yuklab olish
  (PayPing brendi bilan), ommaviy ulashish havolasi (tasodifiy token,
  baza ID emas).
- To'lovlarni qayd etish: naqd/bank/Click/Payme/karta/boshqa, qisman va
  bir nechta to'lov, **hech qachon floatdan foydalanmaydi** — barcha
  summalar butun son (so'm) sifatida saqlanadi va hisoblanadi.
- Qarzdorlik paneli: qolgan balans, kechikish kunlari, filtrlash va
  saralash.
- Eslatmalar: standart o'zbekcha shablon ([AMOUNT]/[DUE_DATE]), xabarni
  nusxalash, WhatsApp/Telegram orqali ochish (faqat qo'lda — avtomatik
  yuborish emas), tarix.
- Minimal tahlil sahifasi (holat bo'yicha taqsimot, asosiy ko'rsatkichlar).

### Moliyaviy xavfsizlik qoidalari (qanday amalga oshirilgan)

Barchasi `supabase/migrations/0001_init.sql` ichida, **server tomonida**:

- Pul har doim butun son (minor unit) sifatida saqlanadi — hech qanday
  `numeric`/`float` pul ustunlarida ishlatilmaydi.
- `invoice_items.total_minor` va `invoices.subtotal_minor/total_minor`
  trigger orqali avtomatik hisoblanadi — klient hech qachon jami summani
  o'zi yuborolmaydi.
- `invoices.status` faqat `compute_invoice_status()` funksiyasi orqali
  hosil bo'ladi (draft/cancelled — inson qo'lda chiqarmaguncha o'zgarmas
  holatlar; qolganlari har safar summadan va muddatdan qayta hisoblanadi).
- To'lovlar **faqat** `record_payment()` RPC orqali yoziladi: invoice
  qatori `FOR UPDATE` bilan qulflanadi (poyga holatidan himoya),
  summa serverda tekshiriladi (musbat, qolgan qarzdan oshmaydi),
  `idempotency_key` orqali takroriy yuborish oldini oladi.
- To'lovlar **hech qachon** tahrirlanmaydi yoki o'chirilmaydi — tuzatish
  kerak bo'lsa, alohida `payment_adjustments` yozuvi orqali amalga
  oshiriladi (audit uchun iz qoladi).
- Har bir jadval Row Level Security bilan himoyalangan — foydalanuvchi
  faqat o'z tashkilotiga tegishli ma'lumotlarni ko'radi/yoza oladi
  (`is_org_member()` SECURITY DEFINER funksiyasi orqali, frontend
  filterlashga ishonilmaydi).
- Ommaviy hisob-faktura havolasi (`get_public_invoice`) faqat
  tasodifiy token bo'yicha, maxsus funksiya orqali, atigi kerakli
  maydonlarni qaytaradi — to'lovlar yoki boshqa hisob-fakturalar hech
  qachon ochiq bo'lmaydi.

## O'rnatish

```bash
npm install
cp .env.example .env
```

`.env` faylida Supabase loyihangizning URL va anon key'ini kiriting
(Supabase dashboard → Project Settings → API).

Supabase loyihasida migratsiyani ishga tushiring:

```bash
# Supabase CLI o'rnatilgan bo'lsa:
supabase link --project-ref <your-project-ref>
supabase db push

# yoki supabase/migrations/0001_init.sql faylini
# Supabase Dashboard → SQL Editor orqali to'g'ridan-to'g'ri ishga tushiring.
```

Keyin ishga tushiring:

```bash
npm run dev       # development server
npm run build     # production build
npm run test      # vitest (pul va holat hisob-kitob testlari)
```

> Supabase loyihasiz ilova ochiladi, lekin login/signup va barcha
> ma'lumotlar bilan ishlaydigan sahifalar ishlamaydi — bu kutilgan holat.

## Asosiy jarayonni sinab ko'rish

1. `/signup` orqali ro'yxatdan o'ting → onboarding orqali ish maydoni
   yarating.
2. "Mijozlar" bo'limida bitta mijoz qo'shing.
3. "Hisob-faktura yaratish" tugmasi orqali mijoz uchun 1-2 qatorli
   hisob-faktura yarating va "Yaratish va yuborish" tugmasini bosing.
4. Hisob-faktura sahifasida "To'lov qayd etish" orqali qisman to'lov
   kiriting — qolgan qarz to'g'ri kamayishini tekshiring.
5. Yana bir to'lov kiritib, balans nolga tushganda holat avtomatik
   "To'langan" ga o'zgarishini tekshiring.
6. "PDF" tugmasi orqali hisob-fakturani yuklab oling, "Ulashish" orqali
   ommaviy havolani oching (yangi, autentifikatsiyasiz oynada).
7. "Qarzdorlik" sahifasida boshqa (to'lanmagan) hisob-fakturalar ro'yxatda
   ko'rinishini tekshiring.
8. "Eslatmalar" sahifasida xabarni nusxalang yoki WhatsApp/Telegram orqali
   oching.

## Keyingi bosqichlar

Quyidagilar ataylab ushbu bosqichga kiritilmagan (sxema zaxirasi
`recurring_invoices`, `notifications`, `subscriptions`,
`subscription_transactions`, `audit_logs` jadvallarida tayyor, lekin UI
yo'q):

- **Phase 4:** To'liq moliyaviy tahlil (daromad manbai, to'lov usuli
  bo'yicha taqsimot), CSV eksport, takroriy hisob-fakturalar (haftalik/
  oylik/choraklik/yillik, avtomatik generatsiya, backend scheduler orqali).
- **Phase 5:** Narxlash sahifasi, PayPing obunasi (trial/active/past_due/
  cancelled/expired), tarif cheklovlarini serverda majburlash, Click va
  Payme orqali **PayPing obunasi** uchun to'lov (mijoz to'lovlari uchun
  emas — ular hali ham qo'lda qayd etiladi).
- Click/Payme rasmiy integratsiyasi (checkout, callback tekshiruvi,
  idempotent callback qayta ishlash) — rasmiy hujjatlarsiz (`docs.payme.uz`,
  `docs.click.uz`) va merchant hisobisiz amalga oshirilmaydi.
- Eslatmalarni avtomatik yuborish (hozircha faqat qo'lda WhatsApp/Telegram
  havolasi tayyorlanadi).
- `audit_logs` jadvaliga real audit yozuvlarini yozish (hozircha faqat
  sxema bor).
- Muddati o'tgan holatni har kecha avtomatik yangilaydigan scheduled
  job (hozir holat faqat yozuv ustida har safar qayta hisoblanadi; UI
  esa har doim joriy sanaga nisbatan "jonli" holatni ko'rsatadi).
