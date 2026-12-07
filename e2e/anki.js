const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext();const p=await c.newPage();
let n=30;
await p.route('http://localhost:8765/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},body:JSON.stringify({result:JSON.parse(r.request().postData()||'{}').action==='version'?6:n,error:null})}));
await p.goto('file://'+require('path').resolve(__dirname,'../app/index.html'));await p.waitForTimeout(1200);
await p.evaluate(()=>{localStorage.setItem('ho_guide_done','1');localStorage.removeItem('ankiLastSyncCount');document.getElementById('ho-guide')?.remove()});
const snap=()=>p.evaluate(()=>{const g=JSON.parse(localStorage.getItem('healersOdysseySave_v11')||'{}');return {xp:g.xp,q:g.totalQuestions,anki:g.ankiCards}});
await p.fill('#questions','4');await p.click('#add-questions-btn');await p.waitForTimeout(500);
const a=await snap(); await p.evaluate(()=>document.getElementById('ankiTestBtn').click());await p.waitForTimeout(800);
await p.evaluate(()=>document.getElementById('ankiSyncBtn').click());await p.waitForTimeout(800);
const bb=await snap();
n=10;await p.evaluate(()=>document.getElementById('ankiSyncBtn').click());await p.waitForTimeout(800);
const cc=await snap(); 
const ok = bb.q===4 && bb.anki===30 && bb.xp-a.xp===130 && cc.anki===40 && cc.q===4 && cc.xp-bb.xp===10;
console.log(ok?'anki e2e: PASS (separate counter, 1 XP/card, new-day baseline)':'anki e2e: FAIL '+JSON.stringify({a,bb,cc}));process.exitCode=ok?0:1;
await b.close()})()
