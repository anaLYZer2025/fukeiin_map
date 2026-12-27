#!/usr/bin/env node
/* 風景印について・保存とバックアップ・最初の記録・全部消去の文と動き（Alice 12-27、GPT ZZ309 第2〜9条）。幅 320／360／1440。
   使い方：node tools/regress/about_backup.js http://localhost:8765/ [画像を置くフォルダ]（約60秒。失敗があれば終了コード1） */
const { chromium } = require('playwright');
const U = process.argv[2] || 'http://localhost:8765/', OUT = process.argv[3];
const ML = 'fukeiin-mylist-v1';
let bad = 0;

async function run(b, W, cs) {
  const ph = W < 800, N = W + (cs === 'dark' ? 'd' : ''), out = [];
  const ok = (t, v, x) => { if (!v) bad++; out.push((v ? 'PASS ' : 'FAIL ') + N + ' ' + t + (v ? '' : ' ' + JSON.stringify(x))); };
  const c = await b.newContext({ viewport: { width: W, height: ph ? 740 : 900 }, isMobile: ph, hasTouch: ph, colorScheme: cs, locale: 'ja-JP', deviceScaleFactor: OUT ? 2 : 1 });
  await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  const p = await c.newPage();
  p.setDefaultTimeout(12000);
  p.on('pageerror', e => ok('エラーなし', false, e.message));
  const w = ms => p.waitForTimeout(ms);
  const T = q => p.evaluate(q => { const e = [...document.querySelectorAll(q)].pop(); return e ? e.innerText.replace(/\n+/g, '\n').trim() : ''; }, q);
  const shot = async (n, q) => { if (!OUT) return; const path = `${OUT}/${N}_${n}.png`; if (q) await p.locator(q).last().screenshot({ path }); else await p.screenshot({ path }); };
  /* 横にはみ出す所 */
  const fit = q => p.evaluate(q => { const r = document.querySelector(q), R = r.getBoundingClientRect(); return [...r.querySelectorAll('*')].filter(e => { const x = e.getBoundingClientRect(); return x.width && (x.right > R.right + 1 || x.left < R.left - 1); }).map(e => e.className || e.tagName); }, q);
  const noOver = async (t, q) => { const f = await fit(q); ok(t + '：はみ出しなし', !f.length, f); };
  const open = async (h, sel) => { await p.goto('about:blank'); await p.goto(U + h); await p.waitForFunction(s => window.fk && document.querySelector(s), sel); await w(1300); };
  const setML = o => p.evaluate(([k, v]) => localStorage.setItem(k, v), [ML, JSON.stringify(o)]);
  const getML = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), ML);
  const S = '.bsheet .bcard', X = '.bsheet [data-a=close]';
  try {
    await open('', '#bkd');
    /* はじめての方へ → 風景印とは */
    await p.click('.fkl'); await w(900);
    let t = await T(S);
    ok('最初の説明', t.endsWith('風景印とは\n風景印は、その土地の名所や特産品などが描かれた消印です。\n郵便局ごとに異なる図柄を、旅の思い出に集めてみませんか？\n風景印の押印例\nもっと詳しく'), t);
    const im = await p.evaluate(() => { const i = document.querySelector('.bsheet .fkph img'), r = i.getBoundingClientRect(); return [i.naturalWidth, r.width / r.height]; });
    ok('写真は全部・比率そのまま', im[0] === 960 && Math.abs(im[1] - .75) < .01, im);
    await noOver('最初の説明', S); await shot('1_about');
    await p.click('.bsheet .fkmo>summary'); await w(400);
    t = await T('.bsheet .fkmo');
    ok('もっと詳しく', t.includes('85円以上（2026年12月現在）') && t.includes('郵便窓口の営業時間をご確認ください') && t.includes('「郵頼」といいます。') && !/日付|ゆうゆう|返信用/.test(t), t);
    await noOver('開いた後', S);
    ok('一番下のリンクまで見られる', await p.evaluate(() => { const a = document.querySelector('.bsheet .fkm a'); a.scrollIntoView({ block: 'end' }); const r = a.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; }));
    await shot('2_about_open'); await p.click(X); await w(200);
    /* リンクが長い時（ZZ317 第40条）：案内は残し、書き出すボタンは1つだけ。見出しの下4px・節の間14px */
    { const a = await p.evaluate(() => Object.values(fk.data().DATA).flat().map(o => o.id).filter((x, i) => i * 7919 % 23 < 7)); await setML({ want: a.filter((x, i) => i % 3), been: a.filter((x, i) => i * 17 % 5 < 2) }); }
    await open('', '#bkd'); await p.evaluate(() => openBackup()); await w(300); t = await T(S);
    ok('長いリンク：案内は残り、同じボタンは1つ', t.includes('リンクが長いため、ファイルでのバックアップをおすすめします。\n復元用リンクをコピー\nファイルで') && !t.includes('ファイルに保存') && await p.evaluate(() => document.querySelectorAll('.bsheet [data-bk=exp]').length === 1), t);
    const sp = await p.evaluate(() => { const g = e => e.getBoundingClientRect(), b = [...document.querySelectorAll('.bsheet b.nh')]; return [getComputedStyle(b[0]).marginBottom, getComputedStyle(b[1]).marginBottom, g(b[1]).top - g(document.querySelector('.bsheet .bksv')).bottom, g(document.querySelector('.bsheet .bkt')).top - g(b[1]).bottom]; });
    ok('間隔 4px・14px', sp.join() === '4px,4px,14,4', sp); await noOver('長いリンク', S); await shot('10_long', S);
    await p.evaluate(k => localStorage.removeItem(k), ML); await open('', '#bkd');
    /* 一番下の欄 */
    await p.click('#fkd>summary'); await w(700);
    t = await T('#fkd'); ok('欄も同じ文', t.includes('集めてみませんか？\n風景印の押印例\nもっと詳しく'), t);
    await shot('3_foot_about', '#fkd');
    await p.click('#fkd .fkmo>summary'); await w(200);
    ok('開いても欄は閉じない', await p.evaluate(() => document.getElementById('fkd').open && document.querySelector('#fkd .fkmo').open));
    await noOver('風景印について', '#fkd'); await shot('4_foot_about_open', '#fkd'); await p.click('#fkd>summary');
    await p.click('#bkd>summary'); await w(300);
    t = await T('#bkd');
    ok('3つの場合はたたむ', t.includes('以下の場合、記録が消えたり、見られなくなったりすることがあります。') && !t.includes('プライベート'), t);
    ok('全部消去のボタン', t.includes('このサイトの記録と設定をすべて消去'), t);
    await shot('5_foot_backup', '#bkd');
    await p.click('#bkd .svr'); t = await T('#bkd');
    ok('その場で開く', t.includes('長期間サイトを利用しなかった場合（Safariなど）') && t.includes('LINEやWeChatなどのアプリ内で開いた場合'), t);
    await noOver('保存とバックアップ', '#bkd'); await shot('6_foot_backup_open', '#bkd');
    await p.click('#bkd .svr'); t = await T('#bkd'); ok('もう一度でたたむ', !t.includes('プライベート'), t);
    ok('ファイルの行は1行', await p.evaluate(() => { const a = [...document.querySelectorAll('#bkd .bkf button')].map(x => x.getBoundingClientRect().top); return a.length === 2 && Math.abs(a[0] - a[1]) < 2; }));
    await p.evaluate(() => localStorage.setItem('fukeiin-lists-v1', '{"lists":[]}')); await open('', '#bkd'); await p.click('#bkd>summary'); await p.click('#bkd [data-bk=link]'); await w(200);/* 例のリストも外す */
    t = await T('#bkd .bkmsg'); ok('空の時の文', t === 'マイリストがまだ空です', t);
    /* 最初の記録 → 詳しくはこちら */
    for (const [k, h] of [['want', 'お気に入りに追加しました。'], ['been', '「行った」に追加しました。']]) {
      const c2 = await b.newContext({ viewport: { width: W, height: ph ? 740 : 900 }, isMobile: ph, hasTouch: ph, colorScheme: cs, locale: 'ja-JP', deviceScaleFactor: OUT ? 2 : 1 });
      await c2.route(/^https?:\/\/(?!localhost)/, r => r.abort());
      const q = await c2.newPage(); q.setDefaultTimeout(12000);
      await q.goto(U + '#pref-29'); await q.waitForFunction(() => window.fk && document.querySelector('#list button[data-id]')); await q.waitForTimeout(1500);
      await q.evaluate(() => { findDot(+document.querySelector('#list>li>button[data-id]').dataset.id).openPopup(); }); await q.waitForTimeout(1100);/* 最初の案内は地図のカードから記録した時に出る */
      await q.evaluate(k => document.querySelector(`.pop .fv[data-fav=${k}]`).click(), k); await q.waitForSelector('.toast.stk', { timeout: 5000 }).catch(() => {}); await q.waitForTimeout(300);
      const Q = s => q.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\n+/g, '\n').replace('✕', '').trim() : ''; }, s);
      t = await Q('.toast.stk'); ok('最初の記録 ' + k, t === h + '\n記録はこのブラウザにのみ保存されます。\n詳しくはこちら', t);
      if (OUT) await q.screenshot({ path: `${OUT}/${N}_7_first_${k}.png` });
      const url = q.url(); await q.click('.toast.stk .tlk'); await q.waitForTimeout(400);
      t = await Q(S);
      ok('詳しくはこちら → 場合はたたんだ状態 ' + k, t.includes('保存とバックアップ') && !t.includes('プライベートブラウズ') && t.includes('復元用リンクをコピー') && !t.includes('ブラウザ保存について'), t);
      if (OUT && k === 'want') await q.screenshot({ path: `${OUT}/${N}_8_details.png` });
      await q.click('.bsheet .svr'); await q.waitForTimeout(200); t = await Q(S); ok('押すと開く ' + k, t.includes('プライベートブラウズ') && t.includes('LINEやWeChat'), t);
      if (OUT && k === 'want') await q.screenshot({ path: `${OUT}/${N}_8b_details_open.png` });
      await q.click(X); ok('閉じると元の画面 ' + k, q.url() === url && !(await q.$('.bsheet')));
      await c2.close();
    }
    /* 全部消去の確認 */
    await setML({ want: [399, 11966], been: [539] });
    await p.evaluate(() => localStorage.setItem('other-site-key', '1'));
    await open('#mylist', '#bkd');
    const ask = async () => { await p.evaluate(() => { document.getElementById('bkd').open = true; document.querySelector('[data-rstall]').click(); }); await w(400); };
    await ask(); t = await T(S);
    ok('消去の確認', /お気に入り 2件・行った 1件/.test(t) && /リスト \d+件/.test(t) && /閲覧履歴 \d+件/.test(t) && !/\d局/.test(t) && t.includes('閲覧履歴と表示の設定は含まれません。') && t.includes('バックアップを開く ›') && t.includes('元に戻すことはできません'), t);
    await noOver('消去の確認', S); await shot('9_reset');
    await p.click('[data-opbk]'); await w(300); t = await T(S);
    ok('バックアップを開く', t.includes('復元用リンクをコピー') && (await p.$$('.bsheet')).length === 1, t);
    await p.click(X); ok('まだ消えていない', (await getML()).want.length === 2);
    /* 復元用リンクは今の記録を上書きしない */
    const h = await p.evaluate(() => backupLink().split('#')[1]);
    await setML({ want: [783], been: [399], beenAt: { 399: '2026-01-02' } });
    await open('#' + h, '.bsheet [data-a=ok]'); await p.click('.bsheet [data-a=ok]'); await w(700);
    const f = await getML();
    ok('復元：前の記録も残る', [783, 399, 11966].every(i => f.want.includes(i)) && [399, 539].every(i => f.been.includes(i)) && f.beenAt[399] === '2026-01-02', f);
    t = (await T('.toast')).replace('✕', '').trim(); ok('1文の通知は「。」なし', /追加しました(（.*）)?$/.test(t), t);
    await ask(); await p.click('#rstok'); await p.waitForFunction(k => window.fk && !localStorage.getItem(k), ML); await w(1500);/* 読み直しが終わるまで */
    ok('消去はこのサイトの分だけ', await p.evaluate(k => !localStorage.getItem(k) && localStorage.getItem('other-site-key') === '1', ML));
  } catch (e) { ok('動く', false, e.message.split('\n').slice(0, 2)); }
  console.log(out.join('\n')); await c.close();
}

(async () => {
  const b = await chromium.launch(process.env.OLD ? { executablePath: process.env.OLD, args: ['--headless', '--no-sandbox'] } : {});
  const J = [[320, 'light'], [360, 'light'], [1440, 'light'], [360, 'dark'], [1440, 'dark']].filter(j => !process.env.ONLY || process.env.ONLY.split(',').includes(j[0] + (j[1] === 'dark' ? 'd' : '')));/* ONLY=320,360d で一部だけ */
  await Promise.all([0, 1, 2].map(async () => { while (J.length) await run(b, ...J.shift()); }));
  await b.close(); console.log(bad ? 'NG ' + bad : '全部 PASS'); process.exit(bad ? 1 : 0);
})();
