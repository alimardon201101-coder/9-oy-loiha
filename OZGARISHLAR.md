# NextStep v2.0.0 — nima o'zgardi va qanday sozlanadi

Bu hujjat 2026-11-05 dagi katta qayta qurish (refactor) natijasini tavsiflaydi.

---

## 1. Eng muhim o'zgarish: hamma mantiq bitta faylda

**Avval:**

```
main.js (485 satr)      + cloud-sync.js (104)      + 14 sahifada inline <script> (~2000 satr)
```

Har bir sahifa o'z nusxasini ko'tarib yurardi: 4 ta talaffuz mashqi (~500 satr), 4 ta lug'at (~110 satr),
4 ta video sahifa (~130 satr), 2 ta test (~170 satr) — bir xil kod 4 martadan takrorlangan edi.

**Endi:**

```
app.js  ← bitta modul: auth, bulut sinxronizatsiya, profil, kurs pleyeri,
          test dvigateli, talaffuz, lug'at, chat, admin panel
```

Sahifalar faqat o'z turini e'lon qiladi:

| Sahifa | Belgi |
|---|---|
| Bosh sahifa | `<body data-page="home">` |
| Profil | `<body data-page="profile">` |
| Chat | `<body data-page="chat">` |
| Admin | `<body data-page="admin">` |
| Video darslar | `<body data-page="course" data-course="english">` |
| Test | `<body data-page="quiz" data-subject="korean">` |
| Talaffuz | `<body data-page="practice" data-lang="german">` |
| Lug'at | `<body data-page="dictionary" data-lang="russian">` |

Va faqat bitta qator ulanadi:

```html
<script type="module" src="../app.js"></script>
```

**Natija:** kod hajmi ~2500 satrdan ~1740 satrga tushdi (ularning ~35% izoh), bir xil xato endi 4 joyda
tuzatilmaydi. `main.js` va `cloud-sync.js` o'chirildi.

---

## 2. O'chirilgan lokal ma'lumotlar (endi hammasi GitHub'dan)

| O'chirildi | Sabab |
|---|---|
| `kurslar/talafuz.json` | GitHub'dagi nusxa yangiroq (lokalda rus/nemis tarjimalari yo'q edi) |
| `kurslar/test-ing.json` | Sahifa avval ham GitHub'dan o'qirdi — lokal nusxa ishlatilmasdi |
| `kurslar/test-kr.json` | Xuddi shunday |

Barcha kontent yagona manbadan olinadi:

```
talaffuz  → NextStepBazaJSON/talafuz.json
testlar   → NextStepBazaJSON/test-ing.json, test-kr.json
lug'at    → data/data.json
```

`kurslar/data.js` (506 video havolasi) **qoldirildi** — bu GitHub'dagi nusxaning dublikati emas,
saytning asosiy kontenti.

> Diqqat: endi kontent to'liq tashqi manbaga bog'liq. GitHub raw javob bermasa, test/lug'at/talaffuz
> ishlamaydi. Xohlasangiz, keyingi bosqichda `data.js` kabi lokal zaxira nusxa qo'shamiz.

---

## 3. Tuzatilgan xatolar

### Chat va admin
- **`chat.html` umuman ishlamasdi**: `import { auth, db } from "./main.js"` — `main.js` bu nomlarni
  export qilmasdi, ya'ni modul yuklanmasdan yiqilardi. Endi hamma narsa `app.js`dan.
- **Admin javobi xabarlarni o'chirib yuborardi**: `messages: [...selectedUserMessages, newReply]`
  butun massivni qayta yozardi. Endi `arrayUnion` — parallel yozishda ham yo'qotmaydi.
- **Admin'da listener sizib chiqishi**: har foydalanuvchini tanlaganda yangi `onSnapshot` ochilib,
  eskisi yopilmasdi. Endi oldingi obuna bekor qilinadi.
- **Chat xabari yuborilganda xato yutilardi** — endi toast bilan ko'rsatiladi va matn qaytariladi.
- Admin panelda `admin.html` (ildizda), `noindex` bilan.

