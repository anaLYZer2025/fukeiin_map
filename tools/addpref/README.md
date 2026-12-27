# 加县流程（标准版）

每加一个都道府县都按这里的顺序跑，不要另写一套。所有检查项在 [CHECKLIST.md](CHECKLIST.md)，交付前逐条打勾。

- 脚本都在 `tools/addpref/`，第一个参数都是县代码（例：静冈 = 22）。
- 中间文件放在 `~/work/<slug>/`（可用环境变量 `FK_WORK` 改位置），**不进 git**。共通输入放在 `~/work/_shared/`。
- 人工判断/手改的文件也放在 `~/work/<slug>/`，做完后复制一份到 `/mnt/project-files/fukeiin/data/<slug>/` 保存（容器会被回收）。
- 县名、读音、slug、政令市（可有多个，例：静冈＝静冈市＋浜松市）、OSM 范围：`prefs.json`（47 县都已填好）。
- 依赖：`pip install shapely pykakasi pillow`，Playwright（容器里已有）。

## 0. 共通输入
```
python3 tools/addpref/inputs.py 22
```
下载 geolonia `latest.csv`（町丁目读音・代表点）、`stations.json`（车站）、粗边界 N03（smartnews-smri s0010）、细边界（niiyz，按县 sparse clone）、OSM 地名点（Overpass）。已有的不重复下载。

**区划变更**：这些数据有的还是旧区划（例：浜松市 2024-01-01 由 7 区改为 中央区/浜名区/天竜区，latest.csv 和 N03 仍是旧区）。遇到时把新版国土数値情報 N03 放到 `~/work/<slug>/N03_override.geojson`，`muni.py` 会改用它；旧区町名的读音在 `adr.py` / `offread.py` 里按町名映射到新区（`extra.json` 的 `extra_mun` 补新区读音）。

## 1. 抓官方数据（GitHub Actions）
`map.japanpost.jp`（坐标）和国土地理院不能从容器访问，所以在 Actions 里跑：
1. 从 main 建临时分支 `tmp-addpref-<slug>`，把 `actions.yml` 复制成 `.github/workflows/tmp-addpref.yml`，改 `matrix.pref`，push。
2. 跑完后分支里会有 `tmp-work/<slug>/raw.json pref.json abolished.json shops.json sheets/`，复制到 `~/work/<slug>/`。
3. 删掉临时分支（这些文件绝不进 main；不保存风景印图片）。

脚本：`fetch.py`（一覧＋详情，图片名保留 `N_` 前缀，外形 shape；废止印另存 `abolished.json`）→ `coords.py`（局所検索，所有「次へ」页都翻；找不到用 GSI）→ `sheet.py`（一览图，看图用）。
`www.post.japanpost.jp` 现在容器也能访问，`fetch.py` / `crop.py` 可在本地直接跑。

## 2. 检查原始数据
```
python3 tools/addpref/check_coords.py 22   # 坐标在不在住所的市町村内、离町丁目代表点 >1.5km、非 jp 来源
python3 tools/addpref/dups.py 22           # 同名局、120m 内两局、备考里的 図案改正/移転 → 旧条目
python3 tools/addpref/notice.py 22         # 「お知らせ」通知条目（廃止/休止）和被它作废的原条目 → notice.json
```
**「お知らせ」条目**：官网废止/休止时不改原条目，而是另加一条通知（新 detail id），原条目看起来还在用。`notice.py` 找出通知和被作废的原条目，`build.py` 把两者都从局列表去掉；`haishi.py` 把作废的原条目做成灰点（废止：300m 内没有现役局才显示；休止：一律显示，`st:"休止"`，卡片「休止中」，公式ページ链到通知 `di`）。一览上标「廃止」的条目（移转・改称常这样，如 仙台上杉六・東佐沼）也算通知；只有通知、找不到原条目的（如 稲井(使用停止)）通知本身当作失效条目，3 年以上前的默认不显示。规则详见 `/mnt/project-files/fukeiin/tools/notice/README.md`（千叶线程 2026-12-20）。
结论写进 `extra.json`：`drop`（旧条目、移转前的局）、`coord`（修正坐标）、`names` / `addr` / `sdate` / `dclear` / `dcopy` / `rename` / `date_fix`。

## 3. 地名与读音
```
python3 tools/addpref/muni.py 22      # muni_min.json（粗，MUNI[N]）+ muni_fine.json（细，data/muni/NN.json）
python3 tools/addpref/adr.py 22       # 住所读音 adr.json（缺的町村 → extra.json extra_mun）
python3 tools/addpref/offread.py 22   # 局名读音 off.json；看输出的 auto 行，错的写 off_fix.txt（局名=よみ）再跑
python3 tools/addpref/label.py 22     # 市町村名标签位置 label.json（OSM place 点）
```

## 4. 图案关键词与判断
1. 看 `sheets/` 一览图：
   - 图里**看得见**的东西写 `imgnotes.txt`（`id 語 語…`：外框形状、人物、建筑、树、船、车、鸟、富士山、电车…）。
   - 变形印写 `henkei.txt`（`id 外框形状…`）。临界的不算，自己定，不问 Alice。
