const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),http=require("node:http"),cp=require("node:child_process"),assert=require("node:assert/strict");
const root=process.cwd(), dir=fs.mkdtempSync(path.join(os.tmpdir(),"nextstep-ui-"));
const edge=process.env.BROWSER_PATH||"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}
 const type={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png"}[path.extname(file)]||"application/octet-stream";
 res.writeHead(200,{"content-type":type});fs.createReadStream(file).pipe(res);
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const browser=cp.spawn(edge,["--headless=new","--disable-gpu","--no-first-run","--no-default-browser-check","--disable-extensions","--disable-background-networking","--no-proxy-server","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1","--remote-debugging-port=0","--user-data-dir="+dir,"about:blank"],{stdio:"ignore"});
 let ws;
 try{
  const portFile=path.join(dir,"DevToolsActivePort");
  for(let i=0;i<100&&!fs.existsSync(portFile);i++)await sleep(100);
  const port=fs.readFileSync(portFile,"utf8").split("\n")[0];
  const target=await (await fetch("http://127.0.0.1:"+port+"/json/new?about:blank",{method:"PUT"})).json();
  ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0;const pending=new Map(),errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}else if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.text)};
  const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))});
  const evalJS=async expression=>{const r=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
  await call("Runtime.enable");await call("Page.enable");
  await call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/profil.html"});
  for(let i=0;i<150;i++){if(await evalJS('!!document.getElementById("pref-language")'))break;await sleep(100)}
  console.log("Page:",await evalJS('location.href+" "+document.title'));
  assert.equal(await evalJS('!!document.querySelector(\'a[href="#sozlamalar"]\')'),true);
  for(const theme of ["dark","light","system"]){
   const result=await evalJS(`(()=>{let e=document.getElementById("pref-theme");e.value=${JSON.stringify(theme)};e.dispatchEvent(new Event("change"));return document.documentElement.dataset.theme})()`);
   assert.ok(["dark","light"].includes(result));if(theme!=="system")assert.equal(result,theme);
  }
  for(const lang of ["en","ru","ko","uz"]){
   const result=await evalJS(`(()=>{let e=document.getElementById("pref-language");e.value=${JSON.stringify(lang)};e.dispatchEvent(new Event("change"));return [document.documentElement.lang,document.getElementById("pref-heading").textContent,JSON.parse(localStorage.getItem("ns_preferences")).language]})()`);
   assert.equal(result[0],lang);assert.equal(result[2],lang);assert.equal(result[1],({en:"Interface settings",ru:"Настройки интерфейса",ko:"인터페이스 설정",uz:"Interfeys sozlamalari"})[lang]);console.log(lang,result[1]);
  }
  await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:false});
  const layout=await evalJS('({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,button:document.querySelector(\'a[href="#sozlamalar"]\').getBoundingClientRect().width})');
  assert.ok(layout.button>0);assert.ok(layout.scroll<=layout.width+1,JSON.stringify(layout));
  await call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/ielts-speaking.html"});
  for(let i=0;i<100;i++){if(await evalJS("!!window.NSTutorStyle"))break;await sleep(100)}
  for(let i=0;i<60;i++){if(await evalJS('document.getElementById("fb-loading").classList.contains("hidden")'))break;await sleep(100)}
  await evalJS('document.documentElement.dataset.theme="dark";document.querySelector(".ns-style-picker summary").click()');
  const picker=await evalJS('(()=>{const s=document.querySelector(".ns-style-picker summary"),m=document.querySelector(".ns-style-menu"),r=s.getBoundingClientRect();return {open:s.parentElement.open,width:r.width,height:r.height,menu:m.getBoundingClientRect().height,background:getComputedStyle(m).backgroundColor}})()');
  assert.ok(picker.open&&picker.width>0&&picker.height>0&&picker.menu>0,JSON.stringify(picker));
  assert.equal(picker.background,"rgb(20, 36, 64)");
  assert.equal(await evalJS('document.querySelectorAll(".ns-style-choice").length'),4);
  assert.equal(await evalJS('(()=>{document.querySelectorAll(".ns-style-choice")[2].click();return document.querySelector(".ns-style-dialog").open})()'),true);
  assert.equal(await evalJS('(()=>{document.querySelector("[data-cancel]").click();return window.NSTutorStyle.get()})()'),"normal");
  assert.equal(await evalJS('(()=>{document.querySelectorAll(".ns-style-choice")[2].click();document.querySelector("[data-confirm]").click();return window.NSTutorStyle.get()})()'),"strict");
  await evalJS('document.querySelector(".ns-style-picker summary").click();document.querySelectorAll(".ns-style-choice")[1].click()');
  assert.equal(await evalJS('window.NSTutorStyle.get()'),"kind");
  assert.equal(await evalJS('localStorage.getItem("ns_tutor_style")'),"kind");
  const mobile=await evalJS('(()=>{const r=document.querySelector(".ns-style-picker summary").getBoundingClientRect();return {width:r.width,height:r.height,right:r.right,viewport:innerWidth}})()');
  assert.ok(mobile.width>0&&mobile.height>0&&mobile.right<=mobile.viewport+1,JSON.stringify(mobile));
  console.log("Profile, visible tutor picker, dark theme and saved selection passed. Runtime exceptions:",errors);
 }finally{if(ws)ws.close();browser.kill();server.close();await sleep(500);try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close()});
