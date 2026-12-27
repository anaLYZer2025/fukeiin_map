#!/usr/bin/env node
/* サイト全体の色を1つの配色表にそろえる（Alice 2026-12-24）。何度実行しても結果は同じ。
   node tools/palette.js          index.html の色を配色表の色に置き換える
   node tools/palette.js --check  配色表にない色があれば一覧を出して終了コード 1
   node tools/palette.js --list   配色表を JSON で出す
   ほかのブランチとぶつかったら：相手の版をそのまま採用してから、もう一度実行する（このスクリプトは色しか変えない）。
   新しい色は作らず、P から選ぶ。どうしても要るときは Alice に確認して P に足す。 */
const fs=require('fs'),path=require('path');
const args=process.argv.slice(2),FILE=args.find(a=>!a.startsWith('--'))||path.join(__dirname,'..','index.html');

/* 名前: [浅色, 深色, 用途]。CSS では var(--p-名前)／深色は var(--p-名前-d)、JS では値をそのまま書く */
const P={
 bg:['#ffffff','#0e1420','背景'],
 ink:['#18202b','#e8ecf2','本文の文字'],
 mute:['#5a6472','#b4bfcc','補助の文字・離島／廃止／休止'],
 dim:['#8a93a3','#7d8595','薄い点・破線'],
 line:['#d6dde6','#2a3850','線・枠'],
 soft:['#e9eef5','#1a2638','灰色の帯・説明の枠'],
 navy:['#1f3a5f','#a9c0e0','見出し・本局・主ボタン'],
 btn:['#1f3a5f','#34598c','白い文字をのせる紺のボタン'],
 blue:['#2a6fd6','#7fb0ff','リンク・現在地'],
 red:['#d23b24','#ff7a62','ロゴ・おすすめ（定番局）・公式ページ・削除'],
 purple:['#6b4fa0','#c4b2ee','変形印'],
 teal:['#0f7c8c','#5cc3cf','駅近'],
 green:['#2f855a','#7ad9a0','行った'],
 gold:['#f0b400','#ffd65c','お気に入り'],
 goldtx:['#8a6200','#ffd65c','お気に入りの文字'],
 paper:['#f7f4ec','#efe9da','印影の下地'],
 tab:['#faf7f0','#1f3346','選んだ「リスト｜ギャラリー」のタブと、続く地（深色は灰色の帯と分ける）'],
 tabln:['#d9a23c','#a9c0e0','選んだタブの上の線・切り替えの縁（Alice 12-28「この線がきれい」：浅色は今の色のまま）'],
 sea:['#dfe9f3','#0b1726','地図の読み込み前']
};
/* 配色表の外：地図そのもの・よそのロゴ。見た目は Alice が個別に決めたので変えない */
const KEEP={
 '地図の点':['#6a9be0','#2f9e5f','#24804c','#c99400','#b4bcc7'],
 '下地の地図':['#f2efe9','#aad3df','#7a5c3a'],
 '全国ページの地方':['#8fb3d9','#9cc9b4','#e5b98a','#c7b6dc','#e89a8a','#b9cf8c','#8fd0cf','#e3c46e'],
 '足あとマップ':['#7fd0c4','#58c3b6','#33b4a9','#1ba39e','#109297','#0c8291','#096f87','#085e7b','#e3e6eb','#f3bf45','#dfe3e8'],
 'サイトの印':['#cf3a22','#f8f2e4','#e9eff5'],/* tools/brand/marks.json と同じ */
 'Google のロゴ':['#1a73e8','#ea4335','#34a853','#fbbc04'],
 '影・マスク':['#000000']
};
const L=k=>P[k][0],D=k=>P[k][1];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(','),A=(h,a)=>`rgba(${rgb(h)},${a})`;

