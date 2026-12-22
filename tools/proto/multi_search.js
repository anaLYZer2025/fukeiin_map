/* 試作：2 語以上の検索と使用開始日の検索（index.html には入れていない。公開版には出ない）
     node tools/proto/multi_search_try.js "紫陽花 蝶" "京都 大阪" "10月16日"
   ページの中で評価し、サイト自身の matchQ を語ごとに呼んで組み合わせる。1 語の検索は変えない。
   決まり（案。Alice 未決）
   - 空白で区切る。語ごとに「地名」「図案」「どちらも」を決める
       都道府県・市区町村の名前そのもの → 地名／図案の語 → 図案／両方に当たる（奈良・松島・石垣）→ どちらでもよい
       どちらでもない語だけ、局名・住所の文字で探す（図案の語を局名の中の字に当てない：「動物 橋」で 一ノ橋 を出さない）
   - 地名だけが並ぶ（京都 大阪）→ 重なる局があればそれ（京都市 伏見区）、なければ合わせて出す
   - それ以外は全部の語に当たる局。0 件なら語ごとに分けて出す（空の画面にしない） */
window.multiSearch = (() => {
  const all = []; for (const k in DATA) DATA[k].forEach(o => all.push([o, +k]));
  const AD = /^(.{2,3}?[都道府県])(?:((?:余市|高市|[^市]+?)郡)(玉村町|.+?[町村])|(.+?市)((?:.{1,4}?区)?)|(.+?[区町村]))/;
  const FIX = /^(.{2,3}?[都道府県])(四日市市|廿日市市|野々市市|八日市市|余市郡余市町|市川市|市原市|大町市|十日町市|町田市|村上市|村山市|東村山市|武蔵村山市|羽村市|大和郡山市|郡山市|蒲郡市|小郡市)/;
  const adm = new Map(), add = (k, id) => { if (k && k.length > 1) { if (!adm.has(k)) adm.set(k, new Set()); adm.get(k).add(id); } };
  const cut = w => w.length > 2 ? w.replace(/[都府県市区町村]$/, '') : w;
  all.forEach(([o]) => {
    const f = FIX.exec(o.a), m = AD.exec(o.a), ws = [];
    if (f) ws.push(f[1], f[2].replace(/^.+郡(?=.+町$)/, '')); else if (m) ws.push(m[1], m[3], m[4], m[5], m[6]);
    ws.filter(Boolean).forEach(w => { add(w, o.id); if (w !== '北海道') add(cut(w), o.id); });
    /* 住所の読み：都道府県｜市・郡｜区・町村 */
    (READ_ADR[o.id] || '').split('|').slice(0, 3).forEach(r => { if (!r) return; add(r, o.id); add(r.replace(/(けん|ふ|と|し|く|ちょう|まち|むら|そん)$/, ''), o.id); });
  });
  const one = (q, place) => { query = q; searchAll = !!place; chipQuery = false; _mp = { key: null }; _pp = { key: null }; const r = new Set(all.filter(([o]) => matchQ(o)).map(([o]) => o.id)); query = ''; return r; };
  const hira = t => t.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
  const word = w => {
    const p = adm.get(w) || adm.get(hira(w)), m = one(w, false), weak = !adm.has(w) || /^[\u3041-\u30ff]+$/.test(w);/* かなの読みだけで地名に当たり、図案の語でもある（さくら・クマ）→ 地名の並びとは見なさない */
    if (p && m.size) return { w, kind: '両方', ids: new Set([...p, ...m]), place: weak ? null : p, motif: m };
    if (p) return { w, kind: '地名', ids: p, place: p };
    if (m.size) return { w, kind: '図案', ids: m, motif: m };
    const x = one(w, true); return { w, kind: x.size ? '地名' : 'なし', ids: x, place: x };
  };
  const and = s => s.reduce((a, b) => new Set([...a].filter(i => b.has(i))));

  /* 使用開始日。2003年12月31日は「不明」の代わりの値なので除く（カードでも出していない） */
  const ERA = { 明治: 1867, 大正: 1911, 昭和: 1925, 平成: 1988, 令和: 2018, M: 1867, T: 1911, S: 1925, H: 1988, R: 2018 };
  const dt = new Map(); all.forEach(([o]) => { const m = /^(\d+)年(\d+)月(\d+)日$/.exec((DATE_FIX[o.id] || o.s || '')); if (m && !DATE_UNKNOWN.has(o.id) && !(m[1] === '2003' && m[2] === '12' && m[3] === '31')) dt.set(o.id, [+m[1], +m[2], +m[3]]); });
  const parseDate = q => {
    const s = q.normalize('NFKC').replace(/\s+/g, ''); let m;
    if (m = /^(明治|大正|昭和|平成|令和|[MTSHR])(\d+|元)年?(?:[.\/]?(\d{1,2})月?(?:[.\/]?(\d{1,2})日?)?)?$/i.exec(s)) return [ERA[m[1].toUpperCase()] + (m[2] === '元' ? 1 : +m[2]), +m[3] || 0, +m[4] || 0];
    if (m = /^(\d{4})年代$/.exec(s)) return [-m[1], 0, 0];
    if (m = /^(\d{4})(?:年|[.\/-]|$)(?:(\d{1,2})(?:月|[.\/-]|$)(?:(\d{1,2})日?)?)?$/.exec(s)) return [+m[1], +m[2] || 0, +m[3] || 0];
    if (m = /^(\d{1,2})(?:月|\/)(\d{1,2})日?$/.exec(s)) return [0, +m[1], +m[2]];
    return null;
  };
  const byDate = q => { const d = parseDate(q); if (!d) return null; if (d[1] > 12 || d[2] > 31) return null;
    return new Set([...dt].filter(([, x]) => (d[0] < 0 ? x[0] >= -d[0] && x[0] < -d[0] + 10 : !d[0] || x[0] === d[0]) && (!d[1] || x[1] === d[1]) && (!d[2] || x[2] === d[2])).map(x => x[0])); };

  const multi = q => {
    const d = byDate(q); if (d) return { q, how: '使用開始日', groups: [{ t: q, ids: [...d] }] };
    const ws = q.normalize('NFKC').trim().split(/\s+/).filter(Boolean).map(w => { const x = byDate(w); return x ? { w, kind: '日付', ids: x } : word(w); });
    if (ws.length < 2) return { q, how: '1語', ws, groups: [{ t: q, ids: [...(ws[0] ? ws[0].ids : [])] }] };
    /* 今も出る「京都 タワー」＝京都タワー は、そのまま残す */
    const jo = one(ws.map(x => x.w).join(''), false); if (jo.size) return { q, how: '続けて1語', ws, groups: [{ t: q, ids: [...jo] }] };
    const hit = and(ws.map(x => x.ids));
    /* 地名としても図案としても使う語だけの組（京都 大阪）は、地名の並びとして扱う */
    const places = ws.every(x => x.place);
    if (places) { const c = and(ws.map(x => x.place)); return c.size ? { q, how: '地名の重なり', ws, groups: [{ t: q, ids: [...c] }] } : { q, how: '地名を合わせる', ws, groups: ws.map(x => ({ t: x.w, ids: [...x.place] })) }; }
    if (hit.size) return { q, how: '全部の語', ws, groups: [{ t: q, ids: [...hit] }] };
    /* 地名 1 つ＋図案で 0 件（紫陽花 琴平町）は、同じ県にある図案の局を先に出す */
    const pl = ws.filter(x => x.kind === '地名' && x.ids.size), mo = ws.filter(x => x.motif), g = ws.map(x => ({ t: x.w, ids: [...x.ids] }));
    if (pl.length === 1 && mo.length === ws.length - 1 && mo.length) { const pr = new Set(all.filter(([o]) => pl[0].ids.has(o.id)).map(x => x[1])), c = all.filter(([o, k]) => pr.has(k) && mo.every(x => x.motif.has(o.id))).map(([o]) => o.id); if (pr.size === 1 && c.length) g.unshift({ t: '同じ県の' + mo.map(x => x.w).join('・'), ids: c }); }
    return { q, how: '0件→語ごと', ws, groups: g };
  };
  multi.adm = adm; multi.dt = dt; return multi;
})();
