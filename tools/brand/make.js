#!/usr/bin/env node
/* 共有プレビュー画像（ogp.png）とサイトのアイコン（icon/）を作る。
     node tools/brand/make.js [--ogp-b <出力先>]
   地図の点は index.html の局の座標から描く（日本郵便の風景印画像は使わない）。局が大きく増減したら作り直す。
   作り直したら index.html の og:image の ?v= を上げる（LINE・X は同じURLの画像を長く覚えているため）。
   文字は Google Fonts の Zen Kaku Gothic New を読む（ネット接続が必要）。 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
/* 局の座標（"la":35.0,"lo":135.0 の並び） */
const pts = []; { const re = /"la":(-?[\d.]+),"lo":(-?[\d.]+)/g; let m; while ((m = re.exec(html))) pts.push([+m[2], +m[1]]); }
if (pts.length < 10000) throw new Error('局の座標が読めません: ' + pts.length);
const jp = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/japan_pref.json'), 'utf8'));
const my = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI;
/* 範囲 [西,南,東,北] を x,y,w,h の枠に収める */
function map(box, x, y, w, h, st) {
  const [W, S, E, N] = box, k = Math.min(w / (E - W), h / (my(N) - my(S))), ox = x + (w - k * (E - W)) / 2, oy = y + (h - k * (my(N) - my(S))) / 2;
  const P = ([lo, la]) => [(ox + (lo - W) * k).toFixed(1), (oy + (my(N) - my(la)) * k).toFixed(1)];
  let d = '';
  jp.features.forEach(f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).forEach(p => {
    const r = p[0]; if (!r.some(([lo, la]) => lo > W && lo < E && la > S && la < N)) return;
    d += 'M' + r.map(q => P(q).join(' ')).join('L') + 'Z'; }));
  const c = pts.filter(([lo, la]) => lo > W && lo < E && la > S && la < N).map(P);
  return `<path d="${d}" fill="${st.land}" stroke="${st.line}" stroke-width="1"/><path d="${c.map(([a, b]) => `M${a} ${b}h0`).join('')}" stroke="${st.dot}" stroke-width="${st.r}" stroke-linecap="round" opacity="${st.o}"/>`;
}
const MAIN = [128.4, 30.2, 146.0, 45.7], OKI = [126.6, 25.9, 128.5, 27.0];
const ring = (s, c) => `<svg viewBox="0 0 100 100" width="${s}" height="${s}"><circle cx="50" cy="50" r="42" fill="none" stroke="${c}" stroke-width="13"/><circle cx="50" cy="50" r="17" fill="${c}"/></svg>`;
const head = '<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@500;700&display=block"><style>*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden;font-family:"Zen Kaku Gothic New"}svg.m{position:absolute;inset:0}h1{margin:0;font-weight:700;line-height:1.15;display:flex;align-items:center}p{margin:0;font-weight:500}</style>';
const n = Math.floor(pts.length / 1000) * 1000;
const A = head + `<style>body{background:#dfe9f3;color:#18202b}.t{position:absolute;left:72px;top:198px}h1{font-size:84px;color:#1f3a5f;gap:22px}p{font-size:34px;margin-top:30px;line-height:1.55}</style>
<svg class="m" width="1200" height="630">${map(MAIN, 590, 18, 600, 594, { land: '#f7f4ec', line: '#d6dde6', dot: '#1f3a5f', r: 3, o: .75 })}<rect x="620" y="60" width="170" height="130" rx="8" fill="none" stroke="#9aa6b6"/>${map(OKI, 628, 66, 154, 118, { land: '#f7f4ec', line: '#d6dde6', dot: '#1f3a5f', r: 3.5, o: .75 })}</svg>
<div class="t"><h1>${ring(72, '#d23b24')}<span>風景印マップ</span></h1><p>全国${n.toLocaleString()}以上の風景印を、<br>地名と図案で探せる地図</p></div>`;
const B = head + `<style>body{background:#1f3a5f;color:#fff}.t{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}h1{font-size:88px;gap:22px}p{font-size:34px;margin-top:22px}h1 i{display:flex;padding:9px;border-radius:50%;background:#fff}</style>
<svg class="m" width="1200" height="630">${map(MAIN, 200, -60, 800, 750, { land: 'none', line: 'none', dot: '#a9c0e0', r: 3.2, o: .42 })}</svg>
<div class="t"><h1><i>${ring(62, '#d23b24')}</i><span>風景印マップ</span></h1><p>全国${n.toLocaleString()}以上の風景印を地図で</p></div>`;
/* アイコン：ページ上部の印と同じ二重丸。端末側で角が丸く切られるので、余白つき・地は紺 */
const icon = (s, k) => `<!DOCTYPE html><body style="margin:0;width:${s}px;height:${s}px;background:#fff;display:flex;align-items:center;justify-content:center">${ring(s * k, '#d23b24')}`;
(async () => {
  const b = await chromium.launch(), dir = path.join(ROOT, 'icon'); fs.mkdirSync(dir, { recursive: true });
  const shot = async (h, w, ht, to, o = {}) => { const p = await b.newPage({ viewport: { width: w, height: ht } }); await p.setContent(h, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: to, ...o }); await p.close(); };
  await shot(A, 1200, 630, path.join(ROOT, 'ogp.png'));
  const i = process.argv.indexOf('--ogp-b'); if (i > 0) await shot(B, 1200, 630, process.argv[i + 1]);
  fs.writeFileSync(path.join(dir, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="#fff" stroke="#d23b24" stroke-width="13"/><circle cx="50" cy="50" r="17" fill="#d23b24"/></svg>\n`);
  const tab = `<!DOCTYPE html><body style="margin:0;background:transparent">${fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8').replace('<svg ', '<svg width="48" height="48" style="display:block" ')}`;
  await shot(tab, 48, 48, path.join(dir, 'icon-48.png'), { omitBackground: true });
  for (const [f, s, k] of [['apple-touch-icon.png', 180, .66], ['icon-192.png', 192, .66], ['icon-512.png', 512, .66]]) await shot(icon(s, k), s, s, path.join(dir, f));
  await b.close(); console.log('局 ' + pts.length);
})();