/* 場所によって行き先が違うもの（先に処理） */
const SPOT=[
 ['--land:#f7f4ec;--land2:#efe9da;',''],['--land:#1b2333;--land2:#24304a;',''],/* 未使用 */
 ['border-left:1px solid #c3ccd8','border-left:1px solid '+L('line')],
 ["fillColor:'#b8c0cc',fillOpacity:.35","fillColor:'"+L('dim')+"',fillOpacity:.21"],
 ["fillColor:'#b8c0cc',fillOpacity:.3","fillColor:'"+L('dim')+"',fillOpacity:.18"],
 ['border-bottom:56px solid #f4f6f9','border-bottom:56px solid var(--bg)'],
 ['{border-bottom-color:#131b29}','{border-bottom-color:var(--bg)}'],
 ['.lsbub{background:#dfe7f1','.lsbub{background:'+D('ink')],
 ['.leaflet-tooltip.ashtip{background:#e9edf2}','.leaflet-tooltip.ashtip{background:'+D('ink')+'}'],
 ['.leaflet-tooltip.ashtip:before{border-top-color:#e9edf2}','.leaflet-tooltip.ashtip:before{border-top-color:'+D('ink')+'}'],
 ['.isl{background:#1e2836;color:#dfe7f1','.isl{background:'+D('soft')+';color:'+D('ink')],
 ['#gview{background:#1a2538}','#gview{background:'+D('bg')+'}'],
 ['.fv.want[aria-pressed=true]{background:#f5b800;border-color:#f5b800;color:#fff}','.fv.want[aria-pressed=true]{background:'+L('gold')+';border-color:'+L('gold')+';color:'+L('ink')+'}'],
 [/(fill=")#2a6fd6("\/><rect x="12")/g,'$1#1a73e8$2']
];
/* 似た色 → 配色表の色 */
const M={};
const to=(v,s)=>s.split(' ').forEach(h=>M['#'+h]=v);
to(L('ink'),'333333 222222 1f2a3a 1b2230 1c2430 3d2b00');
to(D('bg'),'111827 0f1622 0f1a2b 0e1a26 14101e');
to(D('ink'),'e6ebf2 d3e2ee c9d3df');
to(L('mute'),'777777 6b7686 7a8594 4a5566 5f6f88 5b6472 6f7a89 4a5b73 4a5d78 8a7658 8a94a3');
to(D('mute'),'9aa6b6 9aa6b5 aab4c2 b4c0d0 b8c2d0 a9b7ca c3ccd8 8b97a8 8fb8d0');
to(L('dim'),'a9b2bf b8c0cc');
to(L('line'),'c9ced6 cdd6e2 c9d1dc d9d4c8 c8d5e6 cfd8e6 dddddd cccccc');
to(D('line'),'3b4757 44506a 2c394c 2a3d55 1d3550');
to(L('soft'),'eef3f8 eef1f6 eef1f5 e9edf4 e9edf2 f2f5f9 f4f6f9 f7f8fa dfe7f1 e3e7ed');
to(D('soft'),'1a2433 1e2836 16202f 152033 1a2538 192438 131b29 2a323d 16263d');
to(D('navy'),'9db8e0 cfe0f7 8ea6c4 8fa8c8 bfdcf2');
to(D('btn'),'28497a 4a6fa3 4a5568');
to(L('blue'),'1a73e8 2b7de9 1f5fbf 1e5aa8');
to(D('blue'),'8ab4f8 8ab8f0 9cc3ff 8fb8ff 4fc3f7');
to(L('red'),'c62828 c92a2a d64534 e5383b c8432b c63b2b d93a2b c8402a d9472b c8402f');
to(D('red'),'ff9d8f ff7b72 ff8a7a f08a7a e8806f');
to(L('purple'),'5a3f8f 7a4fb8'); to(D('purple'),'9b7ad6');
to(L('gold'),'e0a400 f5b800 d69e2e e6a940 f2b705'); to(D('gold'),'e6b422');
to(L('goldtx'),'b07d00 b88600 9a6a12');
to(D('green'),'4fb97f');
to(L('paper'),'f4f1ea f6f4ee f5efe2'); to(D('paper'),'ece8df e9e6df');
to(L('bg'),'fffdf6');
/* 淡い枠・淡い地は、もとの色を薄めて作る */
Object.assign(M,{
 '#e6a99f':A(L('red'),.45),'#8a4038':A(D('red'),.5),'#9fb1c8':A(L('navy'),.45),'#4a5f7d':A(D('navy'),.4),
 '#9fd0d6':A(L('teal'),.45),'#2f6870':A(D('teal'),.5),'#b9a8d6':A(L('purple'),.45),'#7d68ad':A(D('purple'),.6),
 '#b8c0cb':A(L('mute'),.45),'#4b5668':A(D('mute'),.4),'#efe9f8':A(L('purple'),.13),
 '#fff8e1':A(L('gold'),.1),'#ffefc4':A(L('gold'),.22),'#efe3bf':A(L('gold'),.3),
 '#29261d':A(D('gold'),.1),'#433c2a':A(D('gold'),.25),'#ffe1a8':A(L('gold'),.35),'#6b4a10':A(L('gold'),.4)
});
/* rgba(r,g,b,a) の r,g,b */
const T={'36,52,74':L('ink'),'31,42,58':L('ink'),'30,45,70':L('ink'),'20,35,60':L('ink'),'40,50,70':L('ink'),
 '10,14,22':D('bg'),'74,96,128':D('btn'),'43,125,233':L('blue'),'224,48,30':L('red'),'211,226,238':D('ink'),
 '224,164,0':L('gold'),'230,169,64':L('gold'),'245,184,0':L('gold'),'232,178,60':L('gold'),'150,110,30':L('gold'),'79,195,247':D('blue'),
 '127,127,127':L('dim'),'110,120,135':L('dim')};
const TKEEP=['0,0,0','255,255,255','255,200,60','255,196,60'];/* 影・白・足あとマップの金の光 */

