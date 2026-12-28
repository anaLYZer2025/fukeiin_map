# 回归测试（数据拆分前后对比）

只测 4 个流程（Alice 12-20：先只做数据拆分需要的部分）：

1. 全国搜索：全国页 + 县页，地名 / 图案 各一批词，记录命中的局 ID 一览
2. 跨县收藏：京都・北海道・冲绳各收藏 1 局 → マイリスト 一览、图案缩略图、打开别县局的卡片
3. 分享链接（现为 `#l2`，旧 `#l1` 见 compat_links.js、share_link_test.js）：新会话打开，列表内容正确
4. 备份恢复：复原链接（现为 `#r3`）+ 文件导出 / 导入，在新会话恢复，お気に入り・行った・リスト一致

不访问外部（地图瓦片、日本邮便图片都拦截）。PC 1440×900 与手机 360×740 都用到。

## 用法

```
python3 -m http.server 8765 &                     # 在仓库根目录
node tools/regress/core.js http://localhost:8765/ /tmp/before.json
# …拆分数据后…
node tools/regress/core.js http://localhost:8765/ /tmp/after.json
node tools/regress/core.js --diff /tmp/before.json /tmp/after.json   # 「違いなし」= 合格
```

单次运行会打印 8 项 PASS/FAIL（有 FAIL 时退出码 1），约 3–4 分钟。
`--diff` 逐项比较（忽略时间），有差异时列出路径和前后值。

测试依赖的页面接口：`#q` `#qgo` `[data-mode]` `#side [data-id]` `[data-agk]` `[data-atxt]/[data-txt]`、
卡片里的「お気に入り」按钮、`openBackup()` `listLink()`、`[data-bk=link|exp|imp]` `#bkfile`、
localStorage `fukeiin-mylist-v1` / `fukeiin-lists-v1`。改这些时请同步改测试。

两个标签页・清空后复活・导入全有或全无・存不上时恢复：`multi_tab.js`（约 3 分钟，`PART=1/3` 可分开同时跑）。
三个标签页随机连续操作，边做边核对记录：`multi_tab_random.js`（约 30 秒，参数是随机种子和次数）。

其他已有的专项测试：`tools/search_regress.js`（全部关键词读音）、`tools/list_restore_test.js`（リスト复原边界情况）、
`tools/perf_check.js`（加载时间）、`tools/map_check.js`（点不被地名遮挡）。
