const FB = "https://www.gstatic.com/firebasejs/10.8.0/";
const cfg = { apiKey:"AIzaSyDwb4toeX4PoN9ohgALvxh2y-QV-brQTcY", authDomain:"nextstep-c412a.firebaseapp.com", projectId:"nextstep-c412a", appId:"1:495834942368:web:e664520653a3f132be32c5" };
export async function authClient() {
 const [a,b] = await Promise.all([import(FB+"firebase-app.js"),import(FB+"firebase-auth.js")]);
 const app = a.getApps().length ? a.getApps()[0] : a.initializeApp(cfg);
 const auth = b.getAuth(app);
 await new Promise(resolve => { let off = b.onAuthStateChanged(auth, () => { off(); resolve(); }); });
 return { auth, b };
}
export async function headers() {
 const { auth } = await authClient();
 if (!auth.currentUser) throw Error("Avval hisobingizga kiring.");
 return { "content-type":"application/json", authorization:"Bearer " + await auth.currentUser.getIdToken() };
}
export async function request(action, data = {}) {
 const r = await fetch("/.netlify/functions/learning", { method:"POST", headers:await headers(), body:JSON.stringify({ action, ...data }) });
 const d = await r.json();
 if (!r.ok) throw Error(d.error || "Xatolik yuz berdi.");
 return d;
}
export async function mount() {
 try {
  const { auth } = await authClient();
  if (!auth.currentUser) return;
  const s = await request("status");
  if (s.available && document.body.dataset.page !== "admin" && !location.pathname.endsWith("learning.html")) {
   const a = document.createElement("a"); a.href="/learning.html"; a.textContent="Shaxsiy mashqlar";
   a.style.cssText="position:fixed;left:16px;bottom:16px;z-index:45;background:#1748b8;color:white;padding:10px 16px;border-radius:12px;font-weight:700;font-size:14px";
   document.body.append(a);
  }
  if (s.notice && localStorage.getItem("ns_notice_"+auth.currentUser.uid) !== s.notice.id) {
   const box = document.createElement("div"); box.setAttribute("role","status");
   box.style.cssText="position:fixed;top:72px;right:16px;z-index:110;background:#fff8df;color:#513c00;border:1px solid #d8b75b;border-radius:12px;padding:14px;max-width:340px";
   const t = document.createElement("p"); t.textContent=s.notice.text; box.append(t);
   const close=document.createElement("button"); close.textContent="Tushunarli"; close.style.fontWeight="bold";
   close.onclick=()=>{ localStorage.setItem("ns_notice_"+auth.currentUser.uid,s.notice.id); box.remove(); }; box.append(close); document.body.append(box);
  }
 } catch (_) {}
}
