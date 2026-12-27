#!/usr/bin/env node
/* 通知の ✕（ZZ278）：✕ で閉じる・放っておいても消える・文の所は下をそのまま押せる・1回の押しで通知とカードが両方閉じない・続けて10局加えても1つだけで、前の時計が新しい通知を早く消さない。
   node tools/regress/toast_close.js http://localhost:8765/ （SHOT=画像を置くフォルダ は任意） */
const{chromium}=require('playwright'),url=(process.argv[2]||'http://localhost:8765/').replace(/\/?$/,'/');let ng=0;const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':JSON.stringify(x));if(!c)ng++};
async function one(tag,w,h,dark){const ph=w<=820,b=await chromium.launch(process.env.SHOT?{args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}:{}),er=[];
 const p=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:process.env.SHOT?2:1,...(ph?{isMobile:true,hasTouch:true}:{}),colorScheme:dark?'dark':'light',locale:'ja-JP'})).newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>er.push(e.message));
 await p.addInitScript(()=>{if(location.protocol!=='about:'){for(const k of ['hint','intro','lsbub','swipe-hint','zoom-hint','locbub'])localStorage.setItem('fukeiin-'+k+'-v1','1');if(!localStorage.getItem('fukeiin-lists-v1'))localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:[{id:'k',name:'秋田の旅',memo:'',ids:[],v:1,m:1}]}))}});
 const st=()=>p.evaluate(()=>{const a=document.querySelectorAll('.toast'),t=a[0];return{n:a.length,t:t&&t.querySelector('.tt')?.textContent,card:!!document.querySelector('.leaflet-popup-content-wrapper'),r:t&&(r=>[r.left,r.top,r.right,r.bottom].map(Math.round))(t.getBoundingClientRect())}});
 const tap=(x,y)=>ph?p.touchscreen.tap(x,y):p.mouse.click(x,y),mid=q=>p.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},q),shot=async k=>process.env.SHOT&&p.screenshot({path:`${process.env.SHOT}/x_${tag}_${k}.png`});
 try{await p.goto(url+'#pref-5',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.fk&&fk.data&&fk.data().DATA[5]&&fk.data().DATA[5].length&&typeof findDot==='function');await p.waitForTimeout(2500);
  const ids=await p.evaluate(()=>fk.data().DATA[5].filter(o=>findDot(o.id)).map(o=>o.id).slice(0,12));const id=await p.evaluate(()=>fk.data().DATA[5].find(o=>/秋田通町/.test(JSON.stringify(o))).id);
  await p.evaluate(i=>{findDot(i).openPopup()},id);await p.waitForTimeout(1800);
  /* 続けて10局：0.4秒ごと。毎回1つだけ、最後の文 */
  let one1=true;for(let k=0;k<10;k++){await p.evaluate(([i,k])=>{toast('「秋田の旅」に追加しました（'+(k+1)+'）',1500)},[ids[k],k]);await p.waitForTimeout(400);const s=await st();if(s.n!==1||!s.t.includes('（'+(k+1)+'）'))one1=s}
  ok(tag+' 続けて10回：いつも1つ・最新の文',one1===true,one1);await p.waitForTimeout(700);ok(tag+' 前の時計で早く消えない',(await st()).n===1,await st());await p.waitForTimeout(700);ok(tag+' 自動で消える',(await st()).n===0,await st());
  const real=await p.evaluate(ids=>{const out=[];for(const i of ids){addToList(lsOrder().find(l=>l.id==='k'),i);out.push(document.querySelectorAll('.toast').length)}return[out.join(),JSON.parse(localStorage.getItem('fukeiin-lists-v1')).lists.find(l=>l.id==='k').ids.length]},ids.slice(0,10)).catch(e=>e.message.split('\n')[0]);ok(tag+' 本当に10局をリストへ：通知1つ・10局入る',real[0]==='1,1,1,1,1,1,1,1,1,1'&&real[1]===10,real);if(process.env.SHOT){await p.waitForTimeout(4500);await p.evaluate(()=>toast('「秋田の旅」に追加しました',9000));await shot('1add')}
  let m=await mid('.toast .tx');await tap(...m);await p.waitForTimeout(400);let s=await st();ok(tag+' ✕ で通知だけ閉じ、カードは残る',s.n===0&&s.card,s);
  /* カードの ✕ の真上に通知の ✕ が来るように、カードを動かさず通知側の重なりを作る */
  await p.evaluate(()=>{toast('重なりの確認です',9000);const c=document.querySelector('.leaflet-popup-close-button').getBoundingClientRect(),t=document.querySelector('.toast'),x=t.querySelector('.tx').getBoundingClientRect();t.style.transform=`translate(${c.left+c.width/2-x.left-x.width/2}px,${c.top+c.height/2-x.top-x.height/2}px)`});
  m=await mid('.toast .tx');await tap(...m);await p.waitForTimeout(500);s=await st();ok(tag+' ✕ が重なっても、1回で両方は閉じない',s.n===0&&s.card,s);
  /* 文の所：下のカードの ✕ がそのまま押せる */
  await p.evaluate(()=>{toast('文の所の確認です。長めの文にしておく',9000);const c=document.querySelector('.leaflet-popup-close-button').getBoundingClientRect(),t=document.querySelector('.toast'),x=t.querySelector('.tt').getBoundingClientRect();t.style.transform=`translate(${c.left+c.width/2-x.left-x.width/2}px,${c.top+c.height/2-x.top-x.height/2}px)`});
  await p.waitForTimeout(100);await tap(...await mid('.leaflet-popup-close-button'));await p.waitForTimeout(500);s=await st();ok(tag+' 文の所は下をそのまま押せる',!s.card&&s.n===1,s);
  await p.evaluate(()=>{toastGo('「秋田の旅」に120件追加しました','list','k')});s=await st();const hit=await p.evaluate(()=>{const a=document.querySelector('.toast .tlk').getBoundingClientRect(),x=document.querySelector('.toast .tx').getBoundingClientRect();return[Math.round(a.right),Math.round(x.left),x.width,x.height]});ok(tag+' 青い文字と ✕ は重ならない・画面に入る',hit[0]<=hit[1]+6&&s.r[0]>=8&&s.r[2]<=w-8,[hit,s]);await shot('2link');
  await p.evaluate(()=>toastUndo('120件をお気に入りに追加しました',()=>{}));await shot('3undo');
 }catch(e){ok(tag+' 操作',false,e.message.split('\n')[0])}
 ok(tag+' エラーなし',!er.length,[...new Set(er)].slice(0,3));await b.close()}
(async()=>{const J=[['スマホ360',360,740,0],['スマホ360深色',360,740,1],['スマホ320',320,640,0],['1440',1440,900,0],['1440深色',1440,900,1]];
 for(let i=0;i<J.length;i+=3)await Promise.all(J.slice(i,i+3).map(a=>one(...a)));console.log(ng?`NG ${ng}`:'OK');process.exit(ng?1:0)})();
