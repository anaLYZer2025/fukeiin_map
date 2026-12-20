// 検索の自動回帰テスト：node search_regress.js <repo dir> <out dir>
// 全図案キーワード（漢字・ひらがな・カタカナ）、全局名、全住所（都道府県・市区町村・町名）で検索結果を比べ、異常を一覧にする。
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const REPO=process.argv[2]||'.',OUT=process.argv[3]||'/tmp/regress';fs.mkdirSync(OUT,{recursive:true});
const TEST=function(ADMIN){
 const hira=t=>t.replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const kata=t=>t.replace(/[\u3041-\u3096]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
 const han=t=>{const M={'ア':'ｱ','イ':'ｲ','ウ':'ｳ','エ':'ｴ','オ':'ｵ','カ':'ｶ','キ':'ｷ','ク':'ｸ','ケ':'ｹ','コ':'ｺ','サ':'ｻ','シ':'ｼ','ス':'ｽ','セ':'ｾ','ソ':'ｿ','タ':'ﾀ','チ':'ﾁ','ツ':'ﾂ','テ':'ﾃ','ト':'ﾄ','ナ':'ﾅ','ニ':'ﾆ','ヌ':'ﾇ','ネ':'ﾈ','ノ':'ﾉ','ハ':'ﾊ','ヒ':'ﾋ','フ':'ﾌ','ヘ':'ﾍ','ホ':'ﾎ','マ':'ﾏ','ミ':'ﾐ','ム':'ﾑ','メ':'ﾒ','モ':'ﾓ','ヤ':'ﾔ','ユ':'ﾕ','ヨ':'ﾖ','ラ':'ﾗ','リ':'ﾘ','ル':'ﾙ','レ':'ﾚ','ロ':'ﾛ','ワ':'ﾜ','ヲ':'ｦ','ン':'ﾝ','ァ':'ｧ','ィ':'ｨ','ゥ':'ｩ','ェ':'ｪ','ォ':'ｫ','ッ':'ｯ','ャ':'ｬ','ュ':'ｭ','ョ':'ｮ','ー':'ｰ'};return kata(t).normalize('NFD').split('').map(c=>c==='\u3099'?'ﾞ':c==='\u309a'?'ﾟ':(M[c]||c)).join('')};
 const S=(q,pl)=>{query=q;searchAll=!!pl;chipQuery=false;const r=[];for(const k in DATA)DATA[k].forEach(o=>{if(matchQ(o))r.push(o.id)});return r};
 const byId={};for(const k in DATA)DATA[k].forEach(o=>byId[o.id]=Object.assign({p:k},o));
 const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 const R={motif:[],place:[],admin:[],stats:{}};
 // 1) 図案キーワード
 const kws=new Set();Object.values(MOTIF_KW).forEach(v=>v&&v.split(' ').forEach(k=>kws.add(k)));
 const readOf=k=>(READ_KW[k]?READ_KW[k].split('|'):isKana(k)?[hira(k)]:[]);
 let nq=0;
 for(const k of kws){const K=S(k),rs=readOf(k).filter(r=>isKana(r));const U=new Set();rs.forEach(r=>S(hira(r)).forEach(i=>U.add(i)));if(!rs.length&&readOf(k).length)R.skip=(R.skip||0)+1;
  for(const r of rs){nq++;const H=S(hira(r)),T=S(kata(r)),Z=S(han(r));
   const iss=[];if(!eq(H,T))iss.push('ひらがな≠カタカナ');if(!eq(T,Z))iss.push('半角≠全角');
   const miss=K.filter(i=>!U.has(i));if(miss.length)iss.push('漢字でしか出ない局 '+miss.length+'（'+miss.slice(0,3).map(i=>byId[i].n).join('・')+'）');
   const extra=H.filter(i=>!K.includes(i)),bad=extra.filter(i=>{const ks=(kwOf(i)||[]).concat(typeof cpOf==='function'?cpOf(i):[]);/* 複合語インデックス（MOTIF_CP）の語も、その局の語として数える */KL=false;return !ks.some(x=>readOf(x).map(hira).includes(hira(r)))});
   if(bad.length)iss.push('同音の語がない局が混ざる '+bad.length+'（'+bad.slice(0,3).map(i=>byId[i].n).join('・')+'）');
   if(iss.length)R.motif.push({k,r,kanji:K.length,hira:H.length,kata:T.length,iss:iss.join('／')})}}
 R.stats.motifQueries=nq;R.stats.keywords=kws.size;
 // 2) 局名
 let np=0;
 for(const id in byId){const o=byId[id],rd=READ_OFF[id];if(!rd)continue;np++;
  const qs=[o.n,o.n+'郵便局',hira(rd),kata(rd),han(rd),hira(rd)+'ゆうびんきょく'];const iss=[];
  qs.forEach(q=>{if(!S(q,true).includes(+id))iss.push('「'+q+'」で自局が出ない')});
  const H=S(hira(rd),true),T=S(kata(rd),true);if(!eq(H,T))iss.push('ひらがな≠カタカナ');
  if(iss.length)R.place.push({n:o.n,r:rd,iss:iss.join('／')})}
 R.stats.offices=np;
 // 3) 住所の地名（data/readings.json の admin：都道府県・市・区・郡・町村）
 const adm=new Map(Object.entries(ADMIN));
 let na=0;
 for(const [kj,rd] of adm){if(!rd)continue;na++;const K=S(kj,true),H=S(rd,true),T=S(kata(rd),true);const miss=K.filter(i=>!H.includes(i));const iss=[];const inDesc=miss.filter(i=>{const o=byId[i],t=(READ_ADR[i]||'').split('|');return !(o.n+o.a).includes(kj)||!t.some(x=>x&&rd&&x.startsWith(rd))&&!(o.a.match(new RegExp('(^|[都道府県郡])'+kj))||/区$/.test(kj)&&o.a.match(new RegExp('市'+kj))) });/* 別の市の中の同名の町（綾部市大島町 おおしまちょう ≠ 東京都大島町 おおしままち）は読みが違ってよい */const realMiss=miss.filter(i=>!inDesc.includes(i));
  if(realMiss.length)iss.push('漢字でしか出ない局 '+realMiss.length+'（'+realMiss.slice(0,3).map(i=>byId[i].n).join('・')+'）');if(inDesc.length)R.descOnly=(R.descOnly||[]).concat(inDesc.map(i=>kj+'：'+byId[i].n));if(!eq(H,T))iss.push('ひらがな≠カタカナ');
  R.admin.push({kj,rd,kanji:K.length,hira:H.length,iss:iss.join('／')})}
 R.stats.admin=na;
 // 4) 個別ケース
 R.cases=[['温泉'],['おんせん'],['オンセン'],['おおかみ'],['オオカミ'],['はなのてら'],['ハナノテラ'],['おみずとり'],['オミズトリ'],['きょうとだいがく'],['キョウトダイガク'],['おきしま'],['オキシマ'],['きんかくじ'],['ぎんかくじ'],['ｷﾝｶｸｼﾞ'],['東寺の五重塔'],['とうじのごじゅうのとう'],['梅の花'],['うめのはな'],['お茶'],['おちゃ'],['オチャ'],['茶'],['うめ'],['ウメ'],['亀'],['かめ'],['かめら'],['鶴'],['鹿'],['たぬき'],['あじさい'],['紫陽花'],['しか'],['つる'],['はし'],
  ['八幡市',1],['やわたし',1],['近江八幡市',1],['おうみはちまんし',1],['はちまんし',1],['東区',1],['城東区',1],['大阪市',1],['東大阪市',1],['丹波市',1],['本町',1],['京都',1],['京都市',1],['きょうとし',1],['奈良市',1],['ならし',1],['神戸市',1],['こうべし',1],['大阪市',1],['おおさかし',1],['下京区',1],['しもぎょうく',1],['姫路市',1],['ひめじし',1],['兵庫県',1],['ひょうごけん',1],
  ['京都中央郵便局',1],['きょうとちゅうおう',1],['きょうとちゅうおうゆうびんきょく',1],['きょうと中央郵便局',1],['きょうと中央',1],['京都ちゅうおう',1],['ふしみ稲荷',1],['宇治ばし',1],['ｷｮｳﾄﾁｭｳｵｳ',1]].map(([q,pl])=>{const r=S(q,pl),c={q,mode:pl?'地名':'図案',n:r.length,top:r.slice(0,4).map(i=>byId[i].n).join('・')};if(/[\u3041-\u3096]/.test(q)){const r2=S(kata(q),pl),r3=S(han(q),pl);if(!eq(r,r2)||!eq(r2,r3))c.top+=' ⚠カタカナ'+r2.length+'・半角'+r3.length}return c});
 return R};
(async()=>{const b=await chromium.launch();const p=await b.newPage();
 let html=fs.readFileSync(path.join(REPO,'index.html'),'utf8');html=html.replace('function viewJapan(){','window.__REG='+TEST.toString()+';\nfunction viewJapan(){');
 await p.route(/.*/,async r=>{const u=new URL(r.request().url());if(u.hostname!=='t.local')return r.abort();const f=u.pathname==='/'?'index.html':u.pathname.slice(1);if(f==='index.html')return r.fulfill({body:html,contentType:'text/html'});const fp=path.join(REPO,f);if(fs.existsSync(fp))return r.fulfill({body:fs.readFileSync(fp)});return r.abort()});
 p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://t.local/');await p.waitForTimeout(1500);
 const ADMIN=JSON.parse(fs.readFileSync(path.join(REPO,'data/readings.json'),'utf8')).admin;const R=await p.evaluate(a=>__REG(a),ADMIN);fs.writeFileSync(path.join(OUT,'regress.json'),JSON.stringify(R,null,1));
 const bad=a=>a.filter(x=>x.iss);let md=`# 検索 自動回帰テスト\n\n- 図案キーワード ${R.stats.keywords} 語・読み ${R.stats.motifQueries} 通り（漢字／ひらがな／カタカナ／半角カナ）\n- 局名 ${R.stats.offices} 局（漢字／+郵便局／ひらがな／カタカナ／半角／+ゆうびんきょく）\n- 住所の地名 ${R.stats.admin} 件（都道府県・市区町村・区）\n- 読みに英数字・記号を含むため対象外の語 ${R.skip||0} 語\n- 漢字の方が多い局（問題なし：図案説明の中の地名、または「近江八幡市」の中の「八幡市」のような文字の部分一致）：${(R.descOnly||[]).join('、')}\n\n## 異常の件数\n| 項目 | 異常 |\n|---|---:|\n| 図案 | ${bad(R.motif).length} |\n| 局名 | ${bad(R.place).length} |\n| 住所の地名 | ${bad(R.admin).length} |\n\n`;
 md+=`## 個別ケース\n| 検索語 | タブ | 件数 | 先頭 |\n|---|---|---:|---|\n`+R.cases.map(c=>`| ${c.q} | ${c.mode} | ${c.n} | ${c.top} |`).join('\n')+'\n\n';
 md+=`## 図案の異常\n| 語 | 読み | 漢字 | ひら | カタ | 内容 |\n|---|---|---:|---:|---:|---|\n`+bad(R.motif).map(x=>`| ${x.k} | ${x.r} | ${x.kanji} | ${x.hira} | ${x.kata} | ${x.iss} |`).join('\n')+'\n\n';
 md+=`## 局名の異常\n| 局名 | 読み | 内容 |\n|---|---|---|\n`+bad(R.place).map(x=>`| ${x.n} | ${x.r} | ${x.iss} |`).join('\n')+'\n\n';
 md+=`## 住所の地名の異常\n| 地名 | 読み | 漢字 | ひら | 内容 |\n|---|---|---:|---:|---|\n`+bad(R.admin).map(x=>`| ${x.kj} | ${x.rd} | ${x.kanji} | ${x.hira} | ${x.iss} |`).join('\n')+'\n';
 fs.writeFileSync(path.join(OUT,'REPORT.md'),md);console.log(md.split('## 図案の異常')[0]);await b.close()})();
