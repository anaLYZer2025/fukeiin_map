#!/usr/bin/env node
/* バックアップのファイルを読み込んだ結果は通知で出る（Alice 12-27）。成功・もう一度・一部だけ新しい・壊れたファイル・別の JSON・保存できない時。
   入口は「保存とバックアップ」の欄と「バックアップ」の小画面の両方。
   node tools/regress/import_toast.js http://localhost:8765/ （OLD=古い Chromium のパス、SHOT=画像を置くフォルダ は任意） */
const{chromium}=require('playwright'),url=(process.argv[2]||'http://localhost:8765/').replace(/\/?$/,'/');let ng=0;const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':x);if(!c)ng++};
const f=(n,s)=>({name:n,mimeType:'application/json',buffer:Buffer.from(typeof s==='string'?s:JSON.stringify(s))});
async function one(tag,phone,dark,exe,w){const b=await chromium.launch(exe?{executablePath:exe,args:['--headless','--no-sandbox']}:process.env.SHOT?{args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}:{}),er=[];
 const p=await(await b.newContext({viewport:phone?{width:w||360,height:740}:{width:1440,height:900},deviceScaleFactor:process.env.SHOT?2:1,...(phone?{isMobile:true,hasTouch:true}:{}),colorScheme:dark?'dark':'light',locale:'ja-JP'})).newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>er.push(e.message));
 await p.addInitScript(()=>{if(location.protocol!=='about:')localStorage.setItem('fukeiin-intro-v1','1')});
 const see=async(n,file,text,key,stay)=>{await p.evaluate(()=>document.querySelector('.toast')?.remove());await p.setInputFiles('#bkfile',file);await p.waitForSelector('.toast',{timeout:5000}).catch(()=>{});await p.waitForTimeout(400);
  const s=await p.evaluate(()=>{const t=document.querySelector('.toast');if(!t)return null;const r=t.getBoundingClientRect(),v=t.style.visibility;t.style.visibility='hidden';const x=[...document.querySelectorAll('[aria-label="閉じる"],[aria-label="マイリストを閉じる"]')].filter(b=>{const q=b.getBoundingClientRect(),e=q.width&&!t.contains(b)&&document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return e&&b.contains(e)}).some(b=>{const q=b.getBoundingClientRect();return q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top});t.style.visibility=v;
   return{t:t.innerText.replace(/\n/g,''),y:Math.round(r.top),h:Math.max(0,Math.round(document.querySelector('header').getBoundingClientRect().bottom)),x,in:r.left>=8&&r.right<=innerWidth,stk:t.classList.contains('stk'),line:[...document.querySelectorAll('.bkmsg')].map(e=>e.textContent).join('')}});
  ok(`${tag} ${n}`,s&&s.t.includes(text)&&s.y===s.h+(p.viewportSize().width>820?70:8)&&!s.x&&s.in&&s.stk===!!stay&&!s.line,JSON.stringify(s));if(process.env.SHOT&&key)await p.screenshot({path:`${process.env.SHOT}/${tag}_${key}.png`})};
 try{await p.goto(url+'#mylist',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.fk&&document.getElementById('bkd'));await p.waitForTimeout(2500);
  const ids=await p.evaluate(()=>Object.values(fk.data().DATA).flat().map(o=>o.id).filter(Number.isFinite).slice(0,183));ok(tag+' 局のデータ',ids.length===183,ids.length);
  const L=(a,z)=>Array.from({length:z-a},(_,i)=>({id:'t'+(a+i),name:'旅'+(a+i+1),memo:'',ids:ids.slice(i,i+3),v:1})),bk={app:'fukeiin-map',want:ids.slice(0,150),been:ids.slice(150),lists:L(0,23)};
  await p.evaluate(()=>{HTMLInputElement.prototype.click=function(){};const d=document.getElementById('bkd');d.open=true;d.querySelector('[data-bk=imp]').click();d.querySelector('[data-bk=imp]').scrollIntoView({block:'center'})});
  await see('壊れたファイル',f('a.json','こわれた'),'ファイルを読み込めませんでした。','4bad');
  await see('別の JSON',f('a.json',{a:1}),'ファイルを読み込めませんでした。');await see('null の JSON',f('a.json','null'),'ファイルを読み込めませんでした。');
  await see('読み込んだ',f('a.json',bk),'マイリストに183件・リスト23件を追加しました。','1ok');
  ok(tag+' 中身',await p.evaluate(()=>{const m=JSON.parse(localStorage.getItem('fukeiin-mylist-v1'));return m.want.length===150&&m.been.length===33&&JSON.parse(localStorage.getItem('fukeiin-lists-v1')).lists.filter(l=>/^旅/.test(l.name)).length===23}));
  await see('もう一度同じファイル',f('a.json',bk),'追加する記録はありませんでした。','2same');
  await see('リストだけ新しい',f('a.json',{...bk,lists:L(0,25)}),'リスト2件を追加しました。（リスト23件は保存済み）','3part');
  await p.evaluate(()=>openBackup());await p.waitForTimeout(300);await see('小画面から',f('a.json',bk),'追加する記録はありませんでした。','5sheet');
  await p.evaluate(()=>{Storage.prototype.setItem=function(){throw new Error('full')}});await see('保存できない',f('a.json',{...bk,lists:L(30,31)}),'普段お使いのブラウザでファイルを読み込んでください。','6nosave',true);
 }catch(e){ok(tag+' 操作',false,e.message.split('\n')[0])}
 ok(tag+' エラーなし',!er.length,[...new Set(er)].slice(0,3).join(' | '));await b.close()}
(async()=>{const J=[['スマホ',1,0],['スマホ深色',1,1],['パソコン',0,0],['パソコン深色',0,1],['スマホ320',1,0,null,320]];if(process.env.OLD)J.push(['古い',0,0,process.env.OLD],['古いスマホ',1,0,process.env.OLD]);
 for(let i=0;i<J.length;i+=3)await Promise.all(J.slice(i,i+3).map(a=>one(...a)));console.log(ng?`NG ${ng}`:'OK');process.exit(ng?1:0)})();
