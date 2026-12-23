// 自分のリストの表紙・空のリスト・県の帯の「n件」・地図の上の「足あとマップを作成」（スマホ360/320 と PC1440、約30秒）
//   node tools/regress/own_list.js http://localhost:8765/   → FAIL があれば終了コード1
const {chromium}=require('playwright'),U=process.argv[2]||'http://localhost:8765/';
const IDS=[399,11917,12424,320,783,11980];
(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad++};
await Promise.all([[360,740],[320,568],[1440,900]].map(async([w,h])=>{const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:w<800,hasTouch:w<800}),p=await c.newPage();
 p.on('pageerror',e=>ok(w+' error '+e.message,false));await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 await p.addInitScript(IDS=>{for(const k of ['intro','hint','lsbub','locbub','zoom-hint'])localStorage.setItem(`fukeiin-${k}-v1`,'1');localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:IDS,been:IDS.slice(0,4)}));localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:[{id:'a',name:'京都さんぽ',memo:'メモ',ids:IDS,v:1},{id:'z',name:'空のリスト',memo:'',ids:[],v:1}]}))},IDS);
 await p.goto(U+'#mylist');const tab=async t=>{await p.waitForSelector(`[data-tab=${t}]`);await p.evaluate(t=>document.querySelector(`[data-tab=${t}]`).click(),t);await p.waitForTimeout(1200)};
 const open=async i=>{await p.evaluate(i=>document.querySelector(`[data-lo="${i}"]`).click(),i);await p.waitForTimeout(1200);return p.evaluate(()=>{const v=document.querySelector('.cvb'),r=v.getBoundingClientRect(),t=document.querySelector('.lct').getBoundingClientRect(),d=v.firstChild.getContext('2d').getImageData(3,3,1,1).data;return{w:r.width,h:r.height,gap:t.left-r.right,px:[...d],dis:document.querySelectorAll('.cvb:disabled,.ls2 button:disabled').length,over:document.documentElement.scrollWidth>innerWidth}})};
 await tab('list');let r=await open('a');ok(w+' 表紙 54x72・間20px・描けている',r.w===54&&r.h===72&&Math.abs(r.gap-20)<1&&r.px[3]===255&&!r.over,r);ok(w+' 共有ボタンは押せる',r.dis===0,r);
 await p.evaluate(()=>document.querySelector('.cvb').click());await p.waitForTimeout(500);ok(w+' 表紙を押すと「画像で保存」',await p.evaluate(()=>!!document.querySelector('.albs')));await p.evaluate(()=>document.querySelector('.albs .alx').click());
 await p.evaluate(()=>document.getElementById('lback').click());await p.waitForTimeout(600);r=await open('z');ok(w+' 空のリスト：表紙あり・共有は押せない',r.w===54&&r.px[3]===255&&r.dis===3,r);
 await p.evaluate(()=>document.getElementById('lback').click());await p.waitForTimeout(600);
 await tab('want');const gn=()=>p.evaluate(()=>[...document.querySelectorAll('.mlg .gn')].map(e=>e.textContent));let g=await gn();ok(w+' 県の帯は「n件」',g.length>0&&g.every(x=>/^\d+件$/.test(x)),g);
 await tab('been');await p.evaluate(()=>document.querySelector('[data-ash="1"]').click());await p.waitForTimeout(2500);
 r=await p.evaluate(()=>{const m=document.getElementById('map').getBoundingClientRect(),b=document.querySelector('.ashmk')?.getBoundingClientRect();return b&&{off:(b.left+b.right-m.left-m.right)/2,hit:[...document.querySelectorAll('.ashlg,.ashoki')].filter(e=>{const r=e.getBoundingClientRect();return r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top}).length}});ok(w+' 足あとマップを作成：左右の中央・重ならない',r&&Math.abs(r.off)<1&&!r.hit,r);
 if(r){await p.click('.ashmk');await p.waitForTimeout(1500);ok(w+' 押すと画像ができる',await p.evaluate(()=>[...document.querySelectorAll('img')].some(i=>/^data:|^blob:/.test(i.src)&&i.naturalWidth>500)))}
 await c.close()}));await b.close();process.exit(bad?1:0)})();
