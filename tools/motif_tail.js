#!/usr/bin/env node
/* 図案キーワードの抜けを見つける：node tools/motif_tail.js
   「津軽凧」「野間馬」「屋久杉」のように、1文字の図案で終わる長い語があるのに、その1文字の語（凧・馬・杉）が同じ局にないと、
   「凧」で探しても出ない（複合語の索引 motif_cp.js は1文字の語を扱わない）。そういう局を全部知らせ、1つでもあれば終了コード 1。
   表記ゆれ（MOTIF_EQ：桜＝サクラ）があれば抜けに数えない。語の頭が「お・御」だけの語（お茶、お龍）は、検索の規則が外すので数えない。
   花・鳥・虫・魚は大分類（MOTIF_CAT）で探せるので対象外。
   知らされたら：原画像を見て、描かれていれば語を足す（index.html の MOTIF_KW と data/motif_kw.json）。違うものなら tools/motif_tail.json へ：
     one  : 見る1文字の語
     other: 終わりの字は同じでも別のもの（絵馬、狛犬、坂本龍馬、夾竹桃…）。どの局でも数えない
     hold : まだ決めていない局。「局ID 語」: 理由 */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const J = JSON.parse(fs.readFileSync(path.join(__dirname, 'motif_tail.json'), 'utf8'));
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const get = n => { const m = new RegExp('^const ' + n + '=([\\[{].*[\\]}]);', 'm').exec(src); if (!m) throw new Error('見つかりません: ' + n); return JSON.parse(m[1]); };
const KW = get('MOTIF_KW'), same = new Map();
get('MOTIF_EQ').forEach(g => g.forEach(w => same.set(w, new Set([...(same.get(w) || []), ...g]))));
const one = new Set(J.one), other = new Set(Object.values(J.other).flat()), hold = new Set(Object.values(J.hold).flat());
const miss = [], usedOther = new Set(), usedHold = new Set();
for (const id in KW) {
  const ws = KW[id].split(' ').filter(Boolean);
  for (const w of ws) {
    const t = [...w].pop();
    if (w === t || !one.has(t) || w === 'お' + t || w === '御' + t) continue;
    if (ws.some(x => x === t || (same.get(t) || new Set()).has(x))) continue;
    if (other.has(w)) { usedOther.add(w); continue; }
    if (hold.has(id + ' ' + w)) { usedHold.add(id + ' ' + w); continue; }
    miss.push(`${id} ${w} → ${t}`);
  }
}
const say = (h, a) => { if (a.length) { console.log(`${h}（${a.length}）`); a.forEach(x => console.log('  ' + x)); } };
say('1文字の語が抜けている局', miss);
say('使われていない例外（消してもよい）', [...other].filter(w => !usedOther.has(w)).concat([...hold].filter(w => !usedHold.has(w))));
console.log(miss.length ? `要確認 ${miss.length} 件` : `OK：1文字の語 ${one.size}、別のもの ${usedOther.size} 語、保留 ${usedHold.size} 件`);
process.exit(miss.length ? 1 : 0);
