#!/usr/bin/env node
/* 地点を決めてから「図案で探す」へ（Alice・GPT ZZ294 M03）：地点・印・距離の基準が残り、図案の結果が地点から近い順に並ぶ。
   使い方：node tools/regress/place_motif.js http://localhost:8765/ （約60秒。失敗があれば終了コード1） */
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8765/';let bad=0;
const near=[139.6708,35.6435];
(async()=>{const b=await chromium.launch(process.env.OLD?{executablePath:process.env.OLD,args:['--headless','--no-sandbox']}:{});
const S=p=>p.evaluate(()=>{const t=x=>x?x.innerText.replace(/\s/g,''):null,L=document.getElementById('list'),ds=[...L.querySelectorAll('.dist')].map(x=>{const v=parseFloat(x.textContent);return /km/.test(x.textContent)?v:v/1000}),ids=[...L.querySelectorAll('li>button[data-id]')].map(x=>x.dataset.id);
 return {q:document.getElementById('q').value,near:/近い順/.test(document.getElementById('hit').textContent),mode:document.querySelector('.qtabs [aria-selected=true]').dataset.mode,head:t(L.querySelector('li.phd')),tag:[...document.querySelectorAll('.gfrow .ctg')].map(t),hit:t(document.getElementById('hit')),n:ids.length,nd:ds.length,ids:ids.slice(0,8),d0:ds[0],asc:ds.every((x,i)=>!i||x>=ds[i-1]-.051),dup:new Set(ids).size!==ids.length,more:t(L.querySelector('[data-nmore]')),ho:!!document.getElementById('ohdo'),note:t(L.querySelector('li.note')),prev:t(L.querySelector('.mprev')),pin:document.querySelectorAll('.leaflet-marker-pane svg path[fill="#d23b24"]').length,add:document.querySelector('.lsall')?.getAttribute('aria-label'),stop:!document.getElementById('qstop').hidden,ov:document.documentElement.scrollWidth>innerWidth+1,hash:location.hash}});
const pg=async(ph,name,f)=>{const out=[],ok=(t,v,x)=>{if(!v)bad++;out.push((v?'  ok ':'  FAIL ')+t+(v?'':' '+JSON.stringify(x)))};
 const c=await b.newContext({viewport:ph?{width:360,height:740}:{width:1440,height:900},isMobile:ph,hasTouch:ph,locale:'ja-JP',geolocation:{latitude:near[1],longitude:near[0],accuracy:20},permissions:['geolocation']});
 await c.route(u=>!u.href.startsWith(U),r=>r.abort());await c.addInitScript(()=>{for(const x of ['hint','swipe-hint','zoom-hint','thhint','intro','lsbub','locbub'])localStorage.setItem('fukeiin-'+x+'-v1','1')});
 const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok('エラーなし',false,e.message));
 const w=ms=>p.waitForTimeout(ms),tab=async m=>{await p.locator(`.qtabs [data-mode=${m}]`).first().evaluate(e=>e.click());await w(500)},find=async t=>{await p.fill('#q',t);await p.press('#q','Enter');await w(1600)},s=()=>S(p),clk=async q=>{await p.locator(q).first().evaluate(e=>e.click());await w(900)};
 try{await p.goto(U+'#pref-13');await p.waitForFunction(()=>window.fk&&document.querySelector('#list button[data-id]'));await w(1500);await f({p,ok,s,tab,find,clk,w})}catch(e){ok('動く',false,e.message.split('\n')[0])}
 await c.close();console.log('## '+(ph?'スマホ ':'PC ')+name+'\n'+out.join('\n'))};
const sta=async({tab,find})=>{await tab('place');await find('三軒茶屋駅')};
const J=[];for(const ph of [true,false]){
J.push([ph,'地点 → 招き猫 → 戻す',async h=>{const {p,ok,s,tab,find,clk}=h;await sta(h);const a=await s();ok('地点の近い順',/^三軒茶屋駅/.test(a.head)&&a.pin===1&&a.n>5,a);
 await tab('motif');let x=await s();ok('図案へ：箱は空・地点と印が残る',x.q===''&&x.tag[0]==='三軒茶屋駅'&&!x.head&&x.near&&x.pin===1&&x.n===a.n,x);
 await p.fill('#q','招き猫');await p.waitForTimeout(500);x=await s();ok('入力中も地点の札が残る',x.tag[0]==='三軒茶屋駅'&&/招き猫/.test(x.prev)&&x.pin===1,x);const tot=+(x.prev.match(/（(\d+)件/)||[])[1];
 await p.press('#q','Enter');await p.waitForTimeout(1800);x=await s();ok('世田谷 → 豪徳寺駅前の順・距離つき',x.ids[0]==='5020'&&x.ids[1]==='5289'&&x.n===2&&x.nd===x.n&&x.asc&&!x.ho&&x.q==='招き猫'&&x.pin===1&&!x.ov,x);
 ok('件数・一括追加＝出ている局',x.hit==='近い順'+x.n+'件'&&x.add===x.n+'件をリストに追加',x);
 const inv=await p.evaluate(()=>{const r=document.getElementById('map').getBoundingClientRect(),m=[...document.querySelectorAll('.leaflet-marker-pane svg path[fill="#d23b24"]')][0].getBoundingClientRect();return m.left>r.left&&m.right<r.right&&m.top>r.top-5&&m.bottom<r.bottom+5});ok('印が地図の中',inv);
 let n=x.n,g=0;while((x=await s()).more&&g++<30){const k=Math.min(20,tot-x.n);if(x.more!==`さらに${k}件を表示`){ok('ボタンの数',false,[x.more,k]);break}await clk('#list [data-nmore]');const y=await s();if(y.n!==x.n+k||y.dup||!y.asc||y.q!=='招き猫'||y.pin!==1){ok('足した後',false,y);break}}x=await s();ok('最後まで：全部で'+tot+'件・重複なし',x.n===tot&&!x.dup&&!x.more,x);
 await tab('place');x=await s();ok('地名へ戻すと元の一覧',x.q==='三軒茶屋駅'&&x.n===a.n&&x.head===a.head&&x.pin===1,x)}]);
J.push([ph,'✕ の役割',async h=>{const {p,ok,s,tab,find,clk,w}=h;await sta(h);await tab('motif');await find('招き猫');await clk('#qclr');let x=await s();ok('箱の ✕：語だけ',x.q===''&&x.tag[0]==='三軒茶屋駅'&&x.pin===1&&x.n>5,x);
 await find('招き猫');await clk('.ctg [data-tg=pl]');await w(500);x=await s();ok('札の ×：地点だけ、図案の結果は残る',!x.tag.length&&x.pin===0&&x.q==='招き猫'&&x.nd===0&&x.n===2&&/東京都/.test(x.hit),x);
 await tab('place');await find('三軒茶屋駅');await tab('motif');await find('招き猫');await clk('#qstop');x=await s();ok('条件をクリア：全部',!x.tag.length&&x.pin===0&&x.q===''&&/東京都/.test(x.hit),x);
 await find('招き猫');x=await s();ok('地点なしの図案検索は今までどおり',!x.tag.length&&x.nd===0&&x.n===2,x)}]);
J.push([ph,'0件・遠くだけ・多い',async h=>{const {p,ok,s,tab,find,clk}=h;await sta(h);await tab('motif');await find('ぬぬぬぬ');let x=await s();ok('どこにもない',x.n===0&&!x.more&&/ありません/.test(x.note)&&x.pin===1&&x.tag[0]==='三軒茶屋駅',x);
 await find('桜');x=await s();ok('多い：3km以内だけ＋さらに20件',x.n>0&&x.more==='さらに20件を表示'&&x.asc,x);const n=x.n;await clk('#list [data-nmore]');x=await s();ok('20件ふえる',x.n===n+20&&x.asc&&!x.dup,x);
 await find('桜島');x=await s();ok('近くは0件でも「さらに」が出る',x.n===0&&/^さらに\d+件を表示$/.test(x.more)&&x.hit==='近い順0件',x);await clk('#list [data-nmore]');x=await s();ok('押すと遠い局',x.n>0&&x.asc&&x.d0>50&&x.pin===1,x)}]);
J.push([ph,'ギャラリー・絞り込み',async h=>{const {p,ok,s,tab,find,clk,w}=h;await sta(h);await tab('motif');await find('桜');const a=await s();await clk('.gseg [data-gv=g]');await w(700);const g=()=>p.evaluate(()=>({n:document.querySelectorAll('#gview .gt').length,m:document.querySelectorAll('#gview [data-nmore]').length,h:[...document.querySelectorAll('#gview .mkh')].map(x=>x.innerText)}));let m=await g();ok('同じ局数',m.n===a.n&&m.m===1,[m,a.n]);await p.locator('#gview [data-nmore]').evaluate(e=>e.click());await w(1000);m=await g();ok('ギャラリーでも20局',m.n===a.n+20,m);
 await find('桜島');m=await g();ok('ギャラリー：近く0件',m.m===1||(await s()).more,m)}]);
J.push([ph,'条件の札',async h=>{const {p,ok,s,tab,find,clk,w}=h;await sta(h);await tab('motif');await find('桜');const flt=async ks=>{await clk('[data-fl=c]');for(const k of ks)await clk(`.flsh [data-k=${k}]`);await clk('.flsh [data-ok]')};await flt(['hen','cen']);let x=await s();ok('1つずつ札',x.tag.join()==='三軒茶屋駅,本局,変形印'&&!x.ov,x);await clk('[data-tg="f:cen"]');x=await s();ok('本局だけ外れる',x.tag.join()==='三軒茶屋駅,変形印'&&x.q==='桜'&&x.near,x);await clk('[data-tg=pl]');x=await s();ok('地点だけ外れる',x.tag.join()==='変形印'&&x.q==='桜'&&x.nd===0,x);await clk('#qclr');x=await s();ok('語だけ外れる',x.tag.join()==='変形印'&&x.q==='',x)}]);
J.push([ph,'現在地',async h=>{const {p,ok,s,tab,find,clk,w}=h;await tab('place');await clk('.locb a');await w(1500);let x=await s();ok('現在地から',/^現在地/.test(x.head)&&x.n>5,x);const n=x.n;await tab('motif');await find('招き猫');x=await s();ok('現在地から招き猫',x.tag[0]==='現在地'&&x.ids[0]==='5020'&&x.asc&&x.nd===x.n,x);await clk('.ctg [data-tg=pl]');x=await s();ok('現在地をやめても図案は残る',!x.tag.length&&x.q==='招き猫'&&x.nd===0&&x.n===2,x);
 ok('青いボタンも戻る',!await p.evaluate(()=>document.querySelector('.locb a').classList.contains('on')))}]);
J.push([ph,'戻る・県の切り替え',async h=>{const {p,ok,s,tab,find,clk,w}=h;await sta(h);await tab('motif');await find('招き猫');const a=await s();
 await p.evaluate(()=>{location.hash='pref-14'});await w(2500);let x=await s();ok('別の県へ：語は残り、地点は終わる',x.q==='招き猫'&&!x.tag.length&&x.pin===0,x);
 await p.goBack();await w(2500);x=await s();ok('戻ると元の近い順',x.tag[0]==='三軒茶屋駅'&&x.n===a.n&&x.q==='招き猫'&&x.mode==='motif'&&x.pin===1,x);
 await p.goBack();await w(1500);x=await s();ok('もう一度戻ると検索をやめる',!x.tag.length&&x.q===''&&x.hash==='#pref-13',x)}])}
await Promise.all([0,1,2].map(async()=>{while(J.length)await pg(...J.shift())}));await b.close();console.log(bad?'FAIL '+bad:'ALL PASS');process.exit(bad?1:0)})()
