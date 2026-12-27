/* 右上「〇〇で探す ›」ボタンの点検（Alice 12-22：全部の所で設計した？）
   全国・各地方・47県ページで、地図の中心を各県（その県が収まる拡大率）と各地方（地方が収まる拡大率）に動かし、
   ボタンの行き先が (1) 中心の県（県の拡大率の時）(2) 左上の戻ると同じでない (3) 今のページと同じでない を確かめる。
   使い方: node tools/mapgo_check.js http://localhost:8766/ [pc|phone] [out.json] */
const {chromium}=require('playwright');
const base=process.argv[2]||'http://localhost:8766/',dev=process.argv[3]||'pc',out=process.argv[4];
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:dev==='phone'?{width:360,height:780}:{width:1440,height:900}});const p=await c.newPage();
await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
await p.goto(base+'index.html');await p.evaluate(()=>localStorage.setItem('fukeiin-intro-v1','1'));
await p.goto(base+'index.html#japan');await p.waitForTimeout(3000);
const meta=await p.evaluate(()=>{const J=window.fk.japan?window.fk.japan():null;return null});
const pages=['japan'];const R=await p.evaluate(()=>[...document.querySelectorAll('.grid button[data-h^="region-"]')].map(b=>b.dataset.h));
pages.push(...R);for(let i=1;i<=47;i++)pages.push('pref-'+i);
if(process.env.PAGES){const [a,z]=process.env.PAGES.split('-').map(Number);pages.splice(0,pages.length,...pages.slice(a,z))}/* 分けて同時に流す時：PAGES=0-15 など（全国0、地方1〜8、県9〜） */
const fails=[],rows=[];
for(const pg of pages){await p.evaluate(h=>{location.hash=h},pg);await p.waitForTimeout(2500);
 const res=await p.evaluate(async pg=>{const m=fk.map,J=fk.pts();const back=window._backH||null;const out=[];
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const me=pg.startsWith('pref-')?J.find(x=>x.id===+pg.slice(5)):null,nb=t=>!me||t.rk===me.rk||(t.bb[0]<me.bb[2]+.2&&t.bb[2]>me.bb[0]-.2&&t.bb[1]<me.bb[3]+.2&&t.bb[3]>me.bb[1]-.2);
  for(const t of J.filter(nb)){/* t={id,name,lat,lng,pz,rk,rn,rz} */
   for(const lev of ['pref','region']){const z=lev==='pref'?t.pz:t.rz;m.getContainer().dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));m.closePopup();m.setView([t.lat,t.lng],z,{animate:false});fk.as();
    const g=document.getElementById('mapgo'),h=g&&getComputedStyle(g).display!=='none'?g.dataset.h:null,tx=g?g.textContent:'';
    out.push({lev,t:t.id,h,tx,back:window._backH||null,up:document.getElementById('mapup')?.dataset.h||null})}}
  return out},await p.evaluate(()=>location.hash.slice(1)));
 const cur=await p.evaluate(()=>location.hash.slice(1));/* 1県だけの地方（北海道）は県ページと同じ行き先 */const nm=h=>h==='region-hokkaido'?'pref-1':h;for(const r0 of res){const r={...r0,h:nm(r0.h),back:nm(r0.back)};let bad=null;
  if(r.h&&r.h===r.up)bad='左上と右上が同じ';else if(r.h&&r.h===r.back)bad='戻ると同じ';else if(r.h&&r.h===cur)bad='今のページと同じ';
  else if(r.lev==='pref'&&cur!=='pref-'+r.t&&r.h!=='pref-'+r.t)bad='県の拡大で県が出ない';
  else if(r.lev==='pref'&&cur==='pref-'+r.t&&r.h)bad='自分の県で何か出る';
  rows.push({pg,...r,bad});if(bad)fails.push({pg,...r,bad})}
 process.stdout.write(pg+' '+res.filter((r,i)=>rows[rows.length-res.length+i].bad).length+'  ')}
console.log('\n'+dev+' checks',rows.length,'fail',fails.length);
const byk={};fails.forEach(f=>{const k=f.bad+' / '+f.pg.replace(/-\d+$|-\w+$/,'');byk[k]=(byk[k]||0)+1});console.log(byk);
console.log(fails.slice(0,30).map(f=>`${f.pg} ${f.lev}@${f.t} → ${f.h||'なし'} (${f.tx}) back=${f.back} up=${f.up} :${f.bad}`).join('\n'));
if(out)require('fs').writeFileSync(out,JSON.stringify({rows,fails},null,1));await b.close()})();
