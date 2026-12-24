/* スマホ：一覧の面を上げたまま局を開くと、面が下がってカード全体が見えるか。長いカードの中身が切れないか。「一覧に戻る」で元の高さと検索語に戻るか。
   使い方: node tools/regress/panel_card.js [URL] （既定 http://localhost:8765/、約40秒。失敗があれば終了コード1） */
const { chromium } = require('playwright');
const U = process.argv[2] || 'http://localhost:8765/';
let fail = 0;
const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) fail++; };

async function run(b, name, query, panelUp) {
  const c = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, locale: 'ja-JP' });
  const p = await c.newPage();
  await p.route(u => /script\.google|openstreetmap|japanpost/.test(u.href), r => r.abort());
  await p.addInitScript(() => {
    for (const k of ['hint', 'swipe-hint', 'zoom-hint', 'intro', 'lsbub', 'locbub', 'thhint']) localStorage.setItem('fukeiin-' + k + '-v1', '1');
    localStorage.setItem('fukeiin-gal-v1', '0');
  });
  await p.goto(U + '#pref-29');
  await p.waitForFunction(() => window.fk);
  await p.waitForTimeout(2500);
  if (panelUp) { await p.locator('#list button[data-id]').nth(2).evaluate(e => e.click()); await p.waitForTimeout(1200); }
  await p.locator('[data-mode=place]').first().evaluate(e => e.click());
  await p.fill('#q', query);
  await p.locator('#list li.cand button[data-id]').first().waitFor();
  await p.waitForTimeout(500);
  const top = () => p.evaluate(() => Math.round(document.getElementById('xph')?.getBoundingClientRect().top || 0));
  const before = await top();
  await p.locator('#list li.cand button[data-id]').first().tap();
  await p.waitForTimeout(2800);
  const s = await p.evaluate(() => {
    const w = document.querySelector('.leaflet-popup-content-wrapper'), x = document.getElementById('xph')?.getBoundingClientRect();
    if (!w) return null;
    const r = w.getBoundingClientRect(), hd = document.querySelector('header').getBoundingClientRect().bottom;
    return { top: r.top, bottom: r.bottom, min: Math.max(0, hd), max: x && x.height ? x.top : innerHeight };
  });
  ok(name + '：カード全体が見える', s && s.top >= s.min - 1 && s.bottom <= s.max + 1, s);
  const pill = p.locator('#lbk');
  if (!(await pill.count())) { ok(name + '：「一覧に戻る」がある', false); await c.close(); return; }
  await pill.evaluate(e => e.click());
  await p.waitForTimeout(1200);
  const a = { panel: await top(), q: await p.inputValue('#q'), cand: await p.locator('#list li.cand').count() };
  ok(name + '：一覧に戻る', a.panel === before && a.q === query && a.cand > 0, { before, ...a });
  await c.close();
}

/* 一番長いカード（小樽堺町）：中身が切れず、閉じたら地図の高さとページの位置が元に戻る */
async function long(b, w, h, scale) {
  const name = `長いカード ${w}x${h} 字${scale}倍`;
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, locale: 'ja-JP' });
  const p = await c.newPage();
  await p.route(u => /script\.google|openstreetmap|japanpost/.test(u.href), r => r.abort());
  await p.addInitScript(() => localStorage.setItem('fukeiin-intro-v1', '1'));
  await p.goto(U + '#pref-1');
  await p.waitForFunction(() => window.fk);
  await p.addStyleTag({ content: `html,body,body *{-webkit-text-size-adjust:${scale * 100}%!important;text-size-adjust:${scale * 100}%!important}` });
  await p.waitForTimeout(2000);
  const pos = () => p.evaluate(() => [fk.map.getContainer().offsetHeight, scrollY]);
  const before = await pos();
  await p.evaluate(() => { const m = fk.mk().find(m => m.o && m.o.id === 1131); fk.map.setView(m.getLatLng(), 12, { animate: false }); m.openPopup(); });
  await p.waitForTimeout(2000);
  const s = await p.evaluate(() => {
    const n = document.querySelector('.leaflet-popup-content'), r = document.querySelector('.leaflet-popup-content-wrapper').getBoundingClientRect(), d = n.querySelector('.ds');
    return { card: n.scrollHeight - n.clientHeight, ds: d.scrollHeight - d.clientHeight, top: r.top, bottom: r.bottom, vh: innerHeight };
  });
  ok(name + '：全部見える', s.card <= 1 && s.ds <= 1 && s.top >= 0 && s.bottom <= s.vh, s);
  await p.evaluate(() => fk.map.closePopup());
  await p.waitForTimeout(300);
  const after = await pos();
  ok(name + '：閉じると元に戻る', String(after) === String(before), { before, after });
  await c.close();
}

(async () => {
  const b = await chromium.launch();
  await Promise.all([run(b, '別の県の局・面が上', '道明寺南', true), run(b, '同じ県の局・面が上', '奈良中央', true), run(b, '別の県の局・面なし', '道明寺南', false)]);
  await Promise.all([long(b, 360, 640, 1), long(b, 360, 640, 1.3), long(b, 390, 664, 1)]);
  await b.close();
  console.log(fail ? fail + ' FAIL' : 'ALL PASS');
  process.exit(fail ? 1 : 0);
})();
