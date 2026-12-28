// 「画像で保存」でタイトル・メモを書いている間、入力欄が上下に動かないか（Alice 12-28）。約15秒
//   node tools/regress/album_type.js http://localhost:8765/   → FAIL があれば終了コード1
// スマホ：キーボードの高さが変わっても（変換候補の出入り・画面ごと縮むアプリ内ブラウザ）入力欄と図は同じ位置・同じ大きさ。書き終えたら元の位置へ
// OUT=フォルダ を付けると、書いている時の画面も保存する
const U=(process.argv[2]||'http://localhost:8765/').replace(/\/?$/,'/'),OUT=process.env.OUT,{chromium}=require('playwright');
const ids=[399,11917,11966,11964,783,11980,539,11935,11936,11878];
(async()=>{const b=await chromium.launch();let bad=0;
 const one=async([w,h,m,dark])=>{const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:!!m,hasTouch:!!m,colorScheme:dark?'dark':'light',deviceScaleFactor:OUT?2:1}),p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));
  if(!OUT)await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(()=>localStorage.setItem('fukeiin-intro-v1','1'));
  await p.goto(U+'#mylist');await p.waitForFunction(()=>window.fk&&typeof openAlbum==='function');await p.waitForTimeout(1500);
  await p.evaluate(ids=>openAlbum({id:'k',name:'京都旅行',memo:'',ids}),ids);await p.waitForTimeout(OUT?9000:700);const cdp=await c.newCDPSession(p);
  const box=()=>p.evaluate(()=>['.alq','.alp'].flatMap(s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.top,r.left,r.width].map(Math.round)})),pic=()=>p.evaluate(()=>{const r=document.querySelector('.alp').getBoundingClientRect();return[r.top,r.left,r.width].map(Math.round).join()});
  const home=await pic(),say=(n,ok,x)=>{if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+`${w}x${h} ${n} ${ok?'':x}`)};
  for(const[f,n]of[['.tt','タイトル'],['.mm','メモ']]){await(m?p.tap(f):p.click(f));await p.waitForTimeout(250);const y0=await box(),r=[];
   const st=async()=>r.push(await box());
   if(m&&!OUT)await p.setViewportSize({width:w,height:h-290}),await p.waitForTimeout(150),await st();
   for(let i=0;i<6;i++){for(const t of['k','き','きょ','きょう']){await cdp.send('Input.imeSetComposition',{text:t,selectionStart:t.length,selectionEnd:t.length});await st()}
    if(m&&!OUT){await p.setViewportSize({width:w,height:h-(i%2?290:335)});await p.waitForTimeout(80);await st()}await cdp.send('Input.insertText',{text:'京都'});await st()}
   const mv=Math.max(...r.flatMap(a=>a.map((v,i)=>Math.abs(v-y0[i]))));say(n+' 入力中',mv<=1,`ずれ${mv}px`);
   if(OUT)await p.screenshot({path:`${OUT}/${w}_${dark?'dark':'light'}_${f.slice(1)}.png`});
   await p.keyboard.press('Enter');if(m)await p.setViewportSize({width:w,height:h});await p.waitForTimeout(700);const e=await pic();say(n+' 書き終えたら元の位置',e===home,`${home} → ${e}`)}
  /* 外を押して書き終え、すぐタイトルを押す（戻る前でも後でも開き、固定したまま） */if(m){await p.tap('.mm');await p.waitForTimeout(200);await p.tap('.alh b');await p.tap('.tt');await p.waitForTimeout(700);say('メモからタイトルへ',await p.evaluate(()=>!document.querySelector('.alq').hidden&&document.activeElement.getAttribute('aria-label')==='画像のタイトル'&&document.querySelector('.alb').getBoundingClientRect().top<9),'開かない・固定されない')}
  say('エラーなし',!er.length,er.join('|'));await c.close()};
 await Promise.all([[[360,740,1],[320,560,1]],[[390,664,1,1],[1440,900,0]]].map(async l=>{for(const x of l)await one(x)}));await b.close();process.exit(bad?1:0)})()