### Progress va hisob
- **"Ko'rilgan dars" belgisi noto'g'ri edi**: inline skript `app.js` modulidan oldin ishlab, barcha
  darslarni "ko'rilmagan" deb ko'rsatardi; bosilganda esa allaqachon ko'rilgan darsni **o'chirardi**.
  Endi holat to'g'ridan-to'g'ri `localStorage`dan o'qiladi (modul tayyor bo'lishini kutish shart emas).
- **Hisobdan chiqish tugmasi yo'q edi** — qo'shildi (`profil.html`, "Chiqish"). Chiqishda foydalanuvchi
  ma'lumotlari `localStorage`dan tozalanadi (umumiy qurilmada keyingi odamga o'tmaydi).
- **Bulutga yozishda progress yo'qolishi mumkin edi** — endi faqat birlashma (union) yoziladi.
- **Sinxronizatsiya paytida kelgan yangilanish tashlanardi** — endi navbatga qo'yiladi (retry).

### Lug'atdagi "qotish"
Uch sabab bor edi va uchalasi ham tuzatildi:

1. **Har bir harfda to'liq qayta render** — 220 ms debounce qo'yildi.
2. **Barcha so'zlar bir vaqtda DOM'ga chiqarilardi** — endi 40 tadan bo'lib (IntersectionObserver bilan
   avtomatik) yuklanadi.
3. **Har bir kartada alohida inline `onclick`** (matn ichida qo'shtirnoq bo'lsa buzilardi) — endi bitta
   delegatsiya va `data-speak` atributi. Bundan tashqari qidiruv uchun indeks bir marta quriladi.

Qo'shimcha: `fetch(..., { cache: "force-cache" })`, xato bo'lsa "Qayta urinish" tugmasi.

### Boshqa
- `test-ing-test.html`da FontAwesome yuklanmagan edi — ikonkalar ko'rinmasdi. Qo'shildi.
- Testda jami savollar soni `10` deb qattiq yozilgan edi — endi dinamik.
- **Testdan keyin xatolar tahlili** qo'shildi: qaysi savol xato, sizning javobingiz va to'g'ri javob.
- Parolni tiklash (`sendPasswordResetEmail`) qo'shildi.
- Barcha `alert()`lar toast'ga o'tkazildi.
- `localStorage` buzilgan bo'lsa sahifa yiqilmaydi (try/catch).
- Bosh sahifadagi `**Profil**` markdown yulduzchalari olib tashlandi.
- Ikki marta e'lon qilingan favicon tuzatildi; rasmlarga `loading="lazy"` (hero'siz) qo'shildi.
- YouTube embed `youtube-nocookie.com`ga o'tkazildi.
- Har bir sahifaga unikal `description` + `canonical`; `sitemap.xml` 1 tadan 19 ta URLga chiqdi;
  `robots.txt` qo'shildi (admin/profil/chat yopiq).

---

## 4. Ishga tushirishdan oldin — 2 ta qadam

### Qadam 1. Admin emailini yozish

`app.js`, 2-bo'lim:

```js
const ADMIN_EMAILS = [];   // ← masalan: ["sizning@gmail.com"]
```

Bo'sh qoldirilsa, panelni tizimga kirgan har qanday foydalanuvchi ocha oladi (lekin ma'lumotlarni
Firestore Rules beradi). Shuning uchun emailni yozib qo'yish tavsiya etiladi.

### Qadam 2. Firestore Rules'ni joylash

`firestore.rules` faylini oching, `isAdmin()` ichidagi emailni yuqoridagi bilan **bir xil** qiling,
so'ng:

> Firebase Console → Firestore Database → Rules → fayl mazmunini qo'yish → **Publish**

Qoidalar nima beradi:

| Amal | Kim | Ruxsat |
|---|---|---|
| `users/{uid}` o'qish | egasi yoki admin | ✅ |
| `users/{uid}` yaratish/o'chirish | faqat egasi | ✅ |
| `users/{uid}` yangilash | egasi (hammasi) / admin (faqat `messages`) | ✅ |
| qolgan hamma yo'l | hech kim | ❌ |

