// 検索の回帰テスト（分割・再開できる版）。サイトと同じ検索（matchQ）で実際に検索して確かめる。
//   node tools/regress/search_shard.js <repo> <out dir> [--shard i/N] [--prefs 24,26] [--sample 30] [--seed 1]
//   --shard i/N   全チェックを N 等分した i 番目（0 始まり）だけ。Actions で並列に走らせる用。
//   --prefs       その県に関わるチェックは全部（加えた・直した県の毎回テスト）。
//   --keys m|亀山,a|明和町  その語だけ（直したかの確認用）
//   --sample n    それ以外の県は 1 県 n 個ずつ（図案語・局名それぞれ）。seed 固定で毎回同じ、seed を変えると入れ替わる。
//                 --prefs も --sample もなければ全部（夜の全量）。
// 結果は <out>/shard_i.jsonl に少しずつ追記する。途中で止まっても同じコマンドで続きから走る（同じ index.html のときだけ）。
// まとめ：node tools/regress/search_report.js <out> [--baseline <前回の out>] → REPORT.md。未実行が 1 つでもあれば「未完了」。
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),crypto=require('crypto');
const argv=process.argv.slice(2),REPO=argv[0]||'.',OUT=argv[1]||'/tmp/sreg';const opt=k=>{const i=argv.indexOf('--'+k);return i<0?null:argv[i+1]};
const KEYS=(opt('keys')||'').split(',').filter(Boolean);const [SI,SN]=(opt('shard')||'0/1').split('/').map(Number),PREFS=(opt('prefs')||'').split(',').filter(Boolean).map(Number),SAMPLE=+(opt('sample')||0),SEED=+(opt('seed')||1);
fs.mkdirSync(OUT,{recursive:true});
const html0=fs.readFileSync(path.join(REPO,'index.html'),'utf8');const VER=crypto.createHash('sha1').update(html0).digest('hex').slice(0,12);
const PAGE=function(){
 const hira=t=>t.replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const kata=t=>t.replace(/[\u3041-\u3096]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
 const han=t=>{const M={'ア':'ｱ','イ':'ｲ','ウ':'ｳ','エ':'ｴ','オ':'ｵ','カ':'ｶ','キ':'ｷ','ク':'ｸ','ケ':'ｹ','コ':'ｺ','サ':'ｻ','シ':'ｼ','ス':'ｽ','セ':'ｾ','ソ':'ｿ','タ':'ﾀ','チ':'ﾁ','ツ':'ﾂ','テ':'ﾃ','ト':'ﾄ','ナ':'ﾅ','ニ':'ﾆ','ヌ':'ﾇ','ネ':'ﾈ','ノ':'ﾉ','ハ':'ﾊ','ヒ':'ﾋ','フ':'ﾌ','ヘ':'ﾍ','ホ':'ﾎ','マ':'ﾏ','ミ':'ﾐ','ム':'ﾑ','メ':'ﾒ','モ':'ﾓ','ヤ':'ﾔ','ユ':'ﾕ','ヨ':'ﾖ','ラ':'ﾗ','リ':'ﾘ','ル':'ﾙ','レ':'ﾚ','ロ':'ﾛ','ワ':'ﾜ','ヲ':'ｦ','ン':'ﾝ','ァ':'ｧ','ィ':'ｨ','ゥ':'ｩ','ェ':'ｪ','ォ':'ｫ','ッ':'ｯ','ャ':'ｬ','ュ':'ｭ','ョ':'ｮ','ー':'ｰ'};return kata(t).normalize('NFD').split('').map(c=>c==='\u3099'?'ﾞ':c==='\u309a'?'ﾟ':(M[c]||c)).join('')};
 /* サイトの検索そのもの：query／searchAll をセットして全国の全局に matchQ（県ごとに分けても全国を検索＝他県の同名も残る） */
 const S=(q,pl)=>{query=q;searchAll=!!pl;chipQuery=false;const r=[];for(const k in DATA)DATA[k].forEach(o=>{if(matchQ(o))r.push(o.id)});return r};
 const EQ_MIX=[['雪だるま','雪達磨','ゆき達磨','雪ダルマ','ゆきだるま'],['こいのぼり','鯉のぼり','鯉幟','コイノボリ','こい幟'],['達磨','だるま','ダルマ'],['蜜柑','みかん','ミカン'],['玩具','おもちゃ','オモチャ'],['甘藷','さつまいも','サツマイモ','さつま芋','薩摩芋']];
 const byId={};for(const k in DATA)DATA[k].forEach(o=>byId[o.id]=Object.assign({p:+k},o));
 const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 const fnv=a=>{let h=2166136261;for(const x of a){h^=x;h=Math.imul(h,16777619)>>>0}return a.length+':'+h.toString(36)};
 const readOf=k=>(READ_KW[k]?READ_KW[k].split('|'):isKana(k)?[hira(k)]:[]);
 const CASES=[['温泉'],['おんせん'],['オンセン'],['おおかみ'],['オオカミ'],['はなのてら'],['ハナノテラ'],['おみずとり'],['オミズトリ'],['きょうとだいがく'],['キョウトダイガク'],['おきしま'],['オキシマ'],['きんかくじ'],['ぎんかくじ'],['ｷﾝｶｸｼﾞ'],['東寺の五重塔'],['とうじのごじゅうのとう'],['梅の花'],['うめのはな'],['お茶'],['おちゃ'],['オチャ'],['茶'],['うめ'],['ウメ'],['亀'],['かめ'],['かめら'],['鶴'],['鹿'],['たぬき'],['あじさい'],['紫陽花'],['しか'],['つる'],['はし'],['火祭り'],['ひまつり'],['舞鶴'],['梅田'],
  ['八幡市',1],['やわたし',1],['近江八幡市',1],['おうみはちまんし',1],['はちまんし',1],['東区',1],['城東区',1],['大阪市',1],['東大阪市',1],['丹波市',1],['本町',1],['京都',1],['京都市',1],['きょうとし',1],['奈良市',1],['ならし',1],['神戸市',1],['こうべし',1],['おおさかし',1],['下京区',1],['しもぎょうく',1],['姫路市',1],['ひめじし',1],['兵庫県',1],['ひょうごけん',1],['鹿児島',1],['かごしま',1],['府中',1],['伊達',1],
  ['京都中央郵便局',1],['きょうとちゅうおう',1],['きょうとちゅうおうゆうびんきょく',1],['きょうと中央郵便局',1],['きょうと中央',1],['京都ちゅうおう',1],['ふしみ稲荷',1],['宇治ばし',1],['ｷｮｳﾄﾁｭｳｵｳ',1]];
 /* ---- 書き方の全数チェック（s＝語ごと、h＝同じ読みの語どうし） ---- */
 const SPD=window.__SPD.words,SPX=window.__SPD.except,SPH=window.__SPD.homonyms;const sc=new Map(),SS=q=>{const a=mqOf(q);let r=sc.get(a);if(!r){r=S(q);if(sc.size>4000)sc.clear();sc.set(a,r)}return r},mqOf=q=>qAlias(kstrict(qNorm(q)));
 let _spr=null;const spReads=()=>{if(!_spr){_spr=new Map();const seen=new Set();Object.values(MOTIF_KW).forEach(v=>v&&v.split(' ').forEach(k=>{if(seen.has(k))return;seen.add(k);readOf(k).slice(0,1).forEach(r=>{r=hira(r);if(!_spr.has(r))_spr.set(r,[]);_spr.get(r).push(k)})}))}return _spr};
 /* 普通のヘボン式（サイトの変換とは別に書いたもの）。長音は「ou」のまま・ō・省略の3通り */
 const HB={し:'shi',ち:'chi',つ:'tsu',ふ:'fu',じ:'ji',ぢ:'ji',づ:'zu',を:'o',ん:'n',ゔ:'vu',や:'ya',ゆ:'yu',よ:'yo',わ:'wa'};['aあいうえお','kかきくけこ','sさ_すせそ','tた__てと','nなにぬねの','hはひ_へほ','mまみむめも','rらりるれろ','gがぎぐげご','zざ_ずぜぞ','dだ__でど','bばびぶべぼ','pぱぴぷぺぽ'].forEach(r=>[...r.slice(1)].forEach((c,i)=>{if(c!=='_')HB[c]=(r[0]==='a'?'':r[0])+'aiueo'[i]}));
 const hep=k=>{let o='',q='';const s=[...k];for(let i=0;i<s.length;i++){let c=s[i],b=HB[c];if(c==='っ'){q=1;continue}if(c==='ー'){o+=o.slice(-1);continue}if(!b)return null;const y='ゃゅょ'.indexOf(s[i+1]||'-');if(y>=0){b=/^(sh|ch|j)i$/.test(b)?b.slice(0,-1)+'auo'[y]:b.slice(0,-1)+'y'+'auo'[y];i++}else if('ぁぃぅぇぉ'.includes(s[i+1]||'-'))return null;if(q){b=(b.startsWith('ch')?'t':b[0])+b;q=''}o+=b}return o};
 let _rev=null;const REVG=c=>{if(!_rev){_rev=new Map();VAR_C.forEach((to,fr)=>{if(!_rev.has(to))_rev.set(to,[]);_rev.get(to).push(fr)})}return _rev.get(c)};
 const spForms=w=>{const f=new Set(SPD[w]||[]);[0,1,2].forEach(n=>f.add([...w].map(c=>{const r=REVG(c);return r?r[Math.min(n,r.length-1)]:c}).join('')));if(/[\u4e00-\u9fff][ヶケ][\u4e00-\u9fff]/.test(w))'ヶケが'.split('').forEach(x=>f.add(w.replace(/([\u4e00-\u9fff])[ヶケ](?=[\u4e00-\u9fff])/g,'$1'+x)));
  if(!isKana(w)&&hasKana(w)){f.add(hira(w));f.add(kata(w))}SYN.concat(MOTIF_EQ).forEach(g=>{if(g.length>1&&g.includes(w))g.forEach(x=>f.add(x))});f.delete(w);return [...f].filter(x=>!isKana(x))};
 const spRun=(t,k)=>{const iss=[];let n=0,h=0,forms=1;
  if(t==='h'){const ws=spReads().get(k),rs=ws.map(SS.bind(null)),K=SS(k),KS=new Set(K);n=K.length;const ok=new Set((SPH[k]||'').split(' '));
   ws.forEach((w,i)=>{if(!(SPX[w]||{})[k]&&rs[i].some(x=>!KS.has(x)))iss.push('「'+w+'」にあって、かなで出ない局')});
   const g=[];ws.forEach((w,i)=>{if(isKana(w))return;const s=rs[i].join();if(!g.some(x=>x.s===s))g.push({w,s})});if(g.length>1)g.filter(x=>!ok.has(x.w)).forEach(x=>iss.push('同じ読みで件数が違う（同じ物なら MOTIF_EQ、別の物なら spellings.json の homonyms）：'+x.w))}
  else{const A=SS(k),AS=new Set(A),kn=isKana(k),own=kn?A.filter(i=>(kwOf(i)||[]).includes(k)):A;n=A.length;const X=SPX[k]||{};
   spForms(k).forEach(f=>{if(X[f]||ONE_W.has(f))return;forms++;const B=SS(f),BS=new Set(B);if(own.some(i=>!BS.has(i))||B.some(i=>!AS.has(i)))iss.push(f+' '+B.length+'（'+k+' '+n+'）')});
   readOf(k).slice(0,1).forEach(r=>{r=hira(r);if([...r].length<2&&!CAT_Q[r]||X[r])return;const H=SS(r),HS=new Set(H),T=SS(kata(r));forms+=2;const U=new Set(H);readOf(k).slice(1).forEach(x=>SS(hira(x)).forEach(i=>U.add(i)));if(A.some(i=>!U.has(i)))iss.push(r+' '+H.length+'（'+k+' '+n+'）');if(!eq(H,T))iss.push('ひらがな≠カタカナ '+r);
    const e=hep(r);if(!e||e.length<2)return;[e,e.replace(/ou|oo/g,'ō').replace(/uu/g,'ū'),e.replace(/ou|oo/g,'o').replace(/uu/g,'u')].forEach((x,j)=>{if(X[x])return;forms++;const to=mqOf(x);if(to===r)return;/* 別の読みに行った：同じつづりになる別の語（とり／とおり）があるときだけ可 */if(j&&to!==x)return;const B=SS(x);if(!eq(B,H))iss.push(x+' '+B.length+'（'+r+' '+H.length+'）→'+to)})})}
  return{t,k,h:n+':'+forms,n,iss}};
 let _hal=null;const hepAll=()=>{if(!_hal){_hal=new Map();const rs=new Set([...spReads().keys(),...Object.keys(CAT_Q).filter(isKana).map(hira)]);MOTIF_EQ.concat(SYN).forEach(g=>g.forEach(w=>isKana(w)&&rs.add(hira(w))));Object.values(READ_KW).forEach(v=>v.split('|').forEach(r=>rs.add(r)));rs.forEach(r=>{const e=hep(r);if(e)new Set([e.replace(/ou|oo/g,'ō').replace(/uu/g,'ū'),e.replace(/ou|oo/g,'o').replace(/uu/g,'u')]).forEach(x=>_hal.set(x,(_hal.get(x)||0)+1))})}return _hal};
 window.__READY=()=>Object.keys(DATA).length;
 window.__PLAN=ADMIN=>{const C=[];
  const kwP=new Map();for(const id in MOTIF_KW){const v=MOTIF_KW[id];if(!v||!byId[id])continue;v.split(' ').forEach(k=>{if(!kwP.has(k))kwP.set(k,new Set());kwP.get(k).add(byId[id].p)})}
  [...kwP.keys()].sort().forEach(k=>C.push({t:'m',k,p:[...kwP.get(k)].sort((a,b)=>a-b)}));
  Object.keys(byId).map(Number).sort((a,b)=>a-b).forEach(id=>{if(READ_OFF[id])C.push({t:'o',k:String(id),p:[byId[id].p]})});
  const offs=Object.values(byId);Object.keys(ADMIN).sort().forEach(kj=>{if(!ADMIN[kj])return;const ps=new Set();offs.forEach(o=>{if(o.a.includes(kj))ps.add(o.p)});C.push({t:'a',k:kj,p:[...ps].sort((a,b)=>a-b)})});
  CASES.forEach(([q,pl])=>C.push({t:'c',k:q+(pl?'\t1':''),p:[]}));
  /* 表記ゆれ（MOTIF_EQ）：同じ組の書き方はどれでも同じ局が出る。漢字かな混じり（ゆき達磨＝雪だるま）も */
  /* 書き方の全数チェック（Alice 12-26：イカ31・烏賊11・ika 0）。登録済みの組ではなく、図案の語ぜんぶから書き方を作って比べる */
  [...kwP.keys()].sort().forEach(k=>C.push({t:'s',k,p:[...kwP.get(k)].sort((a,b)=>a-b)}));spReads().forEach((ws,r)=>{if(ws.length>1)C.push({t:'h',k:r,p:[]})});
  MOTIF_EQ.forEach(g=>C.push({t:'e',k:g.join('/'),p:[]}));EQ_MIX.forEach(g=>C.push({t:'e',k:g.join('/'),p:[]}));
  /* ていねいな言い方：左の語と右の言い方で同じ局が出る。| の後ろは、右の方が多くてもよい（同音・同義の語を足す） */
  if(typeof polAlt==='function')['墓/お墓/おはか/御墓/墓地/墓所','茶/お茶','堂/お堂','面/お面','遍路/お遍路/お遍路さん/おへんろさん','観音/観音様/観音さま/観音さん','地蔵/お地蔵さん/お地蔵様/おじぞうさま','大仏/大仏さん/大仏様','寺/お寺/お寺さん/寺院','稲荷/お稲荷さん/おいなりさん','猿/お猿さん/おさるさん','馬/お馬さん','象/ゾウさん/ぞうさん','太陽/お日様/おひさま','仏像/仏様/ほとけさま','舞妓/舞妓さん/まいこさん','芭蕉/芭蕉さん','城/お城','月/お月様','神社/お宮さん|','雛人形/お雛様/おひなさま|'].forEach(k=>C.push({t:'p',k,p:[]}));
  if(typeof polAlt==='function')['お龍/龍','お馬/馬','お釜/釜','おわら/わら','御前山/前山','御崎港/崎港','ふじさん/藤','蓮華/れんげ松','地蔵/地蔵倉'].forEach(k=>C.push({t:'p',k:'≠'+k,p:[]}));if(typeof hvHit==='function')C.push({t:'p',k:'?かき',p:[]});
  /* 空白は「と」と同じ（Alice 12-27）：半角・全角・続いた空白、語の順番が違っても同じ局。続けて書いた語（桜橋）と、図案の語にならない区切り（富 士 山）は今までどおり */
  if(typeof qSpace==='function'){const and=(a,b)=>[a+'と'+b,b+'と'+a,a+' '+b,b+' '+a,a+'　'+b,b+'　 '+a+' ',a+' と '+b,a+'と '+b,a+' と'+b].join('/');
   '富士山と桜 富士山と新幹線 富士山と湖 富士山と鳥居 富士山と松 富士山と海 桜と城 電車と桜 桜と神社 桜と橋 桜と寺 桜と菜の花 桜と五重塔 梅と鶯 月と兎 月とススキ 花火と橋 紅葉と寺 鹿と鳥居 鹿と紅葉 鹿と大仏 鳥居と海 船と灯台 船と橋 山と川 海と山 山と湖 電車と橋 鉄道と駅 駅と蒸気機関車 飛行機と空港 鶴と亀 犬と猫 馬と桜 熊と鮭 牛と牧場 向日葵と太陽 寺と五重塔 神社と鳥居 城と松'.split(' ').forEach(x=>{const [a,b]=x.split('と');C.push({t:'p',k:and(a,b)+(S(a+'と'+b).length?'':'|0'),p:[]})});
   ['富士山 桜/fujisan sakura/さくら ふじさん/富士山 櫻','桜 富士山 橋/橋 桜 富士山/富士山と桜と橋','桜/桜 桜/桜 と/と 桜','富士山/富 士 山','大阪城/大阪 城/大 阪 城','金閣寺/金閣 寺/寺 金閣','カブトムシ/かぶと虫/カブト虫/兜虫','菜の花/菜 の 花'].forEach(k=>C.push({t:'p',k,p:[]}));
   /* 2つ以上の語＝それぞれの語だけで探した局の重なり、ちょうど（Alice・GPT ZZ329）。書き方・順番も同じ。先頭が ∩ */
   if(typeof qSplit==='function'){const T=new Map();Object.values(MOTIF_KW).forEach(v=>v&&new Set(v.split(' ')).forEach(k=>T.set(k,(T.get(k)||0)+1)));const W=[...T].filter(([k,n])=>n>=25&&!/[のとや、・,]/.test(k)).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);let r=7;const nx=()=>W[(r=(r*48271)%2147483647)%W.length],P=new Set();while(P.size<150){const a=nx(),b=nx();if(a!==b)P.add(a+'/'+b)}
    ['山/川','富士山/湖','富士山/海','桜/城','桜/神社','桜/寺','鳥居/海','船/灯台','船/橋','海/山','山/湖','鉄道/駅','飛行機/空港','寺/五重塔','神社/鳥居','城/松','山/川/海','桜/お城','お墓/お花','観音様/お寺','やま/川','お墓/桜','花/鳥/山','動物/木','人物/祭り','イカ/ふね',...P].forEach(k=>C.push({t:'p',k:'∩'+k,p:[]}))}
   ['桜橋/桜 橋'].forEach(k=>C.push({t:'p',k:'≠'+k,p:[]}))}
  /* 大分類（MOTIF_CAT）：分類で探すと、その分類の語を持つ局が全部出る。別名は同じ結果。「〇〇の木」は〇〇の局を全部含み、木の絵の局が先 */
  Object.keys(MOTIF_CAT.w||{}).forEach(c=>C.push({t:'k',k:c,p:[]}));['桜の木','松の木','梅の木','もみじの木','サクラの木','さくらのき'].forEach(q=>C.push({t:'k',k:q,p:[]}));
  return C};
 window.__RUN=(checks,ADMIN)=>checks.map(c=>{const iss=[];let h='',n=0;try{
  if(c.t==='m'){const k=c.k,K=S(k);h=fnv(K);n=K.length;const rs=readOf(k).filter(r=>isKana(r));const U=new Set();rs.forEach(r=>S(hira(r)).forEach(i=>U.add(i)));
   if(K.length===0)iss.push('漢字で 0 件（その語を持つ局が出ない）');
   /* 仕様：かなの「あそ」「かめやま」も 〇〇山・〇〇城 などの頭だけで当たる（motifPlan の PSR）。その局は「同音の語がない」に数えない */
   const PSR={'寺':['じ','てら','でら'],'神社':['じんじゃ'],'神宮':['じんぐう'],'大社':['たいしゃ'],'八幡宮':['はちまんぐう'],'城':['じょう','しろ'],'山':['さん','やま','ざん','せん']},kpsx=(x,r)=>{const sx=Object.keys(PSR).find(s=>x.endsWith(s)&&x.length>s.length);return !!sx&&readOf(x).map(hira).some(y=>y.startsWith(r)&&PSR[sx].includes(y.slice(r.length)))};
   for(const r of rs){const H=S(hira(r)),T=S(kata(r)),Z=S(han(r));
    if(!eq(H,T))iss.push(r+'：ひらがな≠カタカナ');if(!eq(T,Z))iss.push(r+'：半角≠全角');
    /* かなが大分類の名前でもある時（ふね＝船・舟）は、その分類の局が足されるのが仕様 */const cq=typeof CAT_Q!=='undefined'&&CAT_Q[hira(r)],CM=new Set(cq?S(cq):[]);const extra=H.filter(i=>!K.includes(i)),bad=extra.filter(i=>{if(CM.has(i))return false;const ks=(kwOf(i)||[]).concat(typeof cpOf==='function'?cpOf(i):[]);return !ks.some(x=>readOf(x).map(hira).includes(hira(r))||kpsx(x,hira(r)))});
    if(bad.length)iss.push(r+'：同音の語がない局が混ざる '+bad.length+'（'+bad.slice(0,3).map(i=>byId[i].n).join('・')+'）')}
   /* 仕様：漢字の「清水」「阿蘇」などは 〇〇寺・〇〇山 などを持つ局も足す（motifPlan の PSX）。かなの方は読みで足すので、ずれる局は「漢字でしか出ない」に数えない */
   const PSX=['寺','神社','神宮','大社','八幡宮','城','山'],kq=kstrict(qNorm(k)),kqs=[kq,...(typeof polAlt==='function'&&polAlt(kq)||[])],/* 「御薬師様」→「薬師」のように、もとの語で足す 〇〇寺・〇〇山 も同じ扱い */psx=i=>{const ks=kwOf(i)||[];return kqs.some(w=>PSX.some(x=>kwEq(ks,w+x)))};
   const miss0=K.filter(i=>!U.has(i)),miss=miss0.filter(i=>!psx(i));if(rs.length&&miss.length)iss.push('漢字でしか出ない局 '+miss.length+'（'+miss.slice(0,3).map(i=>byId[i].n).join('・')+'）')}
  else if(c.t==='o'){const id=+c.k,o=byId[id],rd=READ_OFF[id];[o.n,o.n+'郵便局',hira(rd),kata(rd),han(rd),hira(rd)+'ゆうびんきょく'].forEach(q=>{if(!S(q,true).includes(id))iss.push('「'+q+'」で自局が出ない')});
   const H=S(hira(rd),true),T=S(kata(rd),true);if(!eq(H,T))iss.push('ひらがな≠カタカナ');const N=S(o.n,true);h=fnv(N);n=N.length}
  else if(c.t==='a'){const kj=c.k,rd=ADMIN[kj];const K=S(kj,true),H=S(rd,true),T=S(kata(rd),true);h=fnv(K);n=K.length;
   const miss=K.filter(i=>!H.includes(i)),realMiss=miss.filter(i=>{const o=byId[i],t=(READ_ADR[i]||'').split('|');return (o.n+o.a).includes(kj)&&(t.some(x=>x&&x.startsWith(rd))||o.a.match(new RegExp('(^|[都道府県郡])'+kj))||/区$/.test(kj)&&o.a.match(new RegExp('市'+kj)))});
   if(realMiss.length)iss.push('漢字でしか出ない局 '+realMiss.length+'（'+realMiss.slice(0,3).map(i=>byId[i].n).join('・')+'）');if(!eq(H,T))iss.push('ひらがな≠カタカナ')}
  else if(c.t==='s'||c.t==='h'){const R=spRun(c.t,c.k);h=R.h;n=R.n;iss.push(...R.iss)}
  else if(c.t==='e'){/* 漢字・混じりの書き方はすべて同じ結果。かなだけの書き方は同音の別の語（ビワ＝琵琶、カシ＝菓子）も出るので、漢字の結果を全部含めば可 */const ws=c.k.split('/'),rs=ws.map(w=>S(w)),kn=ws.map(w=>isKana(w)),b0=ws.findIndex((w,i)=>!kn[i]),base=rs[b0<0?0:b0];h=fnv(base);n=base.length;if(!rs.every((r,i)=>kn[i]&&b0>=0?base.every(x=>r.includes(x)):eq(r,base)))iss.push('書き方で結果が違う：'+ws.map((w,i)=>w+' '+rs[i].length).join('・'))}
  else if(c.t==='p'&&c.k[0]==='?'){/* 「もしかして？」の選択肢と、その漢字で直接探した結果が同じ局（柿と牡蠣が混ざらない。ZZ241） */const q=c.k.slice(1),A=S(q);h=fnv(A);n=A.length;HOMO[q].forEach(([w,re])=>{const X=A.filter(i=>hvHit(byId[i],re)),B=S(w);if(!eq([...X].sort((a,b)=>a-b),[...B].sort((a,b)=>a-b)))iss.push('「'+w+'」選択肢 '+X.length+' 件・直接 '+B.length+' 件')})}
  else if(c.t==='p'&&c.k[0]==='∩'){const ws=c.k.slice(1).split('/'),X=ws.slice(1).reduce((a,w)=>{const B=new Set(S(w));return a.filter(i=>B.has(i))},[...S(ws[0])]).sort((a,b)=>a-b);h=fnv(X);n=X.length;const rv=[...ws].reverse();[ws.join('と'),ws.join(' '),ws.join('　'),rv.join('と'),rv.join(' '),ws.join(' と ')].forEach(q=>{const A=[...S(q)].sort((a,b)=>a-b);/* 重なりが0件の時は、つなげた1語で探すことがある（金閣 寺） */if(n&&!eq(A,X))iss.push('「'+q+'」 '+A.length+' 件・重なり '+n+' 件')})}
  else if(c.t==='p'){const ne=c.k[0]==='≠',more=c.k.endsWith('|'),z=c.k.endsWith('|0'),ws=c.k.replace(/^≠|\|0?$/g,'').split('/'),A=S(ws[0]);h=fnv(A);n=A.length;if(!n&&!z)iss.push('0 件');
   ws.slice(1).forEach(w=>{const B=S(w),X=new Set(B);if(ne){if(eq(A,B)||B.length&&B.every(i=>A.includes(i)))iss.push('「'+w+'」と混ざる')}else if(more?A.some(i=>!X.has(i)):!eq(A,B))iss.push('「'+w+'」'+B.length+' 件（「'+ws[0]+'」'+n+' 件）')})}
  else if(c.t==='k'){const R=S(c.k),RS=new Set(R);h=fnv(R);n=R.length;const nm=a=>a.length+'（'+a.slice(0,3).map(i=>byId[i].n).join('・')+'）';
   if(MOTIF_CAT.w[c.k]){const W=new Set(MOTIF_CAT.w[c.k].join(' ').split(' ')),x0=(MOTIF_CAT.x||{}),mem=i=>(kwOf(i)||[]).some(k=>W.has(k)&&((x0[i]||{})[c.k]||{})[k]!==0),ids=Object.keys(byId).map(Number);
    const miss=ids.filter(i=>mem(i)&&!RS.has(i));if(miss.length)iss.push('分類の語があるのに出ない局 '+nm(miss));
    const ext=R.filter(i=>!mem(i)&&!((MOTIF_CAT.u||{})[c.k]||[]).some(u=>catT(i,kwOf(i)||[],u)>0)&&!Object.values((x0[i]||{})[c.k]||{}).some(v=>v>0)&&!kwEq((kwOf(i)||[]).concat(cpOf(i)),c.k));if(ext.length)iss.push('分類の語がない局が混ざる '+nm(ext));
    /* ほかの分類をまるごと含む大分類（食べ物 ⊇ 果物・野菜 など） */((MOTIF_CAT.u||{})[c.k]||[]).forEach(u=>{const m=S(u).filter(i=>catT(i,kwOf(i)||[],u)>0&&!RS.has(i));if(m.length)iss.push(u+'の局が足りない '+m.length)});
    Object.keys(CAT_Q).filter(q=>CAT_Q[q]===c.k).forEach(q=>{if(!eq(S(q),R))iss.push('「'+q+'」の結果が違う')});
    query=c.k;searchAll=false;const rk=i=>mRank(byId[i]);if(!R.some(i=>rk(i)===0)||R.some(i=>!(c.k==='動物'?[0,1,2,3]:[0,1,2]).includes(rk(i))))iss.push('並びの段階がおかしい');
    /* 動物：隅に小さく描かれた局（MOTIF_CAT.s）は、主役の局より必ず後 */if(c.k==='動物'){const sd=(MOTIF_CAT.s||'').split(' ').map(Number).filter(i=>RS.has(i)&&rk(i)===0);if(sd.length||!MOTIF_CAT.s)iss.push('隅の動物が主役と同じ段階 '+nm(sd))}
    const own={'木':['桜島','ヤマボウシ形'],'動物':['坂本龍馬','馬頭観音','絵馬','狛犬','獅子舞','花火'],'鳥':['鳥居','舞鶴'],'虫':['虫送り'],'花':['花火','花笠'],'神様':['神社','神楽','神輿','龍神温泉','自由の女神'],'仏教':['仏経山','天主堂','修道院','病院'],'鉄道':['道の駅','三味線','子午線','ガードレール','ロープウェイ','水平線'],'船':['雪舟','紙風船','荒船山','船形山','舟形','軍艦島','船通山'],'飛行機':['蓄音機','巻上機','ロケット'],'乗り物':['水車','山車','風車','オニバス'],'山':['曳山','でか山','山車','鉱山','登山','梅川'],'海':['桜島形','海苔','海老','雲海','樹海','北海道','鳥海山','成田空港','横浜団地'],'川':['梅川','天の川','市川花火大会','谷川岳','関門海峡'],'湖':['魚沼','干潟','池'],'滝':['鳴滝ダム','滝山城跡','滝桜'],'建物':['蔵王','宮本武蔵','蜃気楼','マンホール','橋','鳴門の渦'],'城':['赤城山','結城紬','城下町','城跡','宮城球場','茨城大学'],'寺':['定禅寺通','中禅寺湖','寝物語の里'],'神社':['神社港','狛犬','神楽'],'人物':['水芭蕉','仏像','ハチ公像','芭蕉','稚児橋'],'祭り':['花火','太鼓','鬼瓦','太鼓橋','提灯','蒲鉾','盆栽','鯉のぼり'],'伝説':['鬼瓦','恐竜','天竜川','坂本龍馬','竜王山','シーサー']}[c.k]||[];own.forEach(w=>{if(W.has(w))iss.push('入れてはいけない語 '+w)})}
   else{const b=S(c.k.replace(/の[木き]$/,'')).filter(i=>!RS.has(i));if(b.length)iss.push('〇〇だけの局が抜ける '+nm(b))}}
  else if(c.t==='c'){const [q,pl]=c.k.split('\t');const r=S(q,!!pl);h=fnv(r);n=r.length;if(/[\u3041-\u3096]/.test(q)){const r2=S(kata(q),!!pl),r3=S(han(q),!!pl);if(!eq(r,r2)||!eq(r2,r3))iss.push('カタカナ'+r2.length+'・半角'+r3.length+'（ひらがな'+r.length+'）')}}
 }catch(e){iss.push('例外 '+e.message)}return{t:c.t,k:c.k,h,n,iss}});
};
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
(async()=>{const t0=Date.now();const b=await chromium.launch();const p=await b.newPage();
 const html=html0.replace('function viewJapan(){','window.__SPD='+fs.readFileSync(path.join(__dirname,'spellings.json'),'utf8')+';('+PAGE.toString()+')();\nfunction viewJapan(){');
 await p.route(/.*/,async r=>{const u=new URL(r.request().url());if(u.hostname!=='t.local')return r.abort();const f=u.pathname==='/'?'index.html':u.pathname.slice(1);if(f==='index.html')return r.fulfill({body:html,contentType:'text/html'});const fp=path.join(REPO,f);if(fs.existsSync(fp))return r.fulfill({path:fp});return r.abort()});
 p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://t.local/');await p.waitForFunction(()=>window.__READY&&window.__READY()>40,null,{timeout:60000});await p.waitForTimeout(1000);
 const ADMIN=JSON.parse(fs.readFileSync(path.join(REPO,'data/readings.json'),'utf8')).admin;
 let C=await p.evaluate(a=>__PLAN(a),ADMIN);
 // 選ぶ：--prefs の県に関わるもの全部 ＋ 個別ケース ＋ ほかの県から 1 県 n 個（図案・局名それぞれ）
 if(PREFS.length||SAMPLE){const R=rnd(SEED),keep=new Set();C.forEach((c,i)=>{if(c.t==='c'||c.t==='e'||c.t==='h'||c.t==='k'||c.t==='p'||c.p.some(x=>PREFS.includes(x))||(c.t==='a'&&!SAMPLE))keep.add(i)});
  if(SAMPLE)for(let k=1;k<=47;k++){if(PREFS.includes(k))continue;for(const t of ['m','o','a','s']){const idx=C.map((c,i)=>c.t===t&&c.p.includes(k)?i:-1).filter(i=>i>=0);for(let j=idx.length-1;j>0;j--){const r=Math.floor(R()*(j+1));[idx[j],idx[r]]=[idx[r],idx[j]]}idx.slice(0,t==='a'?Math.ceil(SAMPLE/3):SAMPLE).forEach(i=>keep.add(i))}}
  C=C.filter((c,i)=>keep.has(i))}
 if(opt('types'))C=C.filter(c=>opt('types').includes(c.t));/* --types sh ＝ その種類だけ */
 if(KEYS.length)C=C.filter(c=>KEYS.includes(c.t+'|'+c.k));/* --keys m|亀山,a|明和町 ＝ その語だけ（直したかの確認用） */
 C=C.filter((c,i)=>i%SN===SI);
 const F=path.join(OUT,`shard_${SI}.jsonl`),META=path.join(OUT,`shard_${SI}.meta.json`);
 const done=new Set();if(fs.existsSync(F)&&fs.existsSync(META)&&JSON.parse(fs.readFileSync(META)).ver===VER)fs.readFileSync(F,'utf8').split('\n').filter(Boolean).forEach(l=>{const r=JSON.parse(l);done.add(r.t+'|'+r.k)});else if(fs.existsSync(F))fs.unlinkSync(F);
 fs.writeFileSync(META,JSON.stringify({ver:VER,shard:SI,of:SN,prefs:PREFS,sample:SAMPLE,seed:SEED,planned:C.map(c=>c.t+'|'+c.k)}));
 const todo=C.filter(c=>!done.has(c.t+'|'+c.k));console.log(`shard ${SI}/${SN} ver ${VER}: ${C.length} checks, ${done.size} already done, ${todo.length} to run`);
 for(let i=0;i<todo.length;i+=40){const part=todo.slice(i,i+40);const res=await p.evaluate(([c,a])=>__RUN(c,a),[part,ADMIN]);fs.appendFileSync(F,res.map(r=>JSON.stringify(r)).join('\n')+'\n');
  if((i/40)%25===0)console.log(`  ${Math.min(i+40,todo.length)}/${todo.length}  ${Math.round((Date.now()-t0)/1000)}s`)}
 console.log(`shard ${SI} done in ${Math.round((Date.now()-t0)/1000)}s`);await b.close()})();
