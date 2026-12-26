#!/usr/bin/env node
/* 通知の場所は、カードがどこに開いていても同じ（Alice 12-27）：パソコンは地図の真ん中・上から142px、スマホは画面の真ん中・上から104px。
   node tools/regress/toast_card.js http://localhost:8765/ （OLD=古い Chromium のパス、SHOT=画像を置くフォルダ は任意） */
const{chromium}=require('playwright'),url=(process.argv[2]||'http://localhost:8765/').replace(/\/?$/,'/');let ng=0;const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':x);if(!c)ng++};
async function one(tag,w,h,dark,exe){const b=await chromium.launch(exe?{executablePath:exe,args:['--headless','--no-sandbox']}:process.env.SHOT?{args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}:{}),er=[];
 const p=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:process.env.SHOT?2:1,colorScheme:dark?'dark':'light',locale:'ja-JP'})).newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>er.push(e.message));
 await p.addInitScript(()=>{if(location.protocol!=='about:')localStorage.setItem('fukeiin-intro-v1','1')});
 const see=async(n,key)=>{await p.waitForTimeout(250);const s=await p.evaluate(()=>{const t=document.querySelector('.toast'),c=document.querySelector('.leaflet-popup-content-wrapper');if(!t||!c)return null;const r=t.getBoundingClientRect(),k=c.getBoundingClientRect(),q=fk.map.getContainer().getBoundingClientRect(),f=e=>[e.left,e.top,e.right,e.bottom].map(Math.round);
   const pc=innerWidth>820,cx=pc?(q.left+q.right)/2:innerWidth/2;return{ok:Math.abs((r.left+r.right)/2-cx)<2&&Math.abs(r.top-(pc?142:104))<1,in:r.left>=q.left&&r.right<=q.right&&r.bottom<=q.bottom,r:f(r),k:f(k)}});ok(`${tag} ${n}`,s&&s.ok&&s.in,JSON.stringify(s));if(process.env.V)console.log(tag,n,JSON.stringify(s));if(process.env.SHOT&&key)await p.screenshot({path:`${process.env.SHOT}/${tag}_${key}.png`})};
 try{await p.goto(url+'#pref-5',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.fk&&fk.data&&fk.data().DATA[5]&&fk.data().DATA[5].length&&typeof findDot==='function');await p.waitForTimeout(3000);
  const id=await p.evaluate(()=>fk.data().DATA[5].find(o=>/秋田通町/.test(o.n||o.name||JSON.stringify(o))).id);
  const all=await p.evaluate(()=>{const a=fk.data().DATA[5],lo=a.map(o=>o.lng??o.lon);const s=a.slice().sort((x,y)=>(x.lng??x.lon)-(y.lng??y.lon)).filter(o=>findDot(o.id));return[s[0].id,s[s.length-1].id,s[s.length>>1].id]});
  await p.evaluate(i=>{findDot(i).openPopup()},id);await p.waitForTimeout(1800);
  await p.evaluate(()=>[...document.querySelectorAll('.leaflet-popup button')].find(e=>/お気に入り/.test(e.textContent)).click());await see('最初のお気に入り','1fav');
  for(const[i,o]of all.entries()){await p.evaluate(()=>toast('「秋田の旅」に追加しました。',9000));await p.evaluate(i=>{findDot(i).openPopup()},o);await p.waitForTimeout(1500);await see(`通知のあとで別のカード${i+1}`,i===1?'2next':'');
   await p.evaluate(()=>toast('追加しました。'));await see(`短い通知${i+1}`)}
 /* ページを替えても・下へ動かしても同じ高さ */
  const y=[];for(const h of['japan','region-tohoku','mylist','pref-5']){await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(1500);for(const d of[0,1]){if(d){await p.mouse.move(100,h==='mylist'?700:300);await p.evaluate(()=>{scrollTo(0,300);const s=document.getElementById('side');s.scrollTop=300});await p.waitForTimeout(500)}await p.evaluate(()=>toast('追加しました。'));y.push(await p.evaluate(()=>Math.round(document.querySelector('.toast').getBoundingClientRect().top)))}}
  ok(tag+' どのページでも同じ高さ',y.every(v=>v===(w>820?142:104)),y.join());
 }catch(e){ok(tag+' 操作',false,e.message.split('\n')[0])}
 ok(tag+' エラーなし',!er.length,[...new Set(er)].slice(0,3).join(' | '));await b.close()}
(async()=>{const J=[['1440',1440,900,0],['1440深色',1440,900,1],['1280x720',1280,720,0],['1000x700',1000,700,0],['1920',1920,1080,0],['スマホ360',360,740,0],['スマホ360深色',360,740,1],['スマホ320',320,640,0]];if(process.env.OLD)J.push(['古い',1440,900,0,process.env.OLD]);
 for(let i=0;i<J.length;i+=3)await Promise.all(J.slice(i,i+3).map(a=>one(...a)));console.log(ng?`NG ${ng}`:'OK');process.exit(ng?1:0)})();
