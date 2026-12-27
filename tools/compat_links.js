// 旧形式の互換チェック：復元リンク r1〜r5・共有リスト l1／l2・壊れたリンク・JSON（リストなし／あり／壊れた）・古い保存形式。使い方: node tools/compat_links.js http://localhost:8765/
const {chromium}=require('playwright');const fs=require('fs');
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const ck36=t=>{let h=2166136261;for(const c of t){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return h.toString(36)};
const encIds=a=>{let p=0,o='';[...new Set(a)].sort((x,y)=>x-y).forEach(i=>{let d=i-p;p=i;do{let v=d&31;d=Math.floor(d/32);if(d)v|=32;o+=B64[v]}while(d)});return o};
const u8=t=>Buffer.from(t,'utf8').toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const W=[399,11966,783],Bn=[539,12002],LS=[{name:'旅A',memo:'メモ',ids:[11951,12009]},{name:'空',memo:'',ids:[]}];
const r1b=W.map(i=>i.toString(36)).join('-')+'~'+Bn.map(i=>i.toString(36)).join('-');
const r2b=encIds(W)+'~'+encIds(Bn);
const r3b=r2b+'~'+LS.map(l=>u8(l.name)+'*'+u8(l.memo)+'*'+l.ids.map(i=>i.toString(36)).join('.')).join('!');
const l1b=u8('共有テスト')+'~'+u8('memo')+'~'+[11951,12009,399].map(i=>i.toString(36)).join('.');
const l2h='#l2=CIBWUL9zKL8tHkzdF8UdmMX5ZR3G-MuMOcQDmUX5ZR3G-HqEOcRrf_1fK-NfgBUBIAUAIDEAQAIAMAk5vdg';
const r4h='#r4=vMvpL~vMsE0Hz-K~5peFQQ*44Oh44Oi*97z.99l~1ys.AD!1yt.B~1497gjp';
const cases=[['r4',r4h,'link'],['r4bad',r4h.slice(0,-3),'link'],['l2',l2h,'share'],['r1','#r1='+r1b+'~'+ck36(r1b),'link'],['r2','#r2='+r2b+'~'+ck36(r2b),'link'],['r3','#r3='+r3b+'~'+ck36(r3b),'link'],['l1','#l1='+l1b+'~'+ck36(l1b),'share'],['r3bad','#r3='+r3b.slice(0,-3)+'~'+ck36(r3b),'link'],
 ['json1',JSON.stringify({app:'fukeiin-map',want:W,been:Bn,exported:'2026-12-17T00:00:00Z'}),'file'],['json2',JSON.stringify({app:'fukeiin-map',want:W.map(String),been:Bn,lists:[{id:'lx',name:'旅A',memo:'メモ',ids:[11951,12009],v:3,on:'旅A'}],exported:'x'}),'file'],['json_bad','{oops','file'],
 ['oldstore',JSON.stringify({lists:[{id:'l1abc',name:'古い',ids:['11951',12009]}],saved:'2026-12-18'}),'store']];
(async()=>{const url=process.argv[2];const b=await chromium.launch();
for(const [n,v,kind] of cases){const c=await b.newContext({viewport:{width:1440,height:900}});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 await c.addInitScript(([kind,v])=>{if(sessionStorage.getItem('x'))return;sessionStorage.setItem('x',1);['fukeiin-hint-v1','fukeiin-intro-v1'].forEach(k=>localStorage.setItem(k,'1'));localStorage.setItem('fukeiin-lists-v1',kind==='store'?v:JSON.stringify({lists:[]}));localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:[11878],been:[]}))},[kind,v]);
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 if(kind==='link'||kind==='share'){await p.goto(url+v);await p.waitForTimeout(3000);const dlg=await p.evaluate(()=>document.querySelector('.bsheet')?.innerText.replace(/\s+/g,' '));if(kind==='link'){const okb=await p.$('.bsheet [data-a=ok]');if(okb){await okb.click();await p.waitForTimeout(800)}}else{const sv=await p.$('#shsave');if(sv){await sv.click();await p.waitForTimeout(800)}}
  const st=await p.evaluate(()=>({f:JSON.parse(localStorage.getItem('fukeiin-mylist-v1')),l:JSON.parse(localStorage.getItem('fukeiin-lists-v1')).lists.map(l=>l.name+':'+l.ids.join(',')),h:location.hash.slice(0,12)}));console.log(n,'| dialog:',(dlg||'-').slice(0,90),'|',JSON.stringify({want:st.f.want,been:st.f.been,lists:st.l,hash:st.h}),errs.join(';'))}
 else if(kind==='file'){await p.goto(url+'#mylist');await p.waitForTimeout(2500);fs.writeFileSync(require('os').tmpdir()+'/'+n+'.json',v);await p.evaluate(()=>{const b=document.createElement('button');b.dataset.bk='imp';document.body.appendChild(b);b.click()});await p.waitForTimeout(300);const fi=await p.$('#bkfile');await fi.setInputFiles(require('os').tmpdir()+'/'+n+'.json');await p.waitForTimeout(800);const msg=await p.evaluate(()=>document.querySelector('.bsheet,.alert,.toast')?.innerText.replace(/\s+/g,' '));const st=await p.evaluate(()=>({f:JSON.parse(localStorage.getItem('fukeiin-mylist-v1')),l:JSON.parse(localStorage.getItem('fukeiin-lists-v1')).lists.map(l=>l.name+':'+l.ids.join(','))}));console.log(n,'| msg:',(msg||'-').slice(0,60),'|',JSON.stringify({want:st.f.want,been:st.f.been,lists:st.l}),errs.join(';'))}
 else{await p.goto(url+'#mylist');await p.waitForTimeout(2500);await p.evaluate(()=>document.querySelector('[data-tab=list]').click());await p.waitForTimeout(500);const t=await p.evaluate(()=>[...document.querySelectorAll('#list li.lsr')].map(x=>x.innerText.replace(/\s+/g,' ')));await p.evaluate(()=>document.querySelector('[data-lo]')?.click());await p.waitForTimeout(500);const rows=await p.evaluate(()=>document.querySelectorAll('#list button[data-id]').length);console.log(n,'|',JSON.stringify(t),'rows',rows,errs.join(';'))}
 await c.close()}
await b.close()})();
