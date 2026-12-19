const L = require("../lib/learning");
const B = require("../lib/mock-bank");
const crypto = require("node:crypto");
const { fail } = L;
const hash = s => crypto.createHash("sha256").update(s).digest("hex").slice(0, 32);
const accountRef = (db, uid) => db.collection("learning_accounts").doc(uid);
function increment(a, key) { return { ...(a.stats || {}), [key]: (a.stats?.[key] || 0) + 1 }; }
async function status(db, user) {
 const ref = accountRef(db, user.uid);
 return db.runTransaction(async tx => {
  const a = (await tx.get(ref)).data() || {}, now = Date.now();
  if (a.plan && a.plan !== "free" && a.expiresAt && a.expiresAt - now <= 3 * 86400000) {
   const key = String(a.expiresAt) + (a.expiresAt <= now ? ":expired" : ":soon");
   if (a.reminderKey !== key) {
    a.reminderKey = key;
    a.notice = { id: key, text: a.expiresAt <= now ? "Obunangiz muddati tugadi. Davom ettirish uchun admin bilan bog‘lanib, to‘lovni yangilang." : "Obunangiz muddati yaqin kunlarda tugaydi. Yangilash uchun admin bilan bog‘laning.", at: now };
    tx.set(ref, { reminderKey: key, notice: a.notice }, { merge: true });
   }
  }
  return { ...L.publicAccount(a, now), available: L.available(user), admin: user.admin };
 });
}
async function adminAction(db, user, b) {
 if (!user.admin) throw fail(403, "Faqat admin uchun.");
 if (b.action === "adminList") {
  const [{ auth }, usersSnap, accounts] = [L.services(), await db.collection("users").get(), await db.collection("learning_accounts").get()];
  const profiles = new Map(usersSnap.docs.map(d => [d.id, d.data()]));
  const amap = new Map(accounts.docs.map(d => [d.id, d.data()]));
  const result = [];
  let token;
  do {
   const page = await auth.listUsers(1000, token);
   for (const u of page.users) {
    const p = profiles.get(u.uid) || {}, a = amap.get(u.uid) || {};
    const watched = Object.values(p.watched_lessons || {}).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0);
    result.push({ uid: u.uid, email: u.email || "", name: u.displayName || p.displayName || "",
      registered: u.metadata.creationTime, lastSignIn: u.metadata.lastSignInTime,
      watched, tests: Array.isArray(p.test_history) ? p.test_history.length : 0,
      activity: Object.values(p.activity || {}).reduce((n, v) => n + (Number(v) || 0), 0),
      lastActive: a.lastActive || null, ...L.publicAccount(a) });
   }
   token = page.pageToken;
  } while (token);
  return { users: result };
 }
 if (!["assign", "notice"].includes(b.action) || typeof b.uid !== "string" || !b.uid || b.uid.includes("/")) throw fail(400, "So‘rov noto‘g‘ri.");
 const target = await L.services().auth.getUser(b.uid).catch(() => { throw fail(404, "Foydalanuvchi topilmadi."); });
 const ref = accountRef(db, b.uid), now = Date.now();
 if (b.action === "assign") {
  if (!Object.hasOwn(L.LIMITS, b.plan)) throw fail(400, "Tarif noto‘g‘ri.");
  await db.runTransaction(async tx => {
   const a = (await tx.get(ref)).data() || {};
   const base = Number(a.expiresAt) > now && a.plan === b.plan ? a.expiresAt : now;
   const expiresAt = b.plan === "free" ? null : L.monthAfter(base);
   tx.set(ref, { uid: b.uid, email: target.email || "", name: target.displayName || "", plan: b.plan, expiresAt,
    reminderKey: "", notice: { id: crypto.randomUUID(), text: b.plan === "free" ? "Obuna Free tarifiga o‘zgartirildi." : "Oylik obunangiz faollashtirildi.", at: now } }, { merge: true });
  });
 } else {
  const text = String(b.text || "").trim().slice(0, 1000);
  if (!text) throw fail(400, "Xabar matnini kiriting.");
  await ref.set({ uid: b.uid, email: target.email || "", notice: { id: crypto.randomUUID(), text, at: now } }, { merge: true });
 }
 return { ok: true };
}
async function cards(db, user, b) {
 L.requireLearning(user);
 const ref = accountRef(db, user.uid), col = ref.collection("cards");
 if (b.action === "cards") {
  const snap = await col.orderBy("createdAt", "desc").limit(500).get();
  return { cards: snap.docs.map(d => ({ id: d.id, ...d.data() })) };
 }
 const now = Date.now();
 if (b.action === "cardSave") {
  const word = String(b.word || "").trim().slice(0, 120), meaning = String(b.meaning || "").trim().slice(0, 240);
  if (!word || !meaning || !["english", "korean"].includes(b.lang)) throw fail(400, "So‘z va tarjimani kiriting.");
  const id = hash(b.lang + "|" + word.toLowerCase()), card = col.doc(id);
  await db.runTransaction(async tx => {
   const [a, c] = await Promise.all([tx.get(ref), tx.get(card)]);
   if (c.exists) throw fail(409, "Bu so‘z avval saqlangan.");
   tx.set(card, { word, meaning, lang: b.lang, createdAt: now, dueAt: now, streak: 0 });
   tx.set(ref, { uid: user.uid, email: user.email, stats: increment(a.data() || {}, "cardsSaved"), lastActive: now }, { merge: true });
  });
  return { ok: true };
 }
 if (typeof b.id !== "string" || !/^[a-f0-9]{32}$/.test(b.id)) throw fail(400, "Kartochka noto‘g‘ri.");
 const card = col.doc(b.id);
 if (b.action === "cardDelete") { await card.delete(); return { ok: true }; }
 if (b.action === "cardReview") {
  if (typeof b.known !== "boolean") throw fail(400, "Javob noto‘g‘ri.");
  await db.runTransaction(async tx => {
   const [a, c] = await Promise.all([tx.get(ref), tx.get(card)]);
   if (!c.exists) throw fail(404, "Kartochka topilmadi.");
   const streak = b.known ? Math.min((c.data().streak || 0) + 1, 5) : 0;
   const days = [0, 1, 3, 7, 14, 30][streak];
   tx.update(card, { streak, dueAt: now + (days ? days * 86400000 : 600000), reviewedAt: now });
   tx.set(ref, { uid: user.uid, stats: increment(a.data() || {}, "cardReviews"), lastActive: now }, { merge: true });
  });
  return { ok: true };
 }
 throw fail(400, "Noma’lum amal.");
}
async function mock(db, user, b) {
 L.requireLearning(user);
 const col = db.collection("learning_attempts"), now = Date.now();
 if (b.action === "mockStart") {
  if (!["ielts", "topik1", "topik2"].includes(b.kind)) throw fail(400, "Test turi noto‘g‘ri.");
  const ref = col.doc();
  const a = { uid: user.uid, kind: b.kind, index: 0, startedAt: now, deadline: now + B.sections(b.kind)[0].minutes * 60000, answers: {}, scores: [], done: false };
  await ref.set(a);
  return { id: ref.id, ...view(a) };
 }
 if (b.action === "mockHistory") {
  const s = await col.where("uid", "==", user.uid).get();
  return { attempts: s.docs.map(d => ({ id: d.id, kind: d.data().kind, startedAt: d.data().startedAt, done: d.data().done, result: d.data().result || null })).sort((a,c) => c.startedAt-a.startedAt).slice(0,30) };
 }
 if (typeof b.id !== "string" || !/^[a-zA-Z0-9]{20}$/.test(b.id)) throw fail(400, "Test topilmadi.");
 const ref = col.doc(b.id), acct = accountRef(db, user.uid);
 return db.runTransaction(async tx => {
  const [s, ac] = await Promise.all([tx.get(ref), tx.get(acct)]);
  if (!s.exists || s.data().uid !== user.uid) throw fail(404, "Test topilmadi.");
  const a = s.data(), parts = B.sections(a.kind);
  if (a.done) return { id: ref.id, ...view(a) };
  const expired = now >= a.deadline;
  if (["mockSave", "mockNext"].includes(b.action) && !expired) {
   const section = parts[a.index], valid = new Set((section.groups || []).flatMap(g => g.questions.map(q => q.id)));
   const incoming = b.answers && typeof b.answers === "object" ? b.answers : {};
   const clean = {};
   for (const [k,v] of Object.entries(incoming)) {
    if (valid.has(k) && Number.isInteger(v) && v >= 0 && v < 4) clean[k] = v;
    if (section.tasks && /^task[0-9]$/.test(k) && Number(k.slice(4)) < section.tasks.length && typeof v === "string") clean[k] = v.slice(0,20000);
   }
   a.answers = clean;
  }
  if (expired || b.action === "mockNext") {
   const section = parts[a.index];
   const score = section.groups ? B.grade(section, a.answers) : { completed: Object.values(a.answers).filter(Boolean).length, tasks: section.tasks.length };
   if (section.tasks && !expired && Number.isFinite(b.selfScore)) {
    const max = a.kind === "topik2" ? 100 : 9;
    if (b.selfScore >= 0 && b.selfScore <= max) score.selfScore = b.selfScore;
   }
   a.scores.push({ type: section.type, ...score });
   a.index++; a.answers = {};
   if (a.index >= parts.length) {
    a.done = true;
    const band = n => n >= 39 ? 9 : n >= 37 ? 8.5 : n >= 35 ? 8 : n >= 32 ? 7.5 : n >= 30 ? 7 : n >= 26 ? 6.5 : n >= 23 ? 6 : n >= 18 ? 5.5 : n >= 16 ? 5 : n >= 13 ? 4.5 : n >= 10 ? 4 : n >= 6 ? 3 : 2;
    let overall = null;
    if (a.kind === "ielts") {
     const objective = a.scores.filter(x => x.total).map(x => band(x.correct));
     const subjective = a.scores.filter(x => x.type === "writing" || x.type === "speaking").map(x => x.selfScore);
     if (subjective.every(Number.isFinite) && subjective.length === 2) overall = Math.round((objective.reduce((x,y)=>x+y,0)+subjective.reduce((x,y)=>x+y,0))/2)/2;
     a.result = { overall, bands: objective, scores: a.scores };
    } else {
     const obj = a.scores.filter(x=>x.total).map(x=>Math.round(x.correct/x.total*100));
     const writing = a.scores.find(x=>x.type==="writing")?.selfScore;
     const total = a.kind === "topik1" ? obj.reduce((x,y)=>x+y,0) : Number.isFinite(writing) ? obj.reduce((x,y)=>x+y,0)+writing : null;
     const level = total === null ? null : a.kind === "topik1" ? total>=140?2:total>=80?1:0 : total>=230?6:total>=190?5:total>=150?4:total>=120?3:0;
     a.result = { total, level, scores: a.scores };
    }
    tx.set(acct, { uid: user.uid, stats: increment(ac.data() || {}, "mocksCompleted"), lastActive: now }, { merge: true });
   } else a.deadline = now + parts[a.index].minutes * 60000;
  }
  tx.set(ref, a);
  return { id: ref.id, ...view(a) };
 });
}
function view(a) {
 return { kind: a.kind, index: a.index, done: a.done, deadline: a.deadline, answers: a.answers,
  scores: a.scores, result: a.result || null, section: a.done ? null : B.visible(B.sections(a.kind)[a.index]) };
}
exports.handler = async event => {
 try {
  if (event.httpMethod !== "POST") throw fail(405, "Faqat POST.");
  const user = await L.identity(event), b = await L.bodyOf(event), { db } = L.services();
  if (b.action === "status") return L.json(200, await status(db, user));
  if (["adminList","assign","notice"].includes(b.action)) return L.json(200, await adminAction(db, user, b));
  if (["cards","cardSave","cardDelete","cardReview"].includes(b.action)) return L.json(200, await cards(db, user, b));
  if (["mockStart","mockHistory","mockSave","mockNext","mockResume"].includes(b.action)) return L.json(200, await mock(db, user, b));
  throw fail(400, "Noma’lum amal.");
 } catch (e) { return L.errorResponse(e); }
};
