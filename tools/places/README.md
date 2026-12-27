# 地名候補データ data/places.json の作り方

入力（大きいので repo に入れない）：プロジェクトファイル `fukeiin/tools/places_build/`（osm_raw.json, places_base.json, tmp_pv_copy/, 市区町村境界 jt/…/N03-21_210101.json は smartnews-smri/japan-topography から）。
作業フォルダにそれらを置き、そこで実行する。

1. `osm.py`（Overpass）→ osm_raw.json：ja.wikipedia タグ付きの施設 + 駅
2. `pv.py` / `pvc.py`（GitHub Actions で実行。コンテナからは 429）→ tmp_pv_copy/out*/pv*.json（out と out2 を使う。out3 は使わない）
3. `python3 build.py` → cand.json + same_title_report.json
4. `python3 mkplaces.py 0` → places_new.json = data/places.json（0 = 閲覧数の下限なし。公開中のものと同じ）

5. `python3 tools/places/add_famous.py`（repo の中で）→ famous.tsv（手で選んだ有名な名所。別名・座標つき）のうち、まだ無いものを data/places.json に足し、人気の低いものを 80 に上げる。4 で作り直した後は必ず実行。何度実行しても同じ結果。

6. `python3 tools/places/fix_pop.py` → fix_pop.tsv に従い、人物・事故・会社・車両・動物などの記事の閲覧数を持っていた地点を人気 0 に、英字が落ちて欠けた名前（「48劇場」「ビル」）を元に戻す。5 の後に必ず実行。mkplaces.py の英字を消す処理が原因なので、作り直した時は fix_pop.tsv に無い欠けた名前も確かめる。
7. `python3 tools/places/fix_pos.py` → fix_pos.tsv に従い、大きな公園・湖の位置を、訪れる人が集まる場所に直す（真ん中だと山や湖の中）。6 の後に必ず実行。

8. `python3 tools/places/add_stations.py` → stations_add.tsv の駅（元の一覧で抜けていた約 200 駅）を足す。何度実行しても同じ結果。

## 同じ記事を指す点が複数あるとき（ZZ102 gg2、Alice OK 2026-12-21）
- 実在の地点は削除しない。記事の人気（閲覧数）を持つのは、記事名と一致し所在地も合う1点だけ。ほかは人気 0（cand の z=1）。
- 名前の比べ方：空白・全半角・旧字体をそろえる。完全一致 > 含む／共通4字以上 > 不一致。括弧の消歧義（清水寺 (京都市)）は所在地で確かめる（境界は簡略版なので市町村 1.5km・県 15km の余裕）。合わなければ人気なし。
- 同じ名前の点と面（同じ県内）は1つにまとめる。名前が違えば別の地点（稲荷山 ≠ 伏見稲荷大社）。
- 3か所以上・5km 以上に散らばる記事（チェーン・団体・大学・街道・古墳群）→ same_title_report.json の review_multi で復核。店・銀行・会社・ホテルは人気を持たず、人気 0 の点としても残さない。
- 一致する点がなく全部 5km 以内（金閣寺 ↔ 鹿苑寺）→ 従来どおり1点が人気を持つ。
- 報告 same_title_report.json：review_multi（復核）、merged（まとめた id）、zero_popularity（人気を外した点と理由）、dropped（落とした店など）。

## 読み data/yomi.json（かなで打っても見つかるように。Alice 2026-12-27）
places.json を直したら必ず作り直す（同じ順の配列。件数が違うと tools/split.js が止まる）。
1. 日本郵便の郵便番号データ（UTF-8 の utf_ken_all.zip、https://www.post.japanpost.jp/service/search/zipcode/download/utf-zip.html）
2. Sudachi core の読み sud.json（[駅, 名所]。駅は「〇〇駅」と「〇〇」の2通り）、OSM の name:ja-Hira（osm_raw.json）
3. `python3 -I tools/places/yomi.py utf_ken_all.csv sud.json osm_raw.json`
違う読みを見つけたら tools/places/yomi_fix.tsv に1行足して 3 をやり直す。解析だけの読み（名所の多く）には間違いが残っている。
点検：`node tools/regress/place_yomi.js URL`。
