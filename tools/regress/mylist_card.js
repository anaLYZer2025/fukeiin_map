#!/usr/bin/env node
/* スマホのマイリスト＝前の画面にかぶさる角丸のカード（Alice 12-25・GPT ZZ253/260）。つまみは離した所で止まる・閉じ方・元の画面へ戻ること・✕ がいつも見えること・足あとマップ・行の展開・PC は今までどおり。
   使い方: node tools/regress/mylist_card.js （SITE=http://localhost:8765/ 、約1分。失敗で終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/';let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad=1};
(async()=>{const b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost'}:undefined});
const mk=async(w,h,was)=>{const m=w<=820,c=await b.newContext({viewport:{width:w,height:h},isMobile:m,hasTouch:m,locale:'ja-JP'});await c.route(/script\.google|tile\.openstreetmap/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>ok('エラーなし',false,String(e).slice(0,200)));
 await p.addInitScript(()=>{for(const k of ['intro','hint','lsbub','locbub','zoom-hint','swipe-hint','thhint'])localStorage.setItem(`fukeiin-${k}-v1`,'1');localStorage.setItem('fukeiin-gal-v1','0');localStorage.setItem('fukeiin-ash-v1','0')});
 await p.goto(U+'#pref-29');await p.waitForFunction(()=>window.fk&&document.querySelectorAll('#list button[data-id]').length>5);
 await p.evaluate(()=>{const i=fk.mk().filter(m=>m.o).map(m=>m.o.id);localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:i.slice(0,30),been:i.slice(10,50)}));localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:[{id:'a1',name:'奈良の旅',memo:'',ids:i.slice(0,24)}]}))});
 await p.reload();await p.waitForFunction(()=>window.fk&&document.querySelectorAll('#list button[data-id]').length>5);await p.waitForTimeout(800);return p};
const I=p=>p.evaluate(()=>{const R=document.documentElement,g=e=>{const r=document.querySelector(e)?.getBoundingClientRect();return r&&r.height?[Math.round(r.top),Math.round(r.bottom)]:null},x=document.querySelector('#side [data-mlclose]')?.getBoundingClientRect(),hit=x&&x.height?document.elementFromPoint(x.left+x.width/2,x.top+x.height/2):null;return {h:location.hash,cd:R.classList.contains('mlcd'),xpv:R.classList.contains('xpv'),side:g('#side'),bar:g('#xph'),X:!!(hit&&hit.closest('[data-mlclose]')),cr:g('#crumbs'),st:document.getElementById('side').scrollTop,q:document.getElementById('q')?.value||'',gv:document.body.classList.contains('galv'),y:Math.round(scrollY),pop:!!document.querySelector('.leaflet-popup'),H:innerHeight}});
/* 混んでいる時は描き直しが遅れるので、条件に合うまで最長6秒待つ */const till=async(p,c)=>{let i;for(let n=0;n<30;n++){i=await I(p);if(await c(i))break;await p.waitForTimeout(200)}return i};
const f=i=>(i.H-i.bar[0])/i.H;
const drag=async(p,dy)=>{const r=await p.locator('#xph').boundingBox(),x=180,y=r.y+8;await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<=5;i++){await p.mouse.move(x,y+dy*i/5);await p.waitForTimeout(16)}await p.mouse.up();await p.waitForTimeout(600)};
const open=async p=>{await p.locator('.mlbtn').first().evaluate(e=>e.click());await p.waitForFunction(()=>location.hash==='#mylist');await p.waitForTimeout(900)};
await Promise.all([
 (async()=>{const p=await mk(360,640),t='ギャラリーから：';await p.locator('[data-mode=motif]').first().evaluate(e=>e.click());await p.fill('#q','山');await p.press('#q','Enter');await p.waitForTimeout(1500);await p.locator('.gseg [data-gv=g]').first().evaluate(e=>e.click());await p.waitForTimeout(700);await p.evaluate(()=>scrollTo(0,600));await p.waitForTimeout(400);const a=await I(p);
  await open(p);const h=await I(p);ok(t+'半分の高さ・道のりなし・✕',h.cd&&f(h)>.45&&f(h)<.6&&!h.cr&&h.X&&h.side[1]===h.H,h);
  await drag(p,-260);const u=await I(p);ok(t+'いちばん上',f(u)>.7&&u.X,u);await p.evaluate(()=>{document.getElementById('side').scrollTop=500});await p.waitForTimeout(400);const s=await I(p);ok(t+'一覧を送っても ✕',s.X&&s.st>400&&s.cd,s);
  await p.mouse.move(180,500);await p.evaluate(()=>{document.getElementById('side').scrollTop=0});await p.mouse.wheel(0,-900);await p.waitForTimeout(400);ok(t+'一覧の送りでは閉じない',(await I(p)).cd);
  await drag(p,520);const l=await I(p);ok(t+'一気に下げても最も低い所で止まる',l.cd&&f(l)<.3&&f(l)>.1&&l.X,l);await drag(p,20);ok(t+'少しだけでは閉じない',(await I(p)).cd);
  await drag(p,70);const G=i=>!i.cd&&!i.xpv&&i.h===a.h&&i.q==='山'&&i.gv&&Math.abs(i.y-a.y)<4,z=await till(p,G);ok(t+'もう一度下げると閉じて元のギャラリー',G(z),[a,z]);
  await open(p);await p.locator('#side [data-mlclose]').click();const c=await till(p,G);ok(t+'✕ で元のギャラリー',G(c),[a,c]);
  await open(p);await p.goBack();const k=await till(p,G);ok(t+'ブラウザの戻る',G(k),[a,k])})(),
 (async()=>{const p=await mk(360,640),t='行とカード：';await p.locator('#list button[data-id]').nth(3).click();await p.waitForTimeout(700);const a=await I(p);await open(p);const h=await I(p);ok(t+'面を上げた県ページからも半分で開く',h.cd&&f(h)<.6&&f(h)>.45,h);
  await p.locator('#list button[data-id]').nth(1).click();await p.waitForTimeout(700);const e=await I(p);ok(t+'行を開くと上がる',f(e)>.7&&!!(await p.locator('#list li.xp').count()),e);
  await p.locator('#list li.xp .xpm').click();await p.waitForTimeout(1500);const m=await I(p);ok(t+'地図へ＝カードが出て面は低い',m.pop&&m.cd&&f(m)<.3,m);
  let b0;for(let n=0;n<30;n++){b0=await p.evaluate(()=>{const r=document.getElementById('lbk')?.getBoundingClientRect(),c=document.querySelector('.leaflet-popup-content-wrapper').getBoundingClientRect(),x=document.getElementById('xph').getBoundingClientRect();return {l:r&&[r.top,r.bottom],c:[c.top,c.bottom],x:x.top}});if(b0.c[1]<=b0.x&&b0.c[0]>=0)break;await p.waitForTimeout(200)}ok(t+'カードが面にかからない',b0.c[1]<=b0.x&&b0.c[0]>=0,b0);
  await p.goBack();const X=async i=>i.cd&&!i.pop&&f(i)>.7&&!!(await p.locator('#list li.xp').count()),r=await till(p,X);ok(t+'戻ると元の行',await X(r),r);
  await p.locator('#side [data-mlclose]').click();await p.waitForTimeout(900);const z=await I(p);ok(t+'✕ で県ページの元の行',!z.cd&&z.h==='#pref-29'&&z.xpv===a.xpv&&!!(await p.locator('#list li.xp').count()),z)})(),
 (async()=>{const p=await mk(360,640),t='足あと・リスト：';await open(p);await p.locator('[data-tab=been]').click();await p.waitForTimeout(500);await drag(p,-260);await p.locator('[data-ash="1"]').click();await p.waitForTimeout(900);const a=await I(p);ok(t+'足あとマップで一番低く',f(a)<.3&&a.cd,a);
  await p.locator('[data-ash="0"]').click();await p.waitForTimeout(700);const c=await I(p);ok(t+'リストで元の高さ',f(c)>.7,c);
  await p.locator('[data-tab=list]').click();await p.waitForTimeout(500);await p.locator('#side >> text=奈良の旅').first().click();await p.waitForTimeout(900);await p.evaluate(()=>{document.getElementById('side').scrollTop=600});await p.waitForTimeout(400);const o=await I(p);ok(t+'自分のリストも ✕ が残る',o.X&&o.cd&&o.st>300,o);
  const g=await p.evaluate(()=>{const l=document.querySelector('#list li.lsg').getBoundingClientRect(),b=document.querySelector('.lbs').getBoundingClientRect();return [b.bottom,l.top]});ok(t+'件数の行は ✕ の行のすぐ下',Math.abs(g[0]-g[1])<2,g);
  await p.locator('#lback').click();await p.waitForTimeout(500);ok(t+'‹ リスト一覧',await p.locator('#side >> text=奈良の旅').count()>0);
  await p.setViewportSize({width:1000,height:700});await p.waitForTimeout(600);ok(t+'横に広げると右の一覧へ',!(await I(p)).xpv);await p.setViewportSize({width:360,height:640});await p.waitForTimeout(600);ok(t+'戻すとカード',(await I(p)).cd)})(),
 (async()=>{const p=await mk(1440,900),t='PC：';await open(p);const a=await I(p);ok(t+'カードにしない',!a.cd&&!a.xpv&&a.X&&!!a.cr,a);await p.locator('#side [data-mlclose]').click();await p.waitForTimeout(700);ok(t+'✕',(await I(p)).h==='#pref-29')})()]);
console.log(bad?'FAIL':'ALL PASS');await b.close();process.exit(bad)})()
