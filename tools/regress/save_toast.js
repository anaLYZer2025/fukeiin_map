#!/usr/bin/env node
/* 画像を保存したあとの通知（リストの画像・足あとマップ）。ページから分かることだけを出し、やめた時は何も出さない。
   node tools/regress/save_toast.js http://localhost:8765/   （OLD=古い Chromium のパス、SHOT=画像を置くフォルダ は任意）
   共有メニューは本物を開けないので navigator.share を差し替えて結果だけを変える */
const{chromium,devices}=require('playwright'),url=(process.argv[2]||'http://localhost:8765/').replace(/\/?$/,'/');
let ng=0;const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':x);if(!c)ng++};
const LIST=[399,11917,11966,11964,783,11980,539,11935,11936,11878];
const IP=devices['iPhone 13'].userAgent,AN=devices['Pixel 5'].userAgent,WX=AN.replace('Chrome/','Version/4.0 Chrome/')+' MicroMessenger/8.0.50';
const DONE='画像の保存が完了しました',ING='画像をダウンロードしています…',DL='画像のダウンロードが完了しました',HOLD='画像を長押しして保存してください';
async function one(tag,{ua,phone,share,dark,exe,size},want){
 const b=await chromium.launch(exe?{executablePath:exe,args:['--headless','--no-sandbox']}:{}),er=[];
 const p=await(await b.newContext({viewport:phone?size||{width:360,height:740}:{width:1440,height:900},deviceScaleFactor:process.env.SHOT?2:1,...(phone?{isMobile:true,hasTouch:true}:{}),...(ua?{userAgent:ua}:{}),colorScheme:dark?'dark':'light',locale:'ja-JP',acceptDownloads:true})).newPage();
 p.setDefaultTimeout(30000);p.on('pageerror',e=>er.push(e.message));let dls=0;p.on('download',()=>dls++);
 await p.addInitScript(([ids,share])=>{if(location.protocol==='about:')return;localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:ids.slice(0,5),been:ids.slice(5)}));localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:[{id:'k',name:'京都旅行10選',memo:'春の旅',ids,v:1,m:1}]}));
  const set=(k,v)=>Object.defineProperty(navigator,k,{value:v,configurable:true});window._r='ok';window._n=0;
  set('canShare',share?()=>true:undefined);set('share',share?()=>{window._n++;return window._r==='ok'?Promise.resolve():window._r==='wait'?new Promise(()=>{}):Promise.reject(new DOMException('x',window._r))}:undefined)},[LIST,!!share]);
 const see=()=>p.evaluate(()=>{const t=document.querySelector('.toast');if(!t)return null;const r=t.getBoundingClientRect();t.style.pointerEvents='auto';const top=[[.1,.5],[.5,.5],[.9,.5]].every(([x,y])=>{const e=document.elementFromPoint(r.left+r.width*x,r.top+r.height*y);return e&&t.contains(e)});t.style.pointerEvents='';
  const hit=[...document.querySelectorAll('.shot .bar button,.alb2 button,.alx')].some(e=>{const q=e.getBoundingClientRect();return q.width&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top});return{y:Math.round(r.top),c:Math.abs(r.left+r.right-document.documentElement.clientWidth)<3,t:t.textContent,top,in:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,hit}});
 const run=async(where,save)=>{
  for(const[r,w,dl]of want){dls=0;await p.evaluate(r=>{document.querySelector('.toast')?.remove();window._r=r;window._n=0},r);if(w===DL)await p.evaluate(()=>{window._f=false;document.hasFocus=()=>window._f});await save();await p.waitForTimeout(500);const n=`${tag} ${where} ${share?r:'共有なし'}`;
   if(w===DL){const a=await see();ok(n+' → '+ING,a&&a.t===ING&&a.top&&a.in&&!a.hit,JSON.stringify(a));if(process.env.SHOT&&r==='ok')await p.screenshot({path:`${process.env.SHOT}/${tag}_${where}_1${dark?'_dark':''}.png`});
    await p.waitForTimeout(1500);const b=await see();ok(n+' 保存先の窓が開いている間は「完了」と出さない',b&&b.t===ING,JSON.stringify(b));await p.evaluate(()=>{window._f=true});await p.waitForTimeout(700)}
   const s=await see();
   if(w===null)ok(n+' → 何も出ない',!s&&!dls,JSON.stringify([s,dls]));
   else ok(`${n} → ${w}`,s&&s.y===152&&s.c&&s.t===w&&s.top&&s.in&&!s.hit&&dls===dl,JSON.stringify([s,dls]));
   if(process.env.SHOT&&w&&r==='ok')await p.screenshot({path:`${process.env.SHOT}/${tag}_${where}${dark?'_dark':''}.png`})}};
 const hold=async where=>{const s=await p.evaluate(()=>{const d=document.querySelector('.shot');return d&&{t:d.querySelector(':scope>p')?.textContent,b:!!d.querySelector('[data-a=save]'),i:/^data:/.test(d.querySelector('img').src),z:d.contains(document.elementFromPoint(innerWidth/2,innerHeight/2))}});ok(`${tag} ${where} → 長押しの画面`,s&&s.t===HOLD&&!s.b&&s.i&&s.z&&!await see(),JSON.stringify(s));if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/${tag}_${where}${dark?'_dark':''}.png`})};
 const tap=async q=>{const h=await p.waitForFunction(q=>[...document.querySelectorAll('button')].find(e=>e.offsetWidth&&!e.disabled&&new RegExp(q).test(e.textContent.trim())),q);await h.evaluate(e=>e.click());await p.waitForTimeout(600)};
 const go=async()=>{await p.goto('about:blank');await p.goto(url+'#mylist',{waitUntil:'commit'});await p.waitForFunction(()=>window.fk&&typeof openAlbum==='function');await p.waitForTimeout(2000)};
 try{await go();await tap('^リスト$');await tap('京都旅行');await tap('^画像で保存');const g=await p.waitForFunction(()=>{const g=document.querySelector('[data-al=go]');return g&&!g.disabled&&/^画像を保存/.test(g.textContent)&&g});await p.waitForTimeout(1200);
  if(want)await run('リスト',()=>p.evaluate(()=>document.querySelector('[data-al=go]').click()));else{await p.evaluate(()=>document.querySelector('[data-al=go]').click());await p.waitForSelector('.shot img[src^=data]');await p.waitForTimeout(300);await hold('リスト')}
  await go();await tap('^行った');await tap('^足あとマップ$');await p.waitForSelector('.ashmk');await p.evaluate(()=>document.querySelector('.ashmk').click());await p.waitForSelector('.shot img[src^=data]');await p.waitForTimeout(500);
  if(want)await run('足あとマップ',()=>p.evaluate(()=>document.querySelector('.shot [data-a=save]').click()));else await hold('足あとマップ');
 }catch(e){ok(`${tag} 操作`,false,e.message.split('\n')[0])}
 ok(`${tag} エラーなし`,!er.length,[...new Set(er)].slice(0,3).join(' | '));await b.close()}
(async()=>{const J=[
 ['iPhone',{ua:IP,phone:1,share:1},[['ok',DONE,0],['AbortError',null],['wait',null],['NotAllowedError',DL,1]]],
 ['Android',{ua:AN,phone:1,share:1},[['ok',DONE,0],['AbortError',null]]],
 ['WeChat',{ua:WX,phone:1},null],
 ['パソコン',{},[['ok',DL,1]]]];
 if(process.env.SHOT)J.push(['iPhone',{ua:IP,phone:1,share:1,dark:1},[['ok',DONE,0]]],['パソコン',{dark:1},[['ok',DL,1]]]);
 for(const[w,h]of[[375,667],[430,932]])J.push([`iPhone${w}x${h}`,{ua:IP,phone:1,share:1,size:{width:w,height:h}},[['ok',DONE,0]]]);
 if(process.env.OLD)J.push(['古い',{exe:process.env.OLD},[['ok',DL,1]]]);
 for(let i=0;i<J.length;i+=3)await Promise.all(J.slice(i,i+3).map(a=>one(...a)));
 console.log(ng?`NG ${ng}`:'OK');process.exit(ng?1:0)})();
