/* はじめて保存した時の案内（清単8、ZZ330）：カード・一覧・ギャラリーのどこでも、★・行った合わせて1回。失敗・取り消しでは出ず、使い切らない
   node tools/regress/first_save.js [URL]（SHOT=フォルダ で画像） */
const { chromium } = require('playwright');
const U = process.argv[2] || 'http://localhost:8765/', bad = [], SH = process.env.SHOT;
const ok = (n, v, d) => { if (!v) bad.push(n); console.log((v ? 'PASS ' : 'FAIL ') + n + (v ? '' : ' → ' + JSON.stringify(d))); };
const T = { want: 'お気に入りに追加しました。', been: '「行った」に追加しました。' };
(async () => {
  const b = await chromium.launch();
  const one = async (w, d) => {
    const m = w < 820, t0 = w + (d ? '暗 ' : ' ');
    const open = async () => { const c = await b.newContext({ viewport: { width: w, height: m ? 740 : 900 }, isMobile: m, hasTouch: m, deviceScaleFactor: SH ? 2 : 1, locale: 'ja-JP', colorScheme: d ? 'dark' : 'light' }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(15000); await p.goto(U + '#pref-26'); await p.waitForFunction(() => window.fk && document.querySelector('#list li b')); await p.waitForTimeout(900); return p; };
    const tx = p => p.evaluate(() => { const e = document.querySelector('.toast'); return e ? e.innerText.replace(/\n+/g, '|') : ''; });
    const first = (x, k) => x.startsWith(T[k]) && x.includes('記録はこのブラウザにのみ保存されます。') && x.includes('詳しくはこちら');
    /* それぞれの場所を開いて、ボタンの場所を返す */
    const P = {
      カード: async p => { await p.evaluate(() => { document.querySelector('.leaflet-popup-close-button')?.click(); }); if (m) { await p.evaluate(() => window.fk && 0); const li = p.locator('#list > li > button[data-id]').first(); await li.click(); await p.waitForTimeout(500); await p.click('#list li.xp .xpm'); } else await p.locator('#list > li > button[data-id]').first().click(); await p.waitForSelector('.leaflet-popup .fv[data-fav=want]'); await p.waitForTimeout(700); return k => `.leaflet-popup .fv[data-fav=${k}]`; },
      一覧: async p => { await p.locator('#list > li > button[data-id]').nth(2).click(); await p.waitForSelector('#list li.xp .fv'); await p.waitForTimeout(500); return k => `#list li.xp .fv[data-xfav=${k}]`; },
      ギャラリー: async p => { await p.locator('.gseg button', { hasText: 'ギャラリー' }).first().click(); await p.waitForSelector('#gview .gt'); await p.waitForTimeout(500); await p.locator('#gview .gt').nth(3).click(); const G = m ? '#gview .gxl li.xp' : '#list li.xp.xpt'; await p.waitForSelector(G + ' .fv'); await p.waitForTimeout(500); return k => `${G} .fv[data-xfav=${k}]`; },
      閲覧履歴: async p => { await p.evaluate(() => { const id = +document.querySelector('#list > li > button[data-id]').dataset.id; localStorage.setItem('fukeiin-hist-v1', JSON.stringify([[id, Date.now()]])); }); await p.click('.hisb'); await p.waitForSelector('#hisv .hr'); await p.waitForTimeout(500); await p.click('#hisv .hr'); await p.waitForTimeout(600); return k => `#hisv .fv[data-xfav=${k}]`; }
    };
    const names = m ? ['カード', '一覧', 'ギャラリー', '閲覧履歴'] : ['カード', 'ギャラリー'];
    await Promise.all(names.map(async (n, i) => {
      const k = i % 2 ? 'been' : 'want', o = k === 'want' ? 'been' : 'want', t = t0 + n + ' ';
      const p = await open(); try {
        const sel = await P[n](p);
        /* 失敗：成功の案内は出ない。もう一度押すと出る */
        await p.evaluate(() => { window._si = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error('full'); }; }); await p.click(sel(k)); await p.waitForTimeout(350);
        let x = await tx(p); ok(t + '失敗では成功の案内なし', x && !first(x, k) && await p.evaluate(() => !localStorage.getItem('fukeiin-hint-v1')), x);
        await p.evaluate(() => { Storage.prototype.setItem = window._si; document.querySelector('.toast')?.remove(); }); await p.waitForTimeout(300);
        await p.click(sel(k)); await p.waitForTimeout(350); x = await tx(p); ok(t + k + ' やり直すと1回目の案内', first(x, k) && await p.evaluate(() => document.querySelectorAll('.toast').length === 1), x);
        if (SH) await p.screenshot({ path: `${SH}/fs_${w}${d ? 'd' : ''}_${i}.png` });
        await p.waitForTimeout(3500); ok(t + '3.5秒後もまだある', first(await tx(p), k));
        await p.click('.toast .tlk'); await p.waitForTimeout(500); ok(t + '詳しくはこちら', await p.evaluate(() => [...document.querySelectorAll('.bsheet')].some(e => /保存とバックアップ|バックアップ/.test(e.innerText))));
        await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('.bsheet [data-a=close], .bsheet .bx')?.click()); await p.waitForTimeout(500);
        /* もう一つの動作でも、取り消して入れ直しても出ない */
        if (await p.locator(sel(o)).count()) { await p.click(sel(o)); await p.waitForTimeout(350); x = await tx(p); ok(t + '2つ目の動作では出ない', !x.includes('記録はこのブラウザ'), x); await p.click(sel(k)); await p.waitForTimeout(250); await p.click(sel(k)); await p.waitForTimeout(350); x = await tx(p); ok(t + '入れ直しでも出ない', !x.includes('記録はこのブラウザ'), x); } else ok(t + '戻った後もボタンがある', false);
        ok(t + '保存された', await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('fukeiin-mylist-v1')); return v.want.length + v.been.length === 2; }));
      } catch (e) { ok(t + '操作', false, e.message.slice(0, 250)); if (SH) await p.screenshot({ path: `${SH}/fs_err_${w}_${i}.png` }); }
      await p.context().close();
    }));
    /* 場所をまたいでも1回 */
    if (!d) { const p = await open(); const a = names.filter(n => n !== '閲覧履歴'); try { for (const [i, n] of a.entries()) { const sel = await P[n](p); await p.click(sel(i % 2 ? 'been' : 'want')); await p.waitForTimeout(350); const x = await tx(p); ok(t0 + 'またぐ ' + (i + 1) + ' ' + n, x.includes('記録はこのブラウザ') === !i, x); await p.evaluate(() => document.querySelector('.toast')?.remove()); if (i === 0 && m) { await p.evaluate(() => { const e = document.querySelector('.leaflet-popup-close-button'); e && e.click(); }); await p.goto(U + '#pref-27'); await p.reload(); await p.waitForFunction(() => window.fk && document.querySelector('#list li b')); await p.waitForTimeout(900); } } } catch (e) { ok(t0 + 'またぐ 操作', false, e.message.slice(0, 200)); } await p.context().close(); }
  };
  await one(360, 0); await one(1440, 0); await one(360, 1);
  await b.close(); console.log(bad.length ? 'NG ' + bad.length : '全部 PASS'); process.exit(bad.length ? 1 : 0);
})();
