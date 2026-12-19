const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const read=p=>fs.readFileSync(p,"utf8");
test("all pages load preferences",()=>{
 const files=fs.readdirSync(".").filter(f=>f.endsWith(".html")).concat(fs.readdirSync("kurslar").filter(f=>f.endsWith(".html")).map(f=>"kurslar/"+f));
 for(const f of files){const s=read(f);for(const a of ["preferences-boot.js","preferences.css","translations.js","preferences.js"])assert.ok(s.includes("/assets/"+a),f+" missing "+a)}
});
test("profile exposes language and theme choices",()=>{
 const s=read("profil.html");for(const v of ['id="pref-language"','id="pref-theme"','value="dark"','value="light"','value="system"','value="uz"','value="en"','value="ru"','value="ko"'])assert.ok(s.includes(v),v);
});
test("translation entries have four languages",()=>{
 const ctx={window:{}};vm.runInNewContext(read("assets/translations.js"),ctx);
 const rows=ctx.window.NS_TRANSLATIONS.split("\n").filter(s=>s.trim());
 assert.ok(rows.length>200);
 for(const row of rows)assert.equal(row.split("|").length,4,row);
});
test("early theme honors explicit and system choices",()=>{
 const boot=read("assets/preferences-boot.js");
 for(const [theme,system,expected] of [["light",true,"light"],["dark",false,"dark"],["system",true,"dark"],["system",false,"light"]]){
  const root={dataset:{}};vm.runInNewContext(boot,{document:{documentElement:root},localStorage:{getItem:()=>JSON.stringify({theme,language:"ru"})},matchMedia:()=>({matches:system})});
  assert.equal(root.dataset.theme,expected);assert.equal(root.lang,"ru");
 }
});
