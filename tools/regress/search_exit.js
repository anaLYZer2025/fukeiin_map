// 検索をやめる場所（Alice 12-23）：全国・地方・県 × 地名・図案 × スマホ・PC で、「‹ 検索をやめる」と PC の道のりが出て、押すと元の画面に戻るか。約40秒
//   node tools/regress/search_exit.js http://localhost:8765/   → FAIL があれば終了コード1
const U=process.argv[2]||'http://localhost:8765/';
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;
const one=async([w,h,hs,m,q])=>{const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:w<800,hasTouch:w<800});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(()=>{localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem('fukeiin-gal-v1','0')});
 const S=()=>p.evaluate(()=>{const x=document.querySelector('#side .srx'),h=document.querySelector('#side h2');return {row:!!x&&x.offsetHeight>0,rh:x?x.offsetHeight:0,head:!!h&&h.offsetHeight>0,crumb:document.getElementById('crumbs').innerText.replace(/\s+/g,''),q:document.getElementById('q').value,hash:location.hash}});
 const f=(n,ok,x)=>{if(!ok){bad++;console.log('FAIL',w,hs||'全国',m?'図案':'地名',n,JSON.stringify(x))}};
 await p.goto(U+hs);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(1500);if(m)await p.click('[data-mode=motif]');
 const s0=await S();f('検索前は出ない',!s0.row&&s0.head,s0);
 if(hs.startsWith('#pref')){for(const q of ['#side [data-fl=c]','.flsh [data-k=hen]','.flsh [data-ok]'])await p.click(q);await p.waitForTimeout(400);const s=await S();f('絞り込みだけでは出ない',!s.row,s);for(const q of ['#side [data-fl=c]','.flsh [data-k=hen]','.flsh [data-ok]'])await p.click(q);await p.waitForTimeout(300)}
 const go=async()=>{await p.fill('#q',q);await p.press('#q','Enter');await p.waitForTimeout(2200)};
 await go();const s1=await S();f('検索中は出る',s1.row&&!s1.head&&s1.rh===36&&s1.crumb.endsWith('検索結果'),s1);
 await p.click('.srx');await p.waitForTimeout(900);const s2=await S();f('押すと元に戻る',!s2.row&&s2.head&&!s2.q&&s2.crumb===s0.crumb&&s2.hash===s0.hash,s2);
 if(w>800){await go();await p.click('#crumbs [data-srx]');await p.waitForTimeout(900);const s3=await S();f('道のりでも戻る',!s3.row&&s3.head&&!s3.q&&s3.crumb===s0.crumb&&s3.hash===s0.hash,s3)}
 await go();await p.click('#qclr:visible, [data-qx=w]');await p.waitForTimeout(700);const s4=await S();f('✕ でも消える',!s4.row&&s4.head&&s4.crumb===s0.crumb,s4);
 f('エラーなし',!er.length,er);console.log('済',w,hs||'全国',m?'図案':'地名');await c.close()};
const J=[];for(const [w,h] of [[360,740],[1440,900]])for(const hs of ['','#region-kinki','#pref-26'])for(const [m,q] of [[0,'城'],[1,'船']])J.push([w,h,hs,m,q]);
await Promise.all([1,2,3].map(async()=>{while(J.length)await one(J.shift())}));await b.close();console.log(bad?bad+' FAIL':'全部 PASS');process.exit(bad?1:0)})()
