#!/usr/bin/env node
/* 図案の大分類（花・木・動物・鳥・魚・虫・仏教・神様・七福神）を index.html に入れる：node tools/motif_cat.js [--check]
   元は tools/motif_cat/motif_cat.json（手で直すのはこちら。規則は data/MOTIF_CAT.md）
     words : 大分類ごとに [はっきり描かれているもの, 関係するもの, 総称だけの語]
     union : ほかの大分類をまるごと含む大分類（食べ物＝果物・野菜を含む）。index.html では u
     only  : 語の一致を足さず、この表の局だけを出す大分類（第三回から）。index.html では o
     tree  : 種類としては木だが、絵は花や葉だけのことが多い語（「桜の木」で木の絵の後ろに出す）
     office: 局ごとの例外。語ごとの段階（0＝数えない、'*'＝語にないが絵にある）。im は確認した時の画像名
   tools/motif_cat/animal_view.json は、「動物」で はっきり描かれた局を原画像で見て分けた表（main＝絵の主役、side＝隅や背景の小さな動物。値は確認した時の画像名）。
   tools/motif_cat/none.txt は、確認してどの大分類にも入れなかった語。
   新しい語・画像が変わった局・使われなくなった語を知らせる。--check は書き込まず、未確認があれば終了コード 1 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), CHECK = process.argv.includes('--check');
const J = JSON.parse(fs.readFileSync(path.join(__dirname, 'motif_cat/motif_cat.json'), 'utf8'));
const AV = JSON.parse(fs.readFileSync(path.join(__dirname, 'motif_cat/animal_view.json'), 'utf8'));
const none = new Set(fs.readFileSync(path.join(__dirname, 'motif_cat/none.txt'), 'utf8').split('\n').filter(Boolean));
const ip = path.join(ROOT, 'index.html');
let src = fs.readFileSync(ip, 'utf8');
const line = re => { const m = re.exec(src); if (!m) throw new Error('見つかりません: ' + re); return m[1]; };
const KW = JSON.parse(line(/^const MOTIF_KW=(\{.*\});/m));
const img = {};
for (const m of src.matchAll(/^const OFFICES(?:_\d+)?=(\[.*\]);?\s*$/gm)) JSON.parse(m[1]).forEach(o => { img[o.id] = o.im; });

const known = new Map();
for (const c in J.words) J.words[c].forEach(s => s.split(' ').filter(Boolean).forEach(w => known.set(w, c)));
J.tree.split(' ').forEach(w => { if (!known.has(w)) known.set(w, 'tree'); });
const used = new Map();
for (const id in KW) KW[id].split(' ').forEach(w => { if (w) used.set(w, (used.get(w) || []).concat(id)); });
let todo = 0;
const say = (t, a) => { if (a.length) { console.log(`${t}（${a.length}）`); a.slice(0, 200).forEach(x => console.log('  ' + x)); } };
const fresh = [...used].filter(([w]) => !known.has(w) && !none.has(w));
const changed = Object.keys(J.office).filter(id => img[id] !== J.office[id].im);
const badWord = Object.keys(J.office).flatMap(id => Object.entries(J.office[id].c).flatMap(([c, m]) => Object.keys(m).filter(w => w !== '*' && !(KW[id] || '').split(' ').includes(w)).map(w => `${id} ${c} ${w}`)));
say('まだ分類していない語', fresh.map(([w, ids]) => `${w}：${ids.slice(0, 5).join(' ')}`)); todo += fresh.length;
say('例外を確認した後に画像が変わった局', changed.map(id => `${id}：${J.office[id].im} → ${img[id]}`)); todo += changed.length;
say('例外の語が局のキーワードにない', badWord); todo += badWord.length;
say('使われていない語（消してもよい）', [...known.keys()].filter(w => !used.has(w)));

/* 動物の主役・隅：はっきり描かれた動物の語を持つのに、まだ絵を見ていない（か、画像が変わった）局 */
const an1 = new Set(J.words['動物'][0].split(' ')), seen = id => (AV.main[id] || AV.side[id]) === img[id];
const unseen = Object.keys(KW).filter(id => img[id] && !seen(id) && (() => { const x = (J.office[id] || { c: {} }).c['動物'] || {}; return x['*'] === 1 || KW[id].split(' ').some(w => w && (x[w] !== undefined ? x[w] : an1.has(w) ? 1 : 9) === 1); })());
say('動物の主役・隅をまだ見ていない局', unseen); todo += unseen.length;

const office = {};
for (const id in J.office) if (!changed.includes(id)) office[id] = J.office[id].c;
const text = 'const MOTIF_CAT=' + JSON.stringify({ w: J.words, u: J.union, o: J.only, t: J.tree, x: office, s: Object.keys(AV.side).filter(id => seen(id)).join(' ') }) + ';';
const old = line(/^(const MOTIF_CAT=.*)$/m);
if (CHECK) { if (old !== text) { console.log('index.html の MOTIF_CAT が古い：node tools/motif_cat.js を実行してください'); todo++; } }
else if (old !== text) { src = src.replace(/^const MOTIF_CAT=.*$/m, () => text); fs.writeFileSync(ip, src); }
console.log(todo ? `要確認 ${todo} 件` : `OK：分類 ${known.size} 語、対象外 ${none.size} 語、例外 ${Object.keys(office).length} 局、${(text.length / 1024).toFixed(0)} KB`);
process.exit(CHECK && todo ? 1 : 0);
