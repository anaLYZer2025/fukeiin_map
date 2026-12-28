#!/usr/bin/env node
/* ブラウザの「戻る」＝検索をやめる（Alice 12-23）。検索結果から戻ると、まず検索が終わって同じページに残り、もう1回でサイトの外へ。
   語を替えた再検索・✕・「✕ 検索をやめる」・マイリスト往復でも履歴が増えないことを、スマホと PC で調べる。
   使い方: node tools/regress/back_quits_search.js （http://localhost:8765/ にこのフォルダを出しておく。約1分半（スマホと PC を同時に）。失敗があれば終了コード1） */
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let fail=0;
const st=p=>p.evaluate(()=>({h:location.href.replace(/^http:\/\/localhost:8765/,''),q:document.getElementById('q')?.value,srx:!!document.querySelector('.srxp'),rows:document.querySelectorAll('#list>li button[data-id]').length,fk:!!(history.state&&history.state.fkS),len:history.length}));
const ok=(n,c,s)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+'  '+JSON.stringify(s))};
await Promise.all([true,false].map(async ph=>{
 const mk=async(hash)=>{const c=await b.newContext({viewport:ph?{width:360,height:740}:{width:1440,height:900},isMobile:ph,hasTouch:ph,locale:'ja-JP'});await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.href),r=>r.abort());await c.addInitScript(()=>localStorage.setItem('fukeiin-intro-v1','1'));const p=await c.newPage();p.on('pageerror',e=>{fail++;console.log('ERR',e.message)});await p.goto('http://localhost:8765/tools/README.md').catch(()=>{});await p.goto((process.argv[2]||'http://localhost:8765/')+hash);await p.waitForFunction(()=>window.fk&&document.getElementById('q'),null,{timeout:30000});await p.waitForTimeout(1500);return p};
 const srch=async(p,mode,q)=>{await p.locator('[data-mode='+mode+']').first().click();await p.fill('#q',q);await p.waitForTimeout(300);await p.press('#q','Enter');await p.waitForTimeout(4000)};
 const back=async p=>{await p.evaluate(()=>history.back());await p.waitForTimeout(1800)};
 const T=ph?'phone ':'pc ';
 for(const [hash,mode,q] of [['','motif','富士山'],['#region-chubu','place','松'],['#pref-22','motif','城'],['#pref-22','place','富士山']]){
  let p=await mk(hash),s;await srch(p,mode,q);s=await st(p);ok(T+hash+mode+' search on',s.srx&&s.rows>0&&s.fk,s);
  await back(p);s=await st(p);ok(T+hash+mode+' back = quit, stay',!s.srx&&s.q===''&&s.h==='/'+hash&&!s.fk,s);
  await back(p);s=await p.evaluate(()=>location.pathname);ok(T+hash+mode+' 2nd back leaves',s.includes('README'),s);await p.context().close();
 }
 // re-search with another word: still one step
 let p=await mk('#pref-22'),s;await srch(p,'motif','城');await srch(p,'motif','松');await back(p);s=await st(p);ok(T+'re-search then back = quit',!s.srx&&s.h==='/#pref-22',s);await back(p);s=await p.evaluate(()=>location.pathname);ok(T+'then leaves',s.includes('README'),s);await p.context().close();
 // quit by button, then back leaves at once
 p=await mk('#pref-22');await srch(p,'motif','城');await p.locator('.srx').first().click();await p.waitForTimeout(1500);s=await st(p);ok(T+'quit by button',!s.srx&&!s.fk&&s.h==='/#pref-22',s);await back(p);s=await p.evaluate(()=>location.pathname);ok(T+'back after button-quit leaves',s.includes('README'),s);await p.context().close();
 // quit by ✕ in box
 p=await mk('');await srch(p,'motif','城');await p.locator('#qclr:visible, [data-qx=w]').click();await p.waitForTimeout(1500);s=await st(p);ok(T+'quit by ✕',!s.srx&&!s.fk,s);await back(p);s=await p.evaluate(()=>location.pathname);ok(T+'back after ✕ leaves',s.includes('README'),s);await p.context().close();
 // search -> mylist -> back -> search restored -> back -> quit
 p=await mk('#pref-22');await srch(p,'motif','城');await p.evaluate(()=>location.hash='mylist');await p.waitForTimeout(2000);await back(p);s=await st(p);ok(T+'mylist back restores search',s.srx&&s.h==='/#pref-22',s);await back(p);s=await st(p);ok(T+'then back quits',!s.srx&&s.h==='/#pref-22',s);await p.context().close();
 // search -> other region page -> back -> back
 p=await mk('#pref-22');await srch(p,'motif','城');await p.evaluate(()=>location.hash='pref-13');await p.waitForTimeout(2500);s=await st(p);console.log('  at 13',JSON.stringify(s));await back(p);s=await st(p);console.log('  back to 22',JSON.stringify(s));await back(p);s=await st(p);ok(T+'nav away & back: still in site',s.h==='/#pref-22'||s.h.includes('README')===false,s);await p.context().close();
}));
await b.close();console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})();
