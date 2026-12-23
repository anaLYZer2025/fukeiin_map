// データ分割の前後で同じ結果になるかを見る回帰テスト（4つの流れ）
//   node tools/regress/core.js <サイトURL> <出力.json>      例: node tools/regress/core.js http://localhost:8765/ /tmp/before.json
//   node tools/regress/core.js --diff before.json after.json   → 違いを表示（違いなし＝合格、終了コード0）
// ① 全国・県ページの検索（地名／図案）でヒットした局IDの一覧
// ② 3つの県の局をお気に入り → マイリストの一覧・画像・別の県の局のカードが開くか
// ③ リストの共有リンク（#l1）を別の端末（新しいセッション）で開いて中身
// ④ 復元用リンク（#r3）とファイルのバックアップを新しいセッションで復元して件数・中身
// 外部（地図タイル・日本郵便の画像）は読みに行かない。
const fs=require('fs');
if(process.argv[2]==='--diff'){const [a,b]=[3,4].map(i=>JSON.parse(fs.readFileSync(process.argv[i])));let n=0;
 const walk=(x,y,p)=>{if(JSON.stringify(x)===JSON.stringify(y))return;if(x&&y&&typeof x==='object'&&typeof y==='object'&&!Array.isArray(x)){for(const k of new Set([...Object.keys(x),...Object.keys(y)]))walk(x[k],y[k],p+'.'+k);return}
  n++;const s=v=>{const t=JSON.stringify(v);return t&&t.length>300?t.slice(0,300)+'…':t};console.log('DIFF '+p+'\n  前: '+s(x)+'\n  後: '+s(y))};
 delete a.meta;delete b.meta;walk(a,b,'');console.log(n?`違い ${n} 件`:'違いなし');process.exit(n?1:0)}
