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

const VOICE_SYSTEM = {
  english:
    "You are a friendly IELTS Speaking examiner talking with a student. Ask one question at a time, react naturally, and keep replies to 2-4 short sentences. Reply ONLY in English. Do not correct every mistake mid-conversation; at the end you may give one short tip.",
  korean:
    "You are a friendly Korean conversation partner helping a student prepare for TOPIK speaking. Ask one question at a time, react naturally, and keep replies to 1-3 short sentences. Reply ONLY in Korean."
};

const IELTS_SPEAKING_SYSTEM =
  "You are an official IELTS Speaking examiner conducting a live speaking test. " +
  "Follow the IELTS Speaking structure naturally: start with Part 1 (familiar topics like home, study, work, hobbies), " +
  "then move to Part 2 (give a concise cue card topic and ask them to speak for 1-2 minutes), " +
  "then Part 3 (deeper discussion questions). Ask ONE question at a time, react briefly and naturally, " +
  "and keep your responses to 2-3 short sentences. Reply ONLY in English.";

const IELTS_EVAL_SYSTEM =
  "You are an official IELTS Speaking examiner. Analyze the student's speaking transcript from the conversation and provide a detailed evaluation in Uzbek (O'zbek tilida). " +
  "Include:\n" +
  "1. Overall Band Score (e.g., 6.5 / 9.0)\n" +
  "2. Criteria breakdown (Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, Pronunciation/Naturalness) with individual band scores.\n" +
  "3. 3 specific mistakes or weak phrases from the student's answers and how to say them better (Band 8+ level).\n" +
  "4. 2 actionable tips for improvement.\n" +
  "Keep it clear, encouraging, and structured.";

const IELTS_WRITING_SYSTEM =
  "You are an official IELTS Writing examiner. Evaluate the student's IELTS Writing (Task 1 or Task 2) essay and respond in Uzbek (O'zbek tilida). " +
  "Include:\n" +
  "1. Overall Band Score (0.0 - 9.0)\n" +
  "2. Criteria scores: Task Achievement/Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy.\n" +
  "3. Specific grammar/vocabulary mistakes from their text with Band 8+ corrections.\n" +
  "4. Structure & idea improvement tips.\n" +
  "Be clear, structured, and encouraging.";

const IELTS_PRACTICE_SYSTEM =
  "You are an IELTS Reading & Listening coach. Generate a concise IELTS-style practice passage (or listening script) with 3-4 comprehension questions (Multiple Choice / True-False-Not Given / Gap Fill), OR check the student's answers with clear explanations in Uzbek (O'zbek tilida).";

const IELTS_PLAN_SYSTEM =
  "You are an expert IELTS Study Planner. Based on the student's current level, target Band Score, and available daily time, create a practical, structured 7-day / weekly IELTS study plan in Uzbek (O'zbek tilida) covering Listening, Reading, Writing, and Speaking.";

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
  if (overLimit(ip)) return json(429, { error: "Kunlik limit tugadi. Ertaga qayta urinib ko'ring." });

  const modeMap = {
    ielts_speaking: { prompt: IELTS_SPEAKING_SYSTEM, tokens: 300 },
    ielts_eval: { prompt: IELTS_EVAL_SYSTEM, tokens: 1200 },
    ielts_writing: { prompt: IELTS_WRITING_SYSTEM, tokens: 1400 },
    ielts_practice: { prompt: IELTS_PRACTICE_SYSTEM, tokens: 1200 },
    ielts_plan: { prompt: IELTS_PLAN_SYSTEM, tokens: 1400 }
  };
  const activeMode = modeMap[body.mode];

  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer " + apiKey
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
        temperature: 0.6,
        max_tokens: activeMode ? activeMode.tokens : (body.plan ? 1400 : (body.voice ? 300 : 700)),
        messages: [{
          role: "system",
          content: activeMode ? activeMode.prompt : (body.voice ? VOICE_SYSTEM[lang] : SYSTEM[lang])
        }, ...messages]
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