2. 定番局的「見どころ」写 `why.json`（`{"id":"一句话"}`，要能到现场找得到的细节，事实要核对）。定番/変形/离岛/郵頼のみ 自己判断，不拿去问 Alice。
3. 官方图案说明缺失的写 `own.json`（独自解説）。
```
python3 tools/addpref/kwgen.py 22    # kw_auto.json + henkei.json
python3 tools/addpref/kwfin.py 22    # + kwfix.txt（id 語…=整行替换 / +id 語…=追加 / -id 語…=删除）→ kw.json
python3 tools/addpref/kwread.py 22   # 关键词读音 kwread.json（全部词；kwread_fix.txt 语=よみ）
```
新的词典词（上位語、生物名）加到 `kwdict.py`，以后所有县共用。

## 5. 废止印・裁图
```
python3 tools/addpref/haishi.py 22   # 废止印（灰点）haishi.json；看 DROP/KEEP 理由，手改 extra.json haishi_drop / haishi_keep
python3 tools/addpref/kyuin.py 22    # 旧印（以前の図案）kyuin.json：同一局改图/改名/移转后的旧图，挂到现在的局（KYUIN，卡片「以前の図案（n）」）
python3 tools/addpref/crop.py 22     # 白边多的印的裁切位置 crop.json（IMG_CROP）
```

`kyuin.py` 必须在 `haishi.py` 之后跑（灰点的条目不算旧印）。看 OK/AMB/NONE：AMB（配到多个局）和 NONE 默认不显示；确认是同一局的用 `extra.json` 的 `kyuin_add {旧ID: 今の局ID}`，配错的用 `kyuin_drop [旧ID]`。已上线的县用 `kyuin.py N --live 廃止条目.json` 直接改 index.html，手改写在 repo 的 `tools/addpref/kyuin_fix.json`。规则写在脚本开头。

## 6. 打包・整合（幂等）
```
git checkout -b claude/<分支> origin/main          # 一定从最新 main 开始
python3 tools/addpref/build.py 22                  # → ~/work/<slug>/package.json
python3 tools/addpref/integrate.py 22              # 写进 index.html + data/
node tools/motif_cp.js                             # 复合词索引重建；看新增的 採用 对，不对的加到 data/motif_cp_rules.json deny
node tools/motif_tail.js                           # 长词有、一个字的词没有的局（津軽凧→凧、野間馬→馬）：看原图补词，不是同一种东西的写进 tools/motif_tail.json
node tools/motif_cat.js                            # 大类（花/動物/鳥/魚/虫/木/仏教）：列出没分类的新词和要看原图的局，规则见 data/MOTIF_CAT.md；最后 --check 要 OK
```
`integrate.py` 先删掉这个县原有的全部内容（局ID、市町村名、`HAISHI` 里 p=县代码、`ISLANDS`/`FIT_BOX`/`ISL_MAIN` 的这一县），再放入新内容，所以**可以反复跑**；数据没变时 index.html 一个字节都不变。`READ_KW`（词读音）等全国共用的只增不删。
- `--check`：只显示会变的常量，不写文件。
- 改已上线的县：`python3 tools/addpref/export.py 22` 导出 `package.live.json` → 改 → `integrate.py 22 package.live.json`。
- 合并冲突时不要手合 index.html：取对方的 index.html，再跑一次 `integrate.py`。

## 7. 检查（全部要过，见 CHECKLIST.md）
```
python3 -m http.server 8765 &                                   # 仓库根目录
node tools/label_check.js http://localhost:8765/index.html 22   # 遮挡：全部「点に重なる0 区域外0」
node tools/map_check.js http://localhost:8765/index.html . /tmp/map_check   # 边界粗细、卡片出界；REPORT.md 异常 0
node tools/search_regress.js . /tmp/regress                     # 搜索回归（15 县约 35 分钟，后台跑）；REPORT.md 异常 0
node tools/addpref/shoot.js <out> 22 <region> 'id:名,id:名' <図案語>   # 效果图：手机 360 明/暗、PC 1440×900 明/暗
```

## 8. 交付・上线
- 截图和 NOTES.md 推到 fukeiin_review `<日期>/<slug>/`（main 分支），等 Alice OK 才上线。
- 上线：main 和 gh-pages 同时推；`CHANGELOG.md` 加条目；`fukeiin_review/<日期>/TEST_CHECKLIST.md`（最新在上）加手动测试项「做什么 → 应该看到什么」，并复制到 `/mnt/project-files/fukeiin/notes/`。
- commit 作者/提交者：`anaLYZer2025 <207042597+anaLYZer2025@users.noreply.github.com>`，不加 Claude 署名行。

## 文件一览
| 文件 | 作用 |
|---|---|
| `fk.py` | 共通：县设定、工作目录、index.html 常量读写 |
| `prefs.json` | 47 县：名称、读音、slug、政令市、OSM 范围 |
| `pkgdef.py` | package.json 键 ↔ index.html 常量对照表 |
| `export.py` / `integrate.py` | 线上 → package / package → 线上（幂等） |
| `legacy.py` | 旧脚本兼容变量（kwgen / kwfin 用） |
| `actions.yml` | Actions 模板（fetch + coords + sheet） |
