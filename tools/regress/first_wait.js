#!/usr/bin/env node
/* 読み込み待ちと重なる4つ（12-27 夜の点検）：① 打ってすぐ🔍を押しても検索が消えない ② 全国から名所を選んだ時、結果の前に「条件に合う郵便局が見つかりませんでした」が出ない
   ③ マイリストを直接開いた時（お気に入り0件）も地図が白くならない ④ 全国の検索結果の点が地方名の下に隠れない
   使い方: 分割版で動かす。node tools/regress/first_wait.js http://localhost:8766/ （約40秒。失敗があれば終了コード1） */
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8766/';let bad=0;const ok=(n,c,x='')=>{console.log(c?'PASS':'FAIL',n,c?'':x);if(!c)bad++};
(async()=>{const b=await chromium.launch();
const open=async(h,delay)=>{const c=await b.newContext({viewport:{width:1440,height:900},locale:'ja-JP'}),p=await c.newPage();await p.route(/^https?:\/\/(?!localhost)/,r=>/nominatim/.test(r.request().url())?setTimeout(()=>r.abort().catch(()=>{}),1000):r.abort());
 if(delay)await p.route(/\/data\/v\/[^/]+\/(kw|places|adr|sp)\.json/,async r=>{await new Promise(s=>setTimeout(s,delay[r.request().url().match(/(\w+)\.json/)[1]]||0));await r.continue().catch(()=>{})});
 await p.addInitScript(()=>localStorage.setItem('fukeiin-intro-v1','1'));await p.goto(U+h);await p.waitForTimeout(700);return p};
const side=p=>p.evaluate(()=>document.querySelector('#side').innerText);
for(const [gap,d] of [[225,{adr:300,sp:300,kw:300}],[245,{adr:100,sp:100,places:400,kw:700}],[260,{adr:300,sp:300,kw:300}]]){const p=await open('',d);await p.fill('#q','さくらんぼ');/* 地点の名前でない語（スカイツリーは地点として近い順になる） */await p.waitForTimeout(gap);await p.click('#qgo');await p.waitForTimeout(2500);const t=await side(p);ok('① 打って '+gap+'ms で🔍',/全国 \d+件/.test(t)&&!/を検索/.test(t),t.slice(0,120));await p.context().close()}
{const p=await open('');await p.fill('#q','浅草寺');await p.click('#qgo');let z=0;for(let i=0;i<70;i++){if(/条件に合う郵便局が見つかりませんでした/.test(await side(p)))z++;await p.waitForTimeout(50)}ok('② 0件の文が出ない',!z,z);ok('② 近い順が出る',/から近い順/.test(await side(p)));await p.context().close()}
{const p=await open('#mylist');await p.waitForTimeout(800);ok('③ 地図に全国が出る',await p.evaluate(()=>[...document.querySelectorAll('.leaflet-overlay-pane path')].some(e=>e.getBoundingClientRect().width>20)));await p.context().close()}
{const p=await open('');await p.click('[data-mode=motif]');await p.fill('#q','鹿');await p.click('#qgo');await p.waitForTimeout(2000);const z=await p.evaluate(()=>{const n=[...document.querySelectorAll('.leaflet-tooltip.rg')],zi=e=>+getComputedStyle(e.closest('.leaflet-pane')).zIndex;return [n.length,Math.max(...n.map(zi)),+getComputedStyle(document.querySelector('.leaflet-pts-pane')).zIndex]});ok('④ 地方名は点の下',z[0]===8&&z[1]<z[2],z);await p.context().close()}
await b.close();console.log(bad?'NG '+bad:'全部 PASS');process.exit(bad?1:0)})()
