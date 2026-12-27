#!/usr/bin/env node
/* スマホ：図案の検索のすぐ後に行を開き、別の県のデータが後から届いて一覧が描き直されても、行は開いたまま・同じ高さ。自分で閉じた行は開き直さない。
   分割版で調べる: node tools/split.js /tmp/pub して /tmp/pub を出しておき、node tools/regress/row_stay.js [http://localhost:8765/]（約30秒。失敗があれば終了コード1） */
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8765/';let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log(v?'PASS':'FAIL',n,v?'':JSON.stringify(x))};
(async()=>{const b=await chromium.launch();await Promise.all([['開いたまま',0],['自分で閉じた',1]].map(async([n,shut])=>{const c=await b.newContext({viewport:{width:390,height:700},isMobile:true,hasTouch:true,locale:'ja-JP'});
 await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());let n0=0;await c.route(/\/data\/v\/.*\/\d+\.json/,async r=>{if(!/\/29\.json/.test(r.request().url())){n0++;await new Promise(f=>setTimeout(f,2500))}await r.continue().catch(()=>{})});
 await c.addInitScript(()=>{for(const k of ['intro','hint','lsbub','locbub','zoom-hint','swipe-hint','thhint'])localStorage.setItem(`fukeiin-${k}-v1`,'1')});
 const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok(n+' エラーなし',0,e.message));
 try{await p.goto(U+'#pref-29');await p.waitForFunction(()=>window.fk&&document.querySelectorAll('#list button[data-id]').length>5);await p.waitForTimeout(700);
 await p.evaluate(()=>document.querySelector('[data-mode=motif]').click());await p.fill('#q','鹿');await p.press('#q','Enter');await p.waitForFunction(()=>/\d件/.test(document.getElementById('hit').textContent)&&document.querySelector('#list button[data-lz]'));
 await p.evaluate(()=>{window._r=0;new MutationObserver(r=>{if(r.some(x=>x.removedNodes.length>10))window._r++}).observe(document.getElementById('list'),{childList:true})});
 const id=await p.evaluate(()=>{const e=document.querySelectorAll('#list>li>button[data-id]')[4];e.scrollIntoView({block:'center'});e.click();return e.dataset.id});await p.waitForSelector('#list li.xp');if(shut){await p.waitForTimeout(500);await p.evaluate(id=>document.querySelector(`#list>li>button[data-id="${id}"]`).click(),id);await p.waitForTimeout(400)}
 const Y=()=>p.evaluate(id=>[Math.round(document.querySelector(`#list>li>button[data-id="${id}"]`).getBoundingClientRect().top),document.querySelector('#list li.xp')?.dataset.xp||null,window._r],id);await p.waitForTimeout(500);const a=await Y();
 await p.waitForFunction(()=>window._r>0);await p.waitForTimeout(900);const z=await Y();
 if(shut)ok(n+'：閉じたまま',z[1]===null,[a,z]);else ok(n+'：描き直しの後も開いていて、動かない',a[2]===0&&z[1]===id&&Math.abs(a[0]-z[0])<=2,[a,z,n0])}catch(e){ok(n+' 途中で止まった',0,[e.message.slice(0,200),n0,await p.evaluate(()=>[document.getElementById('hit').textContent,document.querySelectorAll('#list li').length,window._r,document.querySelectorAll('#list [data-lz]').length])])}
 await c.close()}));await b.close();console.log(bad?'FAIL '+bad:'ALL PASS');process.exit(bad?1:0)})();
