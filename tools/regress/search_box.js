// 検索の箱がタブの下に半分隠れたまま止まらないか（Alice 12-23）。約30秒
//   node tools/regress/search_box.js http://localhost:8765/   → FAIL があれば終了コード1
// どこでスクロールを止めても、箱は全部見えるか全部隠れる。PC（高さ900）はいつも全部見える
const U=process.argv[2]||'http://localhost:8765/';
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;
const one=async([w,h,hs,m,q])=>{const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:w<800,hasTouch:w<800});const p=await c.newPage();await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(()=>{localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem('fukeiin-gal-v1','0')});
 await p.goto(U+hs);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(1500);if(m)await p.click('[data-mode=motif]');await p.fill('#q',q);await p.press('#q','Enter');await p.waitForTimeout(2500);await p.evaluate(()=>document.activeElement.blur());
 const y0=await p.evaluate(()=>{const s=stkSc(),a=document.querySelector('.gstk .qtabs');return (s?s.scrollTop:scrollY)+a.getBoundingClientRect().top-(s?s.getBoundingClientRect().top:0)}),r=[];
 for(const d of [4,15,25,33,44]){await p.evaluate(y=>{const s=stkSc();if(s)s.scrollTop=y;else scrollTo(0,y)},y0+d);await p.waitForTimeout(1000);r.push(await p.evaluate(()=>{const t=document.querySelector('.gstk .qtabs').getBoundingClientRect(),q=document.querySelector('.gstk .qrow').getBoundingClientRect(),c=t.bottom-q.top;return c<2?'見':c>q.height-2?'隠':Math.round(c)}))}
 const ok=r.every(x=>h===900?x==='見':typeof x==='string');if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+w+'x'+h+' '+(hs||'全国')+' '+q+' '+r.join(' '));await c.close()};
const J=[];for(const [w,h] of [[360,740],[1440,900],[1350,520]])for(const [hs,m,q] of [['#pref-14',0,'鎌倉駅'],['',1,'船']])J.push([w,h,hs,m,q]);
await Promise.all([1,2,3].map(async()=>{while(J.length)await one(J.shift())}));await b.close();process.exit(bad?1:0)})()
