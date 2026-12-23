// 地図の見た目の自動点検：node map_check.js <サイトURL(例 http://localhost:8765/index.html)> <repo dir> <out dir>
// 公開中のすべての県について：①名前が局の点を隠していないか ②OSMの地名位置がない市町村名 ③市区町村境界の粗さ ④端の局のカードが画面からはみ出さないか
// 結果は <out>/REPORT.md。異常 0 が合格。MC_P=24,26 で県を絞れる。県ごとに失敗したら 1 回やり直し、2 回とも失敗は「未完了」（異常に数える）。新しい県を加えたら必ず実行（Alice 2026-12-19）。
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const URL0=process.argv[2]||'http://localhost:8765/index.html',REPO=process.argv[3]||'.',OUT=process.argv[4]||'/tmp/map_check';fs.mkdirSync(OUT,{recursive:true});
const IMG=path.join(OUT,'stamp.png');
(async()=>{const b=await chromium.launch();
 // 図案画像の代わり（300px、0.9秒遅れで読み込む＝実際と同じく後からカードが伸びる）
 if(!fs.existsSync(IMG)){const pg=await b.newPage();await pg.setViewportSize({width:300,height:300});await pg.setContent('<div style="width:300px;height:300px;border-radius:50%;border:6px solid #000;box-sizing:border-box"></div>');await pg.screenshot({path:IMG});await pg.close()}
 const rep=[],bad={label:[],nopos:[],border:[],card:[]};
 const mk=async vp=>{const ctx=await b.newContext({viewport:vp,locale:'ja-JP'});await ctx.addInitScript(()=>{localStorage.setItem('fukeiin-hint-v1','1');localStorage.setItem('fukeiin-intro-v1','1')});const p=await ctx.newPage();
  await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,async r=>{if(/japanpost/.test(r.request().url())){await new Promise(z=>setTimeout(z,900));return r.fulfill({path:IMG,contentType:'image/png'})}return r.abort()});
  p.on('pageerror',e=>rep.push('- JSエラー: '+e.message));return [ctx,p]};
 const [cpc,pc]=await mk({width:1351,height:720});const [csp,sp]=await mk({width:360,height:740});
 await pc.goto(URL0+'?mc#japan');await pc.waitForTimeout(2500);const prefs=await pc.evaluate(()=>window.fk.prefs());
 const only=(process.env.MC_P||'').split(',').filter(Boolean).map(Number);
 for(const k of prefs.filter(k=>!only.length||only.includes(k)))for(let tr=0;tr<2;tr++){try{
  // ①② 名前と点
  for(const [dev,p] of [['PC',pc],['スマホ',sp]]){
   await p.goto(URL0+'?mc'+k+dev.length+'#pref-'+k);await p.waitForTimeout(3500);
   const z0=await p.evaluate(()=>window.fk.map.getZoom()),c0=await p.evaluate(()=>window.fk.map.getCenter());
   for(const dz of [0,1,2]){for(const tb of [0,1]){
    if(tb)for(const q of ['#side [data-fl=c]','.flsh [data-k=fam]','.flsh [data-ok]'])await p.evaluate(q=>document.querySelector(q)?.click(),q);
    await p.evaluate(([c,z])=>{window.fk.map.setView(c,z,{animate:false})}/* 地図を戻り値にしない：波かっこを外すと地図全体が送り返され、1回10〜20秒かかって途中で切れる */,[c0,z0+dz]);await p.waitForTimeout(700);
    const r=await p.evaluate(()=>window.fk.chk());
    /* 名前と重なる点は、その点の中心を実際に押せるか（一番上が点か）で判定（Alice：点は名前に押下を取られてはいけない） */
    const tap=await p.evaluate(()=>{const map=window.fk.map,ms=[],out=[];let n=0;map.eachLayer(l=>{if(l.o&&l._path)ms.push(l)});
     document.querySelectorAll('.leaflet-muniLbl-pane span').forEach(sp=>{const q=sp.getBoundingClientRect();ms.forEach(m=>{if(!m._path.isConnected)return;/* 画面の外で描いていない点（大きさ 0）は対象外 */const e0=m._path.getBoundingClientRect(),x=(e0.left+e0.right)/2,y=(e0.top+e0.bottom)/2;if(e0.width<1&&e0.height<1)return;if(x>q.left&&x<q.right&&y>q.top&&y<q.bottom){n++;const e=document.elementFromPoint(x,y);/* 画面の外・ヘッダーや出典表示の下にある点は対象外（地図の層に取られた時だけ数える） */if(!e||!e.closest('.leaflet-map-pane'))return;if(e!==m._path&&!(e.tagName==='path'&&e.classList.contains('leaflet-interactive')))out.push(sp.textContent+'→'+m.o.n+'（'+e.tagName+'.'+String(e.className.baseVal??e.className).slice(0,20)+'）')}})});return{n,out}});
    if(dz===0&&!tb)rep.push(`- 名前と重なる点 ${k} ${dev}: ${tap.n}（押せない ${tap.out.length}）`);
    if(tap.out.length)bad.label.push(`${k} ${dev} 縮尺+${dz}${tb?' おすすめ':''}: 押せない点 ${tap.out.length}（${tap.out.slice(0,5).join('・')}）`);
    if(dz===0&&!tb&&dev==='PC')r.nopos.filter(n=>!/^(色丹|国後|択捉|紗那|蘂取)郡/.test(n)&&!/^(北海道|東京都|京都府|大阪府|.{2,3}県)$/.test(n)).forEach(n=>bad.nopos.push(`${k} ${n}`));
    if(tb){for(const q of ['#side [data-fl=c]','.flsh [data-k=fam]','.flsh [data-ok]'])await p.evaluate(q=>document.querySelector(q)?.click(),q)}}}}
  // ③ 境界
  const f=path.join(REPO,'data/muni',String(k).padStart(2,'0')+'.json');
  if(!fs.existsSync(f))bad.border.push(`${k}: 細かい境界ファイルがない（${f}）`);else{const fc=JSON.parse(fs.readFileSync(f));const L=[];
   fc.features.forEach(ft=>{const ps=ft.geometry.type==='Polygon'?[ft.geometry.coordinates]:ft.geometry.coordinates;ps.forEach(P=>P.forEach(R=>{for(let i=0;i<R.length-1;i++){const a=R[i],c=R[i+1],dx=(c[0]-a[0])*111*Math.cos(a[1]*Math.PI/180),dy=(c[1]-a[1])*111;L.push(Math.hypot(dx,dy))}}))});
   L.sort((a,b)=>a-b);const med=L[L.length>>1],p95=L[Math.floor(L.length*.95)];rep.push(`- 境界 ${k}: 線分 ${L.length}、中央値 ${med.toFixed(2)}km、95% ${p95.toFixed(2)}km`);
   if(p95>(k===1?2.5:1.0))bad.border.push(`${k}: 線が粗い（95% ${p95.toFixed(2)}km）`)}
  // ④ 端の局のカード
  const offs=await pc.evaluate(k=>window.fk.offs(k),k);const ext=[...new Set([offs.reduce((a,o)=>o[1]>a[1]?o:a),offs.reduce((a,o)=>o[1]<a[1]?o:a),offs.reduce((a,o)=>o[2]>a[2]?o:a),offs.reduce((a,o)=>o[2]<a[2]?o:a)])];
  for(const [dev,p] of [['PC',pc],['スマホ',sp]])for(const o of ext)for(const z of [null,12]){
   await p.goto(URL0+'?mcc'+k+'#pref-'+k);await p.waitForTimeout(2500);const zz=z||await p.evaluate(()=>window.fk.map.getZoom());
   await p.evaluate(([la,lo,z])=>{const m=window.fk.map;m.setView([la-(z<10?.3:.03),lo],z,{animate:false})},[o[1],o[2],zz]);await p.waitForTimeout(500);
   if(await p.evaluate(k=>+window.fk.st().curPref!==k,k)){rep.push(`- カード ${k} ${dev} 局${o[0]}: 地図を寄せたら別の県のページに切り替わったので対象外`);continue}
   /* 縮尺 10 未満は点を間引く（13px に 1 点）。その局の点が描かれていなければ押せる点がないので対象外（一覧から開くと寄ってから開く） */
   if(!await p.evaluate(id=>{let f=false;window.fk.map.eachLayer(l=>{if(l.o&&l.o.id===id&&l.openPopup)f=true});return f},o[0])){rep.push(`- カード ${k} ${dev} 局${o[0]} 縮尺${zz.toFixed?zz.toFixed(1):zz}: 間引きで点なし（対象外）`);continue}
   const meas=async()=>{await p.evaluate(id=>{window.fk.map.eachLayer(l=>{if(l.o&&l.o.id===id&&l.openPopup)l.openPopup()})},o[0]);
    /* 図案の読み込み（0.9秒遅れ）と地図の寄せが終わって、カードの位置が 2 回続けて同じになってから測る（最長 6 秒） */
    let last=null,r=null;for(let t=0;t<20;t++){await p.waitForTimeout(300);r=await p.evaluate(()=>{const e=document.querySelector('.leaflet-popup');if(!e)return null;const a=e.getBoundingClientRect(),m=window.fk.map.getContainer().getBoundingClientRect();return[Math.round(a.top-m.top),Math.round(m.bottom-a.bottom)]});if(t>=4&&r&&last&&r[0]===last[0]&&r[1]===last[1])break;last=r}return r};
   let r=await meas();if(!r||r[0]<0){await p.evaluate(()=>{window.fk.map.closePopup()});await p.waitForTimeout(800);r=await meas()}
   if(!r)bad.card.push(`${k} ${dev} 局${o[0]} 縮尺${zz.toFixed?zz.toFixed(1):zz}: カードが開かない`);else if(r[0]<0)bad.card.push(`${k} ${dev} 局${o[0]} 縮尺${zz.toFixed?zz.toFixed(1):zz}: 上が${-r[0]}px切れる`)}
 break}catch(e){if(tr){bad.card.push(`${k} 未完了（2回とも途中で失敗）: ${e.message.split('\n')[0]}`)}else rep.push(`- ${k} 1回目失敗、やり直し: ${e.message.split('\n')[0]}`)}}
 const n=Object.values(bad).reduce((a,v)=>a+v.length,0);
 const md=[`# 地図点検 REPORT（${new Date().toISOString()}）`,'',`県: ${prefs.join(', ')}`,'',`**異常 ${n} 件**（名前の下の点 ${bad.label.length}／OSM位置なし ${bad.nopos.length}／境界 ${bad.border.length}／カード ${bad.card.length}）`,'',
  '## 名前の下に隠れた点',...bad.label.map(x=>'- '+x),'','## OSMの地名位置がない市町村名（地図の文字とずれる）',...bad.nopos.map(x=>'- '+x),'','## 境界',...bad.border.map(x=>'- '+x),'','## カードのはみ出し',...bad.card.map(x=>'- '+x),'','## 記録',...rep].join('\n');
 fs.writeFileSync(path.join(OUT,'REPORT.md'),md);console.log(md.split('\n').slice(0,8).join('\n'));await b.close()})();