const full=h=>{h=h.toLowerCase();return h.length===4?'#'+[...h.slice(1)].map(c=>c+c).join(''):h};
const RE=/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g,RGBA=/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/g;
const NAME={};for(const k in P){if(k==='bg')NAME[D(k)]='--p-bg-d';else P[k].forEach((v,i)=>NAME[v]=NAME[v]||'--p-'+k+(i?'-d':''))}
const HEAD='/* 配色表：色はここだけで決める（tools/palette.js）。-d は深色 */';
const ROOT=()=>HEAD+':root{'+Object.entries(P).map(([k,v])=>`--p-${k}:${v[0]};--p-${k}-d:${v[1]}`).join(';')+'}';

/* 深色の文字。最後の <style> として、古いブラウザ用の <script> の直前に置く */
const DARKCSS=`<style id="paldark">/* 深色では文字と印に配色表の深色を使う。局数 .big は今の赤のまま（Alice 12-28）（地の色に沈んで読みにくかった。Alice 2026-12-24） */@media(prefers-color-scheme:dark){.fsum b a,.pop p.opf a,li b em,.grid button small .rgn-on{color:var(--p-red-d)}em.fb.want,.grid button small.fv,.sw.want,.row.mylist .fw[data-tab][aria-pressed=true] i.want,#list li .rfv[aria-pressed=true]{color:var(--p-gold-d)}em.fb.been,.sw.been,.row.mylist .fw[data-tab][aria-pressed=true] i.been{color:var(--p-green-d)}.pop p.hk{color:var(--p-purple-d)}.lzep button,#list li.lzerr button{color:var(--p-blue-d)}}
</style>
`,BEFORE='<script>/* 古いブラウザ（';

/* Leaflet（CSS と本体）と配色表の行は触らない。fn(文字列, CSS か) */
function walk(s,fn){
 return s.split(/(<style[^>]*>[\s\S]*?<\/style>|<script[^>]*>[\s\S]*?<\/script>)/).map(b=>{
  if(b.startsWith('<style')){
   const i=b.includes('/* required styles */')?b.search(/\n[^\n]*\.pop \.fv\.want\{/):0;
   if(i<0)throw Error('Leaflet の CSS の終わりが見つかりません');
   return b.slice(0,i)+b.slice(i).split('\n').map(l=>l.startsWith(HEAD)?l:fn(l,true)).join('\n')}
  if(b.startsWith('<script')&&b.slice(0,40).includes('@preserve'))return b;
  return fn(b,false)}).join('')}
function fix(b,css){
 for(const[a,c]of SPOT)b=b.replaceAll?b.replaceAll(a,c):b.split(a).join(c);
 b=b.replace(/var\((--(?:ai2|acc|bg|ink|mute|line)),#[0-9a-fA-F]+\)/g,'var($1)');
 b=b.replace(RGBA,(m,r,g,bl,a)=>{const t=T[r+','+g+','+bl];return t?A(t,a||1):m});
 b=b.replace(RE,(m,i)=>{const h=full(m);if(h==='#1a73e8'&&b.slice(i-6,i)==='fill="')return m;
  const v=M[h]||(NAME[h]?h:null);if(!v)return m;return css&&NAME[v]?`var(${NAME[v]})`:v});
 return b}
function check(s){
 const ok=new Set([...Object.values(P).flatMap(v=>v.slice(0,2)),...Object.values(KEEP).flat()]);
 const okT=new Set([...Object.values(P).flatMap(v=>v.slice(0,2)).map(rgb),...TKEEP]),bad={},used=new Set();
 walk(s,b=>{for(const m of b.matchAll(RE)){const h=full(m[0]);used.add(h);if(!ok.has(h))bad[h]=(bad[h]||0)+1}
  for(const m of b.matchAll(RGBA)){const t=m.slice(1,4).join(',');if(!okT.has(t))bad[`rgba(${t})`]=(bad[`rgba(${t})`]||0)+1}return b});
 return{bad,used}}

if(args.includes('--list')){console.log(JSON.stringify({P,KEEP},null,1));process.exit()}
let s=fs.readFileSync(FILE,'utf8');
if(!args.includes('--check')){
 const o=s;s=walk(s,fix);
 const re=/^\/\* 配色表：[^\n]*\n/m;
 s=re.test(s)?s.replace(re,()=>ROOT()+'\n'):s.replace(/^:root\{color-scheme:/m,()=>ROOT()+'\n:root{color-scheme:');
 s=s.replace(/<style id="paldark">[\s\S]*?<\/style>\n/,'');
 if(s.split(BEFORE).length!==2)throw Error('古いブラウザ用の <script> が見つかりません');
 s=s.replace(BEFORE,()=>DARKCSS+BEFORE);
 if(!s.includes(HEAD))throw Error(':root が見つかりません');
 if(s!==o)fs.writeFileSync(FILE,s);console.log(s!==o?'index.html を書き換えました':'変更なし')}
const{bad}=check(s),n=Object.keys(bad);
if(n.length){console.log('配色表にない色：');n.forEach(k=>console.log(' ',k,bad[k]));process.exit(1)}
console.log('OK：配色表 '+Object.keys(P).length+' 色（浅色・深色）以外の色はありません');
