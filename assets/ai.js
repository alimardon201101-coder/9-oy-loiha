/* NextStep AI — demo (2026-12-14)
   - AI tugmasi va "tez kunda / narxlar / to'lov" modali (barcha sahifalarda)
   - Navbatga yozilish -> Firestore ai_waitlist
   - Admin panelda ai_waitlist ro'yxati (data-page="admin")
   AI kaliti brauzerda EMAS: netlify/functions/ai.js (process.env.DEEPSEEK_API_KEY).
*/
(function () {
  "use strict";
  const doc = document;
  const FB = "https://www.gstatic.com/firebasejs/10.8.0/";
  const CFG = {
    apiKey: "AIzaSyDwb4toeX4PoN9ohgALvxh2y-QV-brQTcY",
    authDomain: "nextstep-c412a.firebaseapp.com",
    projectId: "nextstep-c412a",
    storageBucket: "nextstep-c412a.firebasestorage.app",
    messagingSenderId: "495834942368",
    appId: "1:495834942368:web:e664520653a3f132be32c5"
  };
  const ADMIN = "alimardon201101@gmail.com";
  const AI_USERS = new Set([ADMIN, "gulhayox92@gmail.com"]);
  const canUseAi = (email) => AI_USERS.has((email || "").toLowerCase());

  async function fb() {
    const a = await import(FB + "firebase-app.js");
    const f = await import(FB + "firebase-firestore.js");
    const app = a.getApps().length ? a.getApps()[0] : a.initializeApp(CFG);
    return { db: f.getFirestore(app), f };
  }

  function injectStyle() {
    if (doc.getElementById("nsAiStyle")) return;
    const st = doc.createElement("style");
    st.id = "nsAiStyle";
    st.textContent = `
#nsAiFab{position:fixed;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:46;display:inline-flex;align-items:center;gap:8px;padding:12px 16px;border:0;border-radius:9999px;background:linear-gradient(135deg,#3b82f6,#2563eb 60%,#1d4ed8);color:#fff;font:800 13px/1 inherit;box-shadow:0 14px 34px rgba(37,99,235,.45);cursor:pointer;transition:transform .15s ease}
#nsAiFab:active{transform:scale(.95)}
#nsAiFab svg{width:18px;height:18px}
@media(min-width:768px){#nsAiFab{right:24px;bottom:24px}}
@media(max-width:767px){body[data-page="chat"] #nsAiFab{display:none}}
#nsAiModal{position:fixed;inset:0;z-index:100;display:none;align-items:flex-end;justify-content:center;background:rgba(15,23,42,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);padding:0}
#nsAiModal.is-open{display:flex}
.nsAiBox{width:100%;max-width:560px;max-height:92vh;overflow-y:auto;background:#fff;border-radius:28px 28px 0 0;padding:20px 18px 28px;box-shadow:0 -20px 50px rgba(15,23,42,.3);animation:nsAiUp .25s cubic-bezier(.2,.8,.2,1)}
@media(min-width:640px){#nsAiModal{align-items:center;padding:16px}.nsAiBox{border-radius:28px;padding:24px}}
@keyframes nsAiUp{from{transform:translateY(30px);opacity:.4}to{transform:none;opacity:1}}
.nsAiHead{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:6px}
.nsAiTitle{font-size:20px;font-weight:900;color:#0f172a;letter-spacing:-.02em;margin:0}
.nsAiBadge{display:inline-block;margin-top:4px;padding:3px 9px;border-radius:9999px;background:#fef3c7;color:#b45309;font-size:10px;font-weight:800;letter-spacing:.03em}
.nsAiClose{border:0;background:#f1f5f9;color:#64748b;width:32px;height:32px;border-radius:9999px;font-size:16px;cursor:pointer;flex:0 0 32px}
.nsAiSub{font-size:13px;color:#64748b;margin:6px 0 14px;line-height:1.5}
.nsAiPlans{display:grid;gap:8px;margin-bottom:14px}
.nsAiPlan{border:1px solid #e2e8f0;border-radius:18px;padding:12px 14px}
.nsAiPlan.pro{border-color:#bfdbfe;background:#eff6ff;position:relative}
.nsAiPlan h4{margin:0 0 2px;font-size:14px;font-weight:800;color:#0f172a}
.nsAiPlan .price{font-size:18px;font-weight:900;color:#2563eb}
.nsAiPlan .price small{font-size:11px;color:#64748b;font-weight:600}
.nsAiPlan ul{margin:6px 0 0;padding:0;list-style:none;font-size:12px;color:#475569;line-height:1.55}
.nsAiPop{position:absolute;top:-9px;right:12px;background:#2563eb;color:#fff;font-size:10px;font-weight:800;padding:3px 8px;border-radius:9999px}
.nsAiForm{display:grid;gap:8px;margin:4px 0 12px}
.nsAiForm input{width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #e2e8f0;border-radius:14px;font:600 15px/1.2 inherit;color:#0f172a;background:#f8fafc}
.nsAiForm input:focus{outline:none;border-color:#2563eb;background:#fff}
.nsAiBtn{width:100%;border:0;border-radius:9999px;padding:14px;background:linear-gradient(135deg,#3b82f6,#2563eb 60%,#1d4ed8);color:#fff;font:800 14px/1 inherit;cursor:pointer}
.nsAiBtn:disabled{opacity:.55}
.nsAiMsg{font-size:12px;font-weight:700;text-align:center;margin-top:6px;min-height:16px}
.nsAiMsg.ok{color:#059669}.nsAiMsg.err{color:#e11d48}
.nsAiPay{margin-top:10px;border-top:1px solid #f1f5f9;padding-top:12px;font-size:12px;color:#64748b;line-height:1.6}
.nsAiPay b{color:#0f172a}
.nsAiPay a{color:#2563eb;font-weight:800;text-decoration:none}
.nsAiNote{font-size:11px;color:#94a3b8;margin-top:10px;line-height:1.5}
#nsAiWaitlist{padding:14px}
#nsAiWaitlist h4{margin:0 0 8px;font-size:13px;font-weight:800;color:#0f172a}
.nsAiWl{display:grid;gap:6px;grid-template-columns:1fr;font-size:12px}
@media(min-width:640px){.nsAiWl{grid-template-columns:1fr 1fr}}
.nsAiWl div{border:1px solid #e2e8f0;border-radius:12px;padding:8px 10px;display:flex;justify-content:space-between;gap:8px}
`;
    doc.head.appendChild(st);
  }

  function svgSpark() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"/></svg>';
  }

  function planCard(name, price, per, items, pro) {
    return `<div class="nsAiPlan${pro ? " pro" : ""}">${pro ? '<span class="nsAiPop">Tavsiya</span>' : ""}
      <h4>${name}</h4>
      <div class="price">${price}<small>${per}</small></div>
      <ul>${items.map((i) => `<li>• ${i}</li>`).join("")}</ul>
    </div>`;
  }

  function openModal() {
    injectStyle();
    let m = doc.getElementById("nsAiModal");
    if (!m) {
      m = doc.createElement("div");
      m.id = "nsAiModal";
      m.innerHTML = `
        <div class="nsAiBox" role="dialog" aria-modal="true" aria-label="NextStep AI">
          <div class="nsAiHead">
            <div>
              <h3 class="nsAiTitle">NextStep AI</h3>
              <span class="nsAiBadge">DEMO · TEZ KUNDA</span>
            </div>
            <button type="button" class="nsAiClose" aria-label="Yopish">✕</button>
          </div>
          <p class="nsAiSub">Ingliz va koreys tillari uchun shaxsiy AI repetitor: IELTS Speaking/Writing va TOPIK yozma ishlarini baholaydi, xatolarni tahlil qiladi, shaxsiy o'quv reja tuzadi.</p>
          <div class="nsAiPlans">
            ${planCard("Free (Bepul)", "0 so'm", "", ["Kuniga 5 ta xabar", "Ingliz va koreys: asosiy suhbat, lug'at, tarjima"], false)}
            ${planCard("NextStep Pro", "29 000 so'm", " / oy", ["Kuniga 60 ta xabar", "Xatolarni chuqur tahlil qilish", "Grammatika izohi, darajaga mos testlar"], true)}
            ${planCard("NextStep Max", "49 000 so'm", " / oy", ["Kuniga 200 ta xabar (fair use)", "IELTS Speaking/Writing baholash", "TOPIK insho tekshirish, shaxsiy o'quv rejasi"], false)}
          </div>
          <p class="nsAiSub" style="margin-top:0"><b>Birinchi 500 foydalanuvchiga bepul.</b> Ro'yxatga yoziling — AI ochilganda birinchi bo'lib siz sinab ko'rasiz.</p>
          <form class="nsAiForm" id="nsAiForm">
            <input id="nsAiName" type="text" placeholder="Ismingiz" required maxlength="60" autocomplete="name">
            <input id="nsAiContact" type="text" placeholder="Telegram username yoki telefon" required maxlength="80">
            <button class="nsAiBtn" type="submit" id="nsAiSubmit">Navbatga yozilish</button>
            <div class="nsAiMsg" id="nsAiMsg"></div>
          </form>
          <div class="nsAiPay">
            <b>To'lov qanday amalga oshiriladi?</b><br>
            1. Tarifni tanlaysiz (Pro yoki Max).<br>
            2. <a href="./chat.html">Admin chat</a> orqali yozib, tarifni aytasiz.<br>
            3. To'lov Payme yoki Click orqali amalga oshiriladi (karta raqami chatda beriladi).<br>
            4. Chekni chatga yuborasiz — 5 daqiqada obuna ochiladi.
          </div>
          <p class="nsAiNote">AI hozircha foydalanuvchilarga yopiq. Model: DeepSeek (server orqali). Preparat: API kalit serverda saqlanadi.</p>
        </div>`;
      doc.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target === m) closeModal(); });
      m.querySelector(".nsAiClose").addEventListener("click", closeModal);
      doc.getElementById("nsAiForm").addEventListener("submit", submitWaitlist);
    }
    m.classList.add("is-open");
    const name = doc.getElementById("nsAiName");
    if (name) name.focus();
    doc.addEventListener("keydown", escClose);
  }
  function escClose(e) { if (e.key === "Escape") closeModal(); }
  function closeModal() {
    const m = doc.getElementById("nsAiModal");
    if (m) m.classList.remove("is-open");
    doc.removeEventListener("keydown", escClose);
  }

  async function submitWaitlist(e) {
    e.preventDefault();
    const btn = doc.getElementById("nsAiSubmit");
    const msg = doc.getElementById("nsAiMsg");
    const name = doc.getElementById("nsAiName").value.trim();
    const contact = doc.getElementById("nsAiContact").value.trim();
    if (!name || !contact) return;
    btn.disabled = true; msg.className = "nsAiMsg"; msg.textContent = "Yuborilmoqda...";
    try {
      const { db, f } = await fb();
      await f.addDoc(f.collection(db, "ai_waitlist"), { name, contact, source: location.pathname, createdAt: f.serverTimestamp() });
      msg.className = "nsAiMsg ok";
      msg.textContent = "Rahmat! Siz navbatga qo'shildingiz — AI ochilganda xabar beramiz.";
      btn.textContent = "Yuborildi ✓";
      if (window.localStorage) try { localStorage.setItem("ns_ai_wait", "1"); } catch (_) {}
    } catch (err) {
      msg.className = "nsAiMsg err";
      msg.textContent = "Xatolik: " + (err && err.message ? err.message : "qayta urinib ko'ring");
      btn.disabled = false;
    }
  }

  /* ---------------- Admin: AI navbat ro'yxati ---------------- */
  async function adminList() {
    const box = doc.getElementById("aiWaitlistContainer");
    if (!box) return;
    const a = await import(FB + "firebase-auth.js");
    const auth = a.getAuth();
    a.onAuthStateChanged(auth, async (user) => {
      if (!user || (user.email || "").toLowerCase() !== ADMIN) {
        box.innerHTML = '<p class="text-xs text-slate-400 p-2">Faqat admin uchun.</p>';
        return;
      }
      try {
        const { db, f } = await fb();
        const snap = await f.getDocs(f.collection(db, "ai_waitlist"));
        const rows = [];
        snap.forEach((d) => rows.push(d.data()));
        rows.sort((x, y) => (y.createdAt?.seconds || 0) - (x.createdAt?.seconds || 0));
        const cnt = doc.getElementById("aiWaitlistCount");
        if (cnt) cnt.textContent = rows.length + " / 500";
        box.innerHTML = '<div class="nsAiWl">' + (rows.length
          ? rows.map((r) => `<div><b>${String(r.name || "").replace(/[<>&"]/g, "")}</b><span>${String(r.contact || "").replace(/[<>&"]/g, "")}</span></div>`).join("")
          : '<p class="text-xs text-slate-400 p-2">Hozircha navbatda hech kim yo\'q.</p>') + "</div>";
      } catch (err) {
        box.innerHTML = '<p class="text-xs text-rose-500 p-2">Yuklanmadi: ' + (err.message || err) + "</p>";
      }
    });
  }


  /* ================= Admin uchun AI murabbiy (so'rovnoma + reja) ================= */
  let ADMIN_OK = false;

  function appStyles() {
    injectStyle();
    if (doc.getElementById("nsAiAppStyle")) return;
    const s = doc.createElement("style");
    s.id = "nsAiAppStyle";
    s.textContent = `
.nsAiQ{display:grid;gap:10px;margin-top:8px}
.nsAiQ label{display:grid;gap:4px;font-size:12px;font-weight:700;color:#334155}
.nsAiQ select,.nsAiQ input[type="date"],.nsAiQ input[type="text"]{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #e2e8f0;border-radius:12px;font:600 14px/1.2 inherit;color:#0f172a;background:#f8fafc}
.nsAiQ fieldset{border:1px solid #e2e8f0;border-radius:12px;padding:8px 10px;margin:0}
.nsAiQ legend{font-size:12px;font-weight:700;color:#334155;padding:0 4px}
.nsAiChecks{display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px;font-weight:600;color:#334155}
.nsAiChecks label{display:flex;align-items:center;gap:6px;font-weight:600}
.nsAiOut{white-space:pre-wrap;font-size:13px;line-height:1.65;color:#0f172a;background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:14px;margin-top:4px}
.nsAiOut h4{margin:0 0 6px;font-size:13px}
.nsAiOut:empty{display:none}
`;
    doc.head.appendChild(s);
  }

  async function askAI(lang, content, plan) {
    const r = await fetch("/.netlify/functions/ai", {
      method: "POST",
      headers: await (await import("/assets/learning-api.js")).headers(),
      body: JSON.stringify({ lang, plan: !!plan, messages: [{ role: "user", content }] })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
    return d.reply;
  }

  function openApp() {
    appStyles();
    let m = doc.getElementById("nsAiAppModal");
    if (!m) {
      m = doc.createElement("div");
      m.id = "nsAiModal";
      m.id = "nsAiAppModal";
      m.style.cssText = "position:fixed;inset:0;z-index:100;display:none;align-items:flex-end;justify-content:center;background:rgba(15,23,42,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);padding:0";
      m.innerHTML = `
        <div class="nsAiBox" role="dialog" aria-modal="true" aria-label="AI murabbiy">
          <div class="nsAiHead">
            <div>
              <h3 class="nsAiTitle">AI murabbiy</h3>
              <span class="nsAiBadge">IELTS &amp; TOPIK · ADMIN DEMO</span>
            </div>
            <button type="button" class="nsAiClose" aria-label="Yopish">✕</button>
          </div>
          <p class="nsAiSub">So'rovnomani to'ldiring — sizga 4 haftalik shaxsiy o'quv rejasi tayyorlanadi.</p>
          <form class="nsAiQ" id="nsAiQuiz">
            <label>Til
              <select id="qLang"><option value="english">Ingliz tili (IELTS)</option><option value="korean">Koreys tili (TOPIK)</option></select>
            </label>
            <label>Maqsad
              <select id="qGoal">
                <option>IELTS 6.5</option><option>IELTS 7.0+</option><option>TOPIK 3</option><option>TOPIK 4</option><option>TOPIK 5-6</option><option>Umumiy darajani oshirish</option>
              </select>
            </label>
            <label>Imtihon sanasi (bo'lmasa bo'sh qoldiring)
              <input type="date" id="qDate">
            </label>
            <label>Hozirgi daraja
              <select id="qLevel"><option>Boshlang'ich (A1)</option><option>A2</option><option>B1</option><option>B2</option><option>C1</option></select>
            </label>
            <fieldset>
              <legend>Qiyin bo'limlar</legend>
              <div class="nsAiChecks">
                <label><input type="checkbox" value="Speaking"> Speaking</label>
                <label><input type="checkbox" value="Writing"> Writing</label>
                <label><input type="checkbox" value="Reading"> Reading</label>
                <label><input type="checkbox" value="Listening"> Listening</label>
                <label><input type="checkbox" value="Grammatika"> Grammatika</label>
                <label><input type="checkbox" value="Lug'at"> Lug'at</label>
              </div>
            </fieldset>
            <label>Kuniga ajratadigan vaqt
              <select id="qTime"><option>15 daqiqa</option><option selected>30 daqiqa</option><option>60 daqiqa</option><option>2 soat</option></select>
            </label>
            <label>Qo'shimcha izoh
              <input type="text" id="qNote" placeholder="Masalan: ish bilan bandman, kechqurun o'qiyman">
            </label>
            <button class="nsAiBtn" type="submit" id="nsAiGo">Reja tuzish</button>
            <div class="nsAiOut" id="nsAiOut"></div>
          </form>
          <button type="button" id="nsAiVoiceBtn" class="nsAiBtn" style="margin-top:8px">🎙 Ovozli suhbat (IELTS / TOPIK)</button>
        </div>`;
      doc.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target === m) closeApp(); });
      m.querySelector(".nsAiClose").addEventListener("click", closeApp);
      doc.getElementById("nsAiQuiz").addEventListener("submit", submitQuiz);
      doc.getElementById("nsAiVoiceBtn").addEventListener("click", openVoice);
    }
    m.style.display = "flex";
    doc.addEventListener("keydown", escApp);
  }
  function escApp(e) { if (e.key === "Escape") closeApp(); }
  function closeApp() {
    const m = doc.getElementById("nsAiAppModal");
    if (m) m.style.display = "none";
    doc.removeEventListener("keydown", escApp);
  }

  async function submitQuiz(e) {
    e.preventDefault();
    const btn = doc.getElementById("nsAiGo");
    const out = doc.getElementById("nsAiOut");
    const lang = doc.getElementById("qLang").value;
    const weak = Array.from(doc.querySelectorAll(".nsAiChecks input:checked")).map((i) => i.value);
    const goal = doc.getElementById("qGoal").value;
    const date = doc.getElementById("qDate").value;
    const level = doc.getElementById("qLevel").value;
    const time = doc.getElementById("qTime").value;
    const note = doc.getElementById("qNote").value.trim();
    const content =
      "So'rovnoma javoblari:\n" +
      "- Til: " + (lang === "english" ? "Ingliz tili (IELTS)" : "Koreys tili (TOPIK)") + "\n" +
      "- Maqsad: " + goal + "\n" +
      "- Imtihon sanasi: " + (date || "belgilanmagan") + "\n" +
      "- Hozirgi daraja: " + level + "\n" +
      "- Qiyin bo'limlar: " + (weak.length ? weak.join(", ") : "ko'rsatilmagan") + "\n" +
      "- Kuniga vaqt: " + time + "\n" +
      "- Izoh: " + (note || "yo'q") + "\n\n" +
      "Shu javoblar asosida 4 haftalik shaxsiy o'quv rejasini tuz: har hafta uchun maqsad, kunlik vazifalar vaqtga moslab, qaysi bo'limlarga ko'proq urg'u berish, NextStep bo'limlari (video darslar, testlar, lug'at, talaffuz) qanday ishlatilishi, natijani qanday tekshirish. O'zbek tilida, qisqa va aniq bandlar bilan yoz.";

    btn.disabled = true;
    btn.textContent = "Reja tayyorlanmoqda...";
    out.textContent = "";
    try {
      const reply = await askAI(lang, content, true);
      out.textContent = reply;
    } catch (err) {
      out.textContent = "Xatolik: " + (err && err.message ? err.message : "qayta urinib ko'ring");
    } finally {
      btn.disabled = false;
      btn.textContent = "Reja tuzish";
    }
  }

  function initAuthGate(tries) {
    tries = tries || 0;
    import(FB + "firebase-auth.js").then(function (a) {
      if (!a.getApps().length) throw new Error("app yo'q");
      a.onAuthStateChanged(a.getAuth(a.getApps()[0]), function (user) {
        ADMIN_OK = !!user && canUseAi(user.email);
        const label = doc.getElementById("nsAiFabLabel");
        if (label) label.textContent = ADMIN_OK ? "AI" : "Tez kunda";
      });
    }).catch(function () {
      if (tries < 5) window.setTimeout(function () { initAuthGate(tries + 1); }, 600);
    });
  }

  function storedEmail() {
    try { return String((JSON.parse(localStorage.getItem("user_profile") || "{}").email) || "").toLowerCase(); }
    catch (_) { return ""; }
  }

  /* ================= Ovozli suhbat (admin) ================= */
  let VOICE_ON = false;
  let VOICE_REC = null;
  let VOICE_HIST = [];
  let VOICE_LANG = "english";
  let VOICE_BUSY = false;

  function voiceStyles() {
    appStyles();
    if (doc.getElementById("nsAiVoiceStyle")) return;
    const s = doc.createElement("style");
    s.id = "nsAiVoiceStyle";
    s.textContent = `
.nsVoiceBox{width:100%;max-width:560px;max-height:92vh;display:flex;flex-direction:column;background:#fff;border-radius:28px 28px 0 0;overflow:hidden;box-shadow:0 -20px 50px rgba(15,23,42,.3)}
@media(min-width:640px){.nsVoiceBox{border-radius:28px}}
.nsVoiceHead{padding:18px 18px 10px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.nsVoiceLog{flex:1;min-height:160px;max-height:46vh;overflow-y:auto;padding:10px 16px;display:flex;flex-direction:column;gap:8px;background:#f8fafc}
.nsVoiceMsg{padding:10px 13px;border-radius:16px;font-size:13px;line-height:1.5;max-width:88%}
.nsVoiceMsg.me{align-self:flex-end;background:#2563eb;color:#fff;border-bottom-right-radius:6px}
.nsVoiceMsg.ai{align-self:flex-start;background:#fff;border:1px solid #e2e8f0;color:#0f172a;border-bottom-left-radius:6px}
.nsVoiceFoot{padding:14px 16px calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;flex-direction:column;align-items:center;gap:8px;border-top:1px solid #f1f5f9}
.nsVoiceMic{width:68px;height:68px;border-radius:9999px;border:0;background:#2563eb;color:#fff;font-size:24px;box-shadow:0 12px 28px rgba(37,99,235,.4);cursor:pointer}
.nsVoiceMic.on{background:#e11d48;animation:nsPulse 1.2s ease-in-out infinite}
@keyframes nsPulse{50%{transform:scale(1.06)}}
.nsVoiceState{font-size:12px;font-weight:700;color:#64748b;text-align:center}
`;
    doc.head.appendChild(s);
  }

  function addVoiceMsg(text, who) {
    const log = doc.getElementById("nsVoiceLog");
    if (!log) return;
    const d = doc.createElement("div");
    d.className = "nsVoiceMsg " + (who === "me" ? "me" : "ai");
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  }

  function setVoiceState(t) {
    const el = doc.getElementById("nsVoiceState");
    if (el) el.textContent = t;
  }

  function speak(text, lang, done) {
    if (!window.speechSynthesis) { done && done(); return; }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "english" ? "en-US" : "ko-KR";
      u.rate = 0.95;
      u.onend = function () { done && done(); };
      u.onerror = function () { done && done(); };
      window.speechSynthesis.speak(u);
    } catch (_) { done && done(); }
  }

  function startVoiceRec() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setVoiceState("Brauzer ovozni taniy olmaydi. Chrome yoki Edge'da oching.");
      return;
    }
    if (VOICE_BUSY) return;
    if (VOICE_REC) { try { VOICE_REC.abort(); } catch (_) {} }
    const rec = new SR();
    rec.lang = VOICE_LANG === "english" ? "en-US" : "ko-KR";
    rec.interimResults = false;
    rec.continuous = false;
    VOICE_REC = rec;
    setVoiceState("Gapiring... (tinglayapman)");
    rec.onresult = function (e) {
      const text = (e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript || "").trim();
      if (text) handleVoiceText(text);
    };
    rec.onerror = function (e) {
      if (e && e.error === "not-allowed") {
        VOICE_ON = false;
        setVoiceState("Mikrofon ruxsati berilmadi.");
        const m = doc.getElementById("nsVoiceMic"); if (m) m.classList.remove("on");
      } else if (VOICE_ON) {
        setVoiceState("Eshitilmadi — yana gapiring");
      }
    };
    rec.onend = function () {
      if (VOICE_ON && !VOICE_BUSY) window.setTimeout(startVoiceRec, 400);
    };
    try { rec.start(); } catch (_) {}
  }

  async function handleVoiceText(text) {
    if (VOICE_BUSY) return;
    VOICE_BUSY = true;
    addVoiceMsg(text, "me");
    VOICE_HIST.push({ role: "user", content: text });
    if (VOICE_HIST.length > 16) VOICE_HIST = VOICE_HIST.slice(-16);
    setVoiceState("AI javob tayyorlayapti...");
    try {
      const r = await fetch("/.netlify/functions/ai", {
        method: "POST",
        headers: await (await import("/assets/learning-api.js")).headers(),
        body: JSON.stringify({ lang: VOICE_LANG, voice: true, messages: VOICE_HIST })
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
      const reply = String(d.reply || "").trim();
      VOICE_HIST.push({ role: "assistant", content: reply });
      addVoiceMsg(reply, "ai");
      setVoiceState("AI gapiryapti...");
      speak(reply, VOICE_LANG, function () {
        VOICE_BUSY = false;
        if (VOICE_ON) { setVoiceState("Gapiring... (tinglayapman)"); startVoiceRec(); }
      });
    } catch (err) {
      VOICE_BUSY = false;
      addVoiceMsg("Xatolik: " + (err && err.message ? err.message : "qayta urinib ko'ring"), "ai");
      setVoiceState("Xatolik — " + (err && err.message ? err.message : ""));
      if (VOICE_ON) window.setTimeout(startVoiceRec, 800);
    }
  }

  function stopVoice() {
    VOICE_ON = false;
    if (VOICE_REC) { try { VOICE_REC.abort(); } catch (_) {} }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (_) {} }
    const m = doc.getElementById("nsVoiceMic");
    if (m) m.classList.remove("on");
    setVoiceState("To'xtatildi");
  }

  function openVoice() {
    voiceStyles();
    closeApp();
    let m = doc.getElementById("nsAiVoiceModal");
    if (!m) {
      m = doc.createElement("div");
      m.id = "nsAiVoiceModal";
      m.style.cssText = "position:fixed;inset:0;z-index:101;display:none;align-items:flex-end;justify-content:center;background:rgba(15,23,42,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);padding:0";
      m.innerHTML = `
        <div class="nsVoiceBox" role="dialog" aria-modal="true" aria-label="Ovozli suhbat">
          <div class="nsVoiceHead">
            <div>
              <h3 class="nsAiTitle">Ovozli suhbat</h3>
              <span class="nsAiBadge">IELTS Speaking · TOPIK · ADMIN DEMO</span>
            </div>
            <button type="button" class="nsAiClose" aria-label="Yopish">✕</button>
          </div>
          <div style="padding:0 18px 10px;display:flex;gap:8px;align-items:center">
            <select id="nsVoiceLang" class="nsAiQ" style="padding:8px 10px;border:1px solid #e2e8f0;border-radius:10px;font:700 12px inherit;flex:1">
              <option value="english">English — IELTS Speaking</option>
              <option value="korean">한국어 — TOPIK</option>
            </select>
            <button type="button" id="nsVoiceReset" class="nsAiClose" style="width:auto;padding:0 12px;flex:0 0 auto;font-size:11px;font-weight:800">Boshidan</button>
          </div>
          <div class="nsVoiceLog" id="nsVoiceLog"></div>
          <div class="nsVoiceFoot">
            <button type="button" id="nsVoiceMic" class="nsVoiceMic" aria-label="Mikrofon">🎙</button>
            <div class="nsVoiceState" id="nsVoiceState">Mikrofon tugmasini bosing — AI bilan jonli suhbat boshlanadi</div>
          </div>
        </div>`;
      doc.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target === m) { stopVoice(); m.style.display = "none"; } });
      m.querySelector(".nsAiClose").addEventListener("click", function () { stopVoice(); m.style.display = "none"; });
      doc.getElementById("nsVoiceMic").addEventListener("click", function () {
        const mic = this;
        if (VOICE_ON) { stopVoice(); return; }
        VOICE_ON = true;
        VOICE_BUSY = false;
        mic.classList.add("on");
        if (!VOICE_HIST.length) {
          const greet = VOICE_LANG === "english"
            ? "Hello! Let's start. Tell me a little about yourself."
            : "안녕하세요! 자기소개를 해 주세요.";
          addVoiceMsg(greet, "ai");
          setVoiceState("AI gapiryapti...");
          speak(greet, VOICE_LANG, function () {
            if (VOICE_ON) { setVoiceState("Gapiring... (tinglayapman)"); startVoiceRec(); }
          });
        } else {
          startVoiceRec();
        }
      });
      doc.getElementById("nsVoiceLang").addEventListener("change", function () {
        VOICE_LANG = this.value;
        stopVoice();
      });
      doc.getElementById("nsVoiceReset").addEventListener("click", function () {
        stopVoice();
        VOICE_HIST = [];
        const log = doc.getElementById("nsVoiceLog"); if (log) log.innerHTML = "";
      });
    }
    m.style.display = "flex";
    VOICE_LANG = doc.getElementById("nsVoiceLang").value || "english";
  }
  function mountFab() {
    if (doc.getElementById("nsAiFab")) return;
    injectStyle();
    const b = doc.createElement("button");
    b.id = "nsAiFab";
    b.type = "button";
    b.setAttribute("aria-label", "NextStep AI");
    const adm = canUseAi(storedEmail());
    b.innerHTML = svgSpark() + '<span id="nsAiFabLabel">' + (adm ? "AI" : "Tez kunda") + '</span>';
    b.addEventListener("click", async function () {
      let ok = canUseAi(storedEmail()) || ADMIN_OK;
      if (!ok) {
        try {
          const a = await import(FB + "firebase-auth.js");
          const app = a.getApps()[0];
          const u = app ? a.getAuth(app).currentUser : null;
          ok = !!u && canUseAi(u.email);
        } catch (_) {}
      }
      ADMIN_OK = ok;
      const label = doc.getElementById("nsAiFabLabel");
      if (label) label.textContent = ok ? "AI" : "Tez kunda";
      if (ok) window.location.href = "/ielts-speaking.html"; else openModal();
    });
    initAuthGate();
    doc.body.appendChild(b);
  }

  function boot() {
    if (doc.body && doc.body.dataset.page === "admin") adminList();
    else mountFab();
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
