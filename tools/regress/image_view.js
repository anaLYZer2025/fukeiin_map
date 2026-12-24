#!/usr/bin/env node
/* 図案を押すと、その場で大きく見る（#imv。Alice 12-24・GPT ZZ178）。地図のカード・展開した行から開き、新しいタブを開かず、
   閉じた後に下の画面（カード・展開・検索・一覧の位置・地図・履歴）が変わらないことを、スマホと PC で調べる。
   使い方: node tools/regress/image_view.js （http://localhost:8765/ にこのフォルダを出しておく。約1分。失敗があれば終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/';let fail=0;
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
(async()=>{const b=await chromium.launch();
const run=async(ph,from)=>{const T=(ph?'phone ':'pc ')+from,out=[],ok=(n,c,s)=>{if(!c)fail++;out.push((c?'  PASS ':'  FAIL ')+n+(c?'':'  '+JSON.stringify(s)))};
 const c=await b.newContext({viewport:ph?{width:360,height:740}:{width:1440,height:900},isMobile:ph,hasTouch:ph,locale:'ja-JP'});let bad=0;
 await c.route(u=>/preview\/img\/fuke/.test(u.pathname)||!/^(localhost|127\.0\.0\.1)$/.test(u.hostname)&&!process.env.SITE,r=>/preview\/img\/fuke/.test(r.request().url())&&!bad?r.fulfill({contentType:'image/png',body:PNG}):r.abort());
 await c.addInitScript(()=>{for(const k of ['fukeiin-hint-v1','fukeiin-swipe-hint-v1','fukeiin-zoom-hint-v1','fukeiin-thhint-v1','fukeiin-intro-v1','fukeiin-lsbub-v1'])localStorage.setItem(k,'1')});
 const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok('pageerror '+e.message,false));let tabs=0;c.on('page',()=>tabs++);const W=ms=>p.waitForTimeout(ms);
 try{await p.goto(U+'#pref-26');await p.waitForFunction(()=>window.fk);await W(2500);await p.locator('[data-mode=motif]').first().click();await p.fill('#q','桜');await W(300);await p.press('#q','Enter');await W(2500);
 await p.evaluate(()=>{if(innerWidth<=820)scrollTo(0,300);else side.scrollTop=300});await W(400);
 const id=await p.evaluate(()=>{const e=[...document.querySelectorAll('#list button[data-id]')].find(e=>{const r=e.getBoundingClientRect(),o=fk.img&&1;return r.top>280&&r.bottom<innerHeight&&o});e.click();return +e.dataset.id});await W(ph?1200:2500);
 if(from==='カード'&&ph){await p.evaluate(()=>document.querySelector('#list li.xp button.xpm').click());await W(2000)}
 const sel=from==='カード'?'.leaflet-popup a.im':'#list li.xp a.im';
 const st=()=>p.evaluate(()=>{const m=fk.map,c=m.getCenter(),pp=m._popup&&m.hasLayer(m._popup)&&m._popup._source;return JSON.stringify({pop:pp&&pp.o?pp.o.id:null,xp:document.querySelector('#list li.xp')?.dataset.xp,h:location.hash,q:document.getElementById('q').value,y:scrollY,s:document.getElementById('side').scrollTop,la:c.lat.toFixed(5),lo:c.lng.toFixed(5),z:m.getZoom().toFixed(3),rows:document.querySelectorAll('#list button[data-id]').length,fkC:!!(history.state||{}).fkC,fkS:!!(history.state||{}).fkS,fkV:!!(history.state||{}).fkV})});
 const has=()=>p.evaluate(()=>!!document.getElementById('imv')),tf=()=>p.evaluate(()=>document.querySelector('#imv .vb').style.transform);
 await p.locator(sel).first().waitFor();const a=await st();
 const open=async()=>{const l=p.locator(sel).first();ph?await l.tap():await l.click();await W(400)};
 const ways={'図案を押す':async()=>ph?p.touchscreen.tap(180,370):p.mouse.click(720,450),'背景を押す':async()=>ph?p.touchscreen.tap(60,60):p.mouse.click(100,800),'✕':async()=>p.locator('#imv .vx').click(),'戻る':async()=>p.evaluate(()=>history.back()),'Esc':async()=>p.keyboard.press('Escape')};
 for(const k in ways){await open();ok('開く（'+k+'）',await has());await ways[k]();await W(500);ok(k+'で閉じる・下はそのまま',!(await has())&&(await st())===a,{a,b:await st()});if(k==='✕')ok('フォーカスが図案へ戻る',await p.evaluate(s=>document.activeElement===document.querySelector(s),sel))}
 await open();ok('大きさ',await p.evaluate(()=>{const r=document.querySelector('#imv .vb').getBoundingClientRect();return r.width>=Math.min(330,innerWidth-30)&&r.left>=0&&r.top>=0&&r.bottom<=innerHeight}));
 if(ph){const cd=await c.newCDPSession(p),tch=(type,...pts)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i}))});
  await tch('touchStart',[150,370],[210,370]);for(let i=1;i<=6;i++)await tch('touchMove',[150-i*12,370],[210+i*12,370]);await tch('touchEnd');await W(300);const z=await tf();ok('2本指で拡大・閉じない',(await has())&&/scale\((2|3)/.test(z),z);
  await tch('touchStart',[180,370]);for(let i=1;i<=6;i++)await tch('touchMove',[180+i*10,370+i*5]);await tch('touchEnd');await W(300);const z2=await tf();ok('ずらせる・閉じない',(await has())&&z2!==z,{z,z2});
  await tch('touchStart',[180,370]);await tch('touchEnd');await W(100);if(await has())await p.touchscreen.tap(180,370);await W(500)}
 else{await p.mouse.move(720,450);await p.mouse.wheel(0,-500);await W(200);const z=await tf();ok('ホイールで拡大',/scale\([2-6]/.test(z),z);await p.mouse.down();await p.mouse.move(800,500,{steps:5});await p.mouse.up();await W(300);const z2=await tf();ok('ずらせる・閉じない',(await has())&&z2!==z,{z,z2});await p.mouse.click(720,450);await W(500)}
 ok('拡大した後も1回押せば閉じる・下はそのまま',!(await has())&&(await st())===a,{a,b:await st()});
 bad=1;await p.evaluate(s=>{const i=document.querySelector(s+' img'),h=document.querySelector(s);h.href=h.href+'?x';const n=new Image();n.alt=i.alt;i.replaceWith(n)},sel);await p.evaluate(s=>document.querySelector(s).click(),sel);await W(900);
 ok('読み込めない時は公式ページへの案内',await p.evaluate(()=>/読み込めませんでした/.test(document.querySelector('#imv .ve')?.textContent||'')&&/detail\.php/.test(document.querySelector('#imv .ve a')?.href||'')));await p.keyboard.press('Escape');await W(400);
 ok('新しいタブを開かない',tabs===0,tabs);
 if(from!=='カード'){await p.evaluate(()=>document.querySelector('#list li.xp button.xpm').click());await W(1800);ok('「地図へ」は今まで通り',await p.evaluate(i=>fk.map._popup?._source?.o?.id===i,id))}
 }catch(e){ok(e.message.split('\n').slice(0,3).join(' '),false)}await c.close();console.log('## '+T+'\n'+out.join('\n'))};
await Promise.all([run(true,'カード'),run(true,'展開した行'),run(false,'カード')]);await b.close();console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})();
