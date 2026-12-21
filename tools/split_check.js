#!/usr/bin/env node
/* 分割版の点検：node tools/split_check.js
   index.html（全部入り）と tools/split.js の公開版を並べて開き、
   1) 読み込む前から同じであるべきもの（本局・駅前局・駅近・県の範囲）
   2) 全部読み込んだ後のデータ（局・最寄駅・見どころ・読み・キーワード・市区町村の形）
   が一字一句同じかを比べる。違いがあれば一覧を出して終了コード 1。 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
/* node tools/split_check.js <dir> ：作り直さず、その公開版（これから出すもの）を点検する */
const GIVEN = process.argv[2] && path.resolve(process.argv[2]);
const ROOT = path.resolve(__dirname, '..'), OUT = GIVEN || fs.mkdtempSync(path.join(os.tmpdir(), 'fk-split-'));
if (!GIVEN) console.log(cp.execFileSync('node', [path.join(__dirname, 'split.js'), OUT]).toString().trim());
const serve = dir => new Promise(res => { const s = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end() } else { r.writeHead(200, { 'content-type': /\.html$/.test(f) ? 'text/html; charset=utf-8' : 'application/json' }); r.end(d) } }) }).listen(0, () => res(s)) });
const canon = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, k) => (o[k] = v[k], o), {}) : v);
(async () => {
  const sa = await serve(ROOT), sb = await serve(OUT), b = await chromium.launch(), bad = [];
  const open = async s => { const c = await b.newContext(); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort()); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); await p.goto('http://localhost:' + s.address().port + '/#japan'); await p.waitForFunction(() => window.fk && fk.st().cur === 'japan'); return { p, errs } };
  const A = await open(sa), B = await open(sb);
  for (const k of ['eki', 'bb']) { const [x, y] = await Promise.all([A.p.evaluate(k => JSON.stringify(fk[k]()), k), B.p.evaluate(k => JSON.stringify(fk[k]()), k)]); if (x !== y) bad.push('読み込み前の ' + k + ' が違う') }
  await B.p.evaluate(() => fk.lzAll());
  const [da, db] = await Promise.all([A.p.evaluate(() => fk.data()), B.p.evaluate(() => fk.data())]);
  for (const k of Object.keys(da)) {
    if (k === 'DATA') { for (const p in da.DATA) { const x = da.DATA[p], y = (db.DATA[p] || []); if (x.length !== y.length) { bad.push(`DATA[${p}] 局数 ${x.length} ≠ ${y.length}`); continue } x.forEach((o, i) => { if (canon(o) !== canon(y[i])) bad.push(`DATA[${p}] ${o.id} ${o.n}`) }) } if (Object.keys(db.DATA).length !== Object.keys(da.DATA).length) bad.push('DATA の県の数'); continue }
    const x = da[k], y = db[k]; if (canon(x) === canon(y)) continue;
    if (Array.isArray(x)) { bad.push(k + ' が違う'); continue }
    const ks = new Set([...Object.keys(x), ...Object.keys(y || {})]); let n = 0; for (const i of ks) if (canon(x[i]) !== canon((y || {})[i])) { if (n++ < 5) bad.push(`${k}[${i}]`) } if (n > 5) bad.push(`${k} ほか ${n - 5} 件`);
  }
  [...A.errs, ...B.errs].forEach(e => bad.push('ページのエラー: ' + e.slice(0, 200)));
  const n = Object.values(da.DATA).flat().length;
  console.log(bad.length ? '違いあり：\n' + bad.slice(0, 60).join('\n') : `違いなし（${Object.keys(da.DATA).length} 県 ${n} 局、本局 ${da.cen.length}、キーワード ${Object.keys(da.MOTIF_KW).length} 局分）`);
  await b.close(); sa.close(); sb.close(); if (!GIVEN) fs.rmSync(OUT, { recursive: true, force: true }); process.exit(bad.length ? 1 : 0);
})();
