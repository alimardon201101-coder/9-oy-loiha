(() => {
 "use strict";
 const mount=document.getElementById("tutor-style-mount");
 if(!mount)return;
 const key="ns_tutor_style";
 const styles=[
  ["normal","◉","Normal","Oddiy, professional ustoz"],
  ["kind","♥","Mehribon","Sabrli va dalda beruvchi"],
  ["strict","⚡","Jahldor","Qat’iy va talabchan"],
  ["sarcastic","✦","Kinoyali","Yengil hazil va kinoya"]
 ];
 let selected="normal";
 try{const saved=localStorage.getItem(key);if(styles.some(s=>s[0]===saved))selected=saved;}catch(_){}
 window.NSTutorStyle={get:()=>selected};
 const details=document.createElement("details");details.className="ns-style-picker";
 const summary=document.createElement("summary");
 summary.innerHTML='<span class="ns-picker-icon" aria-hidden="true">✦</span><span class="ns-picker-label"><small>AI ustoz uslubi</small><strong class="ns-current"></strong></span><span class="ns-chevron" aria-hidden="true">⌄</span>';
 const menu=document.createElement("div");menu.className="ns-style-menu";
 menu.setAttribute("aria-label","AI ustoz uslubini tanlang");
 const buttons=new Map();
 const dialog=document.createElement("dialog");dialog.className="ns-style-dialog";
 dialog.setAttribute("aria-labelledby","ns-style-dialog-title");
 dialog.innerHTML='<h2 id="ns-style-dialog-title">Jahldor rejim</h2><p>Bu rejimda ustoz qat’iy va talabchan gapiradi. Haqorat va o‘quvchiga qarata so‘kinish ishlatilmaydi. Davom etasizmi?</p><div class="ns-style-actions"><button type="button" data-cancel>Bekor qilish</button><button type="button" data-confirm>Roziman</button></div>';
 function refresh(){
  summary.querySelector(".ns-current").textContent=styles.find(s=>s[0]===selected)[2];
  for(const [id,b] of buttons)b.setAttribute("aria-pressed",String(id===selected));
 }
 function choose(id){
  selected=id;try{localStorage.setItem(key,id);}catch(_){}
  refresh();details.open=false;
 }
 for(const [id,icon,label,description] of styles){
  const b=document.createElement("button");b.type="button";b.className="ns-style-choice";
  const glyph=document.createElement("span");glyph.className="ns-style-icon";glyph.textContent=icon;glyph.setAttribute("aria-hidden","true");
  const text=document.createElement("span"),name=document.createElement("strong"),desc=document.createElement("small");
  name.textContent=label;desc.textContent=description;text.append(name,desc);b.append(glyph,text);
  b.onclick=()=>{
   if(id==="strict"&&selected!=="strict"){
    details.open=false;
    if(typeof dialog.showModal==="function")dialog.showModal();else choose(id);
    return;
   }
   choose(id);summary.focus();
  };
  buttons.set(id,b);menu.append(b);
 }
 dialog.querySelector("[data-cancel]").onclick=()=>dialog.close();
 dialog.querySelector("[data-confirm]").onclick=()=>{choose("strict");dialog.close();};
 dialog.addEventListener("close",()=>summary.focus());
 details.append(summary,menu);mount.append(details);document.body.append(dialog);refresh();
 document.addEventListener("click",e=>{if(!details.contains(e.target))details.open=false;});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&details.open){details.open=false;summary.focus();}});
 window.addEventListener("storage",e=>{if(e.key===key){selected=styles.some(s=>s[0]===e.newValue)?e.newValue:"normal";refresh();}});
})();