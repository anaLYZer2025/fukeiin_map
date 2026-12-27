#!/usr/bin/env node
/* 組み合わせ（GPT ZZ332）：図案2語・語に入れた条件（清単99・100）・地名の完全一致（98）・地点の札（M03）・県の切り替え（M04）・戻る・未訪問・古いバックアップを続けて使う。
   使い方: node tools/regress/night_combo.js [http://localhost:8765/]（約1分。失敗があれば終了コード1） */
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8765/';let bad=0;
const ok=(n,v,x)=>{if(!v)bad++;console.log(v?'PASS':'FAIL',n,v?'':JSON.stringify(x)?.slice(0,500)??'')};
(async()=>{const b=await chromium.launch();
await Promise.all([[360,740],[320,568],[1440,900]].map(async([w,h])=>{const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:w<800,hasTouch:w<800});
 await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 await c.addInitScript(()=>{if(!sessionStorage.t){sessionStorage.t=1;localStorage.clear();for(const k of ['intro','lsbub','locbub','hint','swipe-hint','zoom-hint','thhint'])localStorage.setItem('fukeiin-'+k+'-v1','1')}});
 const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok(w+' エラーなし',0,e.message));
 const wait=ms=>p.waitForTimeout(ms),clk=async(s,ms=1000)=>{await p.locator(s).first().evaluate(e=>e.click());await wait(ms)},mode=m=>clk(`.qtabs [data-mode=${m}]`,600),
  find=async t=>{await p.evaluate(()=>document.getElementById('q').focus());await p.fill('#q',t);await p.press('#q','Enter');await wait(1800)},
  go=async h=>{await p.goto(U+'?r='+Math.random()+h);await p.waitForFunction(()=>window.fk&&document.querySelector('[data-mode=motif]')&&!/^\s*$/.test(document.getElementById('hit').textContent));await wait(1500)},
  S=()=>p.evaluate(()=>({q:document.getElementById('q').value,ids:lsRes().map(Number),hit:document.getElementById('hit').textContent,fk:fKeys().join(),tag:[...document.querySelectorAll('.qtg:not([hidden]) .ctg')].map(x=>x.innerText.replace(/\s/g,'')),h:location.hash,pin:document.querySelectorAll('.leaflet-marker-pane svg path[fill="#d23b24"]').length,ov:document.documentElement.scrollWidth>innerWidth}));
 try{
 /* M03＋99・100：地点の札を残したまま「2語＋条件」 */
 await go('#pref-13');await mode('place');await find('三軒茶屋駅');await mode('motif');await find('桜 変形印');let s=await S();
 ok(w+' 地点の札＋「桜 変形印」：札2つ・条件・近い順',s.tag.join()==='三軒茶屋駅,桜'&&s.fk==='hen'&&/近い順/.test(s.hit)&&s.pin===1&&!s.ov,s);
 await clk('[data-qx=pl]');s=await S();ok(w+' 地点の札を外しても語と条件は残る',s.tag.join()==='桜'&&s.fk==='hen'&&s.pin===0&&s.ids.length>0,s);
 /* M04：県を替える → 戻る。2語でも同じ */
 await go('#pref-26');await mode('motif');await find('山 川 変形印');let k=await S();ok(w+' 京都「山 川 変形印」',k.q==='山 川'&&k.fk==='hen',k);
 if(await p.locator('[data-hgo]').count()){const to=await p.locator('[data-hgo]').first().getAttribute('data-hgo');await clk('[data-hgo]',1800);s=await S();ok(`${w} 別の県（${to}）へ：語と条件が残る`,s.h==='#pref-'+to&&s.q===k.q&&s.fk==='hen',s);await p.goBack();await wait(1800);s=await S();ok(w+' 戻る：元の県・同じ結果',s.h==='#pref-26'&&s.q===k.q&&s.fk==='hen'&&s.ids.join()===k.ids.join(),[s,k.ids])}else ok(w+' 別の県のボタン',0,k);
 /* 98：地名の完全一致 → 図案へ → 条件 */
 await go('#pref-26');await mode('place');await find('中央');s=await S();ok(w+' 京都で「中央」：横にはみ出さず結果あり',s.ids.length>0&&!s.ov,s);await find('東京駅');s=await S();ok(w+' 京都から「東京駅」：駅へ',s.pin===1&&/^東京駅/.test(s.tag[0]||''),s);
 await mode('motif');await find('変形印');s=await S();ok(w+' 続けて「変形印」だけ：地点と条件が残る',s.fk==='hen'&&/^東京駅/.test(s.tag[0]||'')&&s.pin===1,s);
 /* 未訪問：行った局は、語に入れた条件と一緒でも出ない */
 await go('#pref-26');await mode('motif');await find('桜');const all=(await S()).ids,v=all.slice(0,2);
 /* 古い書き出しファイル（want / been だけ） */
 await p.evaluate(()=>{const b=document.createElement('button');b.dataset.bk='imp';document.getElementById('side').append(b);b.click();b.remove()});
 await p.setInputFiles('#bkfile',{name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({want:all.slice(2,4),been:v}))});await p.waitForSelector('.toast');await wait(900);
 s=await S();const fv=await p.evaluate(()=>(m=>[m.want||[],m.been||[]].map(x=>x.map(Number).sort()))(JSON.parse(localStorage.getItem('fukeiin-mylist-v1')||'{}')));ok(w+' 古いファイル：記録が入り、検索はそのまま',fv[1].join()===[...v].sort().join()&&fv[0].length===2&&s.q==='桜'&&s.ids.length===all.length,[fv,v,s.q,s.ids.length,all.length]);
 await clk('#side [data-fl=c]',500);await clk('.flsh [data-k=unv]',200);await clk('.flsh [data-ok]');s=await S();ok(w+' 未訪問：行った2局だけ消える',s.ids.length===all.length-2&&!v.some(i=>s.ids.includes(i)),[s.ids.length,all.length,s.fk]);
 await find('桜 変形印');s=await S();ok(w+' 未訪問のまま「桜 変形印」：両方の条件',s.fk.split(',').sort().join()==='hen,unv'&&s.q==='桜'&&!v.some(i=>s.ids.includes(i)),s);
 }catch(e){ok(w+' 途中で止まった',0,e.message.slice(0,300))}
 await c.close()}));await b.close();console.log(bad?'FAIL '+bad:'ALL PASS');process.exit(bad?1:0)})();
