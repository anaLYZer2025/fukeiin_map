/* 「〇〇に戻る」と「はじめての方へ」が同じ所に重ならないか。赤い局名にも（スマホ、初めての人）。
   使い方: node tools/regress/intro_pill.js [URL] */
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8765/';let ng=0,n=0;
const ok=(c,t,x)=>{n++;if(!c)ng++;console.log((c?'PASS ':'FAIL ')+t+(c?'':' '+JSON.stringify(x)))};
(async()=>{const b=await chromium.launch();
const run=async([w,h,s])=>{const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,locale:'ja-JP'});await c.route(/script\.google|tile\.openstreetmap/,r=>r.abort());const p=await c.newPage(),W=t=>p.waitForTimeout(t),T=w+' '+s+' ';p.setDefaultTimeout(30000);
const st=()=>p.evaluate(()=>{const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return r.width?[r.left,r.top,r.right,r.bottom].map(Math.round):null};return{f:R(document.getElementById('fkin')),l:R(document.getElementById('lbk')),r:R(document.querySelector('.xplb'))}});
const ready=()=>p.waitForFunction(()=>window.fk&&document.querySelectorAll('#list button[data-id]').length>5);
try{await p.goto(U+'#pref-26');await ready();await W(1000);
if(s==='mylist'){await p.evaluate(()=>localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:[...document.querySelectorAll('#list button[data-id]')].slice(0,6).map(e=>+e.dataset.id),been:[]})));await p.reload();await ready();await W(1000)}
let x=await st();ok(x.f&&!x.l,T+'最初は「はじめての方へ」が出る',x);
if(s==='search'){await p.locator('[data-mode=motif]').first().evaluate(e=>e.click());await p.fill('#q','山');await p.press('#q','Enter');await W(1800)}
if(s==='mylist'){await p.locator('.mlbtn').first().evaluate(e=>e.click());await W(1800)}
await p.evaluate(()=>document.querySelectorAll('#list button[data-id]')[2].click());await W(1000);x=await st();ok(!x.f&&x.r,T+'局を開くと赤い局名だけ',x);
await p.evaluate(()=>document.querySelector('#list li.xp .xpm').click());await W(2200);
x=await st();ok(x.l&&!x.f,T+'戻るボタンだけが出る',x);
await p.evaluate(()=>document.querySelector('.leaflet-popup-close-button').click());await W(1000);x=await st();ok(x.l&&!x.f,T+'カードを閉じても戻るボタンだけ',x);
await p.evaluate(()=>document.getElementById('lbk').click());await W(1500);x=await st();ok(!x.l&&!x.f,T+'戻っても、局を開いている間は出ない',x);
await p.evaluate(()=>document.querySelector('#list li.xp').previousElementSibling.querySelector('button[data-id]').click());await W(1200);x=await st();ok(x.f&&!x.r,T+'局を閉じると「はじめての方へ」がまた出る',x);
}catch(e){ok(false,T+'最後まで動く',String(e).slice(0,200))}await c.close()};
const J=[];for(const [w,h] of [[360,640],[320,568]])for(const s of ['list','search','mylist'])J.push([w,h,s]);
await Promise.all([0,1,2].map(async()=>{while(J.length)await run(J.shift())}));await b.close();console.log(ng?`NG ${ng}/${n}`:`OK ${n}/${n}`);process.exit(ng?1:0)})()
