// ギャラリーの図案が、分割版でも必ず出るか（Alice 12-23：右の一覧が上の方のままだと、ほかの県の図案がずっと灰色だった）
//   node tools/split.js _site && python3 -m http.server 8766 --directory _site &
//   node tools/regress/gal_images.js http://localhost:8766/   → FAIL があれば終了コード1（分割版に対して実行する。日本郵便の画像は読みに行かず、代わりの点を返す）
const U=process.argv[2]||'http://localhost:8766/';
const {chromium}=require('playwright');
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad++};
const one=async(w,h,hash,q,fail)=>{const t=[w,hash||'全国',q,fail?'最初は失敗':''].join(' ');const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:w<800,hasTouch:w<800});const p=await c.newPage();p.on('pageerror',e=>ok(t+' error '+e.message,false));let nf=0;
 await p.route(/^https?:\/\/(?!localhost)/,r=>/japanpost/.test(r.request().url())?r.fulfill({contentType:'image/png',body:PNG}):r.abort());
 if(fail)await p.route(/\/pref\/\d+\.json/,r=>nf++<1?r.abort():r.continue());
 await p.addInitScript(()=>{localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem('fukeiin-gal-v1','1')});
 await p.goto(U+hash);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(1500);await p.click('[data-mode=motif]');await p.fill('#q',q);await p.press('#q','Enter');await p.waitForTimeout(1200);
 if(!await p.evaluate(()=>document.body.classList.contains('galv')))await p.click('.gseg [data-gv=g]');
 /* 見えている格子のうち、図案が出ていないもの */const V=()=>p.evaluate(()=>{const l=[...document.querySelectorAll('#gview .gt')].filter(t=>{const r=t.getBoundingClientRect();return r.height&&r.bottom>0&&r.top<innerHeight});return {n:l.length,no:l.filter(t=>!t.querySelector('.gim.ld')).map(t=>t.getAttribute('aria-label')).slice(0,5)}});
 /* 出るまで最大12秒待つ */const W=async()=>{let v;for(let i=0;i<30;i++){v=await V();if(v.n&&!v.no.length)break;await p.waitForTimeout(400)}return v};let v=await W();ok(t+' 最初の画面',v.n>0&&!v.no.length,v);if(fail){await c.close();return}
 if(await p.locator('#gview .mkh.hk>.hkb[aria-expanded=false]').count()){await p.evaluate(()=>document.querySelector('#gview .mkh.hk>.hkb').click());await p.waitForTimeout(400)}
 for(const f of [.3,.7,1]){const y=await p.evaluate(f=>{const g=document.getElementById('gview'),s=getComputedStyle(g).overflowY==='auto'?g:document.scrollingElement;s.scrollTop=(s.scrollHeight-s.clientHeight)*f;return s.scrollTop},f);/* 見ている図案の位置（上のタイルは後から作られて高さが変わるので、スクロール量ではなく見た目で比べる） */const T=id=>p.evaluate(id=>{const l=[...document.querySelectorAll('#gview .gt')],t=id?l.find(t=>t.dataset.gid===id):l.find(t=>{const r=t.getBoundingClientRect();return r.height&&r.top>200&&r.bottom<innerHeight});return t?[t.dataset.gid,Math.round(t.getBoundingClientRect().top)]:null},id);await p.waitForTimeout(60);const a=await T();await p.waitForTimeout(240);v=await W();const y2=await p.evaluate(()=>{const g=document.getElementById('gview'),s=getComputedStyle(g).overflowY==='auto'?g:document.scrollingElement;return s.scrollTop}),z=a&&await T(a[0]);
  ok(`${t} ${f*100}% まで飛ぶ`,!v.no.length&&a&&z&&Math.abs(a[1]-z[1])<2,[v,y,y2,a,z])}
 await c.close()};
await Promise.all([one(1440,900,'','羊'),one(1440,900,'','桜'),one(360,740,'','桜'),one(360,740,'#region-kinki','城')]);
await Promise.all([one(1440,900,'#pref-26','桜'),one(360,740,'#pref-26','桜'),one(360,740,'','羊',true),one(1440,900,'','羊',true)]);
await b.close();process.exit(bad?1:0)})()
