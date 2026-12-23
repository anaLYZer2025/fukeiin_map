// 手機の行内展開：選ばれている局は常に1つで、一覧の展開・地図の赤い輪と局名・カードが同じ局を指すか（ZZ104）
//   node tools/xp_consistency.js http://localhost:8765/index.html   → 全部 PASS なら終了コード0
const {chromium}=require('playwright');
const U=(process.argv[2]||'http://localhost:8765/index.html').replace(/#.*/,'');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,locale:'ja-JP'});
 await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
 await c.addInitScript(()=>{for(const k of ['fukeiin-hint-v1','fukeiin-swipe-hint-v1','fukeiin-zoom-hint-v1','fukeiin-thhint-v1','fukeiin-intro-v1'])localStorage.setItem(k,'1')});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(U+'#pref-26');await p.waitForTimeout(4000);
 const W=ms=>p.waitForTimeout(ms);let fail=0;
 const st=()=>p.evaluate(()=>{const R=document.documentElement,pp=document.querySelector('.leaflet-popup'),xp=document.querySelector('#list li.xp'),xpo=[...document.querySelectorAll('#list li.xpo')];
  const nm=id=>id?offById(+id).n:null;const row=xpo[0],nav=row&&row.querySelector('.nav');
  return {mh:parseFloat(getComputedStyle(R).getPropertyValue('--xmh')),exp:xp?nm(xp.dataset.xp):null,nExp:document.querySelectorAll('#list li.xp').length,nXpo:xpo.length,
   rings:document.querySelectorAll('.xpring').length,ring:(document.querySelector('.xplb')?.textContent||'').replace(/郵便局$/,'')||null,
   pop:pp?(pp.querySelector('h3')?.textContent||'').replace(/郵便局.*$/,''):null,
   rowBg:row?getComputedStyle(row).backgroundColor:null,navBg:nav?getComputedStyle(nav).backgroundColor:null,btnBg:row?getComputedStyle(row.querySelector('button[data-id]')).backgroundColor:null}});
 const ck=async(name,f)=>{const s=await st();const r=f(s);console.log((r?'PASS ':'FAIL ')+name+' '+JSON.stringify(s));if(!r)fail++};
 // 選択の一致：展開がある時は輪も同じ局、1つだけ。行の右の「地図」も行と同じ色（透明）
 const one=s=>s.nExp<=1&&s.nXpo<=1&&s.rings<=1&&(s.exp?s.ring===s.exp&&!s.pop:true)&&(!s.rowBg||(s.navBg===s.rowBg&&s.btnBg===s.rowBg));
 const ids=await p.evaluate(()=>[...document.querySelectorAll('#side button[data-id]')].slice(2,6).map(e=>e.dataset.id));
 const [A,B,C]=await p.evaluate(ids=>ids.map(i=>offById(+i).n),ids);
 const row=async id=>{await p.evaluate(id=>document.querySelector(`#side button[data-id="${id}"]`).scrollIntoView({block:'center'}),id);await p.click(`#side button[data-id="${id}"]`)};
 const dot=id=>p.evaluate(id=>{const m=fk.mk().find(x=>x.o.id===+id);fk.map.setView(m.getLatLng(),fk.map.getZoom(),{animate:false});return new Promise(r=>setTimeout(()=>{if(fk.map.hasLayer(m))m.fire('click');r()},400))},id);
 const close=()=>p.evaluate(()=>{fk.map.closePopup()});
 await row(ids[0]);await W(1000);await ck('A を展開 → 輪も A',s=>one(s)&&s.exp===A);
 await row(ids[2]);await W(1000);await ck('C を展開 → A はたたまれ輪も C',s=>one(s)&&s.exp===C);
 await dot(ids[1]);await W(400);await dot(ids[1]);await W(1000);await ck('地図で B → 展開なし・輪なし・カード B',s=>!s.exp&&!s.rings&&s.pop===B);
 await close();await W(1200);await ck('B を閉じる → A/C へ戻らない',s=>!s.exp&&!s.pop);
 await dot(ids[1]);await W(400);await dot(ids[1]);await W(800);await row(ids[0]);await W(1200);await ck('B のカード中に A を展開 → カード閉じ A',s=>one(s)&&s.exp===A&&!s.pop);
 await p.click('#list li.xp .xpm');await W(60);await p.evaluate(id=>document.querySelector(`#side button[data-id="${id}"]`).click(),ids[2]);await W(1200);
 await ck('「地図へ」の動き中に C → 古い A のカードは出ない',s=>one(s)&&s.exp===C&&!s.pop);
 await p.click('#xph');await W(600);await p.click('#list li.xp .xpm');await W(1200);await ck('「地図へ」→ C のカード',s=>s.pop===C&&s.ring===C);
 await close();await W(1200);await ck('カードを閉じる → 地図のまま（場所が見える）',s=>s.exp===C&&!s.pop&&s.mh>300);
 await p.click('#lbk');await W(1200);await ck('「一覧に戻る」→ C の行へ戻る',s=>one(s)&&s.exp===C&&s.mh<300);
 for(const id of [ids[0],ids[1],ids[0],ids[2]])await p.evaluate(id=>document.querySelector(`#side button[data-id="${id}"]`).click(),id);await W(1500);
 await ck('A,B,A,C を連打 → 最後の C だけ',s=>one(s)&&s.exp===C);
 // 見出しをしまった後、横棒を下へドラッグ → 見出しが戻る（Alice 12-21）
 for(let i=0;i<8;i++){await p.evaluate(()=>document.getElementById('side').scrollBy(0,60));await W(80)}await W(500);
 const hd1=await p.evaluate(()=>document.documentElement.classList.contains('xphd'));
 const hb=await p.evaluate(()=>{const r=document.getElementById('xph').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
 await p.mouse.move(hb[0],hb[1]);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(hb[0],hb[1]+i*20);await W(30)}await p.mouse.up();await W(600);
 const hd2=await p.evaluate(()=>document.documentElement.classList.contains('xphd'));
 console.log((hd1&&!hd2?'PASS':'FAIL')+' 横棒を下へ → 見出しが出る '+JSON.stringify({before:hd1,after:hd2}));if(!(hd1&&!hd2))fail++;
 // ギャラリー（図案で探す、全国ページ。Alice 12-21 item 7）：選ばれている局は常に1つ。格子の枠・展開・一覧の行が同じ局、行は「地図」まで同じ色
 const gal=async(pg,phone)=>{await pg.goto(U+'#japan');await pg.waitForTimeout(3000);await pg.click('.qtabs [data-mode=motif]');await pg.fill('#q','イヌ');await pg.click('#qgo');await pg.waitForTimeout(2000);
  await pg.click('.gseg [data-gv=g]');await pg.waitForTimeout(800);
  const gs=()=>pg.evaluate(()=>{const xs=[...document.querySelectorAll('li.xp')],sel=[...document.querySelectorAll('#gview .gt.sel')],xpo=[...document.querySelectorAll('#list li.xpo')];const row=xpo[0],nav=row&&row.querySelector('.nav');
   return {nXp:xs.length,xp:xs[0]?+xs[0].dataset.xp:null,txt:xs.every(x=>x.classList.contains('xpt')&&!x.querySelector('.xi')),nSel:sel.length,sel:sel[0]?+sel[0].dataset.gid:null,nXpo:xpo.length,xpo:row?+row.querySelector('button[data-id]').dataset.id:null,
    rowBg:row?getComputedStyle(row).backgroundColor:null,navBg:nav?getComputedStyle(nav).backgroundColor:null,btnBg:row?getComputedStyle(row.querySelector('button[data-id]')).backgroundColor:null}});
  const gck=async(name,f)=>{const s=await gs();const r=f(s);console.log((r?'PASS ':'FAIL ')+name+' '+JSON.stringify(s));if(!r)fail++};
  const ids=await pg.evaluate(()=>[...document.querySelectorAll('#gview .gt')].slice(0,4).map(t=>+t.dataset.gid));
  const one=(s,id)=>s.nXp===1&&s.xp===id&&s.txt&&s.nSel===1&&s.sel===id&&(phone?s.nXpo===0:(s.nXpo===1&&s.xpo===id&&s.navBg===s.rowBg&&s.btnBg===s.rowBg));
  const T=phone?'手機':'PC';
  await pg.click(`#gview .gt[data-gid="${ids[0]}"]`);await pg.waitForTimeout(500);await gck(T+' ギャラリー：格子 A → 文字だけの展開 A が1つ',s=>one(s,ids[0]));
  await pg.click(`#gview .gt[data-gid="${ids[3]}"]`);await pg.waitForTimeout(500);await gck(T+' ギャラリー：格子 D → A はたたまれ D だけ',s=>one(s,ids[3]));
  if(!phone){await pg.click(`#list button[data-id="${ids[1]}"]`);await pg.waitForTimeout(500);await gck('PC ギャラリー：右の一覧の行 B → 格子も B、カードは出ない',s=>one(s,ids[1]));}
  await pg.click('li.xp .xpc');await pg.waitForTimeout(400);await gck(T+' ギャラリー：閉じる → 何も選ばれていない',s=>!s.nXp&&!s.nSel&&!s.nXpo)};
 {const c2=await b.newContext({viewport:{width:1440,height:900},locale:'ja-JP'});await c2.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());await c2.addInitScript(()=>{for(const k of ['fukeiin-hint-v1','fukeiin-swipe-hint-v1','fukeiin-zoom-hint-v1','fukeiin-thhint-v1','fukeiin-intro-v1'])localStorage.setItem(k,'1')});
  const p2=await c2.newPage();p2.on('pageerror',e=>errs.push(e.message));await gal(p2,false);await c2.close()}
 {const p3=await c.newPage();p3.on('pageerror',e=>errs.push(e.message));await gal(p3,true);await p3.close()}
 if(errs.length){console.log('FAIL JSエラー',errs);fail++}else console.log('PASS JSエラーなし');
 console.log(fail?`FAIL ${fail} 件`:'全部 PASS');await b.close();process.exit(fail?1:0)})();
