#!/usr/bin/env node
/* 保存の状態を表すボタン（≡+／≡✓、お気に入り、行った）と行・格子の印が、どこで何をしても保存の中身と同じか（Alice 12-27：新しいリストに入れても ≡+ のままだった）。
   使い方：node tools/regress/btn_state.js http://localhost:8765/（外部へは出ない。OLD=古い Chromium、ONLY=名前の一部） */
const {chromium}=require('playwright'),U=process.argv[2]||'http://localhost:8765/',ONLY=process.env.ONLY||'';
const ID=399,ID2=11917;
(async()=>{const b=await chromium.launch(process.env.OLD?{executablePath:process.env.OLD,args:['--headless','--no-sandbox']}:{});let bad=0,n=0;
const ok=(t,c,x)=>{n++;if(!c)bad++;console.log((c?'PASS ':'FAIL ')+t+(c?'':' '+JSON.stringify(x)))};
/* 画面にあるボタンと印を、保存の中身と比べる */
const audit=()=>{const L=JSON.parse(localStorage.getItem('fukeiin-lists-v1')||'{"lists":[]}').lists,F=JSON.parse(localStorage.getItem('fukeiin-mylist-v1')||'{}'),has=(k,i)=>(F[k]||[]).includes(i),e=[];let c=0;
 const at=x=>x.closest('.leaflet-popup')?'カード':x.closest('#hisv')?'履歴':x.closest('#gview')?'ギャラリー':x.closest('#list')?'一覧':'?';
 document.querySelectorAll('.fv.lsi[data-lsadd]').forEach(x=>{c++;const i=+x.dataset.lsadd,w=L.filter(l=>l.ids.includes(i)),on=x.classList.contains('on'),bg=getComputedStyle(x).backgroundColor,navy=['rgb(31, 58, 95)','rgb(156, 195, 255)'].includes(bg),t=x.title||x.dataset.tt||x.getAttribute('aria-label');if(on!==!!w.length)e.push(at(x)+' ≡ '+(on?'入っている印のまま':'入っていない印のまま'));else if(on!==navy)e.push(at(x)+' ≡ 色 '+bg);if(on&&w.some(l=>!t.includes(l.name)))e.push(at(x)+' ≡ 名前 '+t)});
 document.querySelectorAll('[data-fav],[data-xfav]').forEach(x=>{c++;const k=x.dataset.fav||x.dataset.xfav,i=+(x.dataset.id||x.closest('li.xp')?.dataset.xp||x.closest('.favs').querySelector('[data-lsadd]').dataset.lsadd),v=has(k,i);if((x.getAttribute('aria-pressed')==='true')!==v||/[★✓]/.test(x.textContent)!==v)e.push(at(x)+' '+k+' '+x.textContent)});
 if(!location.hash.startsWith('#mylist'))document.querySelectorAll('#list>li>button[data-id],#gview .gt[data-gid],#hisv .hr[data-hid]').forEach(x=>{const i=+(x.dataset.id||x.dataset.gid||x.dataset.hid);for(const k of ['want','been'])if(!!x.querySelector('em.'+k)!==has(k,i))e.push(at(x)+' 印 '+k+' '+i)});
 return {c,e}};
for(const [nm,w,h,ph] of [['スマホ',360,740,1],['細いPC',360,810,0],['PC',1440,900,0]])for(const dk of nm==='PC'?[0]:[0,1]){
 const run=async(t,gal,hash,open,acts,st={})=>{t=`${nm}${dk?' 深色':''} ${t}`;if(ONLY&&!t.includes(ONLY))return;
  const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:!!ph,hasTouch:!!ph,colorScheme:dk?'dark':'light'});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(([g,s])=>{if(localStorage.getItem('fukeiin-lists-v1'))return;for(const k of ['hint','swipe-hint','zoom-hint','intro','lsbub','locbub','thhint'])localStorage.setItem('fukeiin-'+k+'-v1','1');localStorage.setItem('fukeiin-gal-v1',g);localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:s.want||[],been:s.been||[]}));localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:[{id:'a',name:'甲',memo:'',ids:s.a||[],v:1,m:5},{id:'b',name:'乙',memo:'',ids:s.b||[],v:1,m:4}]}))},[gal,st]);
  const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>ok(t+' JSエラー',false,e.message));const W=m=>p.waitForTimeout(m);
  const clk=q=>p.evaluate(q=>{const x=[...document.querySelectorAll(q)].filter(x=>x.offsetParent)[0];if(!x)throw new Error('なし '+q);x.click()},q);
  const chk=async s=>{await W(500);const r=await p.evaluate(audit);ok(`${t}｜${s}`,!r.e.length&&(r.c>0||/^×|^リストを消す/.test(s)/* 地図からその局の点が消え、カードも閉じる */),r)};
  const D={W,clk,p,chk,sheet:()=>clk('[data-lsadd]'),pick:i=>clk(`.bsheet [data-pk="${i}"]`),save:()=>clk('.bsheet [data-pk=ok]'),
   neu:async()=>{await clk('[data-lsadd]');await clk('.bsheet [data-pk=new]');await W(150);await clk('#nlok');await W(200)}};
  try{await p.goto(U+'?r='+Math.random()+hash);await p.waitForSelector('#q, [data-tab]');await W(1500);await open(D);await W(900);await chk('開いた時');for(const [s,f] of acts){await f(D);await chk(s)}}catch(e){ok(t,false,e.message.split('\n')[0])}
  await c.close()};
 const row=async({clk})=>{await clk(`#list>li>button[data-id="${ID}"]`)},tile=async({clk})=>{await clk(`#gview .gt[data-gid="${ID}"]`)},
  card=async({p})=>{await p.evaluate(i=>fk.mk().find(m=>m.o.id===i).openPopup()&&0,ID)},
  hist=async({p,clk,W})=>{await p.evaluate(i=>{histAdd(i)},ID);await clk('#hisb');await W(400);await clk(`#hisv .hr[data-hid="${ID}"]`)},
  srch=async({p,clk,W})=>{await clk('[data-mode=place]');await p.fill('#q','京都中央');await clk('#qgo');await W(1500);await p.evaluate(()=>{(document.querySelector('#gview .gt[data-gid]')||document.querySelector('#list>li>button[data-id]')).click()})};
 const A=[['新しいリストを作った直後（保存を押す前）',D=>D.neu()],['そのまま保存',D=>D.save()],['全部のリストから外す',async D=>{await D.sheet();for(const x of await D.p.$$eval('.bsheet .lpick .in',a=>a.map(x=>x.dataset.pk)))await D.pick(x);await D.save()}],['今あるリストに入れる',async D=>{await D.sheet();await D.pick(0);await D.save()}],['もう1つ足す',async D=>{await D.sheet();await D.pick(1);await D.save()}],['1つだけ外す',async D=>{await D.sheet();await D.pick(0);await D.save()}],
  ...['want','been','want','been'].map((k,i)=>[(k==='want'?'お気に入り':'行った')+(i<2?'を付ける':'を外す'),D=>D.clk(`[data-fav=${k}],[data-xfav=${k}]`)])];
 const J=[];
 J.push(()=>run('県の一覧','0','#pref-26',row,A),()=>run('県のギャラリー','1','#pref-26',tile,A),()=>run('地図のカード','0','#pref-26',card,A),()=>run('閲覧履歴','0','#pref-26',hist,A),
  ()=>run('全国の検索','0','#japan',srch,A),()=>run('全国の検索ギャラリー','1','#japan',srch,A));
 const bulk=async D=>{await D.clk('.lsall');await D.W(200);await D.clk('.bsheet [data-to="0"]');await D.clk('.bsheet [data-lsok]')};
 J.push(()=>run('一覧で一括追加','0','#pref-26',row,[['一括追加',bulk]]),()=>run('ギャラリーで一括追加','1','#pref-26',tile,[['一括追加',bulk]]),()=>run('カードで一括追加','0','#pref-26',card,[['一括追加',bulk]]));
 /* マイリスト：カード・履歴を開いたまま、一覧の側で外す・消す・読み込む */
 const S={want:[ID,ID2],been:[ID,ID2],a:[ID,ID2]};
 const own=async D=>{await D.clk('[data-tab=list]');await D.W(600);await D.clk('[data-lo="a"]');await D.W(900)};
 const okb=D=>D.clk('.bsheet [data-ok]');
 J.push(()=>run('マイリスト リスト＋カード','0','#mylist',async D=>{await own(D);await card(D)},[['もう1つのリストにも足す',async D=>{await D.sheet();await D.pick(1);await D.save()}],...A.slice(0,2),...A.slice(6),['× でリストから外す',async D=>{await D.p.evaluate(i=>{document.querySelector(`[data-lx="${i}"]`).click()},ID);await okb(D)}]],S),
  ()=>run('マイリスト リスト＋履歴','0','#mylist',async D=>{await own(D);await hist(D)},[['もう1つのリストにも足す',async D=>{await D.sheet();await D.pick(1);await D.save()}],...A.slice(0,2),...A.slice(6)],S),
  ()=>run('リストを消す','0','#mylist',async D=>{await own(D);await D.clk('#lback');await D.W(500);await hist(D)},[['リストを消す',async D=>{await D.p.evaluate(()=>document.querySelector('[data-ld]').click());await okb(D)}]],S),
  ()=>run('お気に入り＋カード','0','#mylist',async D=>{await D.clk('[data-tab=want]');await D.W(700);await card(D)},A,S),
  ()=>run('お気に入り＋履歴','0','#mylist',async D=>{await D.clk('[data-tab=want]');await D.W(700);await hist(D)},A,S),
  ()=>run('記録を読み込む','0','#pref-26',row,[['読み込み',D=>D.p.evaluate(i=>{const r=mergeFavs([i],[i],{}),l=mergeLists([{name:'丙',memo:'',ids:[i]}]);mergeTell(r.n,r.saved,l,'')},ID)]]));
 for(let i=0;i<J.length;i+=3)await Promise.all(J.slice(i,i+3).map(f=>f()))}
await b.close();console.log(bad?`FAIL ${bad}/${n}`:`ALL PASS ${n}`);process.exit(bad?1:0)})();
