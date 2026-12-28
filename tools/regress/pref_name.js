#!/usr/bin/env node
/* 県ページを縮小した時、となりの県名がその県の真ん中に戻るか（近くで見た時の端の位置に残らない）。動かすだけでは移らないか。
   使い方: node tools/regress/pref_name.js （SITE=http://localhost:8765/ 、約20秒） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/';let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad=1};
(async()=>{const b=await chromium.launch();
const run=async(w,h,z)=>{const ph=w<821,T=w+'：',c=await b.newContext({viewport:{width:w,height:h},isMobile:ph,hasTouch:ph,locale:'ja-JP'});await c.route(/script\.google|tile\.openstreetmap/,r=>r.abort());const p=await c.newPage(),W=t=>p.waitForTimeout(t);p.setDefaultTimeout(25000);
try{await p.addInitScript(()=>{for(const k of ['intro','hint','lsbub','locbub','zoom-hint','swipe-hint','thhint'])localStorage.setItem('fukeiin-'+k+'-v1','1')});
/* 県名の文字の真ん中の緯度・経度 */
const S=()=>p.evaluate(()=>{const C=fk.map.getContainer().getBoundingClientRect(),o={};document.querySelectorAll('.muni-lbl.npf span').forEach(e=>{const r=e.getBoundingClientRect(),l=fk.map.containerPointToLatLng([r.left+r.width/2-C.left,r.top+r.height/2-C.top]);o[e.textContent]=[+l.lat.toFixed(2),+l.lng.toFixed(2)]});return o});
const V=async(z,ll)=>{await p.evaluate(([z,ll])=>{fk.map.setView(ll||fk.map.getCenter(),z,{animate:false})},[z,ll]);await W(1200)};
await p.goto(U+'#pref-26');await p.waitForFunction(()=>window.fk&&document.querySelectorAll('#list button[data-id]').length>5);await W(1200);
await p.evaluate(()=>{location.hash='pref-6'});await W(2500);
await V(z,[39,140.4]);let s=await S();const near=(n,la,lo)=>s[n]&&Math.abs(s[n][0]-la)<.35&&Math.abs(s[n][1]-lo)<.45;
ok(T+'京都府→山形県、縮小：秋田・岩手・福島は県の真ん中',near('秋田県',39.75,140.4)&&near('岩手県',39.6,141.4)&&near('福島県',37.35,140.1),s);
const a=JSON.stringify(s);await p.evaluate(()=>{fk.map.panBy([40,-30],{animate:false})});await W(1200);s=await S();const q=JSON.parse(a);ok(T+'動かしても県名は移らない',Object.keys(q).every(k=>!s[k]||Math.abs(s[k][0]-q[k][0])<.05&&Math.abs(s[k][1]-q[k][1])<.05),{q,s});
}catch(e){ok(T+'最後まで動く',false,String(e).slice(0,200))}await c.close()};
await Promise.all([run(1440,900,7.4),run(360,640,6.3)]);await b.close();process.exit(bad)})();
