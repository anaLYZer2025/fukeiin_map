/* 地名で探す：漢字・ひらがな・カタカナのどれで打っても同じ所が出る（Alice 12-27「互通」）。data/yomi.json の点検も兼ねる
   node tools/regress/place_yomi.js [URL] */
const { chromium } = require('playwright');
const U = process.argv[2] || 'http://localhost:8765/', bad = [];
const ok = (n, v, d) => { if (!v) bad.push(n); console.log((v ? 'PASS ' : 'FAIL ') + n + (v ? '' : ' → ' + JSON.stringify(d).slice(0, 400))); };
/* [漢字, ひらがな, 両方で1番目（県のページでなく全国で）] ／ 4つめ以降は両方の候補（全部）に入っていること */
const T = [['大阪駅', 'おおさかえき', '大阪駅'], ['新宿駅', 'しんじゅくえき', '新宿駅'], ['三ノ宮駅', 'さんのみやえき', '三ノ宮駅'], ['放出駅', 'はなてんえき', '放出駅'], ['御徒町駅', 'おかちまちえき', '御徒町駅', '新御徒町駅'], ['難波駅', 'なんばえき', 'なんば駅|難波駅'], ['日本橋駅', 'にほんばしえき', '日本橋駅'],
  ['十三駅', 'じゅうそうえき', '十三駅'], ['京終駅', 'きょうばてえき', '京終駅'], ['我孫子駅', 'あびこえき', '我孫子駅|あびこ駅'], ['札幌駅', 'さっぽろえき', '札幌駅|さっぽろ駅'], ['特牛駅', 'こっといえき', '特牛駅'], ['東京スカイツリー', 'とうきょうすかいつりー', '東京スカイツリー'], ['伏見稲荷大社', 'ふしみいなりたいしゃ', '伏見稲荷大社'], ['清水寺', 'きよみずでら', '清水寺'],
  ['金閣寺', 'きんかくじ', '金閣寺'], ['厳島神社', 'いつくしまじんじゃ', '厳島神社|嚴島神社'], ['毛越寺', 'もうつうじ', '毛越寺'], ['国際通り', 'こくさいどおり', '国際通り'], ['大阪城', 'おおさかじょう', '大阪城|大坂城'], ['六義園', 'りくぎえん', '六義園'], ['名古屋大学', 'なごやだいがく', '名古屋大学'], ['京都大学', 'きょうとだいがく', '京都大学'], ['鶴岡八幡宮', 'つるがおかはちまんぐう', '鶴岡八幡宮'], ['那智の滝', 'なちのたき', '那智の滝|那智滝']];
const kata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96));
(async () => {
  const b = await chromium.launch(process.env.OLD ? { executablePath: process.env.OLD, args: ['--headless', '--no-sandbox'] } : {});
  await Promise.all([[375, 1], [1280, 0]].map(async ([w, m]) => {
    const c = await b.newContext({ viewport: { width: w, height: 812 }, isMobile: !!m, hasTouch: !!m, locale: 'ja-JP' }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => ok(w + ' エラーなし', false, e.message)); let ny = 0; p.on('request', r => { if (/yomi\.json/.test(r.url())) ny++; });
    await p.goto(U); await p.waitForFunction(() => window.fk); await p.waitForTimeout(600);
    const L = () => p.evaluate(() => [...document.querySelectorAll('li.cand b')].map(e => e.textContent));
    const see = async (q, want) => { await p.fill('#q', ''); await p.waitForTimeout(150); await p.fill('#q', q); if (/^[ぁ-ヿ]+$/.test(q)) await p.waitForFunction(() => fk.pl()[1]); await p.waitForTimeout(150); let l; for (let i = 0; i < 40; i++) { await p.waitForTimeout(100); l = await L(); if (want.includes(l[0])) break; } return l; };
    await see('大阪', ['大阪府']); ok(w + ' 漢字だけなら読みは読み込まない', ny === 0, ny);
    for (const [k, h, a, ...o] of T) for (const q of [k, h, kata(h)]) { const want = a.split('|'), l = await see(q, want); ok(w + ' ' + q, want.includes(l[0]), l); if (o.length) { const A = await p.evaluate(q => cands(q, true).map(c => c.n), q); ok(w + ' ' + q + ' ほか', o.every(x => A.includes(x)), A.slice(0, 20)); } }
    /* 🔍の後も：かなで打って、すぐ押す（読みがまだ届いていない新しいページで） */
    for (const [q, n] of [['きよみずでら', '清水寺'], ['はなてんえき', '放出駅']]) {
      const p2 = await c.newPage(); p2.setDefaultTimeout(20000); await p2.goto(U); await p2.waitForFunction(() => window.fk); await p2.fill('#q', q); await p2.click('#qgo');
      const g = await p2.waitForFunction(n => document.body.innerText.includes(n) && /pref-/.test(location.hash) || [...document.querySelectorAll('#list b')].some(e => e.textContent.includes(n)), n, { timeout: 15000 }).then(() => 1, () => 0); ok(w + ' 🔍 ' + q, g, await p2.evaluate(() => [location.hash, document.querySelector('#side').innerText.slice(0, 200)])); await p2.close();
    }
    if (!m) {/* 全体：駅は8つに1つ、名所は人気の高い順に、読みで打って同じ名前が候補（全部）に入るか */
      const r = await p.evaluate(() => { const S = [], [P, YOMI] = fk.pl(); P.s.forEach((x, i) => { if (i % 16 === 0) S.push([x[0] + '駅', YOMI.s[i]]); }); P.l.map((x, i) => [x, i]).filter(([x, i]) => YOMI.l[i]).sort((a, b) => b[0][4] - a[0][4]).slice(0, 1200).filter((_, i) => i % 6 === 0).forEach(([x, i]) => S.push([x[0], YOMI.l[i], 1])); let miss = [], n = 0, mx = 0, t0 = performance.now();
        for (const [name, rs] of S) { if (!rs) continue; n++; const t = performance.now(), A = cands(rs[0], true).map(c => c.n); mx = Math.max(mx, performance.now() - t); if (!A.includes(name)) miss.push(name + '=' + rs[0]); } return { n, miss, avg: Math.round((performance.now() - t0) / n), mx: Math.round(mx), none: P.s.filter((x, i) => !YOMI.s[i] && /[一-鿿]/.test(x[0])).map(x => x[0]) }; });
      console.log('INFO 平均' + r.avg + 'ms 最大' + r.mx + 'ms'); ok('全体 ' + r.n + '件：読みで同じ所が出る', r.miss.length <= r.n * .01, r.miss); if (r.miss.length) console.log('INFO 出ない ' + r.miss.slice(0, 40).join(' ')); ok('漢字の駅は全部読みがある', !r.none.length, r.none);
    }
    if (!m) {/* 全国の市区町村（1,900余り）：公式の読みで打って、その名前が候補（全部）に入るか */
      const r = await p.evaluate(() => { const Y = fk.pl()[1].m, miss = []; for (const k in Y) { const q = Y[k], w = k.match(/^(?:東京都|北海道|京都府|大阪府|.{2,3}県)(?:(.+?市)(?=.+区$))?(.+)$/); if (!cands(q, true).some(c => c.n === w[2])) miss.push(k + '=' + q); } return { n: Object.keys(Y).length, miss }; });
      ok('市区町村 ' + r.n + '：読みで同じ所が出る', r.n > 1800 && !r.miss.length, r.miss);
    }
    await c.close();
  }));
  await b.close(); console.log(bad.length ? 'NG ' + bad.length : '全部 PASS'); process.exit(bad.length ? 1 : 0);
})();
