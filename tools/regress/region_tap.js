// 地方ページで、となりの地方を押したらその地方ページで止まるか（12-24：1回で県まで進んでいた）。自分の地方の県を押したら県へ。約15秒
//   node tools/regress/region_tap.js http://localhost:8765/   → FAIL があれば終了コード1
const U=process.argv[2]||'http://localhost:8765/';
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;
const one=async([w,h,from,ll,want])=>{const m=w<800,c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:m,hasTouch:m});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(()=>localStorage.setItem('fukeiin-intro-v1','1'));
 await p.goto(U+from);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(2000);await p.evaluate(ll=>fk.map.setView(ll,fk.map.getZoom(),{animate:false}),ll);await p.waitForTimeout(700);
 const q=await p.evaluate(ll=>{const m=fk.map,a=m.latLngToContainerPoint(ll),r=m.getContainer().getBoundingClientRect();return [r.left+a.x,r.top+a.y]},ll);
 if(m)await p.touchscreen.tap(...q);else await p.mouse.click(...q);await p.waitForTimeout(2500);const got=await p.evaluate(()=>location.hash);
 const ok=got===want&&!er.length;if(!ok)bad++;console.log(ok?'済':'FAIL',w,from,'→',got,ok?'':'（正：'+want+'）'+er.join());await c.close()};
await Promise.all([[360,740],[1440,900]].flatMap(([w,h])=>[[w,h,'#region-kinki',[35.12,133.72],'#region-chugoku'],[w,h,'#region-chugoku',[34.32,135.72],'#region-kinki'],[w,h,'#region-kinki',[35.12,134.72],'#pref-28']]).map(one));await b.close();console.log(bad?bad+' FAIL':'全部 PASS');process.exit(bad?1:0)})()
