/* 絞り込みの説明を開いた時、窓が中身の高さまで伸びて下のボタンが切れないこと。閉じたら元の大きさ。PCの「‹ 近畿」の高さ（Alice 12-28）
   node tools/regress/sheet_fit.js [URL] */
const { chromium } = require('playwright');
const U = process.argv[2] || 'http://localhost:8765/', bad = [];
const ok = (n, v, d) => { if (!v) bad.push(n); console.log((v ? 'PASS ' : 'FAIL ') + n + (v ? '' : ' → ' + JSON.stringify(d))); };
(async () => {
  const b = await chromium.launch(), J = [[390, 844], [360, 740], [360, 640], [320, 568], [1440, 900], [1280, 640]];
  const one = async ([w, h]) => {
    const m = w < 820, t = w + 'x' + h, c = await b.newContext({ viewport: { width: w, height: h }, isMobile: m, hasTouch: m, locale: 'ja-JP' }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(20000); await p.goto(U + '#pref-13'); await p.waitForFunction(() => window.fk && document.querySelector('#list li b')); await p.waitForTimeout(800);
    if (!m) { const x = await p.evaluate(() => document.querySelector('#mapback').offsetHeight); ok(t + ' 「‹ 関東」の高さ', x >= 30 && x <= 36, x); }
    await p.click('#side [data-fl="c"]');
    const S = () => p.evaluate(() => { const f = document.querySelector('.flsh'), q = f.querySelector('.pfm'), a = f.getBoundingClientRect(); q.scrollTop = 1e4; const l = q.lastElementChild.getBoundingClientRect(), k = q.getBoundingClientRect(), o = { top: a.top, bot: a.bottom, over: q.scrollHeight - q.clientHeight, cut: l.bottom - k.bottom }; q.scrollTop = 0; return o; });
    const s0 = await S(); await p.click('.flsh [data-inf]'); const s1 = await S(); await p.click('.flsh [data-inf]'); const s2 = await S();
    ok(t + ' 画面の中', s1.top >= 0 && s1.bot <= h + .5, s1); ok(t + ' 全部見える', s1.over <= 0 || (s1.top <= 25 && h < 600), s1); ok(t + ' 最後まで動かすと切れない', s1.cut <= .5, s1); ok(t + ' 閉じたら元どおり', Math.abs(s0.top - s2.top) < 1 && Math.abs(s0.bot - s2.bot) < 1, [s0, s2]);
    await c.close();
  };
  while (J.length) await Promise.all(J.splice(0, 3).map(a => one(a).catch(e => ok(a.join('x') + ' 操作', false, e.message.slice(0, 200)))));
  await b.close(); console.log(bad.length ? 'NG ' + bad.length : '全部 PASS'); process.exit(bad.length ? 1 : 0);
})();
