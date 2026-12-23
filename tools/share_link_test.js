#!/usr/bin/env node
/* 共有リンク（#l2= / #l1=）の点検。ブラウザなし、数秒。使い方: node tools/share_link_test.js
   1) 昔のリンクが今も開ける（下の GOLD は書き換えない。通らなくなったら、配ったリンクが全部壊れるということ）
   2) 名前・メモ・局・並び順が、作って読み直しても同じ（いろいろな文字・大きさ・並び）
   3) 途中で切れた・1字違うリンクは開かない */
const fs=require('fs'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error('見つかりません: '+a);return s.slice(i,s.indexOf('\n',j))};
const cut2=(a,b)=>{const t=cut(a,b),e=s.indexOf(t)+t.length;return s.slice(s.indexOf(t),s.indexOf('\n',e+1))}; /* 最後の関数が2行のとき */
const F=new Function(cut('function ck36(','function ck36(')+'\nlet _seg;const LN_MAX=20,LM_MAX=60,offById=()=>true,location={origin:"",pathname:""};'+cut('function gchars(','function clip(')+'\n'+cut2('function u8b64(','function decList(h)')+'\nreturn{listLink,decList}')();
const KY=[11966,10181,11969,11958,11967,11964,11965,11940,11942,11943,11941,11936];
const GOLD=[
 ['l1','l1=5Lqs6YO9MuaXpemWk-OBruaXhQ~MeaXpeebruOBr-adseWxseOAgTLml6Xnm67jga_ltZDlsbE~98e.7ut.98h.986.98f.98c.98d.97o.97q.97r.97p.97k~1ir3btr'],
 ['l2','l2=CIBWUL9zKL8tHkzdF8UdmMX5ZR3G-MuMOcQDmUX5ZR3G-HqEOcRrf_1fK-NfgBUBIAUAIDEAQAIAMAk5vdg']];
let ng=0;const ok=(c,t)=>{if(!c){ng++;console.log('NG',t)}};
for(const [k,h] of GOLD){const d=F.decList(h);ok(d&&d.name==='京都2日間の旅'&&d.memo==='1日目は東山、2日目は嵐山'&&d.ids.join()===KY.join(),'GOLD '+k+' '+JSON.stringify(d))}
let sd=7;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/2**32},R=n=>Math.floor(rnd()*n);
const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=R(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const all=[...s.matchAll(/^const OFFICES(?:_\d+)?=(\[.*\]);?\s*$/gm)].flatMap(m=>JSON.parse(m[1]).map(o=>o.id));
const rt=(name,memo,ids)=>{const h=F.listLink({name,memo,ids}).slice(1),d=F.decList(h);ok(/^l2=[\w-]+[A-Za-z0-9]$/.test(h),'使えない文字 '+h.slice(0,40));ok(d&&d.name===name&&d.memo===memo&&d.ids.join()===ids.join(),`往復 ${name} ${ids.length}局`);return h};
const CH=['あ','ン','京','都','A','9','~','#','%','&','😀','👨‍👩‍👧','é','한','ー','、','\u{20BB7}','Ａ',' '];
const word=n=>Array.from({length:R(n+1)},()=>CH[R(CH.length)]).join('');
for(let i=0;i<5000;i++){const n=1+R(30),st=R(12000);let ids=i%2?sh(all).slice(0,n):Array.from({length:n},(_,j)=>st+j*(1+i%3));if(i%4===0)ids=sh(ids);if(i%7===0)ids.sort((a,b)=>a-b);rt('x'+word(18),word(59),ids)}
for(const ids of [[0],[16383,16384,99999,3],sh(all).slice(0,1000),sh(all),[...all].sort((a,b)=>a-b)])rt('大きいリスト','',ids);
let dmg=0;for(const h of [GOLD[1][1],rt('壊す','',sh(all).slice(0,100))]){for(let i=3;i<h.length;i++){dmg++;ok(!F.decList(h.slice(0,i)),'途中で切れたのに開いた '+i);const c=h[i]==='A'?'B':'A';dmg++;ok(!F.decList(h.slice(0,i)+c+h.slice(i+1)),'1字違うのに開いた '+i)}}
console.log(ng?`NG ${ng}件`:`合格（全国 ${all.length} 局、往復 5005、壊れたリンク ${dmg}）`);process.exit(ng?1:0);
