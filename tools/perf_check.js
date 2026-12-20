// 地図の性能点検（加県ごとに実行し、加県前後で比べる）: node tools/perf_check.js <url> [県コード,...] [out]
// 各県：初回の県ページ表示時間、別の県へ切り替えて戻る時間、表示中の点の数（markers）とそのうち新しく作った数／使い回した数（dotOf キャッシュ）、実際に地図に描かれた点の数。
// PC（1440×900）と スマホ相当（360×740、CPU 4倍遅く）の2通り。実機は測っていない →「未測」と記録すること。
const {chromium}=require('playwright');const fs=require('fs');
const U=process.argv[2]||'http://localhost:8767/index.html';const ONLY=process.argv[3]?process.argv[3].split(',').map(Number):null;const OUT=process.argv[4]||'/tmp/perf_check';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const rows=[];
 for(const [dev,vp,slow] of [['PC',{width:1440,height:900},1],['スマホ4x',{width:360,height:740},4]]){
  const ctx=await b.newContext({viewport:vp,locale:'ja-JP',isMobile:dev!=='PC',hasTouch:dev!=='PC'});await ctx.addInitScript(()=>{localStorage.setItem('fukeiin-hint-v1','1')});
  const p=await ctx.newPage();await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
  const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:slow});
  await p.goto(U+'#japan');await p.waitForTimeout(2500);
  const prefs=(await p.evaluate(()=>window.fk.prefs())).filter(k=>!ONLY||ONLY.includes(k));
  const go=k=>p.evaluate(async k=>{const d0=window.fk.dots?window.fk.dots():0;const t0=performance.now();location.hash='#pref-'+k;
    for(let i=0;i<400;i++){await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const s=window.fk.st();if(s.cur==='pref'&&+s.curPref===k&&document.querySelector('#side button[data-id]'))break}
    const t=performance.now()-t0;await new Promise(r=>setTimeout(r,300));const m=window.fk.mk(),map=window.fk.map;
    const nw=window.fk.dots?window.fk.dots()-d0:'-';return {t:Math.round(t),made:m.length,nw,re:typeof nw==='number'?m.length-nw:'-',drawn:m.filter(x=>map.hasLayer(x)).length}},k);
  for(const k of prefs){
   await p.goto(U+'#japan');await p.waitForTimeout(1500);
   const a=await go(k);const other=prefs.find(x=>x!==k)||k;const s=await go(other);await p.waitForTimeout(400);const back=await go(k);
   rows.push(`| ${dev} | ${k} | ${a.t} | ${s.t} | ${back.t} | ${a.made} | ${a.nw} | ${a.re} | ${back.nw} | ${back.re} | ${a.drawn} |`);console.log(dev,k,a.t,s.t,back.t,a.made,a.nw,a.re,back.nw,back.re,a.drawn)}
  await ctx.close()}
 fs.writeFileSync(OUT+'/REPORT.md','# 性能点検\n\n実機：未測\n\n| 端末 | 県 | 初回(ms) | 別県へ(ms) | 戻る(ms) | 点の数 | 初回 新規 | 初回 再利用 | 戻り 新規 | 戻り 再利用 | 描いた点 |\n|---|---|---|---|---|---|---|---|---|---|---|\n'+rows.join('\n')+'\n');
 await b.close()})();
