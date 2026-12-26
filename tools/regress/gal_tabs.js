#!/usr/bin/env node
/* 「リスト｜ギャラリー」（PC は「地図｜ギャラリー」）のタブ（Alice 12-27）：絞り込みと同じ行の右端・両方とも文字あり・選んだ方の地の色が件数の行とギャラリーに続く・スクロールしても押せる・はみ出さない・長い絞り込みでもタブは切れない。
   使い方: node tools/regress/gal_tabs.js （SITE=http://localhost:8765/ 、約40秒。失敗で終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/';let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad=1};
(async()=>{const b=await chromium.launch(),J=[];for(const v of [[390,740],[360,740],[320,568],[1440,900]])for(const h of [['#pref-26',''],['','羊']])J.push([v,...h]);
const run=async([[w,h],hash,q])=>{const T=`${w} ${hash||'全国'} ${q||'検索なし'}：`,ph=w<=820,c=await b.newContext({viewport:{width:w,height:h},isMobile:ph,hasTouch:ph,locale:'ja-JP'});await c.route(u=>u.hostname!=='localhost'&&!process.env.SITE,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok(T+'エラーなし',false,e.message));const W=t=>p.waitForTimeout(t);
try{await p.addInitScript(()=>{for(const k of ['intro','hint','lsbub','locbub','zoom-hint','swipe-hint','thhint'])localStorage.setItem(`fukeiin-${k}-v1`,'1');localStorage.setItem('fukeiin-gal-v1','0')});await p.goto(U+hash);await p.waitForFunction(()=>window.fk&&document.querySelector('.qtabs'));await W(1000);
if(q){await p.locator('[data-mode=motif]').first().click();await p.fill('#q',q);await p.press('#q','Enter');await W(2000)}
const S=()=>p.evaluate(()=>{const R=e=>e.getBoundingClientRect(),g=document.querySelector('.gfrow>.gseg');if(!g)return {none:1};const bs=[...g.children],on=bs.find(e=>e.getAttribute('aria-pressed')==='true'),C=e=>getComputedStyle(e).backgroundColor,hr=document.querySelector('#side .hrow'),f=document.querySelector('.gfrow');
return {txt:bs.map(e=>e.querySelector('span').offsetWidth>0&&e.innerText.trim()).join('|'),cut:bs.some(e=>e.scrollWidth>e.clientWidth+1),out:R(g).right>innerWidth+.5||f.scrollWidth>f.clientWidth+1,hit:bs.every(e=>{const r=R(e),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!t&&e.contains(t)}),same:C(on)===C(hr),gal:document.body.classList.contains('galv')?C(document.getElementById('gview'))===C(on):null,gap:Math.round((R(hr).top-R(on).bottom)*10)/10,on:on.dataset.gv,page:document.documentElement.scrollWidth-innerWidth}});
const good=s=>!s.none&&s.txt===(ph?'リスト|ギャラリー':'地図|ギャラリー')&&!s.cut&&!s.out&&s.same&&Math.abs(s.gap)<=.6&&s.page<=0;
await p.evaluate(()=>document.querySelector('.gseg').scrollIntoView({block:'center'}));await W(500);let s=await S();ok(T+'リスト：文字・色・つながり',good(s)&&s.hit&&s.on==='l',s);
await p.locator('.gseg [data-gv=g]').click();await W(1200);s=await S();ok(T+'ギャラリー：地の色も同じ',good(s)&&s.gal===true&&s.on==='g',s);
await p.evaluate(()=>{innerWidth<=820?scrollTo(0,1500):document.getElementById('gview').scrollTop=1500});await W(900);s=await S();ok(T+'下へ送ってもタブが押せる',good(s)&&s.hit,s);
/* 長い絞り込み：タブは切れない、文字は「…」になる */await p.evaluate(()=>{document.querySelectorAll('.gfrow>.flb').forEach((e,i)=>e.firstElementChild.textContent=['八王子市 +12','おすすめ +4'][i]);fitTabs()});await W(200);s=await S();ok(T+'長い絞り込みでもはみ出さない',good(s)&&s.hit,s);
await p.locator('.gseg [data-gv=l]').click();await W(1200);s=await S();ok(T+'戻る：語はそのまま',good(s)&&s.on==='l'&&s.gal===null&&await p.inputValue('#q')===q,s)
}catch(e){ok(T+'最後まで動く',false,String(e).slice(0,300))}await c.close()};
await Promise.all([0,1,2].map(async()=>{while(J.length)await run(J.shift())}));await b.close();process.exit(bad)})();
