#!/usr/bin/env node
/* 地図を縮小した時の左上「‹ 近畿全体を見る」「‹ 全国を見る」（GPT ZZ293）：見えている範囲で決める（中心が大阪でも京都府のページなら近畿）、押した時だけ替わる、見ている所はそのまま、
   右上と同じ行き先は出さない、一覧は地図に連動しない。使い方: node tools/regress/zoom_up.js （SITE=http://localhost:8765/ 、SHOT=画像の置き場。約60秒。失敗で終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/',SH=process.env.SHOT;let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad=1};
(async()=>{const b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost'}:undefined});
const run=async(w,h,cs)=>{const ph=w<821,T=`${w} ${cs}：`,c=await b.newContext({viewport:{width:w,height:h},isMobile:ph,hasTouch:ph,colorScheme:cs,deviceScaleFactor:SH?2:1,locale:'ja-JP'});await c.route(/script\.google|tile\.openstreetmap/,r=>r.abort());const p=await c.newPage(),W=t=>p.waitForTimeout(t);p.setDefaultTimeout(25000);p.on('pageerror',e=>ok(T+'エラーなし',false,e.message));
try{await p.addInitScript(()=>{for(const k of ['intro','hint','lsbub','locbub','zoom-hint','swipe-hint','thhint'])localStorage.setItem('fukeiin-'+k+'-v1','1')});
const S=()=>p.evaluate(()=>{const v=e=>{e=document.querySelector(e);if(!e)return null;const r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).display==='none')return null;return {t:e.textContent.trim(),r:[r.left,r.top,r.right,r.bottom].map(Math.round),hit:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')===e}},c=fk.map.getCenter();return {h:location.hash,z:fk.map.getZoom(),c:[c.lat,c.lng],up:v('#mapup'),go:v('#mapgo'),bk:v('#mapback'),n:document.getElementById('hit')?.textContent||'',first:document.querySelector('#list button[data-id]')?.dataset.id}});
const go=async(z,ll)=>{await p.evaluate(([z,ll])=>{fk.map.setView(ll||fk.map.getCenter(),z,{animate:false})},[z,ll]);await W(1300)},shot=async n=>{if(SH)await p.screenshot({path:`${SH}/U_${n}_${w}_${cs}.png`})},clr=s=>!s.up||[s.go,s.bk].every(x=>!x||x.r[0]>=s.up.r[2]||x.r[2]<=s.up.r[0]||x.r[1]>=s.up.r[3]||x.r[3]<=s.up.r[1]);
await p.goto(U+'#pref-26');await p.waitForFunction(()=>window.fk&&document.querySelectorAll('#list button[data-id]').length>5);await W(1500);const a=await S();ok(T+'開いた時は出ない',!a.up,a);
const K=ph?7:8.3;await go(K);let s=await S();ok(T+'近畿まで縮小 → 近畿全体を見る',s.up?.t==='近畿全体を見る'&&s.up.hit&&!s.go&&clr(s),s);ok(T+'ページ・一覧はそのまま',s.h==='#pref-26'&&s.n===a.n&&s.first===a.first,s);await shot('kinki');
await go(K,[34.68,135.5]);s=await S();ok(T+'中心が大阪でも近畿',s.up?.t==='近畿全体を見る'&&!s.go,s);
await go(K,[36.2,139.6]);s=await S();ok(T+'関東へ動かしたら右上だけ',!s.up&&/関東地方で探す/.test(s.go?.t||''),s);
await go(ph?5.6:6.5,[34.9,135.6]);s=await S();ok(T+'もっと縮小 → 全国を見る、右上は無し',s.up?.t==='全国を見る'&&!s.go&&clr(s),s);await shot('japan');
await go(10.5,[34.68,135.5]);s=await S();ok(T+'大阪へ拡大 → 右上「大阪府で探す」だけ',!s.up&&/大阪府で探す/.test(s.go?.t||''),s);
await go(K,[34.9,135.6]);const q=await S();await p.locator('#mapup').click();await W(2200);s=await S();ok(T+'押すと近畿のページ、見ている所はそのまま',s.h==='#region-kinki'&&Math.abs(s.z-q.z)<.3&&Math.abs(s.c[0]-q.c[0])<.4&&Math.abs(s.c[1]-q.c[1])<.4&&!s.up,{q,s});await shot('region');
await go(ph?5:6,[35.5,136]);s=await S();ok(T+'近畿のページで縮小 → 全国を見る',s.up?.t==='全国を見る'&&!s.go&&clr(s),s);await shot('back');
await p.locator('#mapup').click();await W(2200);s=await S();ok(T+'押すと全国',/^(#japan)?$/.test(s.h)&&!s.up,s);
await p.goBack();await W(2200);await p.goBack();await W(2200);s=await S();ok(T+'ブラウザの戻るで京都府へ',s.h==='#pref-26',s);
await go(K,[34.9,135.6]);await p.evaluate(()=>document.querySelector('.mlbtn').click());await W(1800);s=await S();ok(T+'マイリストには残らない',!s.up,s);
}catch(e){ok(T+'最後まで動く',false,String(e).slice(0,200))}await c.close()};
await Promise.all([run(390,740,'light'),run(1440,900,'light')]);await Promise.all([run(360,640,'dark'),run(1440,900,'dark')]);await b.close();process.exit(bad)})();
