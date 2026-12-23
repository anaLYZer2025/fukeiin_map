// 地名で探すの景点から県へ移った後、スマホの「‹」で動けるか（12-23：何度押しても反応がなかった）。約20秒
//   node tools/regress/place_back.js http://localhost:8765/   → FAIL があれば終了コード1
const U=process.argv[2]||'http://localhost:8765/';
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;
const one=async([hs,w])=>{const c=await b.newContext({viewport:{width:360,height:740},locale:'ja-JP',isMobile:true,hasTouch:true});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(()=>localStorage.setItem('fukeiin-intro-v1','1'));
 const S=()=>p.evaluate(()=>({h:location.hash,q:document.getElementById('q')?.value,c:document.getElementById('crumbs').innerText.replace(/\s+/g,'')}));
 const f=(n,ok,x)=>{if(!ok){bad++;console.log('FAIL',hs,w,n,JSON.stringify(x))}};
 await p.goto(U+hs);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(1500);await p.click('[data-mode=place]');await p.fill('#q',w);await p.press('#q','Enter');await p.waitForTimeout(3000);
 await p.evaluate(()=>document.querySelector('#list li button').click());await p.waitForTimeout(3000);
 const s0=await S();f('県へ移る',s0.h.startsWith('#pref-')&&s0.q===w&&s0.c.endsWith('検索結果'),s0);
 await p.click('#crumbs button');await p.waitForTimeout(2200);const s1=await S();f('1回目：元のページの候補へ',s1.h===hs&&s1.q===w&&s1.c.endsWith('検索結果'),s1);
 await p.click('#crumbs button');await p.waitForTimeout(2000);const s2=await S();f('2回目：検索をやめる',s2.h===hs&&!s2.q&&!s2.c.includes('検索結果'),s2);
 f('エラーなし',!er.length,er);console.log('済',hs,w);await c.close()};
await Promise.all([['#japan','富士山'],['#region-kinki','清水寺'],['#japan','清水寺']].map(one));await b.close();console.log(bad?bad+' FAIL':'全部 PASS');process.exit(bad?1:0)})()
