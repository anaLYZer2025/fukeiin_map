const {chromium}=require('playwright');const fs=require('fs');
const U='http://localhost:8765/index.html';
const L=(name,ids,extra={})=>Object.assign({id:'t'+Math.random().toString(36).slice(2,8),name,memo:'',ids,v:1},extra);
async function env(b,lists){const c=await b.newContext({permissions:['clipboard-read','clipboard-write']});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 if(lists)await c.addInitScript(([l])=>{if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:l}));localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:[],been:[]}))}},[lists]);
 const p=await c.newPage();await p.goto(U+'#mylist');await p.waitForTimeout(1500);return {c,p}}
const get=async p=>JSON.parse(await p.evaluate(()=>localStorage.getItem('fukeiin-lists-v1'))).lists.filter(l=>l.id!=='ex-kyoto10').map(l=>l.name+':'+l.ids.join('.')+':'+(l.memo||''));
async function openBk(p){await p.evaluate(()=>{location.hash='#mylist'});await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('[data-bkt]').click());await p.waitForTimeout(300)}
async function imp(p,file){await openBk(p);await p.evaluate(()=>{HTMLInputElement.prototype.click=function(){}});await p.click('.bk2 [data-bk="imp"]');await p.setInputFiles('#bkfile',file);await p.waitForTimeout(700);await p.evaluate(()=>document.querySelector('.bsheet')?.remove())}
async function link(p){await openBk(p);await p.click('.bk2 [data-bk="link"]');await p.waitForTimeout(400);const t=await p.evaluate(()=>navigator.clipboard.readText());await p.evaluate(()=>document.querySelector('.bsheet')?.remove());return (t.match(/https?:\/\/\S+/)||[])[0]}
(async()=>{const b=await chromium.launch();const out=[];const ok=(n,c)=>{out.push((c?'PASS ':'FAIL ')+n)};
 const cases={diff:[L('京都',[177]),L('京都の寺',[1982],{on:'京都',v:2})],same:[L('京都',[177]),L('京都の寺',[177],{on:'京都',v:3})]};
 for(const [k,ls] of Object.entries(cases)){
  const f='/tmp/rt/'+k+'.json';fs.writeFileSync(f,JSON.stringify({app:'fukeiin-map',want:[],been:[],lists:ls}));
  const want=ls.map(l=>l.name+':'+l.ids.join('.')+':');
  // file (old-format file with stale on)
  let {c,p}=await env(b,[]);await imp(p,f);let g=await get(p);ok(k+' file → '+g.join(' | '),JSON.stringify(g)===JSON.stringify(want));
  await imp(p,f);g=await get(p);ok(k+' file twice → '+g.length,g.length===2);
  // export from this env, re-import into fresh env
  await c.close();
  // link from source env
  ({c,p}=await env(b,ls));const url=await link(p);await c.close();
  ({c,p}=await env(b,[]));await p.goto(url);await p.waitForTimeout(1200);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('.bsheet button')].find(x=>/復元|読み込|OK|はい|追加する/.test(x.textContent));b&&b.click()});await p.waitForTimeout(800);
  g=await get(p);ok(k+' link → '+g.join(' | '),JSON.stringify(g)===JSON.stringify(want));await c.close();
 }
 // same name diff content → 京都2; then rename clears on
 let {c,p}=await env(b,[L('京都',[177])]);fs.writeFileSync('/tmp/rt/k2.json',JSON.stringify({want:[],been:[],lists:[L('京都',[1982])]}));
 await imp(p,'/tmp/rt/k2.json');let g=await get(p);ok('collision → '+g.join(' | '),g[1]&&g[1].startsWith('京都2:1982'));
 await imp(p,'/tmp/rt/k2.json');g=await get(p);ok('collision twice → '+g.length,g.length===2);
 await c.close();
 // GPT ZZ15: 20字同名（旧21字データ）・番号2/10/100・絵文字
 const T='旅'.repeat(20),E='🗾'.repeat(20);const seg=x=>[...new Intl.Segmenter('ja',{granularity:'grapheme'}).segment(x)].length;
 for(const [k,ls] of Object.entries({legacy21:[L(T,[399]),L(T+'2',[399])],emoji:[L(E,[399]),L(E,[399])],many:Array.from({length:12},(_,i)=>L(T,[399+i],{memo:'m'+i}))})){
  ({c,p}=await env(b,ls));const url=await link(p);await c.close();
  ({c,p}=await env(b,[]));await p.goto(url);await p.waitForTimeout(1200);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('.bsheet button')].find(x=>/復元|読み込|OK|はい|追加する/.test(x.textContent));b&&b.click()});await p.waitForTimeout(800);
  g=await get(p);const nm=g.map(x=>x.split(':')[0]);
  ok(k+' link → '+g.length+' '+nm.slice(0,3).join('|')+'…'+nm.slice(-1),g.length===ls.length&&new Set(nm).size===nm.length&&nm.every(n=>seg(n)<=20)&&g.map(x=>x.split(':').slice(1).join(':')).join()===ls.map(l=>l.ids.join('.')+':'+l.memo).join());
  await p.goto(url);await p.waitForTimeout(1200);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('.bsheet button')].find(x=>/復元|読み込|OK|はい|追加する/.test(x.textContent));b&&b.click()});await p.waitForTimeout(800);
  g=await get(p);ok(k+' link twice → '+g.length,g.length===ls.length);
  fs.writeFileSync('/tmp/rt/'+k+'.json',JSON.stringify({app:'fukeiin-map',want:[],been:[],lists:ls}));await imp(p,'/tmp/rt/'+k+'.json');g=await get(p);ok(k+' + file → '+g.length,g.length===ls.length);
  await c.close()}
 // Alice 12-19：旧バックアップ→新バックアップ→別端末で新を復元→旧も読み込む＝2つのまま
 {const old=[L(T,[399]),L(T+'2',[399])];fs.writeFileSync('/tmp/rt/old.json',JSON.stringify({app:'fukeiin-map',want:[],been:[],lists:old}));
  ({c,p}=await env(b,[]));await imp(p,'/tmp/rt/old.json');const url=await link(p);await c.close();
  ({c,p}=await env(b,[]));await p.goto(url);await p.waitForTimeout(1200);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('.bsheet button')].find(x=>/復元|読み込|OK|はい|追加する/.test(x.textContent));b&&b.click()});await p.waitForTimeout(800);
  g=await get(p);ok('mixed new link → '+g.length,g.length===2);await imp(p,'/tmp/rt/old.json');g=await get(p);ok('mixed + old file → '+g.length,g.length===2);
  // 内容が違う「京都2」は別物のまま
  await c.close()}
 await b.close();console.log(out.join('\n'))})();
