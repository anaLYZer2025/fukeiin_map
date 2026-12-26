#!/usr/bin/env node
/* 通知の決まり（Alice 12-25・ZZ254）：場所（地図の真ん中。12-27）と色はいつも同じ／「リストを見る」は新しいリストと一括追加だけ／最初の保存の案内は8秒で消える・保存失敗は残る
   node tools/regress/toast_rule.js http://localhost:8765/ （OLD=古い Chromium のパス、SHOT=画像を置くフォルダ は任意） */
const{chromium}=require('playwright'),url=(process.argv[2]||'http://localhost:8765/').replace(/\/?$/,'/');let ng=0;const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':x);if(!c)ng++};
const ID=11917,LIST=[399,11966,11964];
async function one(tag,phone,dark,exe,w){const b=await chromium.launch(exe?{executablePath:exe,args:['--headless','--no-sandbox']}:{}),er=[];
 const p=await(await b.newContext({viewport:phone?{width:w||360,height:740}:{width:1440,height:900},deviceScaleFactor:process.env.SHOT&&phone?2:1,...(phone?{isMobile:true,hasTouch:true}:{}),colorScheme:dark?'dark':'light',locale:'ja-JP'})).newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>er.push(e.message));
 await p.addInitScript(ids=>{if(location.protocol==='about:')return;localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:[{id:'k',name:'京都旅行',memo:'',ids,v:1,m:1},{id:'j',name:'冬の旅',memo:'',ids,v:1,m:1}]}))},LIST);
 const see=async(n,text,link,key)=>{await p.waitForTimeout(300);const s=await p.evaluate(()=>{const t=document.querySelector('.toast');if(!t)return null;const r=t.getBoundingClientRect(),c=getComputedStyle(t);
   return{h:document.querySelector('header').offsetHeight,t:t.textContent,l:!!t.querySelector('.tlk'),y:Math.round(r.top),c:(()=>{const q=fk.map.getContainer().getBoundingClientRect(),W=document.documentElement.clientWidth,on=W>820&&q.width>200&&q.height>0;return Math.abs(r.left+r.right-(on?q.left+q.right:W))<3})(),...(()=>{const v=t.style.visibility;t.style.visibility='hidden';const h=[...document.querySelectorAll('[aria-label="閉じる"],[aria-label="マイリストを閉じる"],.leaflet-popup-close-button')].filter(b=>{const q=b.getBoundingClientRect(),e=q.width&&!t.contains(b)&&document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return e&&b.contains(e)}).map(b=>b.getBoundingClientRect());t.style.visibility=v;return{nx:h.length,x:h.some(q=>q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top),in:r.left>=8&&r.right<=innerWidth}})(),bg:c.backgroundColor,fg:c.color}});
  const bg=dark?'rgb(255, 255, 255)':'rgb(24, 32, 43)',fg=dark?'rgb(24, 32, 43)':'rgb(255, 255, 255)';ok(`${tag} ${n}`,s&&s.t.includes(text)&&s.l===link&&s.y===s.h+(p.viewportSize().width>820?70:8)&&(s.c||s.nx)&&s.in&&!s.x&&s.bg===bg&&s.fg===fg,JSON.stringify(s));
  if(process.env.SHOT&&key)await p.screenshot({path:`${process.env.SHOT}/${tag}_${key}.png`})};
 const cl=q=>p.evaluate(q=>{const e=[...document.querySelectorAll(q)].filter(e=>e.offsetWidth).pop();if(!e)throw new Error('ない '+q);e.click()},q),wipe=()=>p.evaluate(()=>document.querySelector('.toast')?.remove());
 try{await p.goto(url+'#pref-26',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.fk&&typeof toastGo==='function'&&findDot(11917)&&true);await p.waitForTimeout(3000);
  await p.evaluate(()=>{findDot(11917).openPopup()});await p.waitForTimeout(1500);
  /* 出ていた時間はページの中で測る（テスト側の待ち時間は重い時にずれる） */await p.evaluate(()=>{let t=null,a=0;new MutationObserver(()=>{const d=document.querySelector('.toast');if(!t&&d){t=d;a=performance.now()}else if(t&&!t.isConnected&&!window._life)window._life=performance.now()-a}).observe(document.body,{childList:true})});
  await p.evaluate(()=>[...document.querySelectorAll('.leaflet-popup button')].find(e=>/お気に入り/.test(e.textContent)).click());await see('最初のお気に入り：保存の案内','記録はこのブラウザ',true,'1first');
  await p.waitForFunction(()=>window._life,null,{timeout:15000}).catch(()=>{});const life=await p.evaluate(()=>window._life);ok(tag+' 案内は8秒で消える',life>7000&&life<9500,life);
  await p.evaluate(()=>[...document.querySelectorAll('.leaflet-popup button')].find(e=>/行った/.test(e.textContent)).click());await see('行った：リンクなし','はじめての京都府',false,'2been');await wipe();
  await p.evaluate(()=>openAddSheet(11917));await p.waitForTimeout(400);await cl('.bsheet [data-pk="0"]');await cl('.bsheet [data-pk=ok]');await see('今あるリストに1局：リスト名だけ','「京都旅行」に追加しました',false,'3old');await wipe();
  await p.evaluate(()=>openAddSheet(11917));await p.waitForTimeout(400);await cl('.bsheet [data-pk=new]');await p.waitForSelector('#nlname');await p.fill('#nlname','新しい旅');await cl('#nlok');await see('新しいリスト：リンクあり','「新しい旅」に追加しました',true,'4new');
  await p.evaluate(()=>document.querySelector('.toast .tlk').click());await p.waitForTimeout(1200);ok(tag+' リンクでそのリストが開く',await p.evaluate(()=>location.hash==='#mylist'&&/新しい旅/.test(document.getElementById('side').textContent)));
  /* 長い文・上限・下からの画面：✕ を隠さない */
  await wipe();await p.evaluate(()=>{location.hash='pref-26'});await p.waitForFunction(()=>location.hash==='#pref-26'&&!!findDot(11917));await p.waitForTimeout(2500);
  await p.evaluate(()=>{findDot(11917).openPopup()});await p.waitForTimeout(1500);await p.evaluate(()=>{const b=[...document.querySelectorAll('.mapgo')];b.forEach(e=>e.style.display='none');addToList({id:'k',name:'京都旅行',memo:'',ids:Array.from({length:1000},(_,i)=>i+900000),v:1},11917)});await see('上限：リンクあり・✕ を隠さない','は上限の1000件です',true,'5cap');await wipe();
  await p.evaluate(()=>toastSave('want'));await see('長い案内：✕ を隠さない','記録はこのブラウザ',true,'6long');await wipe();
  await p.evaluate(()=>openAlbum({id:'k',name:'京都旅行',memo:'',ids:[399,11966,11964],v:1}));await p.waitForTimeout(1200);await p.evaluate(()=>toast('地名の候補を読み込めませんでした。通信状況を確認して、もう一度お試しください。'));await see('画像の画面の上の長い文：✕ を隠さない','地名の候補',false,'7sheet');await wipe();
  await p.evaluate(()=>saveFail());await p.waitForTimeout(9000);ok(tag+' 保存失敗は残る',await p.evaluate(()=>/保存できませんでした/.test(document.querySelector('.toast')?.textContent)));
 }catch(e){ok(tag+' 操作',false,e.message.split('\n')[0])}
 ok(tag+' エラーなし',!er.length,[...new Set(er)].slice(0,3).join(' | '));await b.close()}
(async()=>{const J=[['スマホ',1,0],['スマホ深色',1,1],['パソコン',0,0],['スマホ320',1,0,null,320]];if(process.env.SHOT)J.push(['パソコン深色',0,1]);if(process.env.OLD)J.push(['古い',0,0,process.env.OLD]);
 for(let i=0;i<J.length;i+=2)await Promise.all(J.slice(i,i+2).map(a=>one(...a)));console.log(ng?`NG ${ng}`:'OK');process.exit(ng?1:0)})();
