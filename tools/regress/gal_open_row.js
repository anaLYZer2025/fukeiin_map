// PC のギャラリーで図案を順に選んだ時、右の一覧で開いた行が「局名から 閉じる まで」全部見えるか（Alice 12-24：2つ目から局名が帯の下に隠れていた）
//   python3 -m http.server 8765 &  node tools/regress/gal_open_row.js http://localhost:8765/   → FAIL があれば終了コード1
//   OLD=<古い Chromium のパス> で、:has() を知らないブラウザでも試せる
const U=process.argv[2]||'http://localhost:8765/';
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.OLD?{executablePath:process.env.OLD,args:['--headless','--no-sandbox']}:{});let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad++};
const one=async(w,h,hash,q,rm,anchor)=>{const t=[w+'x'+h,hash||'全国',q,rm?'動きなし':'',anchor?'':'anchorなし'].join(' ');const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',reducedMotion:rm?'reduce':'no-preference'});const p=await c.newPage();p.on('pageerror',e=>ok(t+' error '+e.message,false));
 await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 await p.addInitScript(()=>{localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem('fukeiin-gal-v1','1')});
 await p.goto(U+hash);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(1500);
 /* Safari には overflow-anchor が無い */if(!anchor)await p.addStyleTag({content:'*{overflow-anchor:none!important}'});
 await p.click('[data-mode=motif]');await p.fill('#q',q);await p.press('#q','Enter');await p.waitForTimeout(1200);
 if(!await p.evaluate(()=>document.body.classList.contains('galv')))await p.click('.gseg [data-gv=g]');await p.waitForTimeout(300);
 const n=await p.locator('#gview .gt').count(),seq=[0,1,2,3,4,1,0,7,8,9,6,n-1,n-2,n-3,2,1].filter((i,k,a)=>i>=0&&i<n&&i!==a[k-1]);
 const st=()=>p.evaluate(()=>{const li=document.querySelector('#list li.xpo'),x=li&&li.nextElementSibling;if(!x||!x.matches('.xp'))return {no:1};const sd=li.closest('#side')||document.getElementById('side'),sr=sd.getBoundingClientRect(),a=li.getBoundingClientRect(),z=x.getBoundingClientRect(),X=a.left+30;
  /* その点に出ているのが本当にその行か（張りついた帯に隠れていないか） */const at=(el,y)=>{const e=document.elementFromPoint(X,y);return !!e&&el.contains(e)};
  return {top:at(li,a.top+3),bot:at(x,z.bottom-3),gap:Math.round(a.top-sr.top-(parseFloat(sd.style.getPropertyValue('--stk'))||0)-33),end:sd.scrollTop+sd.clientHeight>=sd.scrollHeight-2,y0:Math.round(a.top-sr.top),y1:Math.round(z.bottom-sr.top),h:sd.clientHeight,st:Math.round(sd.scrollTop)}});
 let f=[],f0=false;for(const i of seq){await p.locator('#gview .gt').nth(i).scrollIntoViewIfNeeded();await p.locator('#gview .gt').nth(i).click();await p.waitForTimeout(650);const s=await st();
  /* 窓が低くて全部は入らない時は、局名が見えていればよい *//* 続けて選ぶ時は、帯との間に前の行が半分だけ残らない */const half=f0&&s.st>1&&!s.end&&s.gap>1;f0=s.st>1;if(!s.top||half||(!s.bot&&s.y1-s.y0<s.h-260))f.push([i,s])}
 ok(`${t} ${seq.length}回選ぶ`,!f.length,f);
 /* 開いた後、自分で動かしたら引き戻さない */await p.locator('#gview .gt').nth(0).click();await p.waitForTimeout(80);await p.mouse.move(w-100,h-120);await p.mouse.wheel(0,400);await p.waitForTimeout(150);const y=(await st()).st;await p.waitForTimeout(600);const y2=(await st()).st;ok(t+' 自分で動かした後は引き戻さない',Math.abs(y-y2)<45||y2>y,[y,y2]);
 await c.close()};
await Promise.all([one(1440,900,'','星',0,1),one(1440,760,'','星',0,0)]);
await Promise.all([one(1440,900,'#pref-26','桜',0,0),one(1000,640,'#region-kinki','城',1,1)]);
await b.close();process.exit(bad?1:0)})()
