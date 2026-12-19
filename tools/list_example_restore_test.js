const {chromium}=require('playwright');const fs=require('fs');const U='http://localhost:8765/index.html';
(async()=>{const b=await chromium.launch();
async function env(lists){const c=await b.newContext({permissions:['clipboard-read','clipboard-write']});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 if(lists)await c.addInitScript(([l])=>{if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:l}))}},[lists]);
 const p=await c.newPage();await p.goto(U+'#mylist');await p.waitForTimeout(1500);return {c,p}}
const get=async p=>JSON.parse(await p.evaluate(()=>localStorage.getItem('fukeiin-lists-v1'))).lists.map(l=>l.name+':'+l.ids.length);
const EX={id:'ex-kyoto10',name:'【例】京都旅行10選',memo:'リストの例。不要なら削除可',ids:[399,11917,11966,11964,783,11980,539,11935,11936,11878],v:1};
for(const [k,src] of Object.entries({modified:[Object.assign({},EX,{ids:[...EX.ids,177],v:2}),{id:'a',name:'京都',memo:'',ids:[177],v:1}],same:[EX,{id:'a',name:'京都',memo:'',ids:[177],v:1}]})){
 let {c,p}=await env(src);await p.evaluate(()=>document.querySelector('.bkt').click());await p.waitForTimeout(300);await p.click('.bk2 [data-bk="link"]');await p.waitForTimeout(400);
 const u=(await p.evaluate(()=>navigator.clipboard.readText())).match(/https?:\/\/\S+/)[0];await c.close();
 ({c,p}=await env(null));await p.goto(u);await p.waitForTimeout(1200);await p.evaluate(()=>{const b=[...document.querySelectorAll('.bsheet button')].find(x=>/復元|読み込|OK|はい/.test(x.textContent));b&&b.click()});await p.waitForTimeout(800);
 console.log(k,'link →',(await get(p)).join(' | '));
 // file
 fs.writeFileSync('/tmp/rt/ex.json',JSON.stringify({want:[],been:[],lists:src}));
 const c3=await b.newContext();await c3.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const q=await c3.newPage();await q.goto(U+'#mylist');await q.waitForTimeout(1500);
 await q.evaluate(()=>document.querySelector('.bkt').click());await q.waitForTimeout(300);await q.evaluate(()=>{HTMLInputElement.prototype.click=function(){}});await q.click('.bk2 [data-bk="imp"]');await q.setInputFiles('#bkfile','/tmp/rt/ex.json');await q.waitForTimeout(700);
 console.log(k,'file →',(await get(q)).join(' | '));await c.close();await c3.close()}
await b.close()})();
