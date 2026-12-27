#!/usr/bin/env node
/* 「〇〇から近い順」（現在地・地名で探す）は、県を替えたら終わる（Alice 12-25：大阪で現在地を押してから兵庫県へ移っても、一覧が大阪の17局のままだった）。
   県を替えるすべての入口で、行き先の県の全部の局が出ることと、「‹」で元の近い順に戻ることを、スマホと PC で調べる。
   使い方: node tools/regress/near_switch.js （http://localhost:8765/ にこのフォルダを出しておく。約1分。失敗があれば終了コード1） */
const {chromium}=require('playwright');const A2=process.argv[2]||'',U=process.env.SITE||(/^http/.test(A2)?A2:'http://localhost:8765/'),ONLY=/^http/.test(A2)?'':A2;let fail=0;
const ME={latitude:34.6905,longitude:135.5115,accuracy:20};/* 大阪・北浜 */
const go=(t,id)=>t.p.evaluate(id=>{const x=fk.pts().find(q=>q.id===id);fk.map.setView([x.lat,x.lng],x.pz,{animate:false})},id);
const S=[
['label: となりの県名を押す',async t=>{await t.ev(()=>{fk.map.setView([34.75,135.35],9,{animate:false})});await t.W(1200);
  await t.ev(()=>{fk.ml().find(m=>m.np&&m.nm==='兵庫県').fire('click',{latlng:L.latLng(34.9,134.9),originalEvent:new MouseEvent('click')});return 0})}],
['area: となりの県の面を押す',async t=>{await t.ev(()=>{goNeighbor(28)})}],
['mapgo: 「兵庫県で探す」',async t=>{await go(t,28);await t.ev(()=>{fk.as()});await t.W(700);await t.click('#mapgo')}],
['crumb: 道のり 近畿 → 兵庫県',async t=>{await t.p.locator('#crumbs a',{hasText:'近畿'}).first().evaluate(e=>e.click());await t.W(2000);await t.click('.grid button[data-h="pref-28"]')}],
['region: 「〇〇地方で探す」→「兵庫県で探す」',async t=>{await go(t,13);await t.ev(()=>{fk.map.setZoom(7,{animate:false});fk.as()});await t.W(700);await t.click('#mapup:visible, #mapgo:visible');await t.W(2000);const h=await t.ev(()=>location.hash);t.ok('地方・全国へ',/^#(region-|japan)/.test(h),h);
  await go(t,28);await t.ev(()=>{fk.as()});await t.W(700);await t.click('#mapgo');await t.W(1500);if(/region/.test(await t.ev(()=>location.hash))){await go(t,28);await t.ev(()=>{fk.as()});await t.W(700);await t.click('#mapgo')}}],
['card: カードの「兵庫県に切り替える」',async t=>{await t.ev(()=>{const o=fk.offs(28)[0];goPrefOffice(28,o[0],L.latLng(o[1],o[2]))})}],
];
(async()=>{const b=await chromium.launch();const jobs=[];for(const ph of [true,false])for(const [n,f] of S)if(!ONLY||n.startsWith(ONLY))for(const pl of [false,true])jobs.push([ph,n,f,pl]);
const run=async([ph,name,fn,pl])=>{const out=[],c=await b.newContext({viewport:ph?{width:360,height:740}:{width:1440,height:900},isMobile:ph,hasTouch:ph,locale:'ja-JP',geolocation:ME,permissions:['geolocation']});
 await c.route(u=>!/^https?:\/\/localhost/.test(u.href)&&!u.href.startsWith(U),r=>r.abort());
 await c.addInitScript(()=>{for(const k of ['fukeiin-hint-v1','fukeiin-swipe-hint-v1','fukeiin-zoom-hint-v1','fukeiin-thhint-v1','fukeiin-intro-v1','fukeiin-lsbub-v1','fukeiin-locbub-v1','fukeiin-gal-v1'])localStorage.setItem(k,'1')});
 const p=await c.newPage();p.setDefaultTimeout(15000);const ok=(n,o,x)=>{if(!o)fail++;out.push((o?'  ok ':'  FAIL ')+n+(o?'':' '+JSON.stringify(x)))};p.on('pageerror',e=>ok('エラーなし',false,e.message));
 const t={p,ph,ok,W:ms=>p.waitForTimeout(ms),ev:f=>p.evaluate(f),click:s=>p.locator(s).first().evaluate(e=>e.click())};
 const st=()=>p.evaluate(()=>({h:location.hash,q:document.getElementById('q')?.value||'',near:!!document.querySelector('#list li.phd'),bar:!!document.getElementById('nrow'),gal:document.body.classList.contains('galv'),la:fk.map.getCenter().lat,lo:fk.map.getCenter().lng,z:fk.map.getZoom(),hit:document.getElementById('hit')?.textContent||'',cnt:document.getElementById('cnt')?.textContent||'',first:document.querySelector('#list button[data-id]')?.dataset.id,dot:!!document.querySelector('.medot')}));
 try{/* 前にギャラリーを選んだ端末で、近畿から大阪へ入る（入った後の現在地で急にギャラリーになった） */await p.goto(U+'#region-kinki');await p.waitForFunction(()=>window.fk&&document.querySelector('.grid button'));await t.W(1200);await p.evaluate(()=>{location.hash='pref-27'});await p.waitForFunction(()=>document.querySelector('#list button[data-id]'));await t.W(1500);if(pl){await t.click('[data-mode=place]');await p.fill('#q','大阪城公園駅');await p.press('#q','Enter')}else await t.click('.locb a');await t.W(3500);
  const a=await st();ok('大阪で近い順',a.h==='#pref-27'&&a.near&&a.bar===!pl,a);ok('地図とリストのまま（ギャラリーにならない）',!a.gal,a);
  await fn(t);await t.W(4000);const s=await st();ok('兵庫県の全部の局',s.h==='#pref-28'&&!s.near&&!s.bar&&!s.q&&!s.gal&&s.hit.includes('兵庫県 '+s.cnt+'件'),s);if(!pl)ok('青い点は残る',s.dot,s);
  /* 戻る：元の近い順 */for(let i=0;i<4&&(await st()).h!=='#pref-27';i++){await p.evaluate(()=>history.back());await t.W(2500)}
  const r=await st();ok('戻ると元の近い順',r.h==='#pref-27'&&r.near&&r.bar===!pl&&r.q===a.q&&r.first===a.first&&r.hit===a.hit&&!r.gal,{a,r});/* カードから切り替えた時は、戻ると1回目はそのカード */if(!name.startsWith('card'))ok('地図も近い順の中心へ',Math.abs(r.la-34.6905)<.02&&Math.abs(r.lo-135.523)<.03&&r.z>=14,r);
 }catch(e){ok('動く',false,e.message.split('\n').slice(0,3).join(' '))}await c.close();console.log('## '+(ph?'phone ':'pc ')+(pl?'地名 ':'現在地 ')+name+'\n'+out.join('\n'))};
/* 語の検索（近い順ではない）は、県を替えても語・タブ・絞り込みがそのまま残る（ZZ222） */
const keep=async([ph,m,q])=>{const c=await b.newContext({viewport:ph?{width:360,height:740}:{width:1440,height:900},isMobile:ph,hasTouch:ph,locale:'ja-JP'});await c.route(u=>!/^https?:\/\/localhost/.test(u.href)&&!u.href.startsWith(U),r=>r.abort());await c.addInitScript(()=>localStorage.setItem('fukeiin-intro-v1','1'));
 const p=await c.newPage();let o='';const st=()=>p.evaluate(()=>({h:location.hash,near:!!document.querySelector('#list li.phd'),q:document.getElementById('q').value,m:document.querySelector('.qtabs [aria-selected=true]').dataset.mode,un:unvOnly,hit:document.getElementById('hit').textContent}));
 try{await p.goto(U+'#pref-27');await p.waitForFunction(()=>window.fk&&document.querySelector('#list button[data-id]'));await p.waitForTimeout(1500);await p.locator('[data-mode='+m+']').first().evaluate(e=>e.click());await p.fill('#q',q);await p.press('#q','Enter');await p.waitForTimeout(3500);await p.evaluate(()=>{unvOnly=true;render(false)});const a=await st();
  await p.evaluate(()=>{goNeighbor(28)});await p.waitForTimeout(4500);const s=await st();const g=!a.near&&s.h==='#pref-28'&&s.q===q&&s.m===m&&s.un;if(!g)fail++;o=(g?'  ok ':'  FAIL ')+'語は残る '+JSON.stringify([a.hit,s])}catch(e){fail++;o='  FAIL '+e.message.split('\n')[0]}
 await c.close();console.log('## '+(ph?'phone ':'pc ')+'keep '+m+' '+q+'\n'+o)};
if(!ONLY||ONLY==='keep')await Promise.all([[true,'motif','灯台'],[false,'motif','灯台'],[true,'place','中央郵便局'],[false,'place','中央郵便局']].map(keep));
await Promise.all([0,1,2,3,4,5].map(async()=>{while(jobs.length)await run(jobs.shift())}));await b.close();console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})();
