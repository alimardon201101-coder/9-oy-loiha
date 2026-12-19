(function(){
 "use strict";
 const KEY="ns_preferences", root=document.documentElement, media=matchMedia("(prefers-color-scheme: dark)");
 const langs=["uz","en","ru","ko"], themes=["system","light","dark"];
 const normalize=s=>s.trim().replace(/[‘’ʻʼ`´]/g,"'").replace(/\s+/g," ").toLowerCase();
 const dictionary=new Map();
 for(const line of (window.NS_TRANSLATIONS||"").split("\n")){
  const parts=line.split("|");if(parts.length===4)dictionary.set(normalize(parts[0]),parts);
 }
 function clean(p={}){return {language:langs.includes(p.language)?p.language:"uz",theme:themes.includes(p.theme)?p.theme:"system",updatedAt:Number(p.updatedAt)||0}}
 let prefs;try{prefs=clean(JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(_){prefs=clean()}
 const originals=new WeakMap(), attrs=new WeakMap();
 const skip="script,style,code,pre,textarea,[contenteditable],.user-name-display,.user-avatar-initial,#question-text,#options-container,#wordList,#targetWord,#target-uzbek-text,#recognized-text,#adminMessagesBox,#chatMessagesBox,#sp-chat-box,#aboutBio,#aboutBioInput,.chat-message,#pr-content,#pr-script-box,#wr-result,#pl-result,#nsAiOut,#aiUsersTableWrap,[data-no-translate]";
 function translate(s){
  if(prefs.language==="uz")return s;
  const index=langs.indexOf(prefs.language),row=dictionary.get(normalize(s));
  if(row)return row[index+1];
  let m=s.match(/^(\d+) \/ (\d+) dars(?: · (\d+%))?$/i);
  if(m){const unit=["dars","lessons","уроков","개 수업"][index];return m[1]+" / "+m[2]+" "+unit+(m[3]?" · "+m[3]:"")}
  m=s.match(/^Kunlik ma[qQ]sad: (\d+) ta mashg['‘’]ulot$/);
  if(m)return ["","Daily goal: "+m[1]+" activities","Дневная цель: "+m[1]+" занятий","일일 목표: "+m[1]+"회 활동"][index];
  m=s.match(/^Natijalar: (\d+) ta so['‘’]z$/i);
  if(m)return ["","Results: "+m[1]+" words","Результаты: "+m[1]+" слов","결과: 단어 "+m[1]+"개"][index];
  m=s.match(/^So[z‘’']*lar soni: (\d+)$/i);
  if(m)return ["","Word count: "+m[1],"Количество слов: "+m[1],"단어 수: "+m[1]][index];
  m=s.match(/^(Ingliz|Koreys|Rus|Nemis) tili (kursi|testi|daraja testi)$/i);
  if(m){
   const language={ingliz:["English","английского","영어"],koreys:["Korean","корейского","한국어"],rus:["Russian","русского","러시아어"],nemis:["German","немецкого","독일어"]}[m[1].toLowerCase()];
   const kind=m[2].toLowerCase(),suffix=kind==="kursi"?["course","курс","강좌"]:kind==="testi"?["test","тест","시험"]:["level test","тест уровня","수준 시험"];
   return index===1?language[0]+" "+suffix[0]:index===2?suffix[1]+" "+language[1]:language[2]+" "+suffix[2];
  }
  return s;
 }
 function text(n){
  if(!n.parentElement||n.parentElement.closest(skip))return;
  const value=n.nodeValue;if(!value||!value.trim())return;
  let old=originals.get(n);
  if(!old||value!==old.rendered)old={source:value,rendered:value};
  const source=old.source, trimmed=source.trim(), translated=translate(trimmed);
  const result=source.replace(trimmed,translated);
  old.rendered=result;originals.set(n,old);if(value!==result)n.nodeValue=result;
 }
 function element(n){
  if(n.closest(skip))return;
  for(const key of ["placeholder","title","aria-label"]){
   if(!n.hasAttribute(key))continue;
   const values=attrs.get(n)||{};const v=n.getAttribute(key);
   let item=values[key];if(!item||v!==item.rendered)item={source:v,rendered:v};
   const result=translate(item.source);item.rendered=result;values[key]=item;attrs.set(n,values);
   if(v!==result)n.setAttribute(key,result);
  }
  if(n.tagName==="OPTION"&&!n.hasAttribute("value"))n.setAttribute("value",n.textContent.trim());
 }
 function scan(node){
  if(node.nodeType===3){text(node);return}
  if(node.nodeType!==1||node.closest(skip))return;
  element(node);node.querySelectorAll("*").forEach(element);
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode())text(n);
 }
 const observer=new MutationObserver(records=>{
  observer.disconnect();
  for(const r of records){
   if(r.type==="characterData")text(r.target);
   else if(r.type==="attributes")element(r.target);
   else r.addedNodes.forEach(scan);
  }
  observe();
 });
 function observe(){if(document.body)observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["placeholder","title","aria-label"]})}
 let titleSource=document.title;
 function apply(){
  root.lang=prefs.language;root.dataset.theme=prefs.theme==="system"?(media.matches?"dark":"light"):prefs.theme;
  document.title=titleSource.split(/( \| | - | — )/).map(part=>translate(part)).join("");
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=root.dataset.theme==="dark"?"#101827":"#2563eb";
  if(document.body){observer.disconnect();scan(document.body);observe()}
  const l=document.getElementById("pref-language"),t=document.getElementById("pref-theme");
  if(l)l.value=prefs.language;if(t)t.value=prefs.theme;
 }
 function persist(){try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch(_){}}
 let cloud=null, generation=0;
 async function saveCloud(){
  if(!cloud?.user)return;
  const {db,f,user}=cloud;
  await f.setDoc(f.doc(db,"users",user.uid),{ui_preferences:prefs},{merge:true});
 }
 function change(p){
  generation++;prefs=clean({...prefs,...p,updatedAt:Date.now()});persist();apply();
  const status=document.getElementById("pref-status");
  saveCloud().then(()=>{if(status)status.textContent="Sozlamalar avtomatik saqlanadi."}).catch(()=>{if(status)status.textContent="Qurilmada saqlandi. Bulut bilan sinxronlash amalga oshmadi."});
 }
 async function connect(){
  try{
   const base="https://www.gstatic.com/firebasejs/10.8.0/";
   const [a,b,f]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")]);
   const config={apiKey:"AIzaSyDwb4toeX4PoN9ohgALvxh2y-QV-brQTcY",authDomain:"nextstep-c412a.firebaseapp.com",projectId:"nextstep-c412a",storageBucket:"nextstep-c412a.firebasestorage.app",messagingSenderId:"495834942368",appId:"1:495834942368:web:e664520653a3f132be32c5"};
   const app=a.getApps().length?a.getApps()[0]:a.initializeApp(config),db=f.getFirestore(app);
   b.onAuthStateChanged(b.getAuth(app),async user=>{
    const run=++generation;cloud=user?{db,f,user}:null;if(!user)return;
    try{
     const snap=await f.getDoc(f.doc(db,"users",user.uid));
     if(run!==generation)return;
     const remote=snap.data()?.ui_preferences;
     if(remote&&clean(remote).updatedAt>prefs.updatedAt){prefs=clean(remote);persist();apply()}
     else if(prefs.updatedAt)await saveCloud();
    }catch(_){}
   });
  }catch(_){}
 }
 function init(){
  apply();
  document.getElementById("pref-language")?.addEventListener("change",e=>change({language:e.target.value}));
  document.getElementById("pref-theme")?.addEventListener("change",e=>change({theme:e.target.value}));
  media.addEventListener("change",()=>{if(prefs.theme==="system")apply()});
  window.addEventListener("storage",e=>{if(e.key===KEY){try{prefs=clean(JSON.parse(e.newValue||"{}"));apply()}catch(_){}}});
  connect();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
