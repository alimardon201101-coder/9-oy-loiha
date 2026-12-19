const { initializeApp, getApps, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

function services() {
  if (!getApps().length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT sozlanmagan");
    const account = JSON.parse(raw);
    if (account.private_key) account.private_key = account.private_key.replace(/\\n/g, "\n");
    initializeApp({ credential: cert(account) });
  }
  return { auth: getAuth(), db: getFirestore() };
}
const ADMIN = "alimardon201101@gmail.com";
const DEMO = new Set([ADMIN, "gulhayox92@gmail.com"]);
const LIMITS = { free: 10, pro: 50, vip: 200 };
const day = (now = Date.now()) => new Date(now + 5 * 3600000).toISOString().slice(0, 10);
function effective(a = {}, now = Date.now()) {
  return Object.hasOwn(LIMITS, a.plan) && a.plan !== "free" && Number(a.expiresAt) > now ? a.plan : "free";
}
function monthAfter(now) {
  const d = new Date(now + 5 * 3600000);
  const date = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(date, last));
  return d.getTime() - 5 * 3600000;
}
function fail(status, message) { return Object.assign(new Error(message), { status }); }
async function identity(event) {
  const token = (event.headers.authorization || event.headers.Authorization || "").match(/^Bearer (.+)$/)?.[1];
  if (!token) throw fail(401, "Avval hisobingizga kiring.");
  let user;
  try { user = await services().auth.verifyIdToken(token, true); }
  catch (err) { if (err.message.includes("FIREBASE_SERVICE_ACCOUNT")) throw err; throw fail(401, "Kirish muddati tugagan. Qayta kiring."); }
  const email = String(user.email || "").toLowerCase();
  return { uid: user.uid, email, name: user.name || "", admin: user.email_verified === true && email === ADMIN,
    demo: user.email_verified === true && DEMO.has(email) };
}
function available(user) { return process.env.LEARNING_ENABLED === "1" || user.admin; }
function requireLearning(user) { if (!available(user)) throw fail(403, "Bu imkoniyat hozircha yopiq."); }
function publicAccount(a = {}, now = Date.now()) {
  const plan = effective(a, now);
  const used = a.day === day(now) ? (a.used || 0) : 0;
  return { plan, assignedPlan: a.plan || "free", expiresAt: a.expiresAt || null, limit: LIMITS[plan],
    used, total: a.total || 0, stats: a.stats || {}, notice: a.notice || null };
}
async function consume(user, mode) {
  const { db } = services();
  const ref = db.collection("learning_accounts").doc(user.uid);
  await db.runTransaction(async tx => {
    const snap = await tx.get(ref), a = snap.data() || {}, now = Date.now();
    const state = publicAccount(a, now);
    if (state.used >= state.limit) throw fail(429, "Kunlik limit tugadi. Ertaga qayta urinib ko‘ring.");
    const kind = ["ielts_eval", "ielts_writing"].includes(mode) ? "checks" : "lessons";
    const stats = { ...(a.stats || {}), [kind]: (a.stats?.[kind] || 0) + 1 };
    tx.set(ref, { uid: user.uid, email: user.email, name: user.name, day: day(now),
      used: state.used + 1, total: (a.total || 0) + 1, stats, lastActive: now }, { merge: true });
  });
}
async function bodyOf(event) {
  try { const b = JSON.parse(event.body || "{}"); if (!b || typeof b !== "object" || Array.isArray(b)) throw Error(); return b; }
  catch (_) { throw fail(400, "JSON noto‘g‘ri."); }
}
const json = (statusCode, data) => ({ statusCode, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, body: JSON.stringify(data) });
function errorResponse(err) {
  if (!err.status) console.error("Learning service:", err.message);
  return json(err.status || 503, { error: err.status ? err.message : "Xizmat sozlanmagan yoki vaqtincha ishlamayapti." });
}
module.exports = { services, identity, available, requireLearning, publicAccount, consume, bodyOf, json, errorResponse, fail, day, monthAfter, LIMITS };
