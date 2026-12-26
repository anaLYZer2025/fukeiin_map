// 図案キーワードの複合語インデックスを作る：node tools/motif_cp.js [repo dir]
// 例：「金森赤レンガ倉庫」→ 赤レンガ、「神子畑鋳鉄橋」→ 鉄橋。結果は index.html の MOTIF_CP と data/motif_cp.json、一覧は data/motif_cp_report.md。
// 規則（data/MOTIF_CP.md）：
//  1. 語 t は図案キーワード（全局）か SYN の語で2文字以上。地名・局名などの保護語（protAll：SYN の1語グループ・全国市区町村・局名・GEN_W）は使わない
//  2. t がキーワード k の中で、日本語の語の切れ目（Intl.Segmenter ja）に始まりと終わりが合うこと（武甲山→甲山、市野川→野川、阿寒富士→富士 を出さない）
//  3. カタカナ・ひらがな・英数字の語の途中は不可（カメラ→カメ、ウサギ→サギ）
//  4. 地名の保護（protMask と同じ語と「〇〇寺・〇〇山…」の固有名詞の途中。ただし語尾が t と同じ「〇〇鉄橋」は可）
//  5. t のすぐ後ろが「岩・岬・崎・町・通・家・山・川・寺…」なら、t の名前を付けた別の物なので不可（地球岬、屏風岩、平山家住宅）
//  6. 確認済みの例外 data/motif_cp_rules.json：allow（切れ目が合わなくても可）、deny（不可）。「語|キーワード」または「語|*」
// 新しい県のキーワードを入れたら必ず実行し、レポートの新しい組を確認してから公開する。
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const REPO=path.resolve(process.argv[2]||'.');
const GEN=function(RULES){
 const allow=new Set(RULES.allow),deny=new Set(RULES.deny),seg=new Intl.Segmenter('ja',{granularity:'word'});
 const prot=new Set(protAll());const lex=new Set();Object.values(MOTIF_KW).forEach(v=>v&&v.split(' ').forEach(k=>lex.add(k)));SYN.concat(MOTIF_EQ).forEach(g=>g.forEach(w=>lex.add(w)));
 const KATA=/[\u30a1-\u30faー]/,HIRA=/[\u3041-\u3096ー]/,AN=/[A-Za-z0-9]/,NAMED='岩岬崎埼鼻町村区市郡通家山川島寺岳峠池浦浜滝谷湖沼坂丘ヶケ';
 const SUF=/(?:寺|院|神社|大社|神宮|宮|山|岳|峠|川|橋|池|島|浦|浜|滝|淵|谷|公園|駅|城|峰|峯|湖|沼|渓|坂|堂|門|館)/g;
 const bcache=new Map();const bounds=k=>{let b=bcache.get(k);if(!b){b=new Set([0,k.length]);for(const x of seg.segment(k)){b.add(x.index);b.add(x.index+x.segment.length)}bcache.set(k,b)}return b};
 const mask=(k,t)=>{const {w}=protFor(t),a=k.split(''),mk=(i,n)=>{for(let j=i;j<i+n;j++)a[j]='〓'};
  for(const p of w){let i=k.indexOf(p);while(i>=0){mk(i,p.length);i=k.indexOf(p,i+p.length)}}
  k.replace(/[\u4E00-\u9FFF々ヶ]+/g,(run,ri)=>{let x;SUF.lastIndex=0;while((x=SUF.exec(run))){const end=x.index+x[0].length,word=run.slice(0,end),i=word.indexOf(t);if(i<0||word===t||i===word.length-t.length)continue;mk(ri,end);break}return run});return a.join('')};
 const why=(k,t,i)=>{const e=t.length,b=k[i-1]||'',n=k[i+e]||'',f=t[0],l=t[e-1];
  if(KATA.test(f)&&KATA.test(b)||KATA.test(l)&&KATA.test(n))return 'カタカナ語の途中';
  if(HIRA.test(f)&&HIRA.test(b)||HIRA.test(l)&&HIRA.test(n)&&!'のとや'.includes(n))return 'ひらがな語の途中';
  if(AN.test(f)&&AN.test(b)||AN.test(l)&&AN.test(n))return '英数字の途中';
  if(mask(k,t).slice(i,i+e)!==t)return '地名・固有名詞の保護';
  if(n&&NAMED.includes(n))return '後ろが「'+n+'」（名前を付けた別の物）';
  const B=bounds(k);if(!(B.has(i)&&B.has(i+e)))return '語の切れ目が合わない';return ''};
 const cp={},rep=[],rej=[];
 for(const k0 in DATA)DATA[k0].forEach(o=>{const ks=kwOf(o.id);if(!ks||!ks.length)return;const have=new Set(ks.map(synN)),add=new Map();
  for(const k of ks){const n=k.length;if(n<3)continue;for(let i=0;i<n;i++)for(let j=i+2;j<=n;j++){const t=k.slice(i,j);if(t===k||!lex.has(t)||have.has(synN(t))||add.has(t))continue;
   if(prot.has(t)){continue}
   const key=t+'|'+k;let r=deny.has(key)||deny.has(t+'|*')?'確認済みの除外':'';
   if(!r&&!(allow.has(key)||allow.has(t+'|*'))){r=why(k,t,i);if(r&&k.indexOf(t,i+1)>=0)continue}
   if(r){rej.push({id:o.id,n:o.n,p:k0,t,k,r});continue}
   add.set(t,k)}}
  if(add.size){cp[o.id]=[...add.keys()].join(' ');add.forEach((k,t)=>rep.push({id:o.id,n:o.n,p:k0,t,k}))}});
 return {cp,rep,rej};
};
(async()=>{const b=await chromium.launch();const p=await b.newPage();
 const ip=path.join(REPO,'index.html');let src=fs.readFileSync(ip,'utf8');
 const html=src.replace(/^const MOTIF_CP=.*$/m,'const MOTIF_CP={};').replace('function viewJapan(){','window.__GEN='+GEN.toString()+';\nfunction viewJapan(){');
 await p.route(/.*/,async r=>{const u=new URL(r.request().url());if(u.hostname!=='t.local')return r.abort();const f=u.pathname==='/'?'index.html':u.pathname.slice(1);if(f==='index.html')return r.fulfill({body:html,contentType:'text/html'});const fp=path.join(REPO,f);if(fs.existsSync(fp))return r.fulfill({body:fs.readFileSync(fp)});return r.abort()});
 p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://t.local/');await p.waitForTimeout(1500);
 const RULES=JSON.parse(fs.readFileSync(path.join(REPO,'data/motif_cp_rules.json'),'utf8'));
 const R=await p.evaluate(r=>__GEN(r),RULES);await b.close();
 const ids=Object.keys(R.cp).sort((a,b)=>a-b),obj={};ids.forEach(i=>obj[i]=R.cp[i]);
 fs.writeFileSync(path.join(REPO,'data/motif_cp.json'),JSON.stringify(obj,null,0).replace(/","/g,'",\n"')+'\n');
 src=src.replace(/^const MOTIF_CP=.*$/m,()=>'const MOTIF_CP='+JSON.stringify(obj)+';');fs.writeFileSync(ip,src);
 const PN={kyoto:'京都',shiga:'滋賀',osaka:'大阪'};const by=(a,f)=>{const m=new Map();a.forEach(x=>{const k=f(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x)});return [...m].sort((x,y)=>y[1].length-x[1].length||x[0].localeCompare(y[0],'ja'))};
 let md=`# 図案キーワード 複合語インデックス（自動生成：tools/motif_cp.js）\n\n- 複合語で当たる組：${R.rep.length}（局 ${ids.length}、語 ${new Set(R.rep.map(x=>x.t)).size}）\n- 規則で外した組：${R.rej.length}\n\n## 採用（語 → 局：キーワード）\n`;
 md+=by(R.rep,x=>x.t).map(([t,a])=>`- **${t}** ${a.length}：`+a.map(x=>`${x.n}(${x.id})：${x.k}`).join('、')).join('\n');
 md+=`\n\n## 外した組（理由別）\n`+by(R.rej,x=>x.r).map(([r,a])=>`### ${r}（${a.length}）\n`+by(a,x=>x.t).map(([t,b])=>`- ${t}：`+[...new Set(b.map(x=>x.k))].join('、')).join('\n')).join('\n\n')+'\n';
 fs.writeFileSync(path.join(REPO,'data/motif_cp_report.md'),md);
 console.log('pairs',R.rep.length,'offices',ids.length,'rejected',R.rej.length)})();
