// 画像が「読み込み前」でも大きさを持つかの点検（Alice 12-22：裁いた図案だけ遅れて出た問題の再発防止）
//   高さ0の画像は loading=lazy や IntersectionObserver が「画面の外」とみなして後回しにする。
//   画像の通信を止めたまま（何も読み込まれない状態で）、遅延読み込みする全部の画像の枠が 40px 以上あるかを見る。
//   node tools/img_check.js http://localhost:8765/index.html   → 全部 PASS なら終了コード0
//   画像を出す場所を増やしたら、ここにも画面を1つ足す。
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const U=(process.argv[2]||'http://localhost:8765/index.html').replace(/#.*/,'');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const ids=n=>{const i=src.search(new RegExp('const '+n+'\\s*=\\s*\\{'));if(i<0)throw new Error(n+' が見つからない');const j=src.indexOf('{',i),k=src.indexOf('};',j);return Object.keys(JSON.parse(src.slice(j,k+1))).map(Number)};
const CROP=ids('IMG_CROP'),KYU=ids('KYUIN');
// 印を canvas に描くのは drawStamp（IMG_CROP で余白を裁く）だけ。ほかで直接 drawImage すると余白が残る（Alice 12-23：画像で保存）。空のリストの表紙の c.drawImage(t,0,…) は描き終えた紙を縮めて写すだけなので除く
{const i=src.indexOf('function drawStamp('),j=src.indexOf('c.restore()}',i);const k=[...src.matchAll(/\bc\.drawImage\((?!t,0,)/g)].map(m=>m.index).filter(x=>x<i||x>j);if(i<0||k.length){console.log('FAIL drawStamp 以外で画像を描いている（'+k.length+'か所）');process.exit(1)}console.log('PASS 印の描画は drawStamp だけ')}
(async()=>{const b=await chromium.launch();let fail=0;
 for(const [label,opt] of [['PC',{viewport:{width:1440,height:900}}],['手機',{viewport:{width:360,height:740},isMobile:true,hasTouch:true}]]){
  const c=await b.newContext({...opt,locale:'ja-JP'});
  await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.request().resourceType()==='image'?new Promise(()=>{}):r.abort());
  await c.addInitScript(([crop,kyu])=>{if(location.protocol==='about:')return;for(const k of ['fukeiin-hint-v1','fukeiin-swipe-hint-v1','fukeiin-zoom-hint-v1','fukeiin-thhint-v1','fukeiin-intro-v1'])localStorage.setItem(k,'1');
   localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:[...crop.slice(0,6),...kyu.slice(0,3)],been:[]}))},[CROP,KYU]);
  const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  const W=ms=>p.waitForTimeout(ms);
  const go=async h=>{await p.goto('about:blank');await p.goto(U+h,{waitUntil:'domcontentloaded'});await W(4000)};
  const ck=async(name,sel)=>{const r=await p.evaluate(sel=>{const out={n:0,crop:0,bad:[]};for(const im of document.querySelectorAll(sel)){
     if(!im.parentElement.getClientRects().length||im.closest('[hidden]'))continue;im.alt='';const t=im.dataset.src?im.parentElement:im,q=t.getBoundingClientRect();
     out.n++;if(im.style.position==='absolute')out.crop++;if(q.width<40||q.height<40)out.bad.push(Math.round(q.width)+'x'+Math.round(q.height)+' '+(im.getAttribute('src')||im.dataset.src||'').slice(-40))}
    return out},sel);
   const ok=r.n>0&&!r.bad.length;console.log((ok?'PASS ':'FAIL ')+label+' '+name+' 画像'+r.n+'（裁き'+r.crop+'）'+(r.bad.length?' 大きさなし:'+r.bad.slice(0,3).join(', '):''));if(!ok)fail++};
  const LAZY='img[loading=lazy],img[data-src]';
  await go('#pref-26');await ck('県ページの一覧','#side .th img');
  await p.click('.gseg [data-gv=g]');await W(1500);await ck('県ページのギャラリー','#gview img[data-src]');await p.click('.gseg [data-gv=l]');await p.evaluate(()=>localStorage.setItem('fukeiin-gal-v1','0'));
  await go('#mylist');await ck('マイリストの一覧','#side .th img');
  await go('#japan');await p.click('.qtabs [data-mode=motif]');await p.fill('#q','山');await p.click('#qgo');await W(3000);await ck('図案で探す 一覧','#list .th img');
  await p.click('.gseg [data-gv=g]');await W(1500);await ck('ギャラリー','#gview img[data-src]');
  // カード（裁いた図案の局と、以前の図案がある局）。一覧の行を押して開く
  await go('#mylist');
  for(const [name,id] of [['カード（裁き）',CROP.find((v,i)=>i<6)],['カード（以前の図案）',KYU[0]]]){
   await p.evaluate(()=>fk.map.closePopup());await p.evaluate(id=>document.querySelector(`#side button[data-id="${id}"]`)?.click(),id);await W(3000);
   // 手機は先に一覧の行内展開。以前の図案は地図のカードにあるので「地図へ」で開く
   if(await p.$('#list li.xp')){if(!name.includes('以前'))await ck(name+' 行内展開','li.xp .imc img');await p.evaluate(()=>document.querySelector('#list li.xp .xpm').click());await W(2500)}
   if(name.includes('以前')){const k=await p.$('.leaflet-popup [data-kyu]');if(k){await k.evaluate(e=>e.click());await W(800)}await ck(name,'.leaflet-popup .kyu img')}
   else await ck(name,'.leaflet-popup .imc img')}
  if(errs.length){console.log('FAIL '+label+' JSエラー '+errs[0]);fail++}
  await c.close()}
 await b.close();console.log(fail?`${fail} 件 FAIL`:'全部 PASS');process.exit(fail?1:0)})();
