import {request,authClient} from "./learning-api.js";
const wrap=document.getElementById("aiUsersTableWrap");
const make=(t,v)=>{const n=document.createElement(t);n.textContent=v;return n};
async function load(){
 wrap.textContent="Yuklanmoqda…";
 try{
 const {auth}=await authClient();if(!auth.currentUser)throw Error("Admin hisobiga kiring.");
 const {users}=await request("adminList");
 const today=users.reduce((n,u)=>n+u.used,0);
 const active=users.filter(u=>u.plan!=="free").length;
 for(const [id,v] of Object.entries({stTotalUsers:users.length,stTodayReq:today,stActiveSubs:active,stExpiredSubs:users.filter(u=>u.assignedPlan!=="free"&&u.plan==="free").length}))document.getElementById(id).textContent=v;
 const table=document.createElement("table");table.style.cssText="width:100%;font-size:13px;text-align:left;border-collapse:collapse";
 const head=document.createElement("tr");for(const v of ["Foydalanuvchi","AI","Faollik","Obuna","Boshqaruv"])head.append(make("th",v));table.append(head);
 for(const u of users){
 const tr=document.createElement("tr");tr.style.borderBottom="1px solid #ddd";
 tr.append(make("td",u.email+" · "+u.name),make("td",u.used+"/"+u.limit+" · jami "+u.total+" · dars "+(u.stats.lessons||0)+" · tekshiruv "+(u.stats.checks||0)),make("td","Dars "+u.watched+" · test "+u.tests+" · faollik "+u.activity+" · mock "+(u.stats.mocksCompleted||0)+" · kartalar "+(u.stats.cardsSaved||0)+" · takrorlash "+(u.stats.cardReviews||0)+(u.lastActive?" · "+new Date(u.lastActive).toLocaleString():"")));
 const td=make("td",u.plan.toUpperCase()+" · "+(u.expiresAt?new Date(u.expiresAt).toLocaleDateString():"—"));tr.append(td);
 const controls=document.createElement("td"),sel=document.createElement("select");
 for(const p of ["free","pro","vip"]){const o=make("option",p);o.value=p;o.selected=p===u.assignedPlan;sel.append(o)}
 const action=(label,fn)=>{const b=make("button",label);b.className="m-1 px-2 py-1 rounded bg-blue-600 text-white";b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){alert(e.message)}finally{b.disabled=false}};return b};
 controls.append(sel,action("Saqlash / 1 oy",async()=>{await request("assign",{uid:u.uid,plan:sel.value});await load()}),action("To‘lov xabari",async()=>{const text=prompt("Foydalanuvchiga xabar","Obunangizni yangilash uchun to‘lovni amalga oshiring.");if(text){await request("notice",{uid:u.uid,text});alert("Xabar saqlandi.")}}));tr.append(controls);table.append(tr);
 }
 wrap.replaceChildren(table);
 }catch(e){wrap.textContent=e.message}
}
document.getElementById("btnRefreshAiStats").onclick=load;load();
