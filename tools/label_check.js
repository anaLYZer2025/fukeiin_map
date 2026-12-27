// 地名と局の点の遮挡チェック（新しい県ごとに必ず実行）: node tools/label_check.js <url> [県コード,...]  → 全行「点に重なる0 区域外0」で合格（縮小時の県庁所在地の「(外)」と、となりの県名が1〜2点に重なるのは可）
const {chromium}=require('playwright');
const U=process.argv[2]||'http://localhost:8767/index.html';const PREFS=process.argv[3]?process.argv[3].split(',').map(Number):null;
(async()=>{const b=await chromium.launch();
for(const [W,H,mob] of [[360,740,true],[664,1100,false],[1440,900,false]]){const ctx=await b.newContext({viewport:{width:W,height:H},isMobile:mob,hasTouch:mob});const p=await ctx.newPage();
await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(U);await p.waitForTimeout(1500);const prefs=PREFS||await p.evaluate(()=>fk.prefs());let rows=[];
const ev=async(f,a)=>{for(let t=0;t<3;t++){try{return await p.evaluate(f,a)}catch(e){if(!/context|navigat/i.test(e.message))throw e;await p.waitForTimeout(1500)}}return await p.evaluate(f,a)};
for(const k of prefs){await ev(k=>{location.hash='pref-'+k},k);await p.waitForTimeout(2500);
 for(let i=0;i<4;i++){if(i){await ev(()=>{setTimeout(()=>fk.map.setZoom(fk.map.getZoom()+1,{animate:false}),0)});await p.waitForTimeout(800)}
 const r=await ev(()=>{const map=fk.map,mr=map.getContainer().getBoundingClientRect();const pts=fk.mk().filter(m=>map.hasLayer(m)).map(m=>[map.latLngToContainerPoint(m.getLatLng()),m.getRadius()]);
  let shown=0,cover=0,out=0,bad=[];document.querySelectorAll('.leaflet-pane .muni-lbl').forEach(el=>{if(el.firstChild.classList.contains('big'))return;shown++;const r=el.firstChild.getBoundingClientRect();const x0=r.left-mr.left,y0=r.top-mr.top,x1=r.right-mr.left,y1=r.bottom-mr.top;
   if(pts.some(([q,rr])=>q.x+rr>x0+1&&q.x-rr<x1-1&&q.y+rr>y0+1&&q.y-rr<y1-1)){cover++;bad.push(el.textContent)}
   const mk=fk.ml().find(m=>m.getElement&&m.getElement()===el);if(mk&&mk.g){const ll=map.containerPointToLatLng([(x0+x1)/2,(y0+y1)/2]);const P=[ll.lat,ll.lng];const inR=(pt,r)=>{let c=false;const x=pt[1],y=pt[0];for(let i=0,j=r.length-1;i<r.length;j=i++){const xi=r[i][0],yi=r[i][1],xj=r[j][0],yj=r[j][1];if(((yi>y)!=(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c}return c};
    const has=k=>k.g&&k.g.some(g=>(g.type==='Polygon'?[g.coordinates]:g.coordinates).some(pl=>inR(P,pl[0])));/* 自分の市町村の外：海の上は可（政令市・有名な市）、ほかの市町村・県の上は不可 */if(!has(mk)&&fk.ml().some(k=>k!==mk&&has(k))){out++;bad.push(el.textContent+'(外)')}}});
  return {z:+map.getZoom().toFixed(1),shown,cover,out,bad:bad.slice(0,4)}});
 rows.push(`${k} z${r.z} 表示${r.shown} 点に重なる${r.cover} 区域外${r.out} ${r.bad.join(',')}`)}}
console.log(W+'\n'+rows.join('\n'));await ctx.close()}
await b.close()})();
