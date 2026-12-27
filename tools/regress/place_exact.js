#!/usr/bin/env node
/* 県のページの地名で探す：名前がそのものの地点（よその県でも）が、近くの途中まで同じ名前より先か。候補の1番目と🔍の行き先が同じか（清単98・ZZ327）。
   使い方: node tools/regress/place_exact.js [http://localhost:8765/]（約40秒。失敗で終了コード1。OLD=古い Chromium の場所） */
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8765/';let bad=0;
/* [県, 打つ語, 候補の1番目 名前@所在地, 🔍の後：箱の語（=）か、一番上に並ぶ地点（[...]）, 候補に出ていること…] */
const T=[[13,'箱根','箱根町@神奈川県','=足柄下郡箱根町','箱根ケ崎駅'],[13,'はこね','箱根町@神奈川県','=足柄下郡箱根町'],[13,'箱根町','箱根町@神奈川県','=足柄下郡箱根町'],[13,'箱根ケ崎','箱根ケ崎駅@東京都','=箱根ケ崎駅'],[13,'箱根ヶ崎駅','箱根ケ崎駅@東京都','=箱根ケ崎駅'],
[13,'日光','日光市@栃木県','=日光市','日光駅'],[13,'成田','成田市@千葉県','=成田市'],[13,'富士山','富士山@山梨県',['富士山@山梨県']],[26,'出雲大社','出雲大社@島根県','=出雲大社','出雲大社京都分院'],
[13,'中央','中央区',['中央区','中央区','中央区']],[14,'旭','旭区@横浜市','=横浜市旭区','旭市','旭区'],[26,'嵐山','嵐山@京都市','=嵐山','嵐山町'],[26,'清水','清水寺@京都市','=清水','清水区'],[26,'きよみず','清水寺@京都市'],[29,'春日','春日大社@奈良市'],[29,'かすが','春日大社@奈良市'],[22,'清水','清水区@静岡市'],[26,'高山','高山市@岐阜県',['高山市','高山村']],[26,'神戸','神戸市@兵庫県',['神戸市','神戸町']],
[13,'丸の内','丸の内二重橋ビル@東京都','=丸の内'],[13,'上野','上野駅@東京都','=上野駅'],[13,'日本橋','日本橋@東京都']];
(async()=>{const b=await chromium.launch(process.env.OLD?{executablePath:process.env.OLD,args:['--headless','--no-sandbox']}:{}),J=[];for(const v of [[360,740,1],[1440,900,0]])for(const t of T)J.push([v,t]);
await Promise.all([0,1,2].map(async()=>{while(J.length){const [[w,h,m],[k,q,a,g,...o]]=J.shift(),c=await b.newContext({viewport:{width:w,height:h},isMobile:!!m,hasTouch:!!m,locale:'ja-JP'}),p=await c.newPage();let msg='';try{await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(()=>{for(const x of ['hint','swipe-hint','zoom-hint','thhint','intro','lsbub','locbub'])localStorage.setItem('fukeiin-'+x+'-v1','1')});
await p.goto(U+'#pref-'+k);await p.waitForFunction(()=>window.fk&&document.querySelector('#list button[data-id]'));await p.locator('[data-mode=place]').first().evaluate(e=>e.click());await p.locator('#q').focus();await p.fill('#q',q);
const L=()=>p.evaluate(()=>[...document.querySelectorAll('li.cand')].map(l=>l.querySelector('b').textContent+'@'+(l.querySelector('small')||{textContent:''}).textContent)),hit=(x,y)=>{const [n,s]=y.split('@');return !!x&&x.split('@')[0]===n&&(!s||x.includes(s))};let l=[];
for(let i=0;i<40&&!(l=await L(),hit(l[0],a)&&o.every(y=>l.some(x=>hit(x,y))));i++)await p.waitForTimeout(150);
if(!hit(l[0],a)||!o.every(y=>l.some(x=>hit(x,y))))msg='候補 '+l.join(' | ');
await p.press('#q','Enter');if(g){let r='',ok=false;for(let i=0;i<30&&!ok;i++){await p.waitForTimeout(150);if(Array.isArray(g)){r=await L();ok=g.every((y,j)=>hit(r[j],y));/* 一番上の行の順は、候補の順と同じ */if(ok&&!hit(r[0],a))ok=false}else{r=await p.inputValue('#q');ok=r===g.slice(1)}}if(!ok)msg+=' 🔍 '+r}}catch(e){msg=e.message.split('\n')[0]}
if(msg)bad++;console.log(msg?'FAIL':'PASS',w,k,q,msg);await c.close()}}));await b.close();console.log(bad?`FAIL ${bad}`:'ALL PASS');process.exit(bad?1:0)})()
