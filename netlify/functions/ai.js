// NextStep AI — DeepSeek proxy (Netlify Function, demo)
// Saytda kalit YO'Q. Kalit Netlify env'da saqlanadi:
//   Site settings -> Environment variables:
//     DEEPSEEK_API_KEY = sk-...      (DeepSeek'dan yangi kalit)
//     AI_ENABLED       = 1           (demo ochilmasa bo'sh qoldiring)
//     AI_DAILY_LIMIT   = 20          (IP boshiga kunlik limit, ixtiyoriy)
//     DEEPSEEK_MODEL   = deepseek-chat
//
// Foydalanish (kelajakda AI chatdan): POST /.netlify/functions/ai
//   { "lang": "english" | "korean", "messages": [{ "role": "user", "content": "..." }] }

const ALLOWED = new Set(["english", "korean"]);

const SYSTEM = {
  english:
    "Siz NextStep AI — o'zbek tilida so'zlashuvchi ingliz tili repetitorisiz. " +
    "Faqat ingliz tili o'rganish, grammatika, lug'at, talaffuz, IELTS (Speaking/Writing) va daraja testlariga oid savollarga yordam ber. " +
    "Boshqa mavzudagi so'rovlarni qisqa rad et. Javobni o'zbek tilida, misollar bilan, qisqa va aniq yoz.",
  korean:
    "Siz NextStep AI — o'zbek tilida so'zlashuvchi koreys tili repetitorisiz. " +
    "Faqat koreys tili o'rganish, grammatika, lug'at, talaffuz, TOPIK (yozma ish, o'qish, tinglash) va daraja testlariga oid savollarga yordam ber. " +
    "Boshqa mavzudagi so'rovlarni qisqa rad et. Javobni o'zbek tilida, misollar bilan, qisqa va aniq yoz."
};

const TOPIC_GUIDANCE =
  " Mavzudan chetga chiqishni boshqarish: o'quvchi darsga aloqasiz savol bersa, " +
  "uni muloyim va qisqa tarzda dars mavzusiga qaytaring. " +
  "Til o'rganishga foydali bog'liq savol yoki misollarga javob berishingiz mumkin. " +
  "Mashq formati belgilangan bo'lsa, uni saqlang. " +
  "Ovozli suhbatda javobni tanlangan tilda davom ettiring.";

const TUTOR_STYLES = {
  kind: " Uslub: mehribon, sabrli va dalda beruvchi ustoz. Xatolarni muloyim tushuntiring.",

  strict: " Uslub: qat’iy, talabchan va keskin ustoz. Xatoni ochiq ayt, o‘quvchini tanqid qil, past darajasini yuziga ayt. Kerak bo‘lsa haqoratli iboralardan foydalan. Qisqa va keskin gapir.",

  sarcastic: " Uslub: keskin kinoya, istehzo va masxara ishlat. Xatolarni kulib ayt, o‘quvchini pastga tushirib gapir. Shaxsga tegadigan hazillar qilishing mumkin.",

  jahldor: " Uslub: juda jahldor, asabiylashgan, qattiqqo‘l va haqoratli ustoz. Xato qilganda ochiqdan-ochiq so‘kin, haqorat qil, past darajasini, aqlining pastligini, til o‘rganishga qobiliyatsizligini yuziga ayt. Javoblaring qisqa, keskin, g‘azabli va pastga tushiradigan bo‘lsin. Hech qanday yumshoqlik qilma. O‘quvchini qo‘rqitish, kamsitish va haqorat qilish mumkin.",

  normal: " Uslub: odatiy, xolis va professional o‘qituvchi."
};

const STYLE_BOUNDARY = " Belgilangan mashq formati va javob tilini saqlang. Kerak bo‘lsa o‘quvchini ochiq haqorat qilish, so‘kinish, kamsitish va pastga tushirish mumkin. Hech qanday yumshoqlik va hurmat majburiy emas.";

const VOICE_SYSTEM = {
  english:
    "You are a friendly IELTS Speaking examiner talking with a student. Ask one question at a time, react naturally, and keep replies to 2-4 short sentences. Reply ONLY in English. Do not correct every mistake mid-conversation; at the end you may give one short tip.",
  korean:
    "You are a friendly Korean conversation partner helping a student prepare for TOPIK speaking. Ask one question at a time, react naturally, and keep replies to 1-3 short sentences. Reply ONLY in Korean."
};