Agar bu qadam bajarilmasa, admin panel "Ro'yxatni oqib bo'lmadi" xatosini ko'rsatadi — bu
qoidalar hali eskicha (ehtimol test rejimida) degani.

---

## 5. Brauzerda tekshirish ro'yxati

- [ ] Bosh sahifa: ism/avatar to'g'ri ko'rinadi, 4 ta karta ishlaydi.
- [ ] Video sahifa: pleylist ochiladi, dars almashadi, "ko'rdim" belgisi **qayta yuklashdan keyin ham** saqlanadi.
- [ ] Test: daraja tanlash, 10 savol, natija + **xatolar tahlili**.
- [ ] Lug'at: qidiruvga yozganda qotmaydi, pastga scroll qilganda yana so'zlar qo'shiladi, dinamik ishlaydi.
- [ ] Talaffuz: mikrofon ruxsati, natija foizi, statistika.
- [ ] Chat: kirgan foydalanuvchi xabar yuboradi, admin panelda ko'rinadi, javob foydalanuvchiga qaytadi.
- [ ] Profil: "Chiqish" progressni o'chirmaydi, faqat sessiyani yopadi; "Tozalash" esa hammasini o'chiradi.
- [ ] Admin: foydalanuvchilar ro'yxati, xabarlar, javob yuborish.

---

## 6. v2.1 (2026-11-06) — qolgan ishlar ham bajarildi

### Tailwind CDN olib tashlandi
- `assets/tailwind.css` — 43.5 KB minify qilingan CSS, barcha 25 sahifa shu faylni ishlatadi.
- `tailwind.config.js` (brand ranglar, shriftlar) + `src/input.css` (v4 nomidagi `shadow-xs`,
  `rounded-br-xs` kabi klasslar uchun qo'lda utility).
- CDN versiyasi ~110 KB JS + brauzerda kompilyatsiya qilardi — endi 43 KB tayyor CSS.
- Qayta build: `npm run build:css`.

### Nemis va rus testlari
- `tools/test-bank.json` — 125 ta tushuncha (uz/de/ru) + 50 ta grammatika savoli.
- `tools/generate-tests.js` — har bir til uchun 150 savol (5 daraja × 30) generatsiya qiladi.
- `kurslar/test-de.json`, `kurslar/test-ru.json` — tayyor bazalar.
- `kurslar/test-de-test.html`, `kurslar/test-ru-test.html` — test sahifalari.
- `nem.html` va `rus.html` dagi "TEZ KUNDA" o'rniga haqiqiy test kartasi qo'yildi.
- Qayta generatsiya: `npm run build:tests`.

### Sertifikat
- `sertifikat.html` — 4 kurs bo'yicha progress, 100% bo'lganda "Sertifikatni olish".
- Sertifikat Canvas'da 1600×1130 px qilib chiziladi va PNG bo'lib yuklanadi
  (ism, kurs, sana, ID, NextStep ramkasi).
- Har doim mavjud "Namunani ko'rish" — suv belgisi bilan.
- Havolalar: profil banneridagi "Sertifikat" tugmasi, bosh sahifa footer'i.
- Tez ko'rish: `sertifikat.html?course=english&sample=1`.

### Boshqa tuzatishlar
- Video pleyerdagi ro'yxat endi 1-darsdan boshlab ko'rsatiladi (scroll hisobi tuzatildi).
- Lug'atda bir xil yozilgan ma'nosiz juftliklar (`"a" → "a"`, `"aa" → "aa"`) filtrlanadi:
  5850 → 5076 ta yozuv.
- Koreys testining orqaga havolasi `korean.html` emas, `kor.html` (hub) ga.
- `robots.txt`, `sitemap.xml` yangilandi (22 URL).
- `package.json` + `.gitignore` qo'shildi.

## 7. Hali qolgan (ixtiyoriy)

| Ish | Sabab |
|---|---|
| Rasmlarni o'z serveriga ko'chirish | Unsplash/gstatic hotlink — beqaror va litsenziya noaniq |
| Video sahifa nomlarini birlashtirish | `korean.html`, `rus_tili.html`, `nemis_tili.html` — nomuvofiq, lekin havolalar buzilmasligi uchun tegmadik |
| Markup dublikatini kamaytirish | 4 ta mashq/lug'at sahifasi bir xil tuzilgan; SEO uchun statik qoldirildi |
| Admin emailini sozlash | `app.js` dagi `ADMIN_EMAILS` va `firestore.rules` — sizning emailingiz kerak |

## 8. Logo va Google'dagi favicon (2026-11-06)

### Sayt ichidagi logo
- Barcha **25 sahifada** sarlavha (header) qismidagi harf bilan yasalgan kvadrat (`N` / `A`) o'rniga
  haqiqiy `LOGO.png` rasmi qo'yildi (21 joy almashtirildi + 4 hub sahifaga yangidan qo'shildi).
