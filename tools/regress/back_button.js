#!/usr/bin/env node
/* スマホの地図の下の「〇〇に戻る」：カードを開いている間も見えて押せる、カードと重ならない、文字は来た画面の名前、
   1回で元の画面へ、別のカードを開いても残る（Alice 12-25・12-26、WORDING_LIST 81）。ギャラリーから来た時はボタンを出さず、下の「ギャラリー」のタブが見えて押せて元の図案へ戻る（Alice 12-27）。いちばん長いカード（1131 小樽堺町）も見る。
   使い方: node tools/regress/back_button.js [gal|srch|pref|ml|long] （SITE=http://localhost:8765/ 、SHOT=画像の置き場。1つ約30秒。失敗で終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/',SH=process.env.SHOT,only=process.argv[2];let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad=1};
const TX={gal:null,srch:'検索結果に戻る',pref:'奈良県の一覧に戻る',ml:'マイリストに戻る',long:null};
(async()=>{const b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost'}:undefined});
const run=async(k,w,h,cs)=>{const T=`${k} ${w}×${h} ${cs}：`,c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,locale:'ja-JP',colorScheme:cs,deviceScaleFactor:SH?2:1});await c.route(/script\.google|tile\.openstreetmap/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok(T+'エラーなし',false,String(e).slice(0,200)));
 try{const ready=()=>p.waitForFunction(()=>window.fk&&document.querySelectorAll('#list button[data-id]').length>5),W=t=>p.waitForTimeout(t),clk=s=>p.locator(s).first().evaluate(e=>e.click());
 await p.addInitScript(()=>{for(const k of ['intro','hint','lsbub','locbub','zoom-hint','swipe-hint','thhint'])localStorage.setItem(`fukeiin-${k}-v1`,'1');localStorage.setItem('fukeiin-gal-v1','0')});
 await p.goto(U+(k==='long'?'#pref-1':'#pref-29'));await ready();await W(700);
 if(k==='ml'){await p.evaluate(()=>localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:fk.mk().filter(m=>m.o).map(m=>m.o.id).slice(0,30),been:[]})));await p.reload();await ready();await W(600);await clk('.mlbtn');await W(1000)}
 if(k==='gal'||k==='srch'||k==='long'){await clk('[data-mode=motif]');await p.fill('#q',k==='long'?'北一硝子':'鹿');await p.press('#q','Enter');await W(1500)}
 const S=()=>p.evaluate(()=>{const q=e=>{const r=document.querySelector(e)?.getBoundingClientRect();return r&&r.height?[r.left,r.top,r.right,r.bottom].map(Math.round):null},G=!!document.querySelector('#lbk.gb'),l=q(G?'#side .gseg [data-gv=g]':'#lbk'),k=q('.leaflet-popup-content-wrapper'),n=document.querySelector('.leaflet-popup-content'),d=n?.querySelector('.ds'),x=q('#xph'),hd=document.querySelector('header').getBoundingClientRect().bottom,at=l&&document.elementFromPoint((l[0]+l[2])/2,(l[1]+l[3])/2);
  return {l,k,t:G?null:document.getElementById('lbk')?.textContent,hit:!!at?.closest(G?'.gseg [data-gv=g]':'#lbk'),cut:n?n.scrollHeight-n.clientHeight:0,ds:d?d.scrollHeight-d.clientHeight:0,hd,max:x?x[1]:innerHeight,gv:document.body.classList.contains('galv'),xp:document.querySelector('#list li.xp')?.dataset.xp,pop:fk.map._popup?.isOpen()?fk.map._popup._source?.o?.id:null,h:location.hash}});
 let id;if(k==='gal'||k==='long'){await clk('.gseg [data-gv=g]');await W(1200);const s=k==='long'?'#gview .gt[data-gid="1131"]':'#gview .gt[data-gid]';if(k==='long'&&!await p.locator(s).count()){ok(T+'1131 がギャラリーにある',false);return}id=+await p.locator(s).first().getAttribute('data-gid');await clk(s);await W(900);await clk('#gview .gxl .xpm')}
 else{id=+await p.locator('#list > li > button[data-id]').nth(1).getAttribute('data-id');await p.locator('#list > li > button[data-id]').nth(1).evaluate(e=>e.click());await W(1000);await clk('#list li.xp .xpm')}
 await W(2000);const free=s=>s.l&&s.k&&s.hit&&s.t===TX[k]&&s.l[1]>=s.k[3]&&s.l[3]<=(s.t===null?h:s.max)&&s.l[0]>=0&&s.l[2]<=w&&s.k[1]>=s.hd-1;/* 混んでいる時は位置の調整が遅れるので最長6秒待つ */let s;for(let i=0;i<20&&!free(s=await S());i++)await W(300);
 if(SH)await p.screenshot({path:`${SH}/bb_${k}_${w}_${cs}.png`});
 ok(T+'カードの下に見えて押せる',s.pop===id&&free(s),s);if(h>=640||k!=='long')ok(T+'カードが全部見える',s.cut<=1&&s.ds<=1,s);
 if(k!=='long'){await p.evaluate(id=>{const c=fk.map.getCenter(),m=fk.mk().filter(m=>m.o&&m.o.id!==id&&m._map).sort((a,b)=>a.getLatLng().distanceTo(c)-b.getLatLng().distanceTo(c))[0];m.openPopup()},id);await W(2000);const o=await S();ok(T+'別のカードでも残る',o.pop!==id&&free(o),o)}
 if(k==='srch'||k==='ml'){/* つまみを少し上げても、カードもボタンも隠れない */const g=await p.locator('#xph').boundingBox(),y=g.y+8,m=Math.round(h*.09);await p.mouse.move(w/2,y);await p.mouse.down();for(let i=1;i<=5;i++){await p.mouse.move(w/2,y-m*i/5);await W(16)}await p.mouse.up();await W(1200);const d=await S();ok(T+'つまみを上げても残る',Math.abs(d.max-(g.y-m))<=3&&free(d),{y:g.y-m,d})}
 await p.locator(TX[k]?'#lbk':'#side .gseg [data-gv=g]').tap();await W(1500);const z=await S();ok(T+'1回で元の画面',!z.pop&&!z.t&&z.h===s.h&&(!TX[k]?z.gv:+z.xp===id),z)
 }catch(e){ok(T+'最後まで動く',false,String(e).slice(0,300))}await c.close()};
const J=[];for(const k of only?[only]:Object.keys(TX))for(const a of [[390,700,'light'],[360,640,'dark'],[320,568,'light']])J.push([k,...a]);
await Promise.all([0,1,2].map(async()=>{while(J.length)await run(...J.shift())}));await b.close();process.exit(bad)})();