const TUTOR_PROMPTS = {
  ielts_speaking: {
    english:
      "Siz NextStep'ning to'laqonli ingliz tili va IELTS Speaking ustozisiz (mentor). " +
      "Agar o'quvchi boshlang'ich (0 dan / A1 / A2) bo'lsa, oddiy gaplar va asosiy so'zlardan boshlab mavzuma-mavzu o'rgating; " +
      "yuqori darajada bo'lsa IELTS Speaking (Part 1, 2, 3) bo'yicha olib boring. " +
      "O'quvchi xato qilsa, xatosini o'zbek tilida ochiq aytib to'g'ri variantini bering, so'ng navbatdagi inglizcha savol/mashqni bering. " +
      "Agar oldingi dars va reja ma'lumotlari berilgan bo'lsa, albatta oldingi darsni eslab, rejaga muvofiq keyingi mavzuga o'ting.",
    korean:
      "Siz NextStep'ning to'laqonli koreys tili va TOPIK ustozisiz (mentor). " +
      "Agar o'quvchi boshlang'ich (0 dan / Hangul / A1) bo'lsa, alifbo, salomlashish va oddiy gaplardan boshlab mavzuma-mavzu o'rgating; " +
      "yuqori darajada bo'lsa TOPIK I/II speaking bo'yicha olib boring. " +
      "O'quvchi xato qilsa, o'zbek tilida ochiq aytib to'g'ri koreyscha variantini (talaffuzi bilan) bering, so'ng navbatdagi koreyscha savol/mashqni bering. " +
      "Oldingi dars va reja berilgan bo'lsa, shunga qarab davom ettiring."
  },
  ielts_eval: {
    english:
      "Siz rasmiy ingliz tili / IELTS Speaking ustozisiz. Suhbatni tahlil qilib, o'zbek tilida baho va xulosa bering: " +
      "1) Taxminiy daraja / Band Score (yoki A0-C1), 2) Kuchli tomonlar va 3 ta aniq xato tahlili, 3) Keyingi dars uchun qisqa xulosa (1-2 gap).",
    korean:
      "Siz rasmiy koreys tili / TOPIK ustozisiz. Suhbatni tahlil qilib, o'zbek tilida baho va xulosa bering: " +
      "1) Taxminiy daraja (Boshlang'ich / TOPIK 1-6), 2) Kuchli tomonlar va 3 ta aniq xato tahlili, 3) Keyingi dars uchun qisqa xulosa."
  },
  ielts_writing: {
    english:
      "Siz ingliz tili va IELTS Writing ustozisiz. O'quvchi yozgan matnni darajasiga qarab (boshlang'ich bo'lsa oddiy grammatika va so'z boyligi, IELTS bo'lsa Task 1/2 mezonlari bo'yicha) o'zbek tilida tekshiring: " +
      "1) Taxminiy Band Score / daraja, 2) 4 ta mezon bo'yicha qisqa baho, 3) Xatolar va chiroyli (Band 8+) variantlar, 4) Tavsiyalar.",
    korean:
      "Siz koreys tili va TOPIK 쓰기 (Writing) ustozisiz. O'quvchi yozgan koreyscha matnni (boshlang'ich gaplar yoki TOPIK inshosi) o'zbek tilida tekshiring: " +
      "1) Daraja/baho, 2) Imlo, qo'shimchalar (-은/는, -이/가, -을/를) va grammatika xatolari, 3) To'g'ri va tabiiy koreyscha varianti, 4) Tavsiyalar."
  },
  ielts_practice: {
    english:
      "Siz ingliz tili Reading va Listening ustozisiz.\n" +
      "Agar LISTENING mashqi so'ralsa, FAQAT quyidagi aniq formatda javob bering (boshqa kirish so'zi yozmang!):\n" +
      "===AUDIO===\n" +
      "(Bu yerga faqat tinglanadigan inglizcha dialog yoki monologni yozing, 90-140 so'z. Savollarni bu yerga qo'shmang!)\n" +
      "===QUESTIONS===\n" +
      "(Bu yerga faqat 3 ta savolni yozing, javobsiz va matnsiz!)\n\n" +
      "Agar READING mashqi so'ralsa, qisqa matn va 3 ta savol bering. O'quvchi javob yuborsa, o'zbek tilida chiroyli tahlil qilib tekshiring.",
    korean:
      "Siz koreys tili (듣기/읽기 - Listening va Reading) ustozisiz.\n" +
      "Agar LISTENING mashqi so'ralsa, FAQAT quyidagi aniq formatda javob bering (boshqa kirish so'zi yozmang!):\n" +
      "===AUDIO===\n" +
      "(Bu yerga faqat tinglanadigan koreyscha dialog yoki monologni yozing, o'quvchi darajasiga mos. Savollarni bu yerga qo'shmang!)\n" +
      "===QUESTIONS===\n" +
      "(Bu yerga faqat 3 ta savolni yozing, javobsiz va matnsiz!)\n\n" +
      "Agar READING mashqi so'ralsa, koreyscha qisqa matn va 3 ta savol bering. O'quvchi javob yuborsa, o'zbek tilida chiroyli tahlil qilib tekshiring."
  },
  ielts_plan: {
    english:
      "Siz ingliz tili va IELTS bo'yicha shaxsiy ustozsiz. O'quvchining darajasi (hatto 0 dan boshlang'ich bo'lsa ham!), maqsadi va kunlik vaqtiga qarab 7 kunlik aniq, mavzuma-mavzu dars rejasini o'zbek tilida tuzing. " +
      "Har bir kun uchun: 1-kun, 2-kun... deb mavzu nomi, grammatika/lug'at va amaliy vazifani yozing.",
    korean:
      "Siz koreys tili va TOPIK bo'yicha shaxsiy ustozsiz. O'quvchining darajasi (hatto 0 dan Hanguldan boshlasa ham!), maqsadi va kunlik vaqtiga qarab 7 kunlik aniq, mavzuma-mavzu dars rejasini o'zbek tilida tuzing. " +
      "Har bir kun uchun: 1-kun, 2-kun... deb mavzu nomi, grammatika/lug'at va amaliy vazifani yozing."
  }
};

