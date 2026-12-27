/* 文言の見直し 13–35・48・50（GPT ZZ315、Alice 12-27）の確認。
   node tools/regress/content_batch2.js [URL] [画像フォルダ]   ONLY=360,360d,1440 で一部だけ。外の通信は止める（図案は1つだけ偽の画像を返す） */
const { chromium } = require('playwright');
const U = process.argv[2] || 'http://localhost:8765/', OUT = process.argv[3];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4e+McAAUZAoQ5NxG6AAAAAElFTkSuQmCC', 'base64');
let bad = 0;
async function run(b, W, cs) {
  const ph = W < 800, N = W + (cs === 'dark' ? 'd' : ''), out = [];
  const ok = (n, v, x) => { if (!v) bad++; out.push(`${v ? 'PASS' : 'FAIL'} ${N} ${n}${v ? '' : ' → ' + JSON.stringify(x)}`); };
  const c = await b.newContext({ viewport: { width: W, height: ph ? 740 : 900 }, isMobile: ph, hasTouch: ph, colorScheme: cs, locale: 'ja-JP', deviceScaleFactor: OUT ? 2 : 1 });
  let good = false;/* true の間だけ図案の画像を返す */
  await c.route(/^https?:\/\/(?!localhost)/, r => good && /fuke/.test(r.request().url()) && r.request().resourceType() === 'image' ? r.fulfill({ body: PNG, contentType: 'image/png' }) : r.abort());
  const p = await c.newPage(), err = []; p.setDefaultTimeout(12000); p.on('pageerror', e => err.push(e.message));
  const w = t => p.waitForTimeout(t), T = s => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').replace(/見つかり ませ/, '見つかりませ').replace(/読み込め ませ/, '読み込めませ').trim() : ''; }, s);
  const shot = async (n, s) => { if (OUT) await (s ? p.locator(s).first() : p).screenshot({ path: `${OUT}/${N}_${n}.png` }); };
  const go = async h => { await p.goto('about:blank'); await p.goto(U + h); await p.waitForFunction(() => window.fk); await w(900); };
  const find = async (q, motif) => { if (motif) await p.click('.qtabs [data-mode=motif]'); await p.fill('#q', q); await p.click('#qgo'); await w(1500); };
  const toast = async () => { await p.waitForSelector('.toast', { timeout: 4000 }).catch(() => {}); return (await T('.toast')).replace(/ ?✕/, ''); };
  try {
    await go('');
    ok('13 全国', (await T('#side .pane')).startsWith('地方を選ぶ 地図からも選べます。'), await T('#side .pane'));
    await shot('13_national');
    await p.evaluate(() => document.querySelectorAll('details.note').forEach(d => d.open = true));
    let t = await T('#side'); ok('24 このサイトについて', t.includes('図案から探しやすくするため、日本郵便の公式説明がない場合は、印影をもとにAIで説明を補っています。'));
    await p.evaluate(() => { document.querySelector('#fkd .fkmo').open = true; });
    const L = await p.$$eval('#fkd .fkm a', a => a.map(x => [x.textContent.trim(), x.href, x.target]));
    ok('50 リンク2つ', L.length === 2 && /郵趣のための押印サービス/.test(L[0][0]) && L[1][1] === 'https://yushu.or.jp/tanoshimi/other/other01.html' && L.every(x => x[2] === '_blank'), L);
    ok('50 はみ出さない', await p.evaluate(() => { const r = document.querySelector('#fkd').getBoundingClientRect(); return [...document.querySelectorAll('#fkd a')].every(a => { const x = a.getBoundingClientRect(); return x.left >= r.left && x.right <= r.right + 1 }); }));
    await p.evaluate(() => document.querySelector('#fkd img').scrollIntoView()); await w(700); await shot('50_links', '#fkd');
    await find('ぞぞぞぞ', true); ok('16 全国 0件', (await T('#list')).includes('条件に合う郵便局が見つかりませんでした。') && !(await T('#list')).includes('地方では'), await T('#list'));
    await go('#region-kinki'); ok('14 地方', (await T('#side .pane')).includes('地図を拡大すると、郵便局が表示されます。'), await T('#side .pane')); await shot('14_region');
    await find('ぞぞぞぞ', true); t = await T('#list'); ok('16 地方 0件', t.startsWith('近畿地方では、条件に合う郵便局が見つかりませんでした。'), t);
    await go('#pref-26'); await find('ぞぞぞぞ', true); t = await T('#list'); ok('17 県 0件', t.startsWith('京都府では、条件に合う郵便局が見つかりませんでした。'), t); await shot('17_pref_zero');
    const fl = await p.$('.flb[data-fl=c],.frow .flb:last-of-type,.flb'); ok('絞り込みのボタン', !!fl);
    /* 絞り込みだけで0件 */
    await p.evaluate(() => localStorage.setItem('fukeiin-mylist-v1', JSON.stringify({ want: [], been: fk.data().DATA[26].map(o => o.id) }))); await go('#pref-26'); await p.click('#side [data-fl=c]'); await p.click('.flsh [data-k=unv]'); await p.click('.flsh [data-ok]'); await w(600);
    t = await T('#list'); ok('16 絞り込みで0件', t.includes('条件に合う郵便局はありません。') && t.includes('絞り込みをクリア'), t); await shot('16_filter_zero');
    await p.click('#list [data-gclr]'); await w(400); ok('16 クリアで戻る', (await p.$$('#list>li>button[data-id]')).length > 20);
    await p.evaluate(() => localStorage.removeItem('fukeiin-mylist-v1'));
    /* 図案：公式画像なし・読み込み失敗・正常。説明なし */
    await go('#pref-26');
    const id = await p.evaluate(() => { const { DATA, OWN_DESC } = { ...fk.data(), ...(fk.data().OWN_DESC ? {} : { OWN_DESC: window.OWN_DESC || {} }) }; const a = Object.values(DATA).flat(), o = a.filter(o => o.d && o.im)[0]; const f = g => { const x = a.find(g); return x && x.id; }; return { im: DATA[26].find(o => o.d && o.im).id, noim: f(o => !o.im && (o.d || OWN_DESC[o.id])), nods: f(o => o.im && !o.d && !OWN_DESC[o.id]), none: f(o => !o.im && !o.d && !OWN_DESC[o.id]) }; });
    out.push('INFO ' + N + ' ' + JSON.stringify(id));
    const card = async i => { await go('#o-' + i); await p.waitForSelector('.leaflet-popup .pop', { timeout: 9000 }); await w(1200); };
    await card(id.im); t = await T('.pop .fig a.im');
    ok('20 カード：失敗の文', t === '画像を読み込めませんでした 公式ページで見る ↗', t);
    const chk = sel => p.evaluate(async sel => { const a = document.querySelector(sel); let pr = null; const h = e => { pr = e.defaultPrevented; e.preventDefault(); }; window.addEventListener('click', h); a.click(); window.removeEventListener('click', h); await new Promise(r => setTimeout(r, 200)); return { href: a.href, pr, imv: !!document.getElementById('imv') }; }, sel);
    let k = await chk('.pop a.im'); ok('20 カード：公式ページへ', k.href.endsWith('detail.php?id=' + id.im) && !k.imv && !k.pr, k); await shot('20_card_fail');
    good = true; await card(id.im); k = await chk('.pop a.im'); ok('20 正常な図案は大きく開く', k.imv, k); good = false;
    if (id.noim || id.none) { await card(id.noim || id.none); t = await T('.pop .fig .noim'); ok('19 公式画像なし', t === '公式画像なし', t); await shot('19_card_noimage'); }
    const x = id.nods || id.none; if (x) { good = true; await card(x); good = false; ok('21 説明の枠なし', !(await p.$('.pop .fig .ds')) && !(await T('.pop')).includes('登録なし'), await T('.pop')); await shot('21_card_nodesc'); }
    /* 一覧の展開 */
    if (ph) {/* PC は行を押すと地図のカードが開く */
      await go('#pref-26'); await find('金閣寺', true); await p.evaluate(() => document.querySelector('#list>li>button[data-id]').click()); await w(1500);
      t = await T('#list li.xp a.im'); ok('20 一覧：失敗の文', t === '画像を読み込めませんでした 公式ページで見る ↗', t); k = await chk('#list li.xp a.im'); ok('20 一覧：公式ページへ', /detail\.php\?id=\d+$/.test(k.href) && !k.imv && !k.pr, k); await shot('20_list_fail');
    }
    /* 絞り込みの説明 */
    await p.click('#side [data-fl=c]'); await p.click('.flsh [data-inf]'); await w(200); t = await p.evaluate(() => document.querySelector('.flsh .fip').innerText);
    ok('22・23 説明', t.includes('外枠が円形以外の風景印') && t.includes('駅から徒歩約5分以内、または駅前の郵便局\n※ 徒歩時間は直線距離から換算した目安です。'), t); await shot('23_filter_info');
    /* 通知と窓 */
    await go('#pref-26'); await p.evaluate(() => shareList({ ids: [] })); ok('28 空のリスト', (t = await toast()) === '郵便局を追加してから共有してください', t);
    ok('28 1行に収まる・切れない', await p.evaluate(() => { const r = document.querySelector('.toast').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));
    t = await p.evaluate(() => fbForm(26, { t: '', m: '' })); ok('48 報告の欄', t.includes('お気づきの点を教えてください'));
    await go('#mylist'); t = await p.evaluate(() => (JSON.parse(localStorage.getItem('fukeiin-lists-v1')).lists[0] || {}).memo); ok('31 例のリスト', t === '使い方の参考にどうぞ。自由に編集・削除できます。', t);
    await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('fukeiin-lists-v1')); m.lists[0].memo = 'じぶんのメモ'; localStorage.setItem('fukeiin-lists-v1', JSON.stringify(m)); });
    await go('#mylist'); t = await p.evaluate(() => JSON.parse(localStorage.getItem('fukeiin-lists-v1')).lists[0].memo); ok('31 書いたメモはそのまま', t === 'じぶんのメモ', t);
    /* 35 */
    /* つまみは古い形（丸いカードでない時）にだけ出る。名前の切り替えだけ確かめる */
    t = await p.evaluate(() => { const h = document.createElement('div'); h.className = 'ashh'; document.body.append(h); return [true, false].map(o => { document.body.classList.toggle('ashx', o); ashAria(); return h.getAttribute('aria-label') + ',' + h.getAttribute('aria-expanded'); }).join(' '); });
    ok('35 読み上げ', t === '一覧を閉じる,true 一覧を開く,false', t);
    ok('エラーなし', !err.length, err);
  } catch (e) { ok('動く', false, e.message.split('\n').slice(0, 3)); }
  console.log(out.join('\n')); await c.close();
}
(async () => {
  const b = await chromium.launch(process.env.OLD ? { executablePath: process.env.OLD, args: ['--headless', '--no-sandbox'] } : {});
  const J = [[320, 'light'], [360, 'light'], [360, 'dark'], [1440, 'light'], [1440, 'dark']].filter(j => !process.env.ONLY || process.env.ONLY.split(',').includes(j[0] + (j[1] === 'dark' ? 'd' : '')));
  await Promise.all([0, 1, 2].map(async () => { while (J.length) await run(b, ...J.shift()); }));
  await b.close(); console.log(bad ? 'NG ' + bad : '全部 PASS'); process.exit(bad ? 1 : 0);
})();
