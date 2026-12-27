// 地名で探す：入力中の候補（GPT ZZ241・Alice 12-24）。大小文字、ヶ／ケ、異体字、旧市名、略称、抜けていた駅、かなの名所
//   python3 -m http.server 8765 &  node tools/regress/place_names.js http://localhost:8765/   → FAIL があれば終了コード1
const U=process.argv[2]||'http://localhost:8765/';
const {chromium}=require('playwright');
/* [入力, 1番目に出る名前（sub の一部を付けるなら「名前@所在地」）, ほかに出ていなければならない名前（! は出てはいけない）…] */
const T=[['大阪駅','大阪駅','新大阪駅'],['新大阪駅','新大阪駅'],['三ノ宮駅','三ノ宮駅'],['三宮駅','三宮駅'],['原宿駅','原宿駅'],
['nhk大阪ホール','NHK大阪ホール'],['Nhk大阪ホール','NHK大阪ホール'],['nHk大阪ホール','NHK大阪ホール'],['ＮＨＫ大阪ホール','NHK大阪ホール'],['moa美術館','MOA美術館'],
['龍ヶ崎市','龍ケ崎市'],['龍ケ崎市','龍ケ崎市'],['茅ケ崎市','茅ヶ崎市'],['髙崎','高崎市'],['四条畷','四條畷市','四条畷駅'],['霞ケ関駅','霞ケ関駅@東京都','霞ヶ関駅'],['霞ヶ関駅','霞ヶ関駅@埼玉県','霞ケ関駅'],
['大宮市','大宮区@さいたま市','常陸大宮市'],['清水市','清水区@静岡市','土佐清水市'],['京大','京都大学'],['京大前','京都大学'],['usj','ユニバーサル・スタジオ・ジャパン'],
['ディズニー','東京ディズニーランド'],['ららぽーと TOKYO-BAY','ららぽーと TOKYO−BAY North Gate'],['清水寺','清水寺@京都市'],['金閣寺','金閣寺@京都市'],['スカイツリー','東京スカイツリー','押上〈スカイツリー前〉駅','とうきょうスカイツリー駅','!スカイツリー'],['東京スカイツリー駅','とうきょうスカイツリー駅'],['難波駅','難波駅','なんば駅'],['江の島','江の島','!江ノ島'],['江ノ島','江ノ島','!江の島'],['国立競技場','国立競技場','!新国立競技場'],['美ら海水族館','沖縄美ら海水族館','!美ら海水族館'],['日本橋','日本橋@東京都中央区'],['さくら','さくら市','佐倉市']];
(async()=>{const b=await chromium.launch(process.env.OLD?{executablePath:process.env.OLD,args:['--headless','--no-sandbox']}:{});let bad=0;
await Promise.all([[375,812,1],[1280,812,0]].map(async([w,h,m])=>{const c=await b.newContext({viewport:{width:w,height:h},isMobile:!!m,hasTouch:!!m,locale:'ja-JP'});const p=await c.newPage();p.on('pageerror',e=>{bad++;console.log('FAIL js',e.message)});
 await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(()=>localStorage.setItem('fukeiin-intro-v1','1'));await p.goto(U);await p.waitForFunction(()=>window.fk);await p.waitForTimeout(800);
 if(await p.locator('[data-mode=place]:visible').count())await p.locator('[data-mode=place]:visible').first().click();
 const L=()=>p.evaluate(()=>[...document.querySelectorAll('li.cand')].map(l=>[l.querySelector('b').textContent,(l.querySelector('small')||{}).textContent||'']));
 await p.fill('#q','大阪');await p.waitForFunction(()=>document.querySelectorAll('li.cand').length>3,{timeout:15000}).catch(()=>{});await p.waitForTimeout(500);
 for(const [q,a,...o] of T){await p.fill('#q',q);const [n,s]=a.split('@');let l=[];for(let i=0;i<12;i++){await p.waitForTimeout(120);l=await L();if(l[0]&&l[0][0]===n&&(!s||l[0][1].includes(s)||(n.endsWith('駅')))&&o.every(x=>x[0]==='!'?!l.some(y=>y[0]===x.slice(1)):l.some(y=>y[0]===x)))break}
  const ok=l[0]&&l[0][0]===n&&(!s||n.endsWith('駅')||l[0][1].includes(s))&&o.every(x=>x[0]==='!'?!l.some(y=>y[0]===x.slice(1)):l.some(y=>y[0]===x));if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+w+' '+q+(ok?'':' → '+JSON.stringify(l)))}
 /* 🔍 を押した後も使える */for(const [q,n] of [['大阪駅','大阪駅'],['大宮市','大宮区'],['nhk大阪ホール','NHK大阪ホール'],['usj','ユニバーサル・スタジオ・ジャパン（此花区）']]){await p.fill('#q',q);await p.press('#q','Enter');let t='',ok=false;/* 県のデータを読むので待つ */for(let i=0;i<25&&!ok;i++){await p.waitForTimeout(250);t=await p.evaluate(()=>(document.querySelector('#list')||document.body).innerText.slice(0,400));ok=t.includes(n)}if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+w+' 🔍 '+q+(ok?'':' → '+t.replace(/\n/g,'|')))}
 await c.close()}));await b.close();process.exit(bad?1:0)})()
