// 生成した文章の点検（Alice 12-23：上線前に図案の隠しキーワード・図案説明を全部見る。富士見羽沢の「富士山」が誤り）
//   A 固有名詞らしいキーワード（〇〇山・寺・城…）が、図案説明・局名・住所・見どころのどこにも出てこない
//   B 図案説明のカタカナ語と読みが同じで字の違うキーワードがある（フジ→富士山 の型）
//   「怪しい」候補を出すだけで直さない（印面にあって説明にない物は正しい）。図と見比べて直す。
//   node tools/text_check.js http://localhost:8765/index.html out.md
const {chromium}=require('playwright'),fs=require('fs');
const U=(process.argv[2]||'http://localhost:8765/index.html').replace(/#.*/,''),OUT=process.argv[3]||'/tmp/text_check.md';
(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.route(/^(?!http:\/\/localhost)/,r=>r.abort());await p.goto(U+'#japan');await p.waitForTimeout(3000);
const src=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const grab=n=>{const i=src.indexOf('const '+n+'=');if(i<0)throw new Error(n+' が見つからない');const j=src.indexOf('{',i),k=src.indexOf('};',j);return JSON.parse(src.slice(j,k+1))};
const T={KW:grab('MOTIF_KW'),RD:grab('READ_KW'),OD:grab('OWN_DESC')};let WH={};try{WH=grab('WHY')}catch(e){}T.WH=WH;
const R=await p.evaluate(({KW,RD,OD,WH})=>{const hira=t=>t.replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const out={n:0,A:[],B:[],nodesc:0};const PN=/.{2,}(山|岳|寺|神社|神宮|大社|城|橋|川|湖|島|滝|峠|公園|港|岬|温泉)$/;
 for(const id in KW){const o=offById(+id),kw=KW[id];if(!o||!kw)continue;out.n++;const d=(o.d||'')+(OD[o.id]||'');if(!d){out.nodesc++;continue}
  const all=d+o.n+(o.a||'')+(WH[o.id]||''),ws=kw.split(' ');
  for(const w of ws){if(all.includes(w))continue;if(PN.test(w)){const stem=w.replace(/(山|岳|寺|神社|神宮|大社|城|橋|川|湖|島|滝|峠|公園|港|岬|温泉)$/,'');if(!all.includes(stem))out.A.push([o.id,o.n,w,d])}
   const rd=(RD[w]||'').split('|')[0];if(rd&&/[\u4e00-\u9fff]/.test(w)){for(const m of d.match(/[\u30a1-\u30fa]{2,}/g)||[]){const h=hira(m);if(rd!==h&&rd.startsWith(h)&&h.length>=2&&rd.length-h.length<=2&&!/[形印紋花]$/.test(w)&&!all.includes(w.slice(0,2)))out.B.push([o.id,o.n,m+'→'+w,d])}}}}
 return out},T);
const uniq=a=>new Set(a.map(x=>x[0])).size;
const md=['# 生成テキストの点検（怪しい候補。図と見比べて確認）','',`キーワードのある局 ${R.n}（うち図案説明なし ${R.nodesc} は対象外）`,'',
 `## B 読みが同じで字が違う（要確認、誤りの可能性が高い）：${R.B.length}件・${uniq(R.B)}局`,...R.B.map(x=>`- ${x[0]} ${x[1]}：${x[2]}　｜${x[3].slice(0,60)}`),'',
 `## A 固有名詞らしい語が説明にない：${R.A.length}件・${uniq(R.A)}局（印面にあって説明にないだけのことも多い）`,...R.A.map(x=>`- ${x[0]} ${x[1]}：${x[2]}　｜${x[3].slice(0,60)}`)].join('\n');
fs.writeFileSync(OUT,md+'\n');console.log('n',R.n,'A',R.A.length,uniq(R.A),'B',R.B.length,uniq(R.B));console.log(R.B.slice(0,30).map(x=>x[1]+' '+x[2]).join('\n'));await b.close()})();
