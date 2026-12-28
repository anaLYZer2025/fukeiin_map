#!/usr/bin/env node
/* 公開版を作る：index.html（全部入り・編集するのはこちら）から、軽い索引だけを持つ index.html と
   県ごとの data/pref/NN.json・図案キーワード data/kw.json を <out> に書き出す。リポジトリの index.html は書き換えない。
     node tools/split.js <out>            公開用一式（追跡中のファイルのうち tools/ と .github/ 以外も写す）
     node tools/split.js <out> --debug    点検用：まだ読んでいない局の住所などを読んだ場所を window.__miss に記録
   ページ側の仕組みは index.html の「データの分割読み込み」を参照。 */
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), crypto = require('crypto'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const out = process.argv[2], DEBUG = process.argv.includes('--debug');
if (!out) { console.error('usage: node tools/split.js <out> [--debug]'); process.exit(2); }
let src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (/const __LAZY=/.test(src)) { console.error('index.html はすでに分割版です'); process.exit(1); }

/* text[i] から始まる { } / [ ] の対応する終わり（文字列の中は飛ばす） */
function endOf(text, i) {
  const open = text[i], close = open === '{' ? '}' : ']';
  let d = 0, q = null;
  for (let j = i; j < text.length; j++) {
    const c = text[j];
    if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === '{' || c === '[') d++;
    else if (c === '}' || c === ']') { d--; if (d === 0) { if (c !== close) throw new Error('unbalanced'); return j + 1; } }
  }
  throw new Error('no end');
}
/* 「const NAME=」の値の位置と中身 */
function find(name) {
  const m = new RegExp('(^|[^A-Za-z0-9_$.])const ' + name + '=').exec(src);
  if (!m) throw new Error('const ' + name + ' が見つかりません');
  const s = m.index + m[0].length, e = endOf(src, s);
  return { s, e, v: vm.runInNewContext('(' + src.slice(s, e) + ')') };
}
const edits = [];   // [start,end,text]
const take = (name, text) => { const f = find(name); edits.push([f.s, f.e, text]); return f.v; };

/* 局 */
const DATA = {};
{
  const m = /const DATA=\{([^}]*)\}/.exec(src);
  m[1].split(',').forEach(x => { const [k, v] = x.split(':'); DATA[+k] = v.trim(); });
}
/* 県を読む前から要る局（画像表示の案内の見本＝京都清水）は、局の項目をページに残す */
const PIN = new Set([11966]);
const KEYS = ['id', 'n', 'la', 'lo', 'a', 's', 'au', 'd', 'im'];
const offs = {}, prefOf = new Map();
for (const k in DATA) {
  const f = find(DATA[k]);
  f.v.forEach(o => { const ks = Object.keys(o); if (ks.length !== KEYS.length || ks.some((x, i) => x !== KEYS[i])) throw new Error('局の項目が想定と違います: ' + JSON.stringify(o).slice(0, 200)); prefOf.set(o.id, +k); });
  offs[k] = f.v;
  edits.push([f.s, f.e, '_lz(' + JSON.stringify(f.v.map(o => PIN.has(o.id) ? KEYS.map(k => o[k]) : [o.id, o.n, o.la, o.lo])) + ')']);
}
/* 市区町村の粗い形 */
const MUNI = {};
{
  const f = find('MUNI'); Object.assign(MUNI, f.v); edits.push([f.s, f.e, '{}']);
  const re = /^MUNI\[(\d+)\]=/gm; let m;
  while ((m = re.exec(src))) { const s = m.index + m[0].length, e = endOf(src, s); MUNI[+m[1]] = JSON.parse(src.slice(s, e)); edits.push([m.index, src[e] === ';' ? e + 1 : e, '']); }
}
/* 局IDで引く表：県ごとに分ける。どの県の局でもないID（廃止印など）はページに残す */
const per = {}; for (const k in DATA) per[k] = { o: offs[k].map(o => [o.id, o.a, o.s, o.au, o.d, o.im]), near: {}, own: {}, why: {}, crop: {}, ro: {}, ra: {}, zip: {}, muni: MUNI[k] || null };
for (const [name, key] of [['NEAR', 'near'], ['OWN_DESC', 'own'], ['WHY', 'why'], ['IMG_CROP', 'crop'], ['READ_OFF', 'ro'], ['READ_ADR', 'ra'], ['ZIP', 'zip']]) {
  const f = find(name), rest = {};
  for (const id in f.v) { const k = prefOf.get(+id); if (k) per[k][key][id] = f.v[id]; else rest[id] = f.v[id];
    if (PIN.has(+id) && (key === 'own' || key === 'crop')) rest[id] = f.v[id]; }
  edits.push([f.s, f.e, JSON.stringify(rest)]);
}
const NEAR = {}; for (const k in per) Object.assign(NEAR, per[k].near);
const kw = { kw: take('MOTIF_KW', '{}'), cp: take('MOTIF_CP', '{}'), rk: take('READ_KW', '{}'), cat: take('MOTIF_CAT', '{}'), d0: {} };
/* キーワードのない局は図案説明で探すので、その説明だけ図案検索のファイルに入れる */
for (const k in per) { offs[k].forEach(o => { if (kw.kw[o.id] === undefined) kw.d0[o.id] = [o.d, per[k].own[o.id] || '']; }); }
/* 地名検索の索引：全局の住所と読み、市区町村の名前と範囲、駅・名所の読み（県のファイルを読まずに全国を探せるように） */
const places = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/places.json'), 'utf8'));
const adr = {}, sp = { ro: {}, ra: {}, mu: {}, rk: {} };
for (const k in per) { offs[k].forEach(o => { adr[o.id] = o.a; }); Object.assign(sp.ro, per[k].ro); Object.assign(sp.ra, per[k].ra); }
for (const k in MUNI) sp.mu[k] = MUNI[k].features.filter(f => f.properties && f.properties.name).map(f => {
  let a = 90, b = 180, c = -90, d = -180; const walk = x => { if (typeof x[0] === 'number') { if (x[1] < a) a = x[1]; if (x[1] > c) c = x[1]; if (x[0] < b) b = x[0]; if (x[0] > d) d = x[0]; } else x.forEach(walk); }; walk(f.geometry.coordinates);
  return [f.properties.name, a, b, c, d];
});
(places.l || []).forEach(x => { if (kw.rk[x[0]] !== undefined) sp.rk[x[0]] = kw.rk[x[0]]; });