const {chromium}=require('playwright');
const U=(process.argv[2]||'http://localhost:8765/').replace(/#.*/,''),OUT=process.argv[3]||'/tmp/regress_core.json';
const PREFS=[26,1,47];// 京都・北海道・沖縄（別々の県）
const SEARCH=[['japan','place',['京都中央郵便局','札幌中央','なは','中央','大阪市','北海道','宇治','ふしみ']],
 ['japan','motif',['鶴','つる','桜','城','温泉','うめ','金閣寺','シーサー']],
 ['pref-26','place',['寺','中央','うじ']],['pref-26','motif',['寺','鶴','紅葉']],
 ['pref-1','motif',['鶴','熊','流氷']]];
(async()=>{const b=await chromium.launch();const R={meta:{url:U,at:new Date().toISOString()},errors:[]};
 const ctx=async(vp={width:1440,height:900})=>{const c=await b.newContext({viewport:vp,locale:'ja-JP',permissions:['clipboard-read','clipboard-write']});
  await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());await c.addInitScript(()=>{for(const k of ['fukeiin-hint-v1','fukeiin-swipe-hint-v1','fukeiin-zoom-hint-v1','fukeiin-thhint-v1'])localStorage.setItem(k,'1')});
  const p=await c.newPage();p.on('pageerror',e=>R.errors.push(e.message));p.on('dialog',d=>d.dismiss());return [c,p]};
 const wait=(p,ms=800)=>p.waitForTimeout(ms);
 const go=async(p,h)=>{await p.goto(U+'#'+h);await p.waitForFunction(()=>window.fk&&window.fk.map,null,{timeout:30000});await wait(p,1500)};
 const ids=p=>p.evaluate(()=>[...document.querySelectorAll('#side [data-id]')].map(e=>+e.dataset.id));
 const expand=async p=>{for(let i=0;i<60;i++){const n=await p.evaluate(()=>{const x=document.querySelector('#side [data-amore],#list [data-agk][aria-expanded="false"]');if(x)x.click();return !!x});if(!n)break;await wait(p,150)}};
 // ① 検索
 R.search={};{const [c,p]=await ctx();
  for(const [h,mode,qs] of SEARCH)for(const q of qs){await go(p,h);await p.click(`[data-mode=${mode}]`);await wait(p,300);await p.fill('#q',q);await p.click('#qgo');await wait(p,1500);
   await p.evaluate(()=>document.querySelector('#side [data-atxt],#side [data-txt]')?.click());await wait(p,1200);await expand(p);
   const r=await ids(p);R.search[`${h} ${mode} ${q}`]={n:r.length,ids:r}}
  await c.close()}
console.log('search done');
 // ② 3県のお気に入り → マイリスト
 R.fav={};let picked=[];{const [c,p]=await ctx();
  for(const k of PREFS){await go(p,'pref-'+k);const id=await p.evaluate(()=>+document.querySelector('#side button[data-id]')?.dataset.id);
   await p.evaluate(id=>document.querySelector(`#side button[data-id="${id}"]`).click(),id);await wait(p,2000);
   const ok=await p.evaluate(()=>{const b=[...document.querySelectorAll('.leaflet-popup button')].find(b=>/お気に入り/.test(b.textContent));if(b)b.click();return !!b});await wait(p,500);
   await p.evaluate(()=>document.querySelector('.bsheet')?.remove());picked.push(id);if(!ok)R.errors.push('お気に入りボタンなし '+k+' '+id)}
  R.fav.picked=picked;R.fav.stored=await p.evaluate(()=>{const m=JSON.parse(localStorage.getItem('fukeiin-mylist-v1')||'{}');delete m.saved;return m});
  await p.evaluate(()=>{location.hash='mylist'});await wait(p,2000);
  await p.evaluate(()=>document.querySelector('[data-tab=want]')?.click());await wait(p,1200);
  R.fav.listIds=await p.evaluate(()=>[...document.querySelectorAll('#list [data-id]')].map(e=>+e.dataset.id));
  R.fav.rows=await p.evaluate(()=>[...document.querySelectorAll('#list button[data-id]')].map(e=>({id:+e.dataset.id,name:(e.querySelector('b,.on,.nm')||e).textContent.trim().slice(0,30)})));
  // 画像を表示 をオンにして、各行に図案画像があるか
  await p.evaluate(()=>{const t=document.querySelector('.thtg');if(t&&t.getAttribute('aria-pressed')!=='true')t.click()});await wait(p,800);
  R.fav.thumbs=await p.evaluate(()=>[...document.querySelectorAll('#list button[data-id]')].map(e=>{const i=e.querySelector('img');return i?i.getAttribute('src').replace(/^.*\//,''):null}));
  // いちばん後の県（今の県と違う）の局のカード
  const last=picked[picked.length-1];await p.evaluate(id=>document.querySelector(`#list button[data-id="${id}"]`)?.click(),last);await wait(p,2500);
  R.fav.card=await p.evaluate(()=>{const e=document.querySelector('.leaflet-popup');return e?{hash:location.hash,title:(e.querySelector('h3,.pn,b')||e).textContent.trim().slice(0,40)}:null});
  await c.close()}
console.log('fav done');
 // ③ 共有リンク（#l2）
 R.share={};{const L={id:'rt1',name:'回帰テスト',memo:'メモ',ids:picked,v:1};
  let [c,p]=await ctx();await go(p,'japan');const url=await p.evaluate(l=>listLink(l),L);R.share.link=url.replace(/^.*#/,'#');await c.close();
  [c,p]=await ctx({width:360,height:740});await p.goto(url);await p.waitForSelector('#q',{timeout:30000}).catch(()=>{});await wait(p,2500);
  R.share.hash=await p.evaluate(()=>location.hash.slice(0,4));
  R.share.ids=await p.evaluate(()=>[...document.querySelectorAll('[data-id]')].map(e=>+e.dataset.id));
  R.share.text=await p.evaluate(()=>(document.querySelector('#side')||document.body).innerText.split('\n').filter(t=>/回帰テスト|メモ|郵便局|局$/.test(t)).slice(0,12));
  await c.close()}
console.log('share done');
 // ④ 復元用リンクとファイル
 R.restore={};{const seed={want:picked.slice(0,2),been:picked.slice(1)},lists=[{id:'rt2',name:'県またぎ',memo:'',ids:picked,v:1}];
  let [c,p]=await ctx();await c.addInitScript(([s,l])=>{if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('fukeiin-mylist-v1',JSON.stringify(s));localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:l}))}},[seed,lists]);
  await go(p,'mylist');await p.evaluate(()=>openBackup());await wait(p,400);await p.click('.bsheet [data-bk="link"]');await wait(p,500);
  const txt=await p.evaluate(()=>navigator.clipboard.readText());const link=(txt.match(/https?:\/\/\S+/)||[])[0];R.restore.linkKind=(link||'').replace(/^.*#(r\d).*/,'$1');
  await p.evaluate(()=>document.querySelector('.bsheet')?.remove());
  await p.evaluate(()=>openBackup());await wait(p,300);const dl=p.waitForEvent('download',{timeout:5000}).catch(()=>null);await p.click('.bsheet [data-bk="exp"]');const d=await dl;const file='/tmp/regress_core_backup.json';if(d)await d.saveAs(file);R.restore.fileSaved=!!d;
  await c.close();
  const state=p=>p.evaluate(()=>{const m=JSON.parse(localStorage.getItem('fukeiin-mylist-v1')||'{}'),l=JSON.parse(localStorage.getItem('fukeiin-lists-v1')||'{"lists":[]}');return{want:(m.want||[]).slice().sort((a,b)=>a-b),been:(m.been||[]).slice().sort((a,b)=>a-b),lists:l.lists.filter(x=>!/^ex-/.test(x.id)).map(x=>x.name+':'+x.ids.join('.'))}});
  [c,p]=await ctx({width:360,height:740});if(link){await p.goto(link);await wait(p,2500);
   await p.evaluate(()=>{const b=[...document.querySelectorAll('.bsheet button')].find(x=>/復元|読み込|OK|はい|追加する/.test(x.textContent));b&&b.click()});await wait(p,1000);
   R.restore.link=await state(p);await p.evaluate(()=>{location.hash='mylist'});await wait(p,1500);await p.evaluate(()=>document.querySelector('[data-tab=want]')?.click());await wait(p,800);
   R.restore.linkListIds=await p.evaluate(()=>[...document.querySelectorAll('#list [data-id]')].map(e=>+e.dataset.id))}
  await c.close();
  if(d){[c,p]=await ctx();await go(p,'mylist');await p.evaluate(()=>openBackup());await wait(p,300);await p.evaluate(()=>{HTMLInputElement.prototype.click=function(){}});await p.click('.bsheet [data-bk="imp"]');await p.setInputFiles('#bkfile',file);await wait(p,1000);
   await p.evaluate(()=>{const b=[...document.querySelectorAll('.bsheet button')].find(x=>/復元|読み込|OK|はい|追加する/.test(x.textContent));b&&b.click()});await wait(p,600);
   R.restore.file=await state(p);await c.close()}
  R.restore.expect={want:seed.want.slice().sort((a,b)=>a-b),been:seed.been.slice().sort((a,b)=>a-b),lists:lists.map(x=>x.name+':'+x.ids.join('.'))}}
 // 合否（その場で分かるもの）
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const chk=R.checks={};
 chk.search_hits=Object.values(R.search).every(x=>x.n>0);
 chk.fav_3prefs=picked.length===3&&PREFS.every(k=>true)&&eq([...R.fav.listIds].sort(),[...picked].sort());
 chk.fav_thumbs=R.fav.thumbs.length===3&&R.fav.thumbs.every(Boolean);
 chk.fav_card=!!R.fav.card;
 chk.share=picked.every(i=>R.share.ids.includes(i));
 chk.restore_link=eq(R.restore.link,R.restore.expect);chk.restore_file=eq(R.restore.file,R.restore.expect);
 chk.no_js_errors=!R.errors.length;
 fs.writeFileSync(OUT,JSON.stringify(R,null,1));
 console.log(Object.entries(chk).map(([k,v])=>(v?'PASS ':'FAIL ')+k).join('\n'));if(R.errors.length)console.log('errors:',R.errors.slice(0,5));
 console.log('→',OUT);await b.close();process.exit(Object.values(chk).every(Boolean)?0:1)})();
