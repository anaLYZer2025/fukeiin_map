#!/usr/bin/env node
/* 地図のカードへの入口 × 出口を、スマホと PC で同じ順に歩いて比べる（Alice 12-27：片方だけ直して、もう片方を忘れたため）。
   入口：県・地方の一覧、検索結果、ギャラリー、閲覧履歴（一覧・ギャラリー・マイリストから）、マイリスト、自分のリスト、共有リスト、地図の点。出口：✕、戻るボタン、ブラウザの戻る。
   決まり：✕ はカードだけ閉じて地図のまま。戻るボタンとブラウザの戻るは同じ所（元の画面）へ。両方の端末で同じ所へ着く。
   使い方: node tools/regress/exit_match.js [入口の名前] （SITE=http://localhost:8765/ 、V=1 で全部の状態、OUT=back,br で出口を選ぶ。入口1つ約20秒。失敗で終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/',ONLY=process.argv[2],V=process.env.V;let bad=0;
const gal=async t=>{await t.ev(()=>document.querySelector('.gseg [data-gv=g]').click());await t.W(1100)};
const row=async(t,n=3)=>{const id=await t.ev(n=>{const v=[...document.querySelectorAll('#list>li:not(.cand)>button[data-id]')].filter(e=>e.offsetHeight);const b=v[Math.min(n,v.length-1)];b.scrollIntoView({block:'center'});return +b.dataset.id},n);await t.W(400);t.a=await t.st();await t.js(`#list>li>button[data-id="${id}"]`);await t.W(t.ph?800:2000);if(t.ph){await t.js('#list li.xp .xpm');await t.W(1500)}return id};
const tile=async t=>{const id=await t.ev(()=>{const b=document.querySelectorAll('#gview .gt[data-gid]')[8]||[...document.querySelectorAll('#gview .gt[data-gid]')].pop();b.scrollIntoView({block:'center'});return +b.dataset.gid});await t.W(400);await t.js(`#gview .gt[data-gid="${id}"]`);await t.W(700);t.a=await t.st();await t.js(t.ph?'#gview li.xp .xpm':'#list li.xp .xpm');await t.W(1600);return id};
const hist=async t=>{t.a=await t.st();await t.js('#hisb');await t.W(500);const id=await t.ev(()=>+document.querySelectorAll('#hisv .hr')[1].dataset.hid);await t.js(`#hisv .hr[data-hid="${id}"]`);await t.W(t.ph?800:2000);if(t.ph){await t.js('#hisv li.xp .xpm');await t.W(1900)}else{await t.js('#hisv .hx');await t.W(300)}return id};
const IN={
pref:async t=>{await t.go('#pref-26');return row(t)},
region:async t=>{await t.go('#region-kinki');/* 地方のページは県のカードだけなので、変形印で絞って局の行を出す */await t.js('#side [data-fl=c]');await t.js('.flsh [data-k=hen]');await t.js('.flsh [data-ok]');await t.W(1500);await t.ev(()=>document.querySelector('#list [data-pgk],#list .ohd button[aria-expanded]')?.click());await t.W(700);return await t.ev(()=>!!document.querySelector('#list>li:not(.cand)>button[data-id]'))?row(t):null},
search:async t=>{await t.go('');await t.search('灯台');return row(t)},
psearch:async t=>{await t.go('#pref-28');await t.search('桜');return row(t)},
/* 地方のページは県の帯だけなので行が無い */
gal:async t=>{await t.go('#pref-26');await gal(t);return tile(t)},
galsearch:async t=>{await t.go('');await t.search('灯台');await gal(t);return tile(t)},
hist:async t=>{await t.go('#pref-26');return hist(t)},
histsearch:async t=>{await t.go('');await t.search('灯台');return hist(t)},
histgal:async t=>{await t.go('#pref-26');await gal(t);await t.ev(()=>{document.getElementById('gview').scrollTop=500;if(innerWidth<=820)scrollTo(0,900)});await t.W(500);return hist(t)},
histml:async t=>{await t.go('#pref-26');await t.ev(()=>{location.hash='mylist'});await t.W(1800);return hist(t)},
mylist:async t=>{await t.go('#pref-26');await t.ev(()=>{location.hash='mylist'});await t.W(1800);return row(t)},
own:async t=>{await t.go('#pref-26');await t.ev(()=>{location.hash='mylist'});await t.W(1500);await t.js('#side [data-tab=list]');await t.W(700);await t.js('#side [data-lo]');await t.W(1300);return row(t)},
shared:async t=>{await t.go('');const u=await t.ev(()=>'#'+listLink({name:'test',ids:fk.offs(26).slice(0,8).map(o=>o[0])}).split('#')[1]);await t.p.goto(U+'tools/regress/README.md');await t.go(u);return row(t)},
dot:async t=>{await t.go('#pref-26');t.a=await t.st();const id=await t.ev(()=>{const m=fk.mk().filter(m=>m.o&&m._map)[20];m.openPopup();return m.o.id});await t.W(1300);return id},
};
/* ページ・小窓の開け閉め（カードなし）。出口ごとに、どちらの端末でも開く前の画面へ */
const ml=async t=>{t.a=await t.st();await t.js('header .mlbtn');await t.W(1800)},BR=async t=>{await t.ev(()=>history.back());await t.W(1700)},MX=async t=>{await t.js('#side [data-mlclose]');await t.W(1700)},LS=async t=>{await t.js('#side [data-tab=list]');await t.W(700)};
const SUB={
mlgal:[async t=>{await t.go('#pref-26');await gal(t);await ml(t)},{'✕':MX,'戻る':t=>t.back(),br:BR}],
mlsearch:[async t=>{await t.go('');await t.search('灯台');await ml(t)},{'✕':MX,'戻る':t=>t.back(),br:BR}],
mllist:[async t=>{await t.go('#pref-26');await ml(t)},{'✕':MX,'戻る':t=>t.back(),br:BR}],
ownlist:[async t=>{await t.go('#pref-26');await ml(t);await LS(t);t.a=await t.st();await t.js('#side [data-lo]');await t.W(1000)},{'‹ リスト一覧':async t=>{await t.js('#lback');await t.W(900)}}],
ownall:[async t=>{await t.go('#pref-26');await ml(t);const a=t.a;await LS(t);await t.js('#side [data-lo]');await t.W(1000);t.a=a},{br:BR,'戻る':t=>t.back()}],
hisgal:[async t=>{await t.go('#region-kinki');await t.ev(()=>{location.hash='pref-26'});await t.W(1800);await gal(t);t.a=await t.st();await t.js('#hisb');await t.W(600)},{'✕':async t=>{await t.js('#hisv .hx');await t.W(500)},br:async t=>{if(t.ph)await BR(t);else await t.js('#hisv .hx')/* PC の履歴は動かせる小窓で、ページの段には数えない */}}],
};for(const i in SUB)IN[i]=SUB[i][0];
const OUT={back:async t=>{await t.back()},br:async t=>{await t.ev(()=>history.back());await t.W(1700)},'x+back':async t=>{await t.x();t.mid=await t.st();await t.back()},'x+br':async t=>{await t.x();t.mid=await t.st();await t.ev(()=>history.back());await t.W(1700)}};
(async()=>{const b=await chromium.launch({proxy:process.env.HTTPS_PROXY&&process.env.SITE?{server:process.env.HTTPS_PROXY}:undefined}),R={},jobs=[];for(const i in IN)if(!ONLY||ONLY.split(',').includes(i))for(const o in SUB[i]?SUB[i][1]:OUT)if(!process.env.OUT||process.env.OUT.split(',').includes(o))for(const ph of [1,0])jobs.push([i,o,ph]);
/* お気に入り・リスト・閲覧履歴の中身は、最初に1回だけ京都の局から作る */
const seed=await (async()=>{const p=await b.newPage();if(!process.env.SITE)await p.route(u=>!/^(localhost|127\.0\.0\.1)$/.test(u.hostname),r=>r.abort());await p.goto(U+'#pref-26');await p.waitForFunction(()=>window.fk&&fk.offs(26).length);const o=await p.evaluate(()=>fk.offs(26).map(o=>o[0]));await p.close();const n=Date.now();return {'fukeiin-mylist-v1':{want:o.slice(0,8),been:[]},'fukeiin-hist-v1':o.slice(30,36).map((x,i)=>[x,n-i*1e3]),'fukeiin-lists-v1':{lists:[{id:'t1',name:'test',memo:'',ids:o.slice(10,18),m:n}]}}})();
const run=async([i,o,ph])=>{const c=await b.newContext({viewport:ph?{width:390,height:760}:{width:1440,height:900},isMobile:!!ph,hasTouch:!!ph,locale:'ja-JP'});await c.route(u=>!/^(localhost|127\.0\.0\.1)$/.test(u.hostname)&&!process.env.SITE,r=>r.abort());await c.route(/script\.google/,r=>r.abort());
 await c.addInitScript(seed=>{if(!location.hostname)return;for(const k of ['hint','swipe-hint','zoom-hint','thhint','intro','lsbub','locbub'])localStorage.setItem(`fukeiin-${k}-v1`,'1');if(!localStorage.getItem('_t')){localStorage.setItem('_t','1');localStorage.setItem('fukeiin-gal-v1','0');for(const k in seed)localStorage.setItem(k,JSON.stringify(seed[k]))}},seed);
 const p=await c.newPage();p.setDefaultTimeout(12000);const err=[];p.on('pageerror',e=>err.push(e.message));
 const t={p,ph,W:ms=>p.waitForTimeout(ms),ev:(f,a)=>p.evaluate(f,a),js:s=>p.locator(s).first().evaluate(e=>e.click()),
  go:async h=>{if(!t.on){t.on=1;await p.goto(U+'tools/regress/README.md')}await p.goto(U+h);await p.waitForFunction(()=>window.fk&&fk.map._loaded);await t.W(1500)},
  search:async q=>{await p.locator('[data-mode=motif]').first().click();await p.fill('#q',q);await p.press('#q','Enter');await t.W(2200)},
  x:async()=>{await p.locator('.leaflet-popup-close-button').last().evaluate(e=>e.click());await t.W(900)},
  /* 目に見える戻るボタンを押す：地図の「〇〇に戻る」→ ‹ */
  back:async()=>{const s=await p.evaluate(()=>{const v=e=>e&&e.offsetWidth&&e.getClientRects().length,l=document.getElementById('lbk');if(v(l))return '#lbk';if(l)return '.gseg [data-gv=g]';for(const s of ['#mapback','#crumbs button'])if(v(document.querySelector(s)))return s;const m=document.querySelector('#side [data-mlclose]');/* 全国ページは「戻る」が無い：検索をやめる */return v(m)?'#side [data-mlclose]':v(document.querySelector('#side .srx'))?'#side .srx':null});if(!s)throw Error('戻るボタンが無い');await t.js(s);await t.W(1700)},
  st:()=>p.evaluate(()=>{/* 直接開いたページで戻ると、サイトの外へ出る */if(!window.fk)return {h:'サイトの外'};const v=e=>!!(e&&e.offsetWidth),m=fk.map,pp=m._popup&&m.hasLayer(m._popup)&&m._popup._source,l=document.getElementById('lbk'),b=document.getElementById('mapback'),G=document.getElementById('gview'),ph=innerWidth<=820,see=(s,k)=>{for(const e of document.querySelectorAll(s)){const r=e.getBoundingClientRect();if(r.height&&r.top>=250&&r.bottom<=innerHeight)return +e.dataset[k]}return null},mr=document.getElementById('map').getBoundingClientRect();
   return {h:location.hash==='#japan'?'':location.hash.slice(0,12),q:document.getElementById('q')?.value||'',srx:!!document.querySelector('.srxp'),gal:document.body.classList.contains('galv'),own:document.querySelector('#side #lback:not(.slo *)')?'自分のリスト':'',pop:pp&&pp.o?pp.o.id:null,btn:v(l)?l.textContent.trim():v(b)?b.textContent.trim():null,his:!!document.getElementById('hisv'),y:Math.round(ph?scrollY:document.body.classList.contains('galv')?G.scrollTop:document.getElementById('side').scrollTop),z:+m.getZoom().toFixed(1),la:+m.getCenter().lat.toFixed(2),mapv:mr.bottom>200&&mr.top<200,first:document.body.classList.contains('galv')?see('#gview .gt[data-gid]','gid'):see('#list>li>button[data-id]','id')}})};
 const r={};R[i]=R[i]||{};(R[i][o]=R[i][o]||{})[ph?'ph':'pc']=r;for(let k=0;k<2;k++){try{r.id=await IN[i](t);r.a=t.a;r.c=await t.st();await (SUB[i]?SUB[i][1]:OUT)[o](t);r.mid=t.mid;r.e=await t.st();r.err=err;delete r.fail;break}catch(e){r.fail=String(e.message).slice(0,200);if(/ReferenceError/.test(r.fail))break}}await c.close().catch(()=>{})};
await Promise.all([0,1,2,3].map(async()=>{while(jobs.length)await run(jobs.shift())}));await b.close();
const pl=s=>s&&[s.h,s.q,s.srx?'検索':'',s.gal?'ギャラリー':'',s.own,s.pop?'カード':''].join('|'),same=(a,b)=>a&&b&&['h','q','srx','gal','own'].every(k=>a[k]===b[k]);
const T=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':'  '+JSON.stringify(x)));if(!c)bad++};
for(const i in R){for(const d of ['ph','pc'])for(const o in R[i]){const r=R[i][o][d],n=`${i} ${d==='ph'?'スマホ':'PC'} ${o}`;if(r.fail){T(n+' 動く',false,r.fail);continue}if(V)console.log('   ',n,JSON.stringify({a:r.a,c:r.c,mid:r.mid,e:r.e}));T(n+' エラーなし',!r.err.length,r.err);if(SUB[i]){T(n+' 開く前の画面へ',same(r.a,r.e)&&!r.e.his,{a:r.a,e:r.e});continue}T(n+' カードが開く',r.c.pop===r.id,{id:r.id,c:r.c});
  const pcl=d==='pc'&&/^(pref|region|search|psearch|mylist|own|shared|hist|histsearch|histml)$/.test(i);if(r.mid)T(n+' ✕ はカードだけ閉じて地図のまま',!r.mid.pop&&!r.mid.gal&&r.mid.mapv&&(pcl||r.mid.btn===r.c.btn),{c:r.c,mid:r.mid});if(i==='dot');else if(pcl&&/x/.test(o))T(n+' 一覧は見えたままなので、次の戻るは直前の画面',!same(r.a,r.e)&&!r.e.pop,{a:r.a,e:r.e});else T(n+' 元の画面へ',same(r.a,r.e)&&!r.e.pop&&(r.a.first==null||Math.abs(r.a.y-r.e.y)<=60||d==='ph'),{a:r.a,e:r.e})}
 for(const o in R[i]){const a=R[i][o].ph,b=R[i][o].pc;if(!a.fail&&!b.fail&&(!/x/.test(o)||/^(gal|galsearch|histgal|dot)$/.test(i)))T(`${i} ${o} スマホと PC が同じ`,pl(a.e)===pl(b.e),{ph:pl(a.e),pc:pl(b.e)})}
 const a=!SUB[i]&&R[i].back;if(a&&a.ph.c&&a.pc.c)console.log(`  ボタン ${i}: スマホ「${a.ph.c.btn}」 PC「${a.pc.c.btn}」`)}
console.log(bad?`FAIL ${bad}`:'ALL PASS');process.exit(bad?1:0)})();
