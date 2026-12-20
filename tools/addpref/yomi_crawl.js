// 日本郵便 局所検索（map.japanpost.jp）から県ごとの局名の公式読みを集める。コンテナから届かないので、
// Claude の内蔵ブラウザで map.japanpost.jp を開き、このファイルの中身を実行してから `await _crawl(22)` のように呼ぶ。
// 結果は window._Y[県コード] = {局名: よみ}（同名局は「よみ|よみ」）。JSON.stringify(window._Y) を yomi.json に保存し yomi_apply.py へ。
// 新しい県は coords.py（Actions）が同じ読みを pref.json の yomi に入れるので、これは公開中の県の見直し用。
window._dec=async u=>new TextDecoder('euc-jp').decode(await fetch(u).then(r=>r.arrayBuffer()));
window._crawl=async P=>{const P2=String(P).padStart(2,'0');const canon=u=>{const x=new URL(u);const p=[...x.searchParams].filter(([k])=>k!=='his'&&k!=='slogflg').sort();return x.pathname+'?'+p.map(a=>a.join('=')).join('&')};
let q=['https://map.japanpost.jp/p/search/search.htm?type=ShopA&area1='+P2],seen=new Set(),dt=new Map(),n=0;
while(q.length&&n<3000){const batch=[];while(q.length&&batch.length<6){const u=q.shift();const c=canon(u);if(seen.has(c))continue;seen.add(c);batch.push(u)}
 const hs=await Promise.all(batch.map(u=>_dec(u).then(h=>[u,h]).catch(()=>[u,''])));n+=batch.length;
 for(const [u,h] of hs){for(const m of h.matchAll(/href="([^"]*dtl\/(\d+)\/[^"]*)"[^>]*>([\s\S]{0,300}?)<\/a>/g)){const t=m[3].replace(/<[^>]+>/g,'').replace(/&nbsp;/g,'').trim().split('\n')[0].trim();if(t.includes('郵便局'))dt.set(m[2],[new URL(m[1].replace(/&amp;/g,'&'),u).href,t])}
 for(const m of h.matchAll(/href="([^"]*search\.htm\?[^"]*)"/g)){const nu=new URL(m[1].replace(/&amp;/g,'&'),u).href;const sp=new URL(nu).searchParams;if(sp.get('area1')===P2&&(sp.get('type')||'ShopA')==='ShopA'&&!seen.has(canon(nu)))q.push(nu)}}}
const out={};let i=0;const L=[...dt.values()];
await Promise.all(Array.from({length:8},async()=>{while(i<L.length){const [u,t]=L[i++];try{const h=(await _dec(u)).replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,'');const m=h.match(/\(\s*([ぁ-んー・]+?)ゆうびんきょく\s*\)/);if(m)(out[t.replace(/郵便局$/,'')]??=new Set()).add(m[1])}catch(e){}}}));
const o={};for(const [k,v] of Object.entries(out))o[k]=[...v].join('|');(window._Y??={})[P]=o;return {pages:n,shops:L.length,read:Object.keys(o).length}};
