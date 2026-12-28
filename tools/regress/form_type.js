// スマホで字を打っている間、入力欄が上下に動かないか（Alice 12-28「手机打字的时候输入栏还是跳的」）。約30秒
//   node tools/regress/form_type.js http://localhost:8765/   → FAIL があれば終了コード1（OLD=古い Chromium のパス は任意）
// キーボードの高さが変わって画面が縮む（変換候補の列、Android・アプリ内ブラウザ）のを画面の高さで再現。ご意見・報告・検索・一括追加・リストを作る・リストの編集
const U=(process.argv[2]||'http://localhost:8765/').replace(/\/?$/,'/'),{chromium}=require('playwright');let bad=0;
const say=(n,ok,x)=>{if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+(ok?'':' '+JSON.stringify(x)))};
const btn=(p,t)=>p.evaluate(t=>{const b=[...document.querySelectorAll('button')].find(x=>new RegExp(t).test(x.textContent.trim())&&x.offsetWidth);if(!b)throw Error('ボタンなし '+t);b.click()},t);
const foot=p=>p.evaluate(()=>{const d=document.querySelector('details.fbn');d.open=true;d.scrollIntoView({block:'start'});scrollBy(0,-60)});
const rep=p=>p.evaluate(()=>{const x=document.createElement('button');x.dataset.fbo=399;document.body.append(x);x.click();x.remove()});
const J=[['ご意見 本文','#pref-26',foot,'.fbf [name=t]'],['ご意見 メール','#pref-26',foot,'.fbf [name=m]'],['ご意見 本文','',foot,'.fbf [name=t]'],['ご意見 本文','#region-kinki',foot,'.fbf [name=t]'],['ご意見 本文','#mylist',foot,'.fbf [name=t]'],
 ['報告 本文','#pref-26',rep,'.bsheet [name=t]',1],['報告 メール','#pref-26',rep,'.bsheet [name=m]',1],['一括追加','#pref-26',p=>btn(p,'一括追加'),'#lsnm',1],['リストを作る','#mylist',p=>p.evaluate(()=>{askNewList(()=>{})}),'#nlname',1],
 ['検索','#pref-26',async p=>{},'#q'],['検索','',async p=>{},'#q'],['リストの編集','#mylist',async p=>{for(const t of['^リスト$','^リスト0','^編集']){await btn(p,t);await p.waitForTimeout(600)}},'#lname']];
const run=async(b,tag,[n,hash,act,sel,win],[w,h])=>{const N=`${tag}${w}x${h} ${n} ${hash||'全国'}`,c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,locale:'ja-JP'}),p=await c.newPage(),er=[];p.setDefaultTimeout(12000);p.on('pageerror',e=>er.push(e.message));
 try{await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(()=>{localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem('fukeiin-gal-v1','0');localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:Array.from({length:9},(_,i)=>({id:'k'+i,name:'リスト'+i,memo:'',ids:[399,783],v:1,m:1}))}))});
  await p.goto(U+hash);await p.waitForFunction(()=>window.fk&&document.querySelector('details.fbn'));await p.waitForTimeout(1200);await p.addStyleTag({content:'*{overflow-anchor:none!important}'});await act(p);await p.waitForTimeout(500);
  const map0=await p.evaluate(()=>document.querySelector('#map').offsetHeight);await p.focus(sel);await p.waitForTimeout(300);
  const kb=async d=>{await p.setViewportSize({width:w,height:h-d});await p.waitForTimeout(250)},y=()=>p.evaluate(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return[Math.round(r.top),Math.round(r.height),document.activeElement===e,r.top>=0&&r.top+30<=innerHeight]},sel);
  /* キーボードが出て、欄が見える所へ寄るまでは動いてよい。その後は動かない */await kb(h>600?335:290);await p.keyboard.insertText('あ');await p.waitForTimeout(400);const y0=await y(),r=[];
  for(let i=0;i<3;i++){await kb(i%2?(h>600?335:290):(h>600?290:245));r.push(await y());await p.keyboard.insertText('い');await p.waitForTimeout(150);r.push(await y())}
  const mv=Math.max(...r.map(a=>Math.abs(a[0]-y0[0])));say(N+' 動かない・見えている',mv<=1&&r.every(a=>a[2]&&a[3]),{mv,y0,r});
  /* 入力中・窓が開いている間は、ページがどこにあっても、サイトの側から勝手に動かさない（1文字ごとの跳ね） */if(n==='報告 本文'||n==='ご意見 本文'&&hash==='#pref-26'){const b=await p.evaluate(async s=>{const e=document.querySelector(s),W=n=>new Promise(z=>setTimeout(z,n)),q=document.querySelector('.gstk .qrow').getBoundingClientRect().top+scrollY,o=[];for(let y=q-110;y<=q+30;y+=20){e.focus({preventScroll:true});scrollTo(0,y);const y1=scrollY;await W(420);if(Math.abs(scrollY-y1)>1)o.push([y1,scrollY])}return o},sel);say(N+' 勝手に動かない',!b.length,b)}
  if(win)say(N+' 窓が画面の中・上に付く',await p.evaluate(s=>{const q=document.querySelector(s).closest('.bcard').getBoundingClientRect();return q.top>=0&&q.top<=12&&q.bottom<=innerHeight+1},sel));
  await kb(0);await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(800);if(n!=='検索'){const m1=await p.evaluate(()=>[document.querySelector('#map').offsetHeight,document.querySelector('#map').style.height]);say(N+' 終わると地図の高さが戻る',m1[0]===map0&&!m1[1],[map0,m1])}
  say(N+' エラーなし',!er.length,er)}catch(e){say(N+' 操作',false,e.message.slice(0,300))}await c.close()};
(async()=>{const T=[],b=await chromium.launch();for(const j of J)T.push([b,'',j,[390,664]]);for(const j of J.filter((_,i)=>[0,5,6,7,9].includes(i)))T.push([b,'',j,[320,568]]);
 let o;if(process.env.OLD){o=await chromium.launch({executablePath:process.env.OLD,args:['--headless','--no-sandbox']});for(const i of[0,5,9])T.push([o,'古い ',J[i],[360,640]])}
 await Promise.all([1,2,3].map(async()=>{while(T.length)await run(...T.shift())}));await b.close();o&&await o.close();console.log(bad?'NG '+bad:'全部 PASS');process.exit(bad?1:0)})()
