#!/usr/bin/env node
/* スマホのギャラリー：図案を押した展開の右端に Google Maps のピンがある（Alice 12-26）。最寄駅の無い局・廃止印・郵頼のみの局も、
   ピンが切れない・文字と重ならない・横の位置が一覧の行のピンと同じ・一覧の行と同じ行き先かを調べる。PC の展開には出さない（右の一覧の行にある）。
   使い方: node tools/regress/gal_pin.js （http://localhost:8765/ にこのフォルダを出しておく。OLD=古い Chromium でも試せる。失敗があれば終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/';let fail=0;
(async()=>{const b=await chromium.launch(process.env.OLD?{executablePath:process.env.OLD,args:['--headless','--no-sandbox']}:{});
const run=async(w,q,hash)=>{const ph=w<=820,T=`${w} ${hash||'全国'} ${q}`,out=[],ok=(n,c,s)=>{if(!c)fail++;out.push((c?'  PASS ':'  FAIL ')+n+(c?'':'  '+JSON.stringify(s)))};
 const c=await b.newContext({viewport:{width:w,height:ph?740:900},isMobile:ph,hasTouch:ph,locale:'ja-JP'});if(!process.env.SITE)await c.route(u=>!/^(localhost|127\.0\.0\.1)$/.test(u.hostname),r=>r.abort());
 await c.addInitScript(()=>{for(const k of ['fukeiin-hint-v1','fukeiin-swipe-hint-v1','fukeiin-zoom-hint-v1','fukeiin-thhint-v1','fukeiin-intro-v1','fukeiin-lsbub-v1','fukeiin-gal-v1'])localStorage.setItem(k,'1')});
 const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>ok('pageerror '+e.message,false));
 try{await p.goto(U+hash);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(1500);await p.locator('[data-mode=motif]').first().click();await p.fill('#q',q);await p.press('#q','Enter');await p.waitForTimeout(2000);
 if(!await p.evaluate(()=>document.body.classList.contains('galv'))){await p.locator('.gseg [data-gv=g]').first().click();await p.waitForTimeout(600)}
 const r=await p.evaluate(async ph=>{const bad=[],seen={},W=ms=>new Promise(r=>setTimeout(r,ms)),ids=[...document.querySelectorAll('#gview .gt')].slice(0,40).map(t=>t.dataset.gid);
  for(const id of ids){const t=document.querySelector(`#gview .gt[data-gid="${id}"]`);if(!t)continue;t.click();await W(420);const x=document.querySelector(ph?'#gview .gxl li.xp:not(.xpz)':'#list li.xp.xpt:not(.xpz)');if(!x){bad.push([id,'開かない']);continue}
   const a=x.querySelectorAll('a.gnv');if(!ph){if(a.length)bad.push([id,'PCに出た']);seen.pc=(seen.pc||0)+1;continue}
   if(a.length!==1){bad.push([id,'数',a.length]);continue}const g=a[0].getBoundingClientRect(),kind=(a[0].nextElementSibling||{}).className;seen[kind]=(seen[kind]||0)+1;
   const X=x.getBoundingClientRect();if(Math.abs(innerWidth-26-(g.left+g.right)/2)>1||g.top<X.top||g.width!==26)bad.push([id,'位置',g.right,g.top-X.top]);
   const nav=document.querySelector(`#list button[data-id="${id}"]`)?.parentNode.querySelector('.nav');if(nav&&nav.href!==a[0].href)bad.push([id,'行き先']);
   /* 文字と重ならない */const w=document.createTreeWalker(x.querySelector('.xn'),4);let n;while(n=w.nextNode()){if(!n.data.trim())continue;const R=document.createRange();R.selectNodeContents(n);for(const q of R.getClientRects())if(q.width&&q.right>g.left+1&&q.left<g.right-1&&q.bottom>g.top+1&&q.top<g.bottom-3)bad.push([id,'重なり',n.data.slice(0,12)])}
   /* 公式ページを押す所がピンに取られない */const of=x.querySelector('.xn a.ofl');if(of){const q=of.getBoundingClientRect();for(const y of [q.top+1,q.bottom-1]){const f=document.elementFromPoint(q.right-4,y);if(f&&f.closest('a.gnv'))bad.push([id,'公式ページが押せない'])}if(Math.abs(innerWidth-16-q.right)>(ph&&innerWidth<=820?5:99))bad.push([id,'公式ページが右端でない',q.right])}
   const h=x.offsetHeight;a[0].style.display='none';const d=h-x.offsetHeight;a[0].style.display='';if(d>76)bad.push([id,'高さ',d]);if(d>1)seen.tall=(seen.tall||0)+1}
  return {bad,seen}},ph);ok(JSON.stringify(r.seen),!r.bad.length&&Object.keys(r.seen).length,r.bad)}catch(e){ok(e.message.split('\n')[0],false)}
 await c.close();console.log('## '+T+'\n'+out.join('\n'))};
const L=[[360,'鹿',''],[320,'灯台',''],[390,'島','#pref-47'],[360,'桜','#pref-26'],[1440,'鹿','']];for(let i=0;i<L.length;i+=3)await Promise.all(L.slice(i,i+3).map(a=>run(...a)));
await b.close();console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})();
