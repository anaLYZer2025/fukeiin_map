// 共有リストの「全n局を★お気に入りに」：外した時に、このチェックで足した★だけが外れ、前からの★は残るか（Alice 12-23）
//   node tools/share_fav_test.js http://localhost:8765/   → 全部 PASS なら終了コード0
const {chromium}=require('playwright');
const U=(process.argv[2]||'http://localhost:8765/').replace(/#.*/,'');
const IDS=[1131,8387,9623,11878,399],OTHER=783;
(async()=>{const b=await chromium.launch();let fail=0;const ok=(n,c,x)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
 for(const [label,opt] of [['PC',{viewport:{width:1440,height:900}}],['スマホ',{viewport:{width:360,height:740},isMobile:true,hasTouch:true}]]){
  const run=async(want,f)=>{const c=await b.newContext({...opt,locale:'ja-JP'});await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
   await c.addInitScript(w=>{if(location.protocol==='about:')return;localStorage.setItem('fukeiin-intro-v1','1');if(!localStorage.getItem('fukeiin-mylist-v1'))localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:w,been:[1131]}))},want);
   const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(U+'#japan');await p.waitForFunction(()=>window.fk);
   const url=await p.evaluate(i=>listLink({name:'試し',memo:'',ids:i}),IDS);
   const open=async()=>{await p.goto('about:blank');await p.goto(url);await p.waitForSelector('#shfav');await p.waitForTimeout(600)};await open();
   const st=()=>p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('fukeiin-mylist-v1'));return{want:d.want.sort((a,b)=>a-b).join(),been:d.been.join(),ck:shfav.checked,sv:shsave.textContent,dis:shfav.disabled,stars:document.querySelectorAll('#list [data-fv][aria-pressed=true]').length,toast:document.querySelector('.toast')?.textContent||'',ask:!!document.querySelector('.bsheet [data-ok]')}});
   const tick=async()=>{await p.click('.shck');await p.waitForTimeout(250);return st()},save=async()=>{await p.click('#shsave');await p.waitForTimeout(250);return st()};
   await f({p,st,tick,save,open});ok(label+' JSエラーなし',!errs.length,errs);await c.close()};
  const s=a=>[...a].sort((x,y)=>x-y).join();
  await run([OTHER],async({tick,save,open})=>{let r=await tick();ok(label+' 保存前でもチェックですぐ全部★（リストは保存しない）',r.want===s([...IDS,OTHER])&&r.ck&&r.stars===5&&r.sv==='リストを保存'&&/^5件をお気に入りに追加しました/.test(r.toast),r);r=await tick();ok(label+' 保存前に外すと足した★だけ外れる',!r.ck&&!r.ask&&r.want===s([OTHER])&&r.sv==='リストを保存',r);
   r=await save();ok(label+' 保存は★に触らない',r.want===s([OTHER])&&!r.ck&&r.sv==='保存済み'&&/^リストを保存しました/.test(r.toast),r);r=await tick();ok(label+' チェックで全部★',r.want===s([...IDS,OTHER])&&r.ck&&!r.dis&&r.stars===5,r);
   r=await tick();ok(label+' 外すと全部の★が外れる（リスト外の★と行ったは残る）',r.want===s([OTHER])&&!r.ck&&r.stars===0&&r.been==='1131'&&/^5件をお気に入りから外しました✕?$/.test(r.toast),r);
   r=await tick();await open();r=await tick();ok(label+' 開き直した後に外しても同じ',r.want===s([OTHER])&&!r.ask,r)});
  await run([399,OTHER],async({p,tick,save,st})=>{await tick();let r=await save();ok(label+' チェックして保存',r.want===s([...IDS,OTHER])&&r.ck,r);r=await tick();ok(label+' 前からの★は残る',r.want===s([399,OTHER])&&!r.ck&&/4件.*前からの1件はそのまま/.test(r.toast),r);
   await tick();await p.click('#list [data-fv="1131"]');r=await st();ok(label+' 1局だけ外すとチェックも外れる',!r.ck&&r.stars===4,r);await p.click('#list [data-fv="1131"]');r=await tick();ok(label+' 自分で付け直した★は残る',r.want===s([399,1131,OTHER]),r)});
  await run([...IDS,OTHER],async({p,tick,st})=>{let r=await tick();ok(label+' 全部前から★なら確認が出る',r.ask&&r.ck&&r.stars===5,r);await p.click('.bsheet .rbt [data-a=close]');r=await st();ok(label+' キャンセルで何も変わらない',r.ck&&r.want===s([...IDS,OTHER]),r);
   await tick();await p.click('.bsheet [data-ok]');await p.waitForTimeout(250);r=await st();ok(label+' 「外す」で全部外れる',!r.ck&&r.want===s([OTHER])&&r.stars===0,r)});
 }
 console.log(fail?`FAIL ${fail}件`:'全部 PASS');await b.close();process.exit(fail?1:0)})();