/* 本局・駅前局：ページと同じ式をそのまま動かして先に計算しておく（住所と市区町村名が要るため） */
const ctx = { DATA: offs, MUNI, CENTRAL: new Set(), STATION: new Set() };
{
  const a = src.indexOf('const KUNI='), b = src.indexOf('const DETAIL=');
  if (a < 0 || b < a) throw new Error('addCityMainOffices の周辺が見つかりません');
  vm.runInNewContext(src.slice(a, b) + ';addCityMainOffices();', ctx);
}
const eki = Object.keys(NEAR).filter(id => NEAR[id][0] && NEAR[id][0][1] <= 5).map(Number);
const bb = {};
for (const k in MUNI) {
  let a = 90, b = 180, c = -90, d = -180;
  MUNI[k].features.forEach(f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).forEach(q => q[0].forEach(([x, y]) => { if (y < a) a = y; if (y > c) c = y; if (x < b) b = x; if (x > d) d = x; })));
  bb[k] = [[a, b], [c, d]];
}

/* 書き出し */
const J = x => JSON.stringify(x);
const files = { 'kw.json': J(kw), 'adr.json': J(adr), 'sp.json': J(sp), 'places.json': fs.readFileSync(path.join(ROOT, 'data/places.json'), 'utf8'), 'yomi.json': fs.readFileSync(path.join(ROOT, 'data/yomi.json'), 'utf8') };
{ const y = JSON.parse(files['yomi.json']); if (y.s.length !== places.s.length || y.l.length !== places.l.length) { console.error('data/yomi.json の件数が places.json と違います。tools/places/yomi.py で作り直してください'); process.exit(1); } }
for (const k in per) files['pref/' + String(k).padStart(2, '0') + '.json'] = J(per[k]);
const h = crypto.createHash('sha1'); Object.keys(files).sort().forEach(f => h.update(f).update(files[f]));
const VER = h.digest('hex').slice(0, 10), BASE = 'data/v/' + VER + '/';
/* データは中身から決まる版の名前のフォルダに置く（古いページが新しいデータを混ぜて読まないように） */
const LAZY = { v: VER, b: BASE, cen: [...ctx.CENTRAL], sta: [...ctx.STATION], eki, bb };
const lz = DEBUG
  ? "const _lz=a=>a.map(r=>{const o={id:r[0],n:r[1],la:r[2],lo:r[3]};if(r.length>4){['a','s','au','d','im'].forEach((k,i)=>o[k]=r[4+i]);return o}['a','s','au','d','im'].forEach(k=>Object.defineProperty(o,k,{configurable:true,enumerable:true,get(){(window.__miss=window.__miss||[]).push(k+' '+r[0]+' '+(new Error().stack||'').split('\\n').slice(2,5).map(x=>x.trim().split(' ')[1]).join('<'));return undefined},set(v){Object.defineProperty(o,k,{value:v,writable:true,configurable:true,enumerable:true})}}));return o});"
  : 'const _lz=a=>a.map(r=>r.length>4?{id:r[0],n:r[1],la:r[2],lo:r[3],a:r[4],s:r[5],au:r[6],d:r[7],im:r[8]}:{id:r[0],n:r[1],la:r[2],lo:r[3]});';
{
  const first = Math.min(...edits.map(e => e[0]));
  const ls = src.lastIndexOf('\n', src.lastIndexOf('const ', first)) + 1;   // 最初のデータ行の頭
  edits.push([ls, ls, 'const __LAZY=' + J(LAZY) + ';' + lz + '\n']);
}
edits.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
let html = src; for (const [s, e, t] of edits) html = html.slice(0, s) + t + html.slice(e);
/* ページ本体（約300KB）を受け取っている間に、県境と（県ページを直接開いたときは）その県のデータを並行して読み始める */
{
  const pre = "<script>!function(){var P=window.__pre={},f=function(u){var p=fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()});p.catch(function(){});P[u]=p};f('data/japan_pref.json?v=1');var m=/^#pref-(\\d+)$/.exec(location.hash);if(m&&" + J(Object.keys(per).map(Number)) + ".indexOf(+m[1])>=0)f('" + BASE + "pref/'+('0'+m[1]).slice(-2)+'.json')}()</script>";
  if (!/<meta charset[^>]*>/i.test(html)) throw new Error('<meta charset> が見つかりません');
  html = html.replace(/<meta charset[^>]*>/i, m => m + '\n' + pre);
}
html = html.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- 公開版（tools/split.js が index.html から作成）。編集はリポジトリの index.html で -->');
// data/version.json：今公開している版。古いページがファイルを読めなかったとき、版が替わったのか通信の失敗かを見分ける
const site = { 'index.html': html, 'data/version.json': JSON.stringify({ v: VER }) }; for (const f in files) site[BASE + f] = files[f];

