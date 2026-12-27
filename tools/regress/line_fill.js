/* 文が行の端まで詰まっているか（途中で早く折り返していないか。Alice 12-27 に3回指摘）。
   node tools/regress/line_fill.js [URL]   各行の終わりに次の2字が入る空きがあれば FAIL（<br> の前・段落の終わりは除く） */
const { chromium } = require('playwright');
const U = process.argv[2] || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all([320, 360, 390, 1440].map(async W => {
    const c = await b.newContext({ viewport: { width: W, height: 900 }, locale: 'ja-JP' }), p = await c.newPage(); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    const see = async (n, sel) => {
      const r = await p.evaluate(sel => {
        const out = []; let lines = 0;
        for (const root of document.querySelectorAll(sel)) for (const el of [root, ...root.querySelectorAll('*')]) {
          if (!el.offsetHeight || ![...el.childNodes].some(n => n.nodeType === 3 && n.data.trim().length > 6)) continue;
          let B = el; while (/inline/.test(getComputedStyle(B).display) && B !== root) B = B.parentElement;
          const cs = getComputedStyle(B), box = B.getBoundingClientRect(), R = box.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
          if (/nowrap/.test(cs.whiteSpace)) continue;
          const g = [], w = document.createTreeWalker(B, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n;
          while (n = w.nextNode()) { if (n.nodeType === 1) { if (n.tagName === 'BR' || !/inline/.test(getComputedStyle(n).display)) g.push(null); continue; }
            for (let i = 0; i < n.data.length; i++) { if (!n.data[i].trim()) continue; const q = document.createRange(); q.setStart(n, i); q.setEnd(n, i + 1); const x = q.getClientRects()[0]; if (x && x.width) { let o = n.parentElement, at = null; while (/inline/.test(getComputedStyle(o).display)) { if (getComputedStyle(o).display !== 'inline' || o.tagName === 'BUTTON' || getComputedStyle(o).whiteSpace === 'nowrap') at = o; o = o.parentElement; } g.push({ c: n.data[i], x, o, at }); } } }
          for (let i = 1; i < g.length; i++) { const a = g[i - 1], d = g[i]; if (!a || !d || a.o !== d.o || d.x.top < a.x.bottom - 2) continue; lines++;
            /* 行頭に置けない字（、。）など）は前の字と一緒に送られるので3字ぶんまで許す */
            let k = i, need = 0; do { need += g[k].x.width; k++; } while (g[k] && /[、。，．）」』】？！ー・ァィゥェォッャュョぁぃぅぇぉっゃゅょ]/.test(g[k].c));
            if (d.at && d.at !== a.at) need = Math.max(need, d.at.getBoundingClientRect().width);/* ボタン・1行に固定した語は切れない */
            if (/[A-Za-z0-9]/.test(d.c)) { while (g[k] && /[A-Za-z0-9.]/.test(g[k].c)) { need += g[k].x.width; k++; } }
            if (R - a.x.right > need + 14) out.push(g.slice(Math.max(0, i - 8), i).map(z => z ? z.c : '').join('') + '／' + g.slice(i, i + 6).map(z => z ? z.c : '').join('') + ' 空き' + Math.round(R - a.x.right)); }
        }
        return { out: [...new Set(out)], lines };
      }, sel);
      if (r.out.length) bad++; console.log((r.out.length ? 'FAIL ' : 'PASS ') + W + ' ' + n + '（折り返し' + r.lines + '）' + (r.out.length ? ' ' + JSON.stringify(r.out) : ''));
    };
    await p.goto(U); await p.waitForFunction(() => window.fk); await p.waitForTimeout(700);
    await p.evaluate(() => { document.querySelectorAll('details').forEach(d => d.open = true); document.querySelectorAll('.svr').forEach(b => b.click()); });
    await see('風景印について', '#fkd'); await see('保存とバックアップ', '#bkd'); await see('全国の説明', '#side .pane p');
    await see('このサイトについて', 'details.note:not(#fkd):not(#bkd)');
    await p.evaluate(() => { fkAboutSheet(); document.querySelectorAll('.bsheet details').forEach(d => d.open = true); }); await see('風景印とは（窓）', '.bsheet .bcard');
    await p.evaluate(() => { openBackup(); document.querySelector('.bsheet .svr').click(); }); await see('保存とバックアップ（窓）', '.bsheet .bcard');
    await p.evaluate(() => { document.querySelector('.bsheet').remove(); document.querySelector('[data-rstall]').click(); }); await see('全消去の確認', '.bsheet .bcard');
    await p.evaluate(() => document.querySelector('.bsheet').remove());
    if (await p.evaluate(() => typeof imOff === 'function')) {/* 第二批 */
      await p.goto(U + '#region-kinki'); await p.waitForTimeout(700); await see('地方の説明', '#side .pane p');
      await p.goto(U + '#pref-26'); await p.waitForTimeout(700); await p.click('.qtabs [data-mode=motif]'); await p.fill('#q', 'ぞぞぞぞ'); await p.click('#qgo'); await p.waitForTimeout(900); await see('県の0件', '#list li.note');
      await p.click('#side [data-fl=c]'); await p.click('.flsh [data-inf]'); await see('絞り込みの説明', '.flsh .fip');
    }
    await c.close();
  }));
  await b.close(); console.log(bad ? 'NG ' + bad : '全部 PASS'); process.exit(bad ? 1 : 0);
})();
