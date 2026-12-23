#!/usr/bin/env node
/* 地名で探す と 図案で探す の一覧は同じ形（Alice 12-23：検索の見た目は1つ）。
   全国・地方・県の3層で、同じ語を両方のモードで検索し、灰色の帯の並び・開閉・クラスが一致するか調べる。
   地名だけにある部分（地点の候補、「〇〇から近い順」とその局、その下の県名の帯）は比べる前に外す。
   使い方: node tools/regress/mode_same.js http://localhost:8765/     （約1分。違いがあれば終了コード1） */
const {chromium}=require('playwright');
const U=process.argv[2]||'http://localhost:8765/';
const WORDS=(process.argv[3]||'富士山,松,城').split(',');
const LEVELS=[['全国',''],['地方','#region-chubu'],['県','#pref-22']];
(async()=>{
 const b=await chromium.launch(process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}}:{});
 const sig=async(hash,mode,q)=>{
  const c=await b.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,locale:'ja-JP'});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.href),r=>r.abort());   // 外へは出ない
  await c.addInitScript(()=>localStorage.setItem('fukeiin-intro-v1','1'));
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(U+hash);await p.waitForFunction(()=>window.fk&&document.getElementById('q'),null,{timeout:30000});await p.waitForTimeout(1500);
  if(mode==='motif')await p.locator('[data-mode=motif]').first().click();
  await p.fill('#q',q);await p.waitForTimeout(300);await p.press('#q','Enter');await p.waitForTimeout(4500);
  const r=await p.evaluate(()=>{
   const out=[],cls=new Set();let near=false;
   for(const li of document.querySelectorAll('#list > li')){
    if(li.matches('.cand,.place,.mapq,.alt,.sct,[data-pg]:not([data-ho]),.note,.pgx'))continue;          // 地名だけの部分・この県の帯、たたんだ帯の中の行
    if(li.matches('.phd')){near=true;continue}
    const bar=li.querySelector(':scope>button[aria-expanded]'),row=li.querySelector(':scope>button[data-id]');
    if(bar){near=false;const ho=li.id==='ohdo';cls.add((ho?'ほか:':'県:')+li.className+'|'+[...bar.children].map(x=>x.className).join(','));
     out.push((ho?'H':li.hasAttribute('data-ho')?'b':'B')+(bar.getAttribute('aria-expanded')==='true'?'▾':'▸'))}
    else if(li.matches('.lrc')&&li.offsetHeight)out.push(li.hasAttribute('data-ho')?'o':'r');                  // まだ描いていない行の場所
    else if(row){if(near&&row.querySelector('.dist'))continue;out.push(li.hasAttribute('data-ho')?'o':'r')}
    else if(li.matches('.ohd'))out.push('?'+li.textContent.trim().slice(0,12));
   }
   // 続く同じものは1つに。「帯＋行」のくり返しも1つに
   let s=out.join(' ').replace(/(\b[ro]\b ?)+/g,m=>m.trim().split(' ')[0]+' ').trim();
   s=s.replace(/(B▾ r ?)+/g,'[B▾ r]* ').replace(/(B▸ ?)+/g,'[B▸]* ').replace(/(b▸ ?)+/g,'[b▸]* ').replace(/(b▾ o ?)+/g,'[b▾ o]* ').replace(/\s+/g,' ').trim();
   /* 灰色の見出し行はどれも同じ高さ（32px＋下の線） */const hs=[...new Set([...document.querySelectorAll('#list > li.ohd')].filter(x=>x.offsetHeight).map(x=>{const b=x.matches('.gh')&&x.querySelector(':scope>button');return Math.round(b?b.offsetHeight+1:x.offsetHeight)}))].join('/');
   const h=document.getElementById('hit');
   return {hs,s,cls:[...cls].sort().join(' ; '),hit:(h.textContent||'').replace(/\d+/g,'n').replace(/^\S+ (?=n)/,'範囲 ').replace(/ほか(n件)? ›/,'ほか ›')/* 桁が多いと幅に合わせて「ほか ›」に縮む */,hash:location.hash};
  });
  await c.close();return {...r,errs};
 };
 let bad=0;const jobs=[];
 for(const q of WORDS)for(const [ln,h] of LEVELS)jobs.push([q,ln,h]);
 const res=[];
 for(let i=0;i<jobs.length;i+=3)res.push(...await Promise.all(jobs.slice(i,i+3).map(async([q,ln,h])=>{const [m,t]=await Promise.all([sig(h,'motif',q),sig(h,'place',q)]);return {q,ln,m,t}})));
 for(const {q,ln,m,t} of res){
  const why=[];
  if(m.errs.length||t.errs.length)why.push('ページのエラー: '+m.errs.concat(t.errs).join(' / '));
  if(m.hash!==t.hash)why.push(`地名で探すが別のページへ移った（${t.hash}）。この語は比べられないので別の語に`);
  else{if(m.s!==t.s)why.push(`並びが違う  図案: ${m.s}  地名: ${t.s}`);
   if(m.cls!==t.cls)why.push(`帯のクラスが違う  図案: ${m.cls}  地名: ${t.cls}`);
   for(const [n,x] of [['図案',m],['地名',t]])if(x.hs&&x.hs!=='33')why.push(`灰色の行の高さがそろっていない（${n}: ${x.hs}px、33px のはず）`);
   if(m.hit!==t.hit)why.push(`件数の行が違う  図案: ${m.hit}  地名: ${t.hit}`);
   if(!m.s)why.push('図案で探すが0件（比べられない語）')}
  console.log(`${why.length?'FAIL':'PASS'}  ${ln}「${q}」  ${t.s}   ${t.hit}`);why.forEach(w=>console.log('      '+w));if(why.length)bad++;
 }
 await b.close();console.log(bad?`${bad} 件 FAIL`:'すべて PASS');process.exit(bad?1:0);
})();