fs.mkdirSync(out, { recursive: true });
let tracked = [];
try { tracked = cp.execSync('git ls-files', { cwd: ROOT, maxBuffer: 1 << 26 }).toString().split('\n').filter(Boolean); } catch (e) { }
for (const f of tracked) {
  if (/^(tools|\.github)\//.test(f) || f === 'index.html' || f === 'data/places.json' || f === 'data/yomi.json' || /\.md$/.test(f)) continue;
  const to = path.join(out, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), to);
}
for (const f in site) { const to = path.join(out, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, site[f]); }

const gz = s => zlib.gzipSync(Buffer.from(s), { level: 9 }).length, kb = n => (n / 1024).toFixed(0);
const pf = Object.keys(files).filter(f => f.startsWith('pref/'));
console.log('版 ' + LAZY.v + '　局 ' + prefOf.size + '　県 ' + pf.length + (DEBUG ? '　（点検用）' : ''));
console.log('元の index.html      ' + kb(Buffer.byteLength(src)) + ' KB / gzip ' + kb(gz(src)) + ' KB');
console.log('公開版 index.html    ' + kb(Buffer.byteLength(html)) + ' KB / gzip ' + kb(gz(html)) + ' KB');
for (const f of ['adr.json', 'sp.json', 'places.json', 'yomi.json', 'kw.json']) console.log((f + '              ').slice(0, 21) + kb(Buffer.byteLength(files[f])) + ' KB / gzip ' + kb(gz(files[f])) + ' KB');
const ps = pf.map(f => [f, gz(files[f])]).sort((a, b) => b[1] - a[1]);
console.log('pref/*.json          合計 gzip ' + kb(ps.reduce((s, x) => s + x[1], 0)) + ' KB、平均 ' + kb(ps.reduce((s, x) => s + x[1], 0) / ps.length) + ' KB、最大 ' + ps[0][0] + ' ' + kb(ps[0][1]) + ' KB、最小 ' + ps[ps.length - 1][0] + ' ' + kb(ps[ps.length - 1][1]) + ' KB');
