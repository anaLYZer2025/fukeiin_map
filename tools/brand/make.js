#!/usr/bin/env node
/* 共有プレビュー画像（ogp.png）とサイトのアイコン（icon/）を作る。
     node tools/brand/make.js
   「11,000以上」は index.html の局の数から（日本郵便の風景印画像は使わない）。局が大きく増減したら作り直す。
   作り直したら index.html の og:image の ?v= を上げる（LINE・X は同じURLの画像を長く覚えているため）。
   文字は Google Fonts の Zen Kaku Gothic New を読む（ネット接続が必要）。 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
/* 局の数（"la":35.0,"lo":135.0 の並びを数える） */
const pts = []; { const re = /"la":(-?[\d.]+),"lo":(-?[\d.]+)/g; let m; while ((m = re.exec(html))) pts.push([+m[2], +m[1]]); }
if (pts.length < 10000) throw new Error('局の座標が読めません: ' + pts.length);
/* サイトの印（Alice が 12-27 に選んだ形）。形は marks.json：
     header = ページの見出し（折りたたんだ地図に「風」の丸い印）→ index.html の h1 i
     icon   = タブ・ホーム画面（朱の方印「風」）→ icon/
     share  = 共有画像（日本地図の切手に「風」の丸い印）→ ogp.png ／ foot = その軽い版 → index.html の ALB_MK（リストの画像の下）
   「風」の字は New Tegomin（SIL Open Font License 1.1）の輪郭に手を入れたもの */
const M = JSON.parse(fs.readFileSync(path.join(__dirname, 'marks.json'), 'utf8'));
const inner = k => M[k].p.map(([c, d]) => `<path fill="${c}" fill-rule="evenodd" d="${d}"/>`).join('');
const mk = (k, h) => { const [, , w, H] = M[k].vb.split(' ').map(Number); return `<svg viewBox="${M[k].vb}" width="${(h * w / H).toFixed(1)}" height="${h}" style="flex:none">${inner(k)}</svg>`; };
const head = '<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@500;700&display=block"><style>*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden;font-family:"Zen Kaku Gothic New"}h1{margin:0;font-weight:700;line-height:1.15;display:flex;align-items:center}p{margin:0;font-weight:500}</style>';
const n = Math.floor(pts.length / 1000) * 1000;
const A = head + `<style>body{background:#dfe9f3;color:#18202b}.w{position:absolute;inset:0;display:flex;align-items:center;gap:54px;padding-left:88px}h1{font-size:92px;color:#1f3a5f}p{font-size:36px;margin-top:26px;line-height:1.55}</style>
<div class="w">${mk('share', 420)}<div><h1>風景印マップ</h1><p>全国${n.toLocaleString()}以上の風景印を、<br>地名と図案で探せる地図</p></div></div>`;
/* アイコン：朱の方印「風」。端末側で角が丸く切られるので、余白つき・地は白 */
const icon = (s, k) => `<!DOCTYPE html><body style="margin:0;width:${s}px;height:${s}px;background:#fff;display:flex;align-items:center;justify-content:center">${mk('icon', s * k)}`;
(async () => {
  const b = await chromium.launch(), dir = path.join(ROOT, 'icon'); fs.mkdirSync(dir, { recursive: true });
  const shot = async (h, w, ht, to, o = {}) => { const p = await b.newPage({ viewport: { width: w, height: ht } }); await p.setContent(h, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: to, ...o }); await p.close(); };
  await shot(A, 1200, 630, path.join(ROOT, 'ogp.png'));
  fs.writeFileSync(path.join(dir, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${M.icon.vb}">${inner('icon')}</svg>\n`);
  const tab = `<!DOCTYPE html><body style="margin:0;background:transparent">${fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8').replace('<svg ', '<svg width="48" height="48" style="display:block" ')}`;
  await shot(tab, 48, 48, path.join(dir, 'icon-48.png'), { omitBackground: true });
  for (const [f, s, k] of [['apple-touch-icon.png', 180, .74], ['icon-192.png', 192, .74], ['icon-512.png', 512, .74]]) await shot(icon(s, k), s, s, path.join(dir, f));
  await b.close(); console.log('局 ' + pts.length);
})();
