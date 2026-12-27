#!/usr/bin/env node
/* 検索結果の「ほか」から別の県へ（Alice 12-27、GPT ZZ295）：開いている県だけ「奈良県で探す ›」、「すべて閉じる／開く」、「ほか」を開き直しても各県はそのまま、
   一覧とギャラリーの開閉が同じ、移った先で語・絞り込みが残る、戻ると同じ所・同じ開閉。県・地方ページ × 一覧・ギャラリー × スマホ・PC。
   使い方: node tools/regress/other_pref.js [名前の一部] （http://localhost:8765/ にこのフォルダを出しておく。約1分。失敗があれば終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/',LOC=/localhost/.test(U),ONLY=process.argv[2];let fail=0;
const J=[];for(const [w,o] of [['phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true}],['pc',{viewport:{width:1440,height:900}}]])for(const h of ['#pref-26','#region-kinki'])for(const g of [0,1])J.push([`${w} ${h} ${g?'ギャラリー':'一覧'}`,o,h,g]);
(async()=>{const b=await chromium.launch(),jobs=J.filter(j=>!ONLY||j[0].includes(ONLY));
const run=async([name,opt,hash,gal])=>{const ok=(n,v,x)=>{if(!v)fail++;console.log((v?'PASS ':'FAIL ')+name+' '+n+(v?'':' '+JSON.stringify(x)))},c=await b.newContext({...opt,locale:'ja-JP'});try{
 await c.route(u=>!/^(localhost|127\.0\.0\.1)$/.test(u.hostname)&&LOC,r=>r.abort());
 await c.addInitScript(()=>{for(const k of ['fukeiin-hint-v1','fukeiin-swipe-hint-v1','fukeiin-zoom-hint-v1','fukeiin-thhint-v1','fukeiin-intro-v1','fukeiin-lsbub-v1','fukeiin-locbub-v1'])localStorage.setItem(k,'1')});
 const p=await c.newPage(),W=ms=>p.waitForTimeout(ms),phone=opt.isMobile;p.on('pageerror',e=>ok('エラーなし',false,e.message));await p.goto(U+hash);await p.waitForFunction(()=>window.fk&&document.querySelector('.qtabs [data-mode=motif]'));await W(1500);
 await p.locator('[data-mode=motif]').first().click();await p.fill('#q','桜');await p.press('#q','Enter');await W(2500);if(gal){await p.locator('.gseg [data-gv=g]').click();await W(1200)}
 const R=gal?'#gview':'#list',far=hash==='#pref-26'?29:47,
  S=()=>p.evaluate(([R,k])=>{const v=e=>!!e&&e.offsetHeight>0,G=R==='#gview',all=[...document.querySelectorAll('#list li[data-ho]>button:is([data-pgk],[data-agk])')],bars=[...document.querySelectorAll(G?'#gview .hpg>.hkb':'#list li.gh[data-ho]>button:is([data-pgk],[data-agk])')],o=e=>e.getAttribute('aria-expanded')==='true';
   return {n:bars.length,open:bars.filter(o).length,go:bars.filter(x=>v(x.nextElementSibling)).length,mis:bars.filter(x=>o(x)!==v(x.nextElementSibling)&&v(x)).length,list:all.filter(o).length,lab:[...document.querySelectorAll(R+' [data-hall]')].filter(v).map(x=>x.textContent).join(),
    rows:[...document.querySelectorAll(G?`#gview .gt[data-hp="${k}"]`:`#list li:is([data-pgr="${k}"],[data-g="${k}"])[data-ho]>button[data-id]`)].filter(v).length,own:/* まだ作っていない分も数える */[...document.querySelectorAll(G?'#gview :is(.gt,.gtc):not([data-ho])':'#list>li:not([data-ho])>button[data-id],#list>li.lrc:not([data-ho])')].filter(v).reduce((a,x)=>a+(+x.dataset.n||1),0)}},[R,far]),
  see=async s=>{for(let i=0;i<30;i++){const d=await p.evaluate(([s,ph])=>{const e=document.querySelector(s),g=e.closest('#gview'),d=e.getBoundingClientRect().top-450;if(ph)scrollBy(0,d);else(g||document.getElementById('side')).scrollTop+=d;return Math.abs(d)},[s,phone]);await W(100);if(d<3)break}},
  hit=async(s,dx)=>{const r=await p.locator(s).first().boundingBox();const x=r.x+(dx||r.width/2),y=r.y+r.height/2;phone?await p.touchscreen.tap(x,y):await p.mouse.click(x,y);await W(700);return r};
 const goS=`${R} [data-hgo="${far}"]`,barS=gal?`#gview [data-hpk="${far}"]`:`#list li[data-ho]>button:is([data-pgk="${far}"],[data-agk="${far}"])`;
 let s=await S();const n=s.n,own=s.own;ok('最初は全部開いて、開いた県に「〇〇県で探す」',s.n>20&&s.open===s.n&&!s.mis&&s.lab==='すべて閉じる',s);
 await see(R+' [data-hall]');await hit(R+' [data-hall]');s=await S();ok('すべて閉じる：県名だけ、「〇〇県で探す」なし、この県・地方はそのまま',s.open===0&&s.list===0&&s.go===0&&s.lab==='すべて開く'&&s.own===own&&s.n===n,s);
 await see(barS);await hit(barS,60);s=await S();ok('1県だけ開く：その県だけ「〇〇県で探す」',s.open===1&&s.go===1&&s.list===1&&!s.mis&&s.rows>0&&s.lab==='すべて閉じる',s);
 const pos=()=>p.evaluate(s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().top):null},barS);const y0=await pos(),r=await p.locator(goS).boundingBox();ok('押せる大きさ',r.width>=70&&r.height>=31,r);
 await hit(goS);await W(2200);const a=await p.evaluate(()=>({h:location.hash,q:document.getElementById('q').value,t:document.getElementById('hit').textContent,y:scrollY+document.getElementById('side').scrollTop,m:document.getElementById('map').offsetHeight,g:document.querySelector('.gseg [data-gv=g]').getAttribute('aria-pressed')==='true',v:[...document.querySelectorAll('#gview .gt')].some(e=>e.offsetHeight>0)}));ok('その県のページへ、語はそのまま、地図から、一覧／ギャラリーもそのまま',a.g===!!gal&&a.v===!!gal&&a.h==='#pref-'+far&&a.q==='桜'&&/^(奈良|沖縄)県 \d+件/.test(a.t)&&a.y<2&&a.m>200,a);
 await p.goBack();await W(2200);s=await S();const y1=await pos();ok('戻る：同じ所・同じ開閉',s.open===1&&s.rows>0&&Math.abs(y1-y0)<=20&&await p.evaluate(h=>location.hash===h,hash),{y0,y1,...s});
 const ho=R+' [data-hk]';await see(ho);await hit(ho,60);s=await S();ok('「ほか」を閉じると「すべて…」も出ない',s.lab===''&&s.rows===0,s);await hit(ho,60);s=await S();ok('「ほか」を開き直しても各県はそのまま',s.open===1&&s.list===1&&s.rows>0&&s.lab==='すべて閉じる',s);await see(R+' [data-hall]');await hit(R+' [data-hall]');await see(ho);await hit(ho,60);await hit(ho,60);s=await S();ok('全部閉じたまま開き直しても閉じたまま',s.open===0&&s.lab==='すべて開く',s);await hit(R+' [data-hall]');s=await S();ok('すべて開く',s.open===n&&s.list===n&&s.lab==='すべて閉じる',s);
}catch(e){ok('途中で止まった',false,e.message.split('\n')[0])}await c.close()};
await Promise.all([0,1,2,3].map(async()=>{while(jobs.length)await run(jobs.shift())}));await b.close();console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})();
