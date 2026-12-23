/* 地図の市区町村名を押した時：その市区町村の局が全部、ほかの局は混ざらず並ぶ。件数の行と一括追加が出る。
   使い方：node tools/regress/muni_tap.js http://localhost:8765/（外部へは出ない） */
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8765/';
(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,c,x='')=>{console.log(c?'PASS':'FAIL',n,c?'':x);if(!c)bad++};
const c=await b.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,locale:'ja-JP'});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await c.addInitScript(()=>localStorage.setItem('fukeiin-intro-v1','1'));
const p=await c.newPage();p.on('pageerror',e=>ok('JSエラーなし',0,e.message));
for(const k of [26,13,1,34,22,27]){await p.goto(U+'?r='+Math.random()+'#pref-'+k);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(1500);
 const r=await p.evaluate(async k=>{const lzWait=()=>!!document.querySelector('#list button[data-id]')&&!document.querySelector('#list mark');const m=muMap(k),ns=[...new Set(m.values())].slice(0,60),out=[];for(const n of ns){muniGo(n,L.latLngBounds([[35,135],[35.1,135.1]]));/* 分割版は検索用のデータを読んでから並ぶ */for(let i=0;i<100&&lzWait();i++)await new Promise(r=>setTimeout(r,50));const h=document.getElementById('hit').textContent.trim(),own=[...document.querySelectorAll('#list>li:not([data-ho])>button[data-id]')].map(x=>+x.dataset.id),ex=[...m].filter(x=>x[1]===n).map(x=>x[0]);if(!/\d件/.test(h)||!document.querySelector('.lsall:not(:disabled)')||own.length!==ex.length||ex.some(i=>!own.includes(i)))out.push(n+' '+h+' '+own.length+'/'+ex.length)}return [ns.length,out]},k);ok('県'+k+' '+r[0]+'市区町村',r[0]>5&&!r[1].length,r[1].slice(0,8).join('、'))}
console.log(bad?'NG '+bad:'すべて PASS');await b.close();process.exit(bad?1:0)})();
