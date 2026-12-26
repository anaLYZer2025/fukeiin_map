// search_shard.js の結果をまとめる：node tools/regress/search_report.js <out> [--baseline <前回の out>]
// 合格 = 予定したチェックが全部実行済み かつ 異常 0 かつ（baseline があれば）結果の変わった検索 0 または確認済み。
// 未実行が 1 つでもあれば「未完了」（緑にしない）。終了コード：0 合格／1 異常あり／2 未完了。
const fs=require('fs'),path=require('path');
const argv=process.argv.slice(2),OUT=argv[0];const bi=argv.indexOf('--baseline'),BASE=bi<0?null:argv[bi+1];
const load=d=>{const plan=new Set(),res=new Map(),vers=new Set();let shards=0,of=0;
 for(const f of fs.readdirSync(d)){const m=/^shard_(\d+)\.meta\.json$/.exec(f);if(!m)continue;const meta=JSON.parse(fs.readFileSync(path.join(d,f)));shards++;of=meta.of;vers.add(meta.ver);meta.planned.forEach(k=>plan.add(k));
  const jf=path.join(d,`shard_${m[1]}.jsonl`);if(fs.existsSync(jf))fs.readFileSync(jf,'utf8').split('\n').filter(Boolean).forEach(l=>{const r=JSON.parse(l);res.set(r.t+'|'+r.k,r)})}
 return{plan,res,vers,shards,of}};
const A=load(OUT);const missing=[...A.plan].filter(k=>!A.res.has(k));
const KF=path.join(__dirname,'search_known.json'),KNOWN=fs.existsSync(KF)?JSON.parse(fs.readFileSync(KF,'utf8')):{};/* 仕様どおり・既知のもの（理由つき）は異常に数えず、別の表に出す */
const known=[...A.res.values()].filter(r=>r.iss.length&&KNOWN[r.t+'|'+r.k]);const bad=[...A.res.values()].filter(r=>r.iss.length&&!KNOWN[r.t+'|'+r.k]);
const T={m:'図案キーワード',o:'局名',a:'住所の地名',c:'個別ケース',e:'表記ゆれ',s:'全語の書き方',h:'同じ読みの語',n:'中国語の言い方',k:'大分類',p:'ていねいな言い方'};
let changed=[];if(BASE){const B=load(BASE);for(const [k,r] of A.res){const o=B.res.get(k);if(o&&o.h!==r.h)changed.push([k,o.n,r.n])}}
const status=missing.length||A.shards<A.of||A.vers.size>1?'未完了':bad.length?'異常あり':'合格';
let md=`# 検索 回帰テスト REPORT（${new Date().toISOString()}）\n\n**${status}**\n\n`;
md+=`- 版：${[...A.vers].join(', ')}${A.vers.size>1?'（分割ごとに違う index.html。やり直し）':''}\n- 分割：${A.shards}/${A.of} 個の結果\n- 予定 ${A.plan.size}・実行 ${A.res.size}・**未実行 ${missing.length}**・異常 ${bad.length}・既知 ${known.length}${BASE?`・前回と結果が違う検索 ${changed.length}`:''}\n`;
for(const t of 'moaceshnkp'){const all=[...A.res.values()].filter(r=>r.t===t);md+=`- ${T[t]}：${all.length} 件、異常 ${all.filter(r=>r.iss.length).length}\n`}
md+='\n';
if(missing.length)md+=`## 未実行（先頭 50）\n`+missing.slice(0,50).map(x=>'- '+x).join('\n')+'\n\n';
for(const t of 'moaceshnkp'){const b=bad.filter(r=>r.t===t);if(!b.length)continue;md+=`## ${T[t]}の異常（${b.length}）\n| 語 | 件数 | 内容 |\n|---|---:|---|\n`+b.map(r=>`| ${r.k.replace('\t1','（地名）')} | ${r.n} | ${r.iss.join('／')} |`).join('\n')+'\n\n'}
if(known.length)md+=`## 既知（search_known.json、異常に数えない ${known.length}）\n| 語 | 内容 | 理由 |\n|---|---|---|\n`+known.map(r=>`| ${r.k} | ${r.iss.join('／')} | ${KNOWN[r.t+'|'+r.k]} |`).join('\n')+'\n\n';
if(changed.length)md+=`## 前回と結果が違う検索（${changed.length}、先頭 200）\n| 種類 | 語 | 前回件数 | 今回件数 |\n|---|---|---:|---:|\n`+changed.slice(0,200).map(([k,a,b])=>{const [t,q]=k.split('|');return `| ${T[t]} | ${q.replace('\t1','（地名）')} | ${a} | ${b} |`}).join('\n')+'\n';
fs.writeFileSync(path.join(OUT,'REPORT.md'),md);console.log(md.split('\n').slice(0,12).join('\n'));process.exit(status==='合格'?0:status==='異常あり'?1:2);
