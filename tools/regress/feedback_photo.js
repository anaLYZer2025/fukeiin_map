/* ご意見・報告の画像の添付：3枚まで、縮小と撮影場所（EXIF）の削除、外す、描き直しで消えない、失敗・古い受け取り側の時の文。
   node tools/regress/feedback_photo.js [URL]   （OLD=古い Chromium のパス、SHOT=画像を置くフォルダ、PICS=効果図に使う写真2枚（a.jpg,b.png の代わり、カンマ区切り）は任意）
   Google へは送らない（script.google.com は全部ここで差し替える） */
const{chromium}=require('playwright'),{execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
const U=process.argv[2]||'http://localhost:8765/',SHOT=process.env.SHOT;let ng=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n,c?'':JSON.stringify(x));if(!c)ng++};
const T=fs.mkdtempSync(path.join(os.tmpdir(),'fb-')),F=n=>path.join(T,n);
/* 位置情報つき・横倒し（EXIF の向き6）の大きい写真、透明の PNG、壊れた画像 */
execFileSync('python3',['-I','-c',`
import sys
from PIL import Image,ImageDraw
t=sys.argv[1]
im=Image.new('RGB',(4000,3000),(225,215,190));d=ImageDraw.Draw(im)
for i in range(0,4000,80): d.line((i,0,4000-i,3000),fill=(150,120+i//50,90),width=12)
d.rectangle((0,0,400,3000),fill=(200,30,30))
e=im.getexif();e[0x0112]=6;e[0x010F]='TESTCAM';g=e.get_ifd(0x8825);g[1]='N';g[2]=(35.0,1.0,2.0);g[3]='E';g[4]=(135.0,46.0,5.0)
im.save(t+'/a.jpg',exif=e,quality=90)
Image.new('RGBA',(300,200),(0,0,0,0)).save(t+'/b.png')
open(t+'/c.heic','wb').write(b'not an image'*50)
`,T]);
const EXIF=fs.readFileSync(F('a.jpg'));if(process.env.PICS)process.env.PICS.split(',').forEach((x,i)=>fs.copyFileSync(x,F(['a.jpg','b.png'][i])));
const has=(b,s)=>b.includes(Buffer.from(s));ok('元の写真に位置情報がある',has(EXIF,'Exif')&&has(EXIF,'TESTCAM'));
const size=b=>{for(let i=2;i<b.length;){const m=b[i+1],l=b.readUInt16BE(i+2);if(m>=0xC0&&m<=0xC2)return[b.readUInt16BE(i+7),b.readUInt16BE(i+5)];i+=2+l}};
async function one(tag,{w,h,dark,exe}){
 const b=await chromium.launch(exe?{executablePath:exe,args:['--headless','--no-sandbox']}:{}),m=w<=820,er=[];
 const p=await(await b.newContext({viewport:{width:w,height:h},isMobile:m,hasTouch:m,deviceScaleFactor:SHOT?2:1,colorScheme:dark?'dark':'light',locale:'ja-JP'})).newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>er.push(e.message));
 let got=[],mode='new';await p.route(/^https?:\/\/script\.google/,async r=>{got.push(JSON.parse(r.request().postData()));const n=got[got.length-1].i.length;if(mode==='slow')await new Promise(z=>setTimeout(z,1500));if(mode==='down')return r.abort();r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(mode==='old'?{ok:true}:{ok:true,img:n})}).catch(()=>{})});
 if(!SHOT)await p.route(/^https?:\/\/(?!localhost|script\.google)/,r=>r.abort());
 await p.addInitScript(()=>{for(const k of['fukeiin-intro-v1','fukeiin-hint-v1','fukeiin-swipe-hint-v1','fukeiin-zoom-hint-v1','fukeiin-thhint-v1'])localStorage.setItem(k,'1')});
 await p.goto(U+'#pref-26');await p.waitForFunction(()=>window.fk&&document.querySelector('#list li b'));await p.waitForTimeout(SHOT?5000:1200);
 const A='.fbf[data-fbid=""]',S='.bsheet .fbf',n=q=>p.locator(q+' .fbt').count(),toast=()=>p.waitForSelector('.toast',{state:'attached'}).then(t=>t.textContent()),shot=x=>SHOT&&p.screenshot({path:`${SHOT}/${tag}_${x}.png`}),add=(q,...f)=>p.setInputFiles(q+' input[type=file]',f.map(F)),err=q=>p.locator(q+' .fbe').evaluate(e=>e.hidden?'':e.textContent);
 const fit=q=>p.evaluate(q=>{const f=document.querySelector(q),r=f.getBoundingClientRect(),k=[...f.querySelectorAll('.fbp>*')].map(e=>e.getBoundingClientRect());return{in:k.every(x=>x.left>=r.left-1&&x.right<=r.right+1),row:Math.max(...k.map(x=>x.top+x.height/2))-Math.min(...k.map(x=>x.top+x.height/2)),h:f.querySelector('.fbp').offsetHeight}},q);
 const open=()=>p.evaluate(()=>{const d=document.querySelector('details.fbn');d.open=true;d.scrollIntoView({block:'end'})});
 await open();await p.waitForTimeout(400);await shot('1_foot0');ok(tag+' 画像はメールの下・送信の上（Alice 12-28）',await p.evaluate(()=>{const y=q=>document.querySelector('.fbf '+q).getBoundingClientRect();return y('[name=m]').bottom<=y('.fbp').top&&y('.fbp').bottom<=y('.fbs').top}));let z=await fit(A);ok(tag+' 0枚：1行に収まる',z.in&&z.row<2&&z.h<=34,z);
 await p.fill(A+' textarea','川湯郵便局は変形印だと思います。');await add(A,'a.jpg');await p.waitForSelector(A+' .fbt');await add(A,'b.png','a.jpg','a.jpg');await p.waitForFunction(()=>document.querySelectorAll('.fbf[data-fbid=""] .fbt').length===3);await p.waitForTimeout(500);
 z=await fit(A);ok(tag+' 3枚で止まる・追加ボタンが消える・1行',await n(A)===3&&!await p.locator(A+' .fba').count()&&z.in&&z.row<2,z);ok(tag+' 4枚目は知らせる',/3枚まで/.test(await err(A)),await err(A));
 await p.click(A+' [data-fbx="2"]');z=await fit(A);ok(tag+' 1枚外す：2枚＋追加ボタンが1行',await n(A)===2&&await p.locator(A+' .fba').count()===1&&!await err(A)&&z.in&&z.row<2,z);await open();await shot('2_foot2');
 await add(A,'c.heic');await p.waitForFunction(()=>!document.querySelector('.fbf[data-fbid=""] .fbe').hidden);ok(tag+' 読めない画像は知らせて、ほかは残る',/読み込めない/.test(await err(A))&&await n(A)===2,await err(A));
 await p.evaluate(()=>{const d=document.querySelector('details.fbn');d.outerHTML=notes().match(/<details class="note fbn"[\s\S]*$/)[0]});ok(tag+' 欄が描き直されても残る',await n(A)===2&&/川湯/.test(await p.inputValue(A+' textarea')));
 mode='down';await p.click(A+' .fbs');await p.waitForFunction(()=>!document.querySelector('.fbf[data-fbid=""] .fbe').hidden);ok(tag+' 送れない時は文も画像も残る',await n(A)===2&&/送信できません/.test(await err(A))&&await p.locator(A+' .fbs').isEnabled());
 mode='slow';got=[];await p.click(A+' .fbs');await p.evaluate(()=>{const d=document.querySelector('details.fbn');d.outerHTML=notes().match(/<details class="note fbn"[\s\S]*$/)[0]});ok(tag+' 送信中に描き直されても二重に送れない',await p.locator(A+' .fbs').isDisabled());
 ok(tag+' 送信後のお礼',/ありがとう/.test(await toast()));ok(tag+' 送ったら空になる',got.length===1&&await n(A)===0&&!await p.inputValue(A+' textarea')&&await p.locator(A+' .fbs').isEnabled(),got.length);
 const im=got[0].i.map(x=>Buffer.from(x,'base64')),q=im.map(size);ok(tag+' JPEG・約100万画素まで・縦向きに直る',im.every(x=>x[0]===255&&x[1]===216&&x.length<530000)&&q[0][0]*q[0][1]<=1e6&&(process.env.PICS||q[0][1]>q[0][0]&&q[1][0]===300),[q,im.map(x=>x.length)]);ok(tag+' 位置情報・機種名が付かない',im.every(x=>!has(x,'Exif')&&!has(x,'TESTCAM')&&!has(x,'GPS')));
 /* カードの「報告」 */
 await p.evaluate(()=>document.querySelector('.toast')?.remove());await p.evaluate(()=>{const b=document.createElement('button');b.dataset.fbo=document.querySelector('#list li [data-id]').dataset.id;document.body.append(b);b.click();b.remove()});await p.waitForSelector(S);await p.waitForTimeout(400);await shot('3_report0');
 await p.fill(S+' textarea','いまの図案と違うようです。写真を送ります。');await add(S,'a.jpg','b.png');await p.waitForFunction(()=>document.querySelectorAll('.bsheet .fbt').length===2);z=await fit(S);const card=await p.evaluate(()=>{const r=document.querySelector('.bcard').getBoundingClientRect(),s=document.querySelector('.bsheet .fbs').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&s.bottom<=innerHeight});ok(tag+' 報告の窓：2枚＋追加が1行、窓も画面の中',z.in&&z.row<2&&card,z);await shot('4_report2');
 mode='old';got=[];await p.click(S+' .fbs');ok(tag+' 画像が届かなかった時は正直に知らせる',/画像は送れませんでした/.test(await toast()));ok(tag+' 報告に局と画像が付き、窓が閉じる',got[0].id&&got[0].name&&got[0].i.length===2&&!await p.locator('.bsheet').count());
 ok(tag+' エラーなし',!er.length,er);await b.close()}
(async()=>{const J=[['ph360',{w:360,h:740}],['ph360_dark',{w:360,h:740,dark:1}],['ph320',{w:320,h:568}],['pc',{w:1440,h:900}],['pc_dark',{w:1440,h:900,dark:1}]];if(process.env.OLD)J.push(['old360',{w:360,h:740,exe:process.env.OLD}],['old842',{w:842,h:700,exe:process.env.OLD}]);
 await Promise.all([0,1,2].map(async()=>{while(J.length){const[t,o]=J.shift();await one(t,o).catch(e=>ok(t+' 操作',false,e.message.slice(0,400)))}}));fs.rmSync(T,{recursive:true});console.log(ng?'NG '+ng:'全部 PASS');process.exit(ng?1:0)})();
