// バックアップのファイルを読み込んだ後・「元に戻す」の後も、見ている画面がそのまま（全国・地方で「0件」と出ない。Alice 12-27）。スマホ360 と PC1440、約30秒
//   node tools/regress/import_file.js http://localhost:8765/   → FAIL があれば終了コード1（OLD=古い Chromium）
const {chromium}=require('playwright'),U=process.argv[2]||'http://localhost:8765/';
const BK={name:'fukeiin.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({want:[399,11917],been:[12424],beenAt:{12424:'2026-01-02'},lists:[]}))};
(async()=>{const b=await chromium.launch(process.env.OLD?{executablePath:process.env.OLD,args:['--headless','--no-sandbox']}:{});let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad++};
await Promise.all([[360,740],[1440,900]].map(async([w,h])=>{const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:w<800,hasTouch:w<800});
 const open=async(hash,pre)=>{const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok(w+' error '+e.message,false));await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await p.addInitScript(()=>{if(!sessionStorage.t){sessionStorage.t=1;localStorage.clear();for(const k of ['intro','hint','lsbub','locbub','zoom-hint','swipe-hint'])localStorage.setItem(`fukeiin-${k}-v1`,'1')}});
  await p.goto(U+'?r='+Math.random()+hash);await p.waitForSelector('#hit',{state:'attached'});await p.waitForTimeout(800);if(pre)await pre(p);return p};
 const st=p=>p.evaluate(()=>{const g=document.querySelector('#side .grid'),l=document.getElementById('list');return {hit:document.getElementById('hit').textContent,cards:!!g&&g.style.display!=='none',rows:l.hidden?0:l.children.length,flt:[...document.querySelectorAll('#side [data-fl]')].map(x=>x.textContent.trim()).join('|')}});
 const imp=async p=>{await p.evaluate(()=>{const b=document.createElement('button');b.dataset.bk='imp';document.getElementById('side').append(b);b.click();b.remove()});await p.setInputFiles('#bkfile',BK);await p.waitForSelector('.toast');await p.waitForTimeout(700)};
 const cnd=k=>async p=>{await p.click('#side [data-fl=c]');await p.click(`.flsh [data-k=${k}]`);await p.click('.flsh [data-ok]');await p.waitForFunction(()=>/件/.test(document.getElementById('hit').textContent));await p.waitForTimeout(500)};
 const motif=async p=>{await p.click('.qtabs [data-mode=motif]');await p.fill('#q','城');await p.press('#q','Enter');await p.waitForFunction(()=>/件/.test(document.getElementById('hit').textContent));await p.waitForTimeout(500)};
 for(const [n,hash,pre] of [['全国','#japan'],['近畿','#region-kinki'],['京都府','#pref-26'],['全国・図案「城」','#japan',motif],['近畿・変形印','#region-kinki',cnd('hen')]]){
  const p=await open(hash,pre),a=await st(p);await imp(p);const z=await st(p);
  ok(`${w} ${n}：読み込んでも同じ画面`,JSON.stringify(a)===JSON.stringify(z)&&!/(^|\s)0件/.test(z.hit),[a,z]);
  if(!pre)ok(`${w} ${n}：件数は${hash==='#pref-26'?'県だけ':'出さない'}`,hash==='#pref-26'?/^京都府 \d+件/.test(z.hit):z.hit===''&&z.cards,z);
  ok(`${w} ${n}：保存された`,await p.evaluate(()=>JSON.parse(localStorage.getItem('fukeiin-mylist-v1')).want.length===2));await p.close()}
 {/* 京都府を見てから全国へ（前の県の名前で「京都府 0件」と出た） */const p=await open('#pref-26');await p.evaluate(()=>location.hash='japan');await p.waitForSelector('#side .grid');await p.waitForTimeout(700);await imp(p);const z=await st(p);ok(w+' 県 → 全国で読み込み：件数なし',z.hit===''&&z.cards,z);await p.close()}
 {/* 未訪問で絞った全国：行ったが1局増えたら件数も1つ減る */const p=await open('#japan',cnd('unv')),n=async()=>+(await st(p)).hit.match(/(\d+)件/)[1],a=await n();await imp(p);const z=await n();ok(w+' 全国・未訪問：1件減る',z===a-1,[a,z]);await p.close()}
 await c.close()}).map(x=>x.catch(e=>ok('途中で止まった',0,e.message.slice(0,400)))));await b.close();console.log(bad?'NG '+bad:'すべて PASS');process.exit(bad?1:0)})();
