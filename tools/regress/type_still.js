// スマホで検索欄に入力している間、検索欄が動かないか（Alice 12-26：入力が終わると下へ飛び、キーボードに隠れた）。約40秒
//   node tools/regress/type_still.js http://localhost:8765/   → FAIL があれば終了コード1
// 入力・消去・キーボードを閉じる：検索欄の位置は同じ。🔍の後：結果が出て、余分な空き（min-height）が一番上へ戻ると消える
const U=process.argv[2]||'http://localhost:8765/';
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;
const one=async([w,h,hs,m])=>{const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:true,hasTouch:true});const p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(()=>{localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem('fukeiin-gal-v1','0')});
 await p.goto(U+hs);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(1500);/* iPhone は overflow-anchor が無いので同じ条件に */await p.addStyleTag({content:'*{overflow-anchor:none!important}'});if(m)await p.click('[data-mode=motif]');await p.focus('#q');
 /* iPhone がキーボードの上に検索欄を寄せるのと同じ位置へ */await p.evaluate(()=>scrollBy({top:document.getElementById('q').getBoundingClientRect().top-150,behavior:'instant'}));await p.waitForTimeout(500);
 const y=()=>p.evaluate(()=>Math.round(document.getElementById('q').getBoundingClientRect().top)),y0=await y(),r=[];
 const st=async()=>{for(let i=0;i<6;i++){await p.waitForTimeout(150);r.push(await y())}};
 for(const ch of ['さ','く','ら']){await p.keyboard.insertText(ch);await st()}
 await p.keyboard.press('Backspace');await st();
 await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(700);await st();
 const mv=Math.max(...r.map(v=>Math.abs(v-y0)));
 await p.focus('#q');await p.fill('#q',m?'さくら':'奈良');await p.waitForTimeout(400);await p.press('#q','Enter');await p.waitForTimeout(2500);
 const n=await p.evaluate(()=>document.querySelectorAll('#list>li').length);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(700);const mh=await p.evaluate(()=>side.style.minHeight);
 const ok=mv<=2&&n>1&&!mh&&!er.length;if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+w+'x'+h+' '+(hs||'全国')+' '+(m?'図案':'地名')+' ずれ'+mv+'px 結果'+n+'行 空き'+(mh||'なし')+' '+er.join('|'));await c.close()};
const J=[];for(const hs of ['','#region-kinki','#pref-26'])for(const m of [1,0])for(const [w,h] of [[390,670],[320,560]])J.push([w,h,hs,m]);
await Promise.all([1,2,3].map(async()=>{while(J.length)await one(J.shift())}));await b.close();process.exit(bad?1:0)})()