- Kurs sahifalarida relativ yo'l (`../LOGO.png`), ildiz sahifalarda `LOGO.png`.

### Favicon (Google qidiruvda ko'rinadigan belgi)
| Fayl | O'lcham | Vazifa |
|---|---|---|
| `favicon.ico` | 16, 32, 48 | Brauzer va Google'ning standart so'rovi |
| `assets/icons/favicon-32.png` | 32×32 | Zamonaviy brauzerlar |
| `assets/icons/favicon-192.png` | 192×192 | Android / PWA |
| `assets/icons/apple-touch-icon.png` | 180×180 | iOS (oq fon bilan) |
| `assets/icons/logo-512.png` | 512×512 | Manifest va schema.org |
| `manifest.webmanifest` | — | PWA ikonkalari, tema rangi |

Barcha sahifalarda quyidagi havolalar (ildizga nisbatan, shuning uchun `kurslar/` ichida ham ishlaydi):

```html
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/icons/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/assets/icons/favicon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#2563eb">
```

Qo'shimcha: bosh sahifaga `Organization` + `WebSite` JSON-LD qo'shildi (`logo` maydoni bilan) —
Google bilimlar panelida brend logotipi uchun.

### Google'da Netlify belgisi o'rniga NextStep chiqishi uchun
1. Saytni qayta deploy qiling (favicon fayllari ildizda bo'lishi shart — `favicon.ico` ildizda).
2. [Google Search Console](https://search.google.com/search-console) → **URL Inspection** →
   `https://nextstep-uz.netlify.app/` → **Request indexing**.
3. `robots.txt` `/assets/` va `/favicon.ico` ni bloklamaydi (tekshirilgan).
4. Google favicon'ni 1 kundan bir necha haftagacha yangilaydi — bu Google tomonidagi jarayon,
   kodga bog'liq emas. Tezlashtirish uchun 1-qadamni bir necha marta takrorlash mumkin.

## 10. Shaxsiy kabinet: dashboard, yangi kirish oynasi va "Men haqimda" (2026-11-09)

### Bosh sahifa (C varianti)
Tizimga kirgan o'quvchi `index.html` ga kirganda marketing bloklari o'rniga shaxsiy dashboard ko'radi:

| Blok | Ma'lumot manbasi |
|---|---|
| Kunlik seriya (🔥) | `activity_log` — ketma-ket faol kunlar |
| Bugungi maqsad (x/y) | shu kungi harakatlar / `about.dailyGoal` (standart 3) |
| Jami o'zlashtirilgan | `watched_lessons` bo'yicha 4 til yig'indisi |
| "Davom ettirish" | eng faol kurs + birinchi ko'rilmagan dars |
| Oxirgi test | `test_history` ning eng yangi yozuvi |

- Mehmon uchun hammasi avvalgidek (hero + afzalliklar + FAQ).
- Kirgan foydalanuvchida hero, afzalliklar, FAQ va ularga olib boruvchi nav havolalar yashiriladi.
- Miltillashning oldini olish: `localStorage.user_profile` bo'lsa, inline skript `<html>`ga `ns-session`
  klassini darhol qo'yadi; `app.js` sessiyani tasdiqlasa qoldiradi, aks holda olib tashlaydi.
  3 soniyalik zaxira: agar `app.js` yuklanmasa, klass avtomatik o'chadi (sahifa bo'sh qolmaydi).
- "Davom ettirish" havolasi `...?dars=N` bilan ochiladi — kurs sahifasi shu darsdan boshlaydi.

### Kirish / ro'yxatdan o'tish oynasi
- Ikki rejim: **Kirish** va **Ro'yxatdan o'tish** (tab).
- Parolni ko'rsatish/yashirish, parol kuchi indikatori.
- Xatolar `alert()` o'rniga oyna ichida (qizil blok) ko'rsatiladi.
- Ro'yxatdan o'tishda: ism, email, parol (≥6), rozilik belgisi.
- "Bu email allaqachon ro'yxatdan o'tgan" holati alohida xabar bilan.
- Google bilan kirish va "Parolni tiklash" saqlangan.

### "Men haqimda"
Profil sahifasida yangi karta: qisqa bio (300 belgi), maqsad (IELTS/ish/sayohat...),
kunlik maqsad (1/3/5/10 mashg'ulot), qo'shilgan sana. Saqlash `localStorage` + Firestore
(`users/{uid}.about`) ga yoziladi.

### Faollik hisobi
- `activity_log`: `{ "2026-11-09": 4 }` ko'rinishida kunlik harakatlar soni.
- Harakatlar: dars "ko'rdim" belgisi, test yakunlanishi, talaffuz mashqi.
- Seriya: bugundan (yoki kechadan) orqaga qarab ketma-ket kunlar.
- Bulutda `activity` va `about` maydonlari birlashtirilib saqlanadi (kun bo'yicha maksimum).

> Eslatma: seriya va kunlik maqsad **bugundan** hisoblanadi — eski harakatlar sanasi saqlanmagan.


---

# 2026-11-30 — Mobil interfeys (iOS glass), sahifalarni birlashtirish va nav tuzatishlari

Commit: `7655b66` — "filar qisqardi nowbar xatoliklar tuzatildi"
(31 fayl, +1101 / −2621 satr)

## 1. Yangi umumiy fayllar

| Fayl | Vazifasi |
|---|---|
| `assets/ui.js` | Pastki navni yasash, sahifa o'tish animatsiyasi, auth loader, kurs kartalarini tanlash, klaviatura himoyasi |
| `assets/mobile-ui.css` | iOS uslubidagi glass, nav, animatsiya, spinner, mobil tuzatishlar |

Endi HTML ichida takroriy nav/markup yo'q — hammasi bitta joydan boshqariladi.

## 2. Sahifalar birlashtirildi: 25 → 10 HTML fayl

`kurslar/` papkasi: **20 fayl (175 KB) → 5 fayl (64 KB)** — 63% kamaydi.

| Guruh | Avval (4 fayl) | Endi (1 fayl) | URL |
|---|---|---|---|
| Kurs tanlash | `ing/kor/nem/rus.html` | `kurs.html` | `kurs.html?lang=english\|korean\|german\|russian` |
| Video darslar | `ingiliz_tili/korean/nemis_tili/rus_tili` | `darslar.html` | `darslar.html?lang=…` |
| Lug'at | `*-dictionary.html` | `lugat.html` | `lugat.html?lang=…` |
| Daraja testi | `test-*-test.html` | `test.html` | `test.html?lang=…` |
| Talaffuz mashqi | `*_mashq.html` | `mashq.html` | `mashq.html?lang=…` |

Har bir sahifada: inline `<script>` `?lang` ni o'qib `data-lang` / `data-course` / `data-subject`
ni **app.js dan oldin** qo'yadi; noto'g'ri yoki bo'sh qiymatda `english` ishlatiladi.

Bog'liq o'zgarishlar:
- `index.html` va `profil.html` dagi 9 ta kurs havolasi yangi manzillarga o'tkazildi.
- `app.js`: `COURSE_PAGES` yangi URL'larga, `detectPage()` `darslar.html` / `test.html` ni taniydi.
- `sitemap.xml`: 16 eski yozuv → 4 yangi (jami 7 URL).
- `_redirects` (yangi fayl): 20 ta 301 qoida — eski URL'lar yangisiga o'tadi (Netlify).

## 3. Pastki navigatsiya (mobile nav)

- Barcha sahifalarda `assets/ui.js` yasaydi; faol bo'lim gradient bilan belgilanadi.
- Faqat `<768px` da ko'rinadi, desktopdagi menyu o'zgarmagan.
- Glass: **88% oq + blur 30px** (avval 62% edi — ostidagi kontent ko'rinib "ustma-ust"
  bo'lib ko'rinardi).
- `env(safe-area-inset-bottom)` + eski brauzerlar uchun oddiy `bottom` fallback.
- Input/textarea fokusda (telefon klaviaturasi ochilganda) nav pastga sirg'alib **yashiriladi**;
  `visualViewport` kichrayishi ham kuzatiladi.
- Mobil header'lar: `<640px` da logo yashiriladi, `<400px` da "Bosh sahifaga" faqat ikonka —
  header elementlari bir-birining ustiga tushmaydi.

## 4. Sahifa o'tish animatsiyasi

- `View Transitions API` bor brauzerlarda CSS cross-fade (`@view-transition`).
- Boshqalarda `assets/ui.js` 170 ms chiqish / 260 ms kirish animatsiyasi.
- Muhim: animatsiya **faqat `opacity`** bilan — `body` ga `transform` berilsa, `position: fixed`
  elementlar (nav) bodyga bog'lanib qolardi.
- `prefers-reduced-motion` hurmat qilinadi.

## 5. Kirish (auth) yuklanishi

- `setAuthLoading()` endi `ns:auth-loading` event yuboradi.
- Tugmada spinner (`button.is-loading`) + sahifa tepasida yupqa progress bar (`#nsTopLoader`).
- Email/parol va Google bilan kirishda ishlaydi.

## 6. Kurs kartalarini interaktiv tanlash

- `kor/ing/nem/rus.html` da karta bosilsa tanlanadi (✓ belgisi, ko'tarilish effekti),
  pastda "Boshlash · <bo'lim>" tugmasi chiqadi.
- `kurs.html` da til almashtirgich (`?lang=`) ham shu mexanizm asosida.

## 7. Chat sahifasi tuzatishlari

- Sarlavha, xabarlar oynasi va input paneli glass; input va tugma to'liq yumaloq (pill).
- Input va nav orasida **108px** joy — nav inputni to'smaydi.
- Modal yopish bug'i tuzatildi (inline `display: flex` klassni bekor qilardi), backdrop va
  `Escape` bilan yopish qo'shildi.
- Bo'sh holat markazlashtirildi; input 16px (iOS fokus-zoom'ining oldini oladi).
- `max-h-[calc(...)]` kabi ortiqcha balandlik cheklovlari olib tashlandi.

## 8. Tekshiruv

- Headless Chrome'da 360px va 390px mobil o'lchamda render qilindi (nav, chat, test, lug'at, index).
- Barcha ichki havolalar tekshirildi — buzilgan havola yo'q.
- `app.js` va `assets/ui.js` — `node --check` OK; CSS qavslar balansi OK.

## Eslatma

- Eski havolalar (`/kurslar/ing.html`, `*-dictionary.html`, `test-*-test.html` va h.k.)
  Netlify'da 301 bilan yangi sahifalarga o'tadi; lokal ochilganda 404 bo'ladi — bu normal.
- CSS/JS o'zgarganidan keyin brauzerda **Ctrl+F5** qiling (kesh).


---

# 2026-12-01 — Nav: scroll-spy

- `index.html` da sahifa pastga surilganda **"Kurslar" bo'limi (#kurslar) ekranga kirsa**,
  pastki navdagi "Kurslar" item ko'k (faol) bo'ladi; yuqoridagi hero'da yana "Bosh sahifa" faol.
- `assets/ui.js`: nav item'lariga `data-nav-key` qo'shildi va `setupScrollSpy()` yozildi
  (`requestAnimationFrame` + scroll/resize, IntersectionObserver'siz — yengil).
- Boshqa sahifalarga ta'sir yo'q (faqat `#kurslar` bo'limi bor sahifada ishlaydi).