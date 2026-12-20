// 地図の性能点検（加県の前後で、同じ main・同じ端末設定・同じ道順で比べる）
//   node tools/perf_check.js <url> [道順] [out]
//   道順：「A-B」をカンマで並べる。各道順 = 全国 → A県（初回） → B県 → A県 → B県。既定 "23-22,14-22"（愛知⇄静岡、神奈川⇄静岡）
// 測るもの（各移動ごと）：
//   時間(ms)：hash を変えてから一覧の行が出るまで
//   本県 新規／再利用、外県 新規／再利用：index.html の dotOf() の中で数えた点の数（window.fk.dc()、移動の前後の差）
//   表示：地図に実際に載っている点（本県の点＋外県の灰点）
// 端末：PC（1440×900）と スマホ相当（360×740、CPU 4倍遅く）。どちらもシミュレーション。実機は未測 → 報告に「実機：未測」と書く。
const {chromium}=require('playwright');const fs=require('fs');
const U=process.argv[2]||'http://localhost:8767/index.html';
const ROUTES=(process.argv[3]||'23-22,14-22').split(',').map(r=>r.split('-').map(Number));
const OUT=process.argv[4]||'/tmp/perf_check';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const rows=[];
 for(const [dev,vp,slow] of [['PC',{width:1440,height:900},1],['スマホ4x',{width:360,height:740},4]]){
  for(const [A,B] of ROUTES){
   const ctx=await b.newContext({viewport:vp,locale:'ja-JP',isMobile:dev!=='PC',hasTouch:dev!=='PC'});
   await ctx.addInitScript(()=>{localStorage.setItem('fukeiin-hint-v1','1')});
   const p=await ctx.newPage();await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
   const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:slow});
   await p.goto(U+'#japan');await p.waitForTimeout(2500);
   const ok=await p.evaluate(()=>!!(window.fk&&window.fk.dc));if(!ok){console.log('window.fk.dc がない（古い index.html）');process.exit(1)}
   const go=k=>p.evaluate(async k=>{const c0=window.fk.dc();const t0=performance.now();location.hash='#pref-'+k;
     for(let i=0;i<400;i++){await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const s=window.fk.st();if(s.cur==='pref'&&+s.curPref===k&&document.querySelector('#side button[data-id]'))break}
     const t=performance.now()-t0;await new Promise(r=>setTimeout(r,300));const c=window.fk.dc(),map=window.fk.map;
     let shown=0;map.eachLayer(l=>{if(l instanceof L.CircleMarker&&l.o)shown++});
     return {t:Math.round(t),ownNew:c.own[0]-c0.own[0],ownRe:c.own[1]-c0.own[1],othNew:c.oth[0]-c0.oth[0],othRe:c.oth[1]-c0.oth[1],shown}},k);
   const steps=[['初回 '+A,A],['→ '+B,B],['→ '+A,A],['→ '+B,B]];
   for(const [lab,k] of steps){const r=await go(k);await p.waitForTimeout(400);
    rows.push(`| ${dev} | ${A}⇄${B} | ${lab} | ${r.t} | ${r.ownNew} | ${r.ownRe} | ${r.othNew} | ${r.othRe} | ${r.shown} |`);console.log(dev,A+'-'+B,lab,JSON.stringify(r))}
   await ctx.close()}}
 fs.writeFileSync(OUT+'/REPORT.md','# 性能点検\n\n実機：未測（PC／スマホ4x はどちらもシミュレーション）\n\n| 端末 | 道順 | 移動 | 時間(ms) | 本県 新規 | 本県 再利用 | 外県 新規 | 外県 再利用 | 表示中の点 |\n|---|---|---|---|---|---|---|---|---|\n'+rows.join('\n')+'\n');
 await b.close()})();
