/* 選ぶ・消すボタンの字の大きさと色（清単60）、「‹ リスト一覧」（清単84）  node tools/regress/clear_buttons.js [URL] */
const { chromium } = require('playwright');
const U = process.argv[2] || 'http://localhost:8765/', bad = [];
const ok = (n, v, d) => { if (!v) bad.push(n); console.log((v ? 'PASS ' : 'FAIL ') + n + (v ? '' : ' → ' + JSON.stringify(d))); };
(async () => {
  const b = await chromium.launch();
  await Promise.all([[360, 0], [1440, 1]].map(async ([w, d]) => {
    const m = w < 820, c = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: m, hasTouch: m, locale: 'ja-JP', colorScheme: d ? 'dark' : 'light' }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(20000);
    const blue = d ? 'rgb(127, 176, 255)' : 'rgb(42, 111, 214)', red = d ? 'rgb(255, 138, 122)' : 'rgb(198, 59, 43)', navy = d ? 'rgb(169, 192, 224)' : 'rgb(31, 58, 95)';
    const st = async (n, s, t, col, fs = '13px', fw = '400') => { const r = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return []; const c = getComputedStyle(e); return [e.textContent.trim(), c.color, c.fontSize, c.fontWeight, c.borderTopWidth, c.backgroundColor]; }, s); ok(w + ' ' + n, r[0] === t && r[1] === col && r[2] === fs && r[3] === fw && r[4] === '0px' && r[5] === 'rgba(0, 0, 0, 0)', r); };
    const open = async h => { await p.goto('about:blank'); await p.goto(U + h); await p.waitForFunction(() => window.fk && Object.values(fk.data().DATA).flat().length); await p.waitForTimeout(900); };
    await open('#pref-26');
    await p.evaluate(() => { const i = Object.values(fk.data().DATA).flat().slice(0, 9).map(o => o.id); localStorage.setItem('fukeiin-mylist-v1', JSON.stringify({ want: i, been: [] })); localStorage.setItem('fukeiin-hist-v1', JSON.stringify(i.map((x, k) => [x, Date.now() - k]))); localStorage.setItem('fukeiin-lists-v1', JSON.stringify({ v: 1, lists: [{ id: 'a1', name: '京都の旅', memo: '', ids: i, v: 1 }] })); });
    await open('#pref-26');
    await p.click('#side [data-fl="p"]'); await st('市区町村', '.flsh .pclr', 'クリア', blue); await p.click('.flsh [data-a=close]');
    await p.click('#side [data-fl="c"]'); await st('絞り込み', '.flsh .pclr', 'クリア', blue); await p.click('.flsh [data-k="been"]'); await p.click('.flsh [data-ok]'); await p.waitForTimeout(400);
    await st('0件', '[data-gclr]', '絞り込みをクリア', blue); await p.click('[data-gclr]'); await p.waitForTimeout(400);
    await p.click('.hisb'); await p.waitForTimeout(500); await st('閲覧履歴', '#hisv .hcl', 'すべて消去', red); await p.click('#hisv .hx'); await p.waitForTimeout(500);
    await p.evaluate(() => lsOn()); await p.waitForTimeout(500); await st('一括追加 解除', '#lsal', 'すべて解除', blue); await p.click('#lsal'); await st('一括追加 選択', '#lsal', 'すべて選択', blue);
    await open('#mylist'); await p.evaluate(() => document.querySelector('#mklst').click()); await p.waitForTimeout(500); await st('共有', '#slall', 'すべて解除', blue);
    await open('#mylist'); const go = t => p.evaluate(t => [...document.querySelectorAll('#side button')].find(e => new RegExp(t).test(e.textContent.trim())).click(), t); await go('^リスト'); await p.waitForTimeout(400); await go('京都の旅'); await p.waitForTimeout(700); await st('リスト一覧', '#lback', '‹ リスト一覧', navy, '14px', '600');
    await c.close();
  }).map(q => q.catch(e => ok('操作', false, e.message.slice(0, 200)))));
  await b.close(); console.log(bad.length ? 'NG ' + bad.length : '全部 PASS'); process.exit(bad.length ? 1 : 0);
})();
