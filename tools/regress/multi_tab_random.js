#!/usr/bin/env node
/* 3つのタブで、お気に入り・行った・リストを続けて変え、あるはずの記録と毎回くらべる（ZZ332）。時々、保存できない・読み直す・閉じて開き直す。
   使い方: U=http://localhost:8765/ node tools/regress/multi_tab_random.js [種の数字] [回数]（60回で約30秒。同じ種なら同じ順。失敗で終了コード1） */
const {chromium}=require('playwright');const U=process.env.U||'http://localhost:8765/',FK='fukeiin-mylist-v1',LK='fukeiin-lists-v1';let seed=+process.argv[2]||1,N=+process.argv[3]||60;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff},pick=a=>a[Math.floor(rnd()*a.length)];
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:800},locale:'ja-JP'});await c.route(u=>!u.href.startsWith(U),r=>r.abort());const errs=[];
const s0=await c.newPage();await s0.goto(U+'icon/none');await s0.evaluate(([f,l])=>{for(const k of ['hint','swipe-hint','zoom-hint','intro','lsbub','locbub','thhint'])localStorage.setItem('fukeiin-'+k+'-v1','1');localStorage.setItem(f,JSON.stringify({want:[],been:[]}));localStorage.setItem(l,JSON.stringify({lists:[{id:'a',name:'甲',memo:'',ids:[399],v:1,m:5},{id:'b',name:'乙',memo:'',ids:[539],v:1,m:4}]}))},[FK,LK]);await s0.close();
const open=async()=>{const p=await c.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errs.push(e.message));await p.goto(U+'?r='+Math.random()+'#mylist');await p.waitForFunction(()=>window.fk&&document.querySelector('[data-tab]'));await p.waitForTimeout(400);return p};
const P=[await open(),await open(),await open()],ids=[399,783,539,10170,11980,11956,12509];const M={want:new Set(),been:new Set(),a:new Set([399]),b:new Set([539])};
const fav=(p,k,id)=>p.evaluate(([k,id])=>{const b=document.createElement('button');b.dataset.fav=k;b.dataset.id=id;const w=document.createElement('div');w.className='pop';w.style.display='none';w.append(b);fk.map.getContainer().append(w);b.click();w.remove();document.querySelector('.bsheet')?.remove()},[k,id]);
const li=(p,id,n)=>p.evaluate(([i,n])=>{openAddSheet(i);[...document.querySelectorAll('.bsheet [data-pk]')].find(b=>b.textContent.includes(n)).click();document.querySelector('.bsheet [data-pk=ok]').click()},[id,n]);
const probe=p=>p.evaluate(([f,l,ids])=>{document.getElementById('prb')?.remove();const F=JSON.parse(localStorage.getItem(f)),L=JSON.parse(localStorage.getItem(l)).lists,d=document.createElement('div');d.id='prb';d.style.display='none';for(const i of ids){for(const k of ['want','been'])d.insertAdjacentHTML('beforeend',`<button class="fv" data-fav="${k}" data-id="${i}" aria-pressed="${F[k].includes(i)}"></button>`);d.insertAdjacentHTML('beforeend',`<button class="fv lsi${L.some(x=>x.ids.includes(i))?' on':''}" data-lsadd="${i}"></button>`)}document.body.append(d)},[FK,LK,ids]);
for(const p of P)await probe(p);const S=x=>[...x].sort((a,b)=>a-b).join();const log=[];let ng=0,fails=0;
for(let i=0;i<N&&!ng;i++){const t=Math.floor(rnd()*3),r=rnd(),id=pick(ids);let full=rnd()<.12;
 if(r<.08){await P[t].reload();await P[t].waitForFunction(()=>window.fk&&document.querySelector('[data-tab]'));await P[t].waitForTimeout(300);await probe(P[t]);log.push(t+' reload');continue}
 if(r<.12){await P[t].close();P[t]=await open();await probe(P[t]);log.push(t+' reopen');continue}
 if(full){fails++;await P[t].evaluate(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')};window.__un=()=>{Storage.prototype.setItem=o}})}
 let k;try{if(r<.5){k=rnd()<.5?'want':'been';await fav(P[t],k,id)}else{k=rnd()<.5?'a':'b';await li(P[t],id,k==='a'?'甲':'乙')}}catch(e){errs.push('op '+e.message.split('\n')[0])}
 log.push(t+' '+k+' '+id+(full?' FULL':''));if(!full){M[k].has(id)?M[k].delete(id):M[k].add(id)}
 await P[t].waitForTimeout(rnd()<.6?40:200);if(full)await P[t].evaluate(()=>{window.__un();document.querySelectorAll('.toast,.bsheet').forEach(x=>x.remove())});
 if(i%5===4||full){await P[0].waitForTimeout(250);const want=[M.want,M.been,M.a,M.b].map(S);
  const g=await P[0].evaluate(([f,l])=>{const F=JSON.parse(localStorage.getItem(f)),L=JSON.parse(localStorage.getItem(l)).lists,z=x=>[...x].sort((a,b)=>a-b).join();return [z(F.want),z(F.been),...['a','b'].map(i=>z(L.find(x=>x.id===i).ids))]},[FK,LK]);
  const mem=await Promise.all(P.map(p=>p.evaluate(()=>{const q=(s,f)=>[...document.querySelectorAll('#prb '+s)].filter(f).map(b=>+(b.dataset.id||b.dataset.lsadd)).sort((a,b)=>a-b).join(),pr=b=>b.getAttribute('aria-pressed')==='true';return [q('[data-fav=want]',pr),q('[data-fav=been]',pr),q('.lsi',b=>b.classList.contains('on'))]})));
  const wm=[want[0],want[1],S(new Set([...M.a,...M.b]))];
  for(const [n,x] of [['storage',g],['tab0',mem[0]],['tab1',mem[1]],['tab2',mem[2]]])if(x.join('|')!==(n==='storage'?want:wm).join('|')){ng++;console.log('FAIL step',i,n,JSON.stringify({want,got:x,log:log.slice(-8)}))}}}
console.log(ng||errs.length?'NG':'PASS','seed',process.argv[2],'steps',N,'full',fails,errs.slice(0,3).join(' / '));await b.close();process.exit(ng||errs.length?1:0)})();
