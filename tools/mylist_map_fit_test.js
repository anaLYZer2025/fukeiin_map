const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [w,h] of [[360,740],[1440,900]]){const c=await b.newContext({viewport:{width:w,height:h},permissions:['clipboard-read','clipboard-write']});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
await c.addInitScript(()=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:[{id:'ex-kyoto10',name:'【例】京都旅行10選',memo:'',ids:[399,11917,11966,11964,783,11980,539,11935,11936,11878],v:1},{id:'h1',name:'北海道',memo:'',ids:[177,1982],v:1}]}))}});
const p=await c.newPage();const st=async t=>console.log(w,t,await p.evaluate(()=>{const m=fk.map,c=m.getCenter();return c.lat.toFixed(2)+','+c.lng.toFixed(2)+' z'+m.getZoom().toFixed(1)+' back:'+(document.getElementById('mapback')?.textContent||'-')}));
await p.goto('http://localhost:8765/#pref-13');await p.waitForTimeout(2000);await st('tokyo');
await p.evaluate(()=>document.querySelector('.mlbtn').click());await p.waitForTimeout(1500);await st('mylist empty fav');
await p.evaluate(()=>document.querySelector('[data-tab=list]').click());await p.waitForTimeout(1500);await st('list tab (all lists)');
await p.evaluate(()=>[...document.querySelectorAll('[data-lo]')].find(b=>b.dataset.lo==='h1').click());await p.waitForTimeout(1500);await st('open 北海道 list');
// share link
await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/共有/.test(b.textContent))?.click());await p.waitForTimeout(500);const u=(await p.evaluate(()=>navigator.clipboard.readText().catch(()=>'')));
// toast リストを見る flow from Tokyo
await p.goto('http://localhost:8765/#pref-13');await p.waitForTimeout(1500);
await p.evaluate(()=>document.querySelector('#list button[data-id]').click());await p.waitForTimeout(1500);
await p.evaluate(()=>document.querySelector('.leaflet-popup .lsi, .leaflet-popup button[aria-label*="リスト"]')?.click());await p.waitForTimeout(500);
await p.evaluate(()=>[...document.querySelectorAll('.bsheet button')].find(b=>/北海道/.test(b.textContent))?.click());await p.waitForTimeout(500);
await p.evaluate(()=>document.querySelector('.toast .tlk')?.click());await p.waitForTimeout(1800);await st('リストを見る → 北海道 list(+tokyo office)');
const c2=await b.newContext({viewport:{width:w,height:h}});await c2.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const q=await c2.newPage();
const lk=(u.match(/https?:\/\/\S+/)||[])[0];if(lk){await q.goto(lk);await q.waitForTimeout(2500);console.log(w,'shared link',await q.evaluate(()=>{const m=fk.map,c=m.getCenter();return c.lat.toFixed(2)+','+c.lng.toFixed(2)+' z'+m.getZoom().toFixed(1)}))}else console.log('no share link',u.slice(0,80));
await c.close();await c2.close()}
await b.close()})();
