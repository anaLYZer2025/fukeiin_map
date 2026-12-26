#!/usr/bin/env node
/* 近い順の「もっと遠い郵便局を表示」：押すたびに距離の順で20局増え、件数・ギャラリーも同じ数になる。大きな公園・湖の位置は手元のまま（tools/places/fix_pos.tsv）。Alice 12-27
   使い方：node tools/regress/near_more.js http://localhost:8765/ （約40秒。失敗があれば終了コード1） */
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8765/';let bad=0;
const J=[];for(const ph of [1,0])J.push([ph,'地名',29,'奈良公園',12],[ph,'現在地',27],[ph,'地名',25,'琵琶湖'],[ph,'地名',1,'支笏湖']);
(async()=>{const b=await chromium.launch(process.env.OLD?{executablePath:process.env.OLD,args:['--headless','--no-sandbox']}:{});
const one=async([ph,kind,k,q,n])=>{const out=[],ok=(t,v,x)=>{if(!v)bad++;out.push((v?'  ok ':'  FAIL ')+t+(v?'':' '+JSON.stringify(x)))};
 const c=await b.newContext({viewport:ph?{width:360,height:740}:{width:1440,height:900},isMobile:!!ph,hasTouch:!!ph,locale:'ja-JP',geolocation:{latitude:34.6905,longitude:135.5115,accuracy:20},permissions:['geolocation']});
 await c.route(u=>!u.href.startsWith(U),r=>r.abort());await c.addInitScript(()=>{for(const x of ['hint','swipe-hint','zoom-hint','thhint','intro','lsbub','locbub'])localStorage.setItem('fukeiin-'+x+'-v1','1')});
 const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>ok('エラーなし',false,e.message));
 const st=()=>p.evaluate(()=>{const d=[...document.querySelectorAll('#list .dist')].map(x=>{const v=parseFloat(x.textContent);return /km/.test(x.textContent)?v:v/1000}),h=document.getElementById('hit');return {n:d.length,asc:d.every((x,i)=>!i||x>=d[i-1]-.051),max:d[d.length-1],more:document.querySelectorAll('#list [data-nmore]').length,hit:h.textContent,hn:(h.textContent.match(/\d+(?=件)/g)||[]).reduce((a,x)=>a+ +x,0),jump:!!h.querySelector('.ojmp')&&!document.getElementById('ohdo'),dup:(a=>a.length-new Set(a).size)([...document.querySelectorAll('#list button[data-id]')].map(x=>x.dataset.id)),ov:document.documentElement.scrollWidth>innerWidth,y:[scrollY,side.scrollTop]}});
 try{await p.goto(U+'#pref-'+k);await p.waitForFunction(()=>window.fk&&document.querySelector('#list button[data-id]'));await p.waitForTimeout(1500);
  if(q){await p.locator('[data-mode=place]').first().evaluate(e=>e.click());await p.fill('#q',q);await p.press('#q','Enter')}else await p.locator('.locb a').first().evaluate(e=>e.click());
  await p.waitForSelector('#list li.phd');await p.waitForTimeout(3000);let a=await st();ok('近い順と行',a.n>0&&a.more===1&&(!n||a.n===n),a);
  for(let i=0;i<2;i++){await p.locator('#list [data-nmore]').evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(300);const y=(await st()).y;await p.locator('#list [data-nmore]').click();await p.waitForTimeout(900);const s=await st();
   ok('20局増える・近い順・重複なし',s.n===a.n+20&&s.asc&&!s.dup,{a,s});ok('飛び先のない「ほか」なし・横はみ出しなし',!s.jump&&!s.ov,s);ok('位置が動かない',Math.abs(s.y[0]-y[0])<3&&Math.abs(s.y[1]-y[1])<3,[y,s.y]);a=s}
  if(!q)ok('件数',a.hn===a.n,a);
  await p.locator('.gseg [data-gv=g]').evaluate(e=>e.click());await p.waitForTimeout(1200);const g=()=>p.evaluate(()=>[document.querySelectorAll('#gview .gt:not([data-ho])').length,document.querySelectorAll('#gview [data-nmore]').length]);let m=await g();ok('ギャラリーも同じ',m[0]===a.n&&m[1]===1,[m,a.n]);
  await p.locator('#gview [data-nmore]').click();await p.waitForTimeout(1200);m=await g();ok('ギャラリーでも20局',m[0]===a.n+20,m);
 }catch(e){ok('動く',false,e.message.split('\n')[0])}await c.close();console.log('## '+(ph?'スマホ ':'PC ')+kind+' '+(q||'')+'\n'+out.join('\n'))};
await Promise.all([0,1,2].map(async()=>{while(J.length)await one(J.shift())}));await b.close();console.log(bad?'FAIL '+bad:'ALL PASS');process.exit(bad?1:0)})()