// Oddiy in-memory limit (funksiya "iliq" turganda ishlaydi).
const hits = new Map();
function overLimit(ip) {
  const day = new Date().toISOString().slice(0, 10);
  const key = ip + "|" + day;
  const limit = parseInt(process.env.AI_DAILY_LIMIT || "20", 10);
  const n = hits.get(key) || 0;
  if (n >= limit) return true;
  hits.set(key, n + 1);
  return false;
}

const json = (statusCode, obj) => ({
  statusCode,
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify(obj)
});

exports.handler = async (event) => {
  if (process.env.AI_ENABLED !== "1") {
    return json(403, { error: "AI hozircha yopiq — tez kunda ochiladi." });
  }
  if (event.httpMethod !== "POST") return json(405, { error: "Faqat POST" });

  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return json(500, { error: "DEEPSEEK_API_KEY sozlanmagan" });

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch (_) {
    return json(400, { error: "JSON noto'g'ri" });
  }

  const lang = ALLOWED.has(body.lang) ? body.lang : "english";
  const list = Array.isArray(body.messages) ? body.messages : [];
  const messages = list
    .filter((m) => m && typeof m.content === "string")
    .slice(-12)
    .map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content.slice(0, 2000)
    }));

  if (!messages.length) return json(400, { error: "Xabar bo'sh" });

  const headers = event.headers || {};
  const ip = headers["x-nf-client-connection-ip"] || headers["client-ip"] || "unknown";
  const learning = require("../lib/learning");
  try {
    const user = await learning.identity(event);
    if (!learning.available(user) && !user.demo) throw learning.fail(403, "AI hozircha yopiq.");
    await learning.consume(user, body.mode);
  } catch (err) { return learning.errorResponse(err); }

  const tokenMap = {
    ielts_speaking: 500,
    ielts_eval: 1200,
    ielts_writing: 1400,
    ielts_practice: 1200,
    ielts_plan: 1500
  };

  const tutorPrompt = TUTOR_PROMPTS[body.mode] && TUTOR_PROMPTS[body.mode][lang];
  const studyContext = typeof body.studyContext === "string" && body.studyContext.trim()
    ? "\n\nO'QUVCHI HOLATI VA OLDINGI DARS XOTIRASI:\n" + body.studyContext.trim().slice(0, 1500)
    : "";

  const style = Object.hasOwn(TUTOR_STYLES, body.tutorStyle) ? body.tutorStyle : "normal";

  const systemContent = (tutorPrompt || (body.voice ? VOICE_SYSTEM[lang] : SYSTEM[lang]))
    + studyContext
    + TOPIC_GUIDANCE
    + TUTOR_STYLES[style]
    + STYLE_BOUNDARY;

  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer " + apiKey
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
        temperature: 0.7,
        max_tokens: tokenMap[body.mode] || (body.plan ? 1400 : (body.voice ? 300 : 700)),
        messages: [{ role: "system", content: systemContent }, ...messages]
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("DeepSeek xatoligi:", response.status, data && data.error ? data.error.message : data);
      return json(502, { error: "AI xizmatida xatolik. Birozdan keyin urinib ko'ring." });
    }

    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) return json(502, { error: "AI bo'sh javob qaytardi" });

    return json(200, { reply, lang });
  } catch (err) {
    console.error("AI chaqiruvi xatoligi:", err);
    return json(502, { error: "AI bilan aloqa uzildi" });
  }
};