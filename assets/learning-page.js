import {request,authClient} from "./learning-api.js";
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const btn=(text,fn)=>{const b=el("button",text);b.onclick=()=>Promise.resolve().then(fn).catch(error);return b};
function error(e){$("status").textContent=e.message;$("status").className="error"}
let current=null,tick=null,saveTimer=null;
function tab(id){for(const k of ["mock","cards"])$(k).hidden=k!==id}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
async function start(){
 const {auth,b}=await authClient();
 if(!auth.currentUser){$("status").textContent="Davom etish uchun hisobingizga kiring."; $("status").append(" ",btn("Google orqali kirish",async()=>{await b.signInWithPopup(auth,new b.GoogleAuthProvider());location.reload()}));return}
 const s=await request("status");if(!s.available){$("status").textContent="Bu imkoniyat hozircha yopiq.";return}
 $("status").textContent="Tarif: "+s.plan.toUpperCase()+" · Bugun AI: "+s.used+" / "+s.limit;
 $("hub").hidden=false; await mockHome(); await cardsHome();
}
async function mockHome(){
 const box=$("mock");box.replaceChildren(el("h2","Taymerli mock test"),el("p","IELTS Academic va TOPIK uchun original mashq savollari. Tinglashda qurilma ovozi ishlatiladi. Natijalar taxminiy."));
 const sel=el("select");for(const [v,t] of [["ielts","IELTS Academic"],["topik1","TOPIK I"],["topik2","TOPIK II"]]){const o=el("option",t);o.value=v;sel.append(o)}
 box.append(sel," ",btn("Testni boshlash",async()=>{current=await request("mockStart",{kind:sel.value});renderMock()}));
 const h=await request("mockHistory");box.append(el("h3","Oldingi urinishlar"));
 for(const a of h.attempts){const row=el("article",a.kind.toUpperCase()+" · "+new Date(a.startedAt).toLocaleString()+" · "+(a.done?"Tugagan":"Davom etmoqda"));if(!a.done)row.append(" ",btn("Davom etish",async()=>{current=await request("mockResume",{id:a.id});renderMock()}));else if(a.result)row.append(el("p",resultText(a.result)));box.append(row)}
}
function resultText(r){return "Natija: "+(r.overall!=null?"IELTS "+r.overall:r.total!=null?r.total+" ball":"Subyektiv baho kiritilmagan")+" · "+JSON.stringify(r.scores)}
function renderMock(){
 clearInterval(tick);const box=$("mock");box.replaceChildren();
 if(current.done){box.append(el("h2","Test yakunlandi"),el("p",resultText(current.result)),el("small","Yozish va gapirish baholari o‘zini baholashga asoslanadi."),btn("Testlar ro‘yxati",mockHome));return}
 const sec=current.section;box.append(el("h2",sec.type.toUpperCase()));
 const timer=el("div");timer.className="timer";box.append(timer);
 const answers={...current.answers};let busy=false;
 const send=async action=>{if(busy)return;busy=true;clearTimeout(saveTimer);try{const score=$("selfScore");current=await request(action,{id:current.id,answers,selfScore:score&&score.value!==""?Number(score.value):undefined});if(action==="mockNext"||current.done||current.index!==oldIndex)renderMock()}finally{busy=false}};
 const oldIndex=current.index;
 const changed=()=>{clearTimeout(saveTimer);saveTimer=setTimeout(()=>send("mockSave").catch(error),500)};
 if(sec.audioScripts)sec.audioScripts.forEach((script,i)=>{box.append(btn("Audio "+(i+1),()=>{if(!window.speechSynthesis)throw Error("Ovoz funksiyasi mavjud emas.");speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(script);u.lang=current.kind==="ielts"?"en-GB":"ko-KR";speechSynthesis.speak(u)}))});
 for(const g of sec.groups||[]){const group=el("article");if(g.passage)group.append(el("p",g.passage));for(const q of g.questions){const f=el("fieldset");f.append(el("legend",q.prompt));q.options.forEach((v,i)=>{const l=el("label"),r=el("input");r.type="radio";r.name=q.id;r.checked=answers[q.id]===i;r.onchange=()=>{answers[q.id]=i;changed()};l.append(r," "+v);f.append(l)});group.append(f)}box.append(group)}
 (sec.tasks||[]).forEach((t,i)=>{box.append(el("h3",t));const a=el("textarea");a.value=answers["task"+i]||"";a.oninput=()=>{answers["task"+i]=a.value;changed()};box.append(a)});
 if(sec.tasks){const l=el("label","Ixtiyoriy o‘z bahongiz ("+(current.kind==="topik2"?"0–100":"0–9")+")");const n=el("input");n.type="number";n.id="selfScore";n.min=0;n.max=current.kind==="topik2"?100:9;n.step=current.kind==="topik2"?1:0.5;l.append(n);box.append(l)}
 box.append(btn("Bo‘limni yakunlash",()=>send("mockNext")));
 const update=()=>{const secLeft=Math.max(0,Math.ceil((current.deadline-Date.now())/1000));timer.textContent="Qolgan vaqt "+Math.floor(secLeft/60)+":"+String(secLeft%60).padStart(2,"0");if(!secLeft&&!busy){clearInterval(tick);send("mockResume").catch(error)}};tick=setInterval(update,1000);update();
}
async function cardsHome(){
 const box=$("cards"),d=await request("cards");box.replaceChildren(el("h2","Shaxsiy lug‘at"));
 const w=el("input"),m=el("input"),lang=el("select");w.placeholder="So‘z";m.placeholder="Tarjima";
 for(const [v,t] of [["english","Ingliz"],["korean","Koreys"]]){const o=el("option",t);o.value=v;lang.append(o)}
 const row=el("div");row.className="row";row.append(w,m,lang,btn("Saqlash",async()=>{await request("cardSave",{word:w.value,meaning:m.value,lang:lang.value});await cardsHome()}));box.append(row);
 const due=d.cards.filter(c=>c.dueAt<=Date.now());box.append(el("p","Jami: "+d.cards.length+" · Takrorlash uchun: "+due.length));
 if(due.length){const c=due[0],p=el("article",c.word),back=el("p",c.meaning);back.hidden=true;p.append(back,btn("Tarjimani ko‘rish",()=>{back.hidden=false})," ",...[[true,"Bildim"],[false,"Takrorlayman"]].map(([known,t])=>btn(t,async()=>{await request("cardReview",{id:c.id,known});await cardsHome()})));box.append(p)}
 for(const c of d.cards){const p=el("article",c.word+" — "+c.meaning);p.append(" ",btn("O‘chirish",async()=>{await request("cardDelete",{id:c.id});await cardsHome()}));box.append(p)}
}
start().catch(error);
