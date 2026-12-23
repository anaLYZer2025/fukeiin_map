// 一覧の帯の操作テスト：開閉・すべて開く／閉じる・🔍で最初の状態・ギャラリーの枚数・「ほか ›」で飛ぶ・↑（スマホ360と PC1440、約1分）
//   node tools/regress/list_bars.js http://localhost:8765/   → FAIL があれば終了コード1
const U=process.argv[2]||'http://localhost:8765/';
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad++};
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',isMobile:w<800,hasTouch:w<800});const p=await c.newPage();p.on('pageerror',e=>ok('error '+e.message,false));await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(()=>{localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem('fukeiin-gal-v1','0');localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:[399,1,2,900,3000],been:[]}))});return p};
const S=p=>p.evaluate(()=>({vis:[...document.querySelectorAll('#list li>button[data-id]')].filter(x=>x.offsetHeight).length,bars:[...document.querySelectorAll('#list li.gh>button[aria-expanded]')].map(x=>x.getAttribute('aria-expanded')[0]).join(''),g:document.querySelector('.gall')?.textContent,hit:document.querySelector('#hit')?.textContent}));
const go=async(p,h,m,q)=>{await p.goto(U+h);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(2000);if(m)await p.locator('[data-mode=motif]').click();await p.fill('#q',q);await p.press('#q','Enter');await p.waitForTimeout(3000)};
await Promise.all([[360,740],[1440,900]].map(async([w,h])=>{const p=await mk(w,h);
for(const [hs,m,q] of [['#pref-22',1,'富士山'],['#pref-22',0,'城'],['#region-chubu',1,'城']]){const t=w+hs+q+' ';await go(p,hs,m,q);const s0=await S(p);const reg=hs[1]==='r';
 ok(t+'初期=すべて開く、ほかはたたむ',s0.g==='すべて開く'&&/f$/.test(s0.bars),s0);
 await p.click('.gall');await p.waitForTimeout(400);const s1=await S(p);ok(t+'全部開く',s1.g==='すべて閉じる'&&!s1.bars.includes('f')&&s1.vis>s0.vis,s1);
 const tot=(s1.hit.match(/\d+/g)||[]).map(Number);if(tot.length===2)ok(t+'開いた行数=件数',s1.vis===tot[0]+tot[1],[s1.vis,tot]);
 await p.click('.gall');await p.waitForTimeout(400);const s2=await S(p);ok(t+'「ほか」だけ全部閉じる',s2.bars===s0.bars&&s2.vis===s0.vis&&s2.g==='すべて開く',s2);
 await p.locator('#list li.gh>button:is([data-agk],[data-pgk])').first().click();await p.waitForTimeout(400);const s3=await S(p);ok(t+'この県の帯は自分で閉じる',s3.vis<s2.vis&&s3.bars[0]==='f'&&s3.g==='すべて開く',s3);
 {await p.click('#qgo');await p.waitForTimeout(2500);const s4=await S(p);ok(t+'🔍で最初の状態',s4.bars===s0.bars&&s4.vis===s0.vis,s4)}
 // 開いた「ほか」の県の局をギャラリーでも
 await p.locator('[data-gv=g]').click();await p.waitForTimeout(500);const n=await p.evaluate(()=>[...document.querySelectorAll('#gview .gt')].length);ok(t+'ギャラリー枚数=件数',!tot.length||tot.length<2||n===tot[0]+tot[1],[n,tot]);
 if(w>800&&!reg){await p.evaluate(()=>[...document.querySelectorAll('#gview .gt[data-ho]')].pop().click());await p.waitForTimeout(600);ok(t+'PC：たたんだ県のタイル→一覧で開く',await p.evaluate(()=>{const x=document.querySelector('#list li.xpo');return !!x&&x.offsetHeight>0}))}
 await p.locator('[data-gv=l]').click();await p.waitForTimeout(300)}
 await p.goto(U+'#mylist');await p.waitForTimeout(1500);const m0=await S(p);await p.click('.gall');const m1=await S(p);await p.click('.gall');const m2=await S(p);ok(w+' マイリスト',m0.g==='すべて閉じる'&&m1.vis===0&&m1.g==='すべて開く'&&m2.vis===m0.vis,[m0,m1,m2]);
 // 県ページ：ジャンプとスクロール中の張りつき、↑
 await go(p,'#pref-22',1,'富士山');await p.click('#hit .ojmp');await p.waitForTimeout(400);
 await p.click('.gall');await p.waitForTimeout(500);await p.evaluate(()=>{const s=stkSc();s?s.scrollTop=9000:scrollTo(0,9000)});await p.waitForTimeout(500);await p.click('#hit .ojmp');await p.waitForTimeout(500);
 const y=await p.evaluate(()=>{const s=stkSc(),t=s?s.getBoundingClientRect().top:0;return [document.getElementById('ohdo').getBoundingClientRect().top-t,stkV()]});ok(w+' ほか›で見出しが張りつき行の下',Math.abs(y[0]-y[1])<3,y);
 await p.click('#ohdo .gall');await p.waitForTimeout(400);const gp=await p.evaluate(()=>{const o=document.getElementById('ohdo');o.style.position='static';const x=o.nextElementSibling.getBoundingClientRect().top-o.getBoundingClientRect().bottom;o.style.position='';return x});ok(w+' 「ほか」の下にすき間がない',Math.abs(gp)<2,gp);await p.click('#hit .ojmp');await p.waitForTimeout(500);await p.evaluate(()=>stkBy(120));await p.waitForTimeout(300);
 const v=await p.evaluate(()=>{const b=document.querySelector('#ohdo .gall').getBoundingClientRect(),e=document.elementFromPoint(b.left+20,b.top+16);return [b.top,e&&e.className]});ok(w+' 「ほか」を見ている間、すべて開くが押せる',v[1]==='gall',v);
 await p.locator('.totop').click();await p.waitForTimeout(600);const z=await p.evaluate(()=>{const s=stkSc();return document.querySelector('#q').getBoundingClientRect().top-(s?s.getBoundingClientRect().top:0)});ok(w+' ↑で検索欄が見える',z>=0&&z<200,z)}));
/* 0件（図案「羊」＋変形印）：画像を表示なし、文とクリアが同じ高さ、PC のギャラリーは地図に変わらない、クリアで戻る */
await Promise.all([[360,740],[1440,900]].map(async([w,h])=>{const p=await mk(w,h);await go(p,'',1,'羊');await p.click('.gseg [data-gv=g]');await p.click('[data-gf=h]');await p.waitForTimeout(500);
 const z=await p.evaluate(()=>{const m=e=>{const r=document.querySelector(e).getBoundingClientRect();return r.top+r.height/2},t=document.querySelector('.hrow .thtg');return {hit:document.querySelector('#hit').textContent,th:!!t&&t.offsetHeight>0,d:Math.abs(m('#list .ncl span')-m('#list .ncl .glk')),h:document.querySelector('#list .ncl').offsetHeight,g:document.body.classList.contains('galv')}});
 ok(w+' 0件の画面',/ 0件/.test(z.hit)&&!z.th&&z.d<1&&z.h===32&&z.g===(w>800),z);
 await p.click('[data-gclr]');await p.waitForTimeout(500);const y=await p.evaluate(()=>[document.querySelectorAll('#gview .gt').length,document.body.classList.contains('galv')]);ok(w+' クリアでギャラリーに戻る',y[0]>0&&y[1],y)}));
await b.close();process.exit(bad?1:0)})()
