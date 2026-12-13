# 开发与扩展

需要 Node.js 24。仓库原始数据约 160 MB，构建后的站点数据约 670 MiB。站点首页只读取构建统计和当天一首精选作品，起名加载候选表，飞花令按字和分页读取分片。不要把整个仓库直接发布到 Pages。

## 本地开发

```sh
npm ci
npm run data:build
npm run dev
```

`npm run check` 重建全部数据和静态页面，再验证真实来源与检索索引。`npm run preview` 预览生产构建。静态页面依赖 fetch 和 Worker，需要 HTTP 服务，不支持双击 file:// 打开。

## 目录

| 路径 | 用途 |
| --- | --- |
| 原有中文目录 | 上游语料，原样保留 |
| site/index.html、naming/、feihua/、about/ | 独立页面入口，直接刷新可用 |
| site/src/lib/core.js、site/src/lib/data.js | 共享语料合同与数据访问，旧filterNames接口保留适配 |
| site/src/tools/naming/ | 起名查询、偏好、读音和页面 |
| site/src/lib/data.js、search-worker.js | 按需读取、二进制索引与后台检索 |
| site/src/data/tools.js | 工具入口注册表 |
| site/src/data/naming/candidates.json | v2候选与精确原文定位、标签、上下文及审核记录 |
| site/src/data/naming/characters.json | 汉字部首/字义、五行规则、争议与未知 |
| site/src/data/name-seeds.json | v1编辑输入的历史参考；v2构建不再读取此文件 |
| scripts/naming/ | 起名合同验证、源字位映射、词典和发布统计 |
| scripts/build-data.mjs | 语料适配、去重、原文保留、简体副本、索引和分片 |
| docs/ | 研究、spec、任务、验收 |

## 数据合同

构建产物在 `site/public/data/`：manifest 描述结构版本、来源摘要和实际统计；names保存已核验候选及稳定身份；naming-dictionary保存首批汉字、姓氏读音、有限谐音与五行状态，均按需读取；poems 按 256 条分片，包含原文、简体、作者、词牌/题名、源文件与记录序号；lines 按 2048 条分片，记录分句与诗作 ID。

chars 下每个 Unicode 码点一个 `.bin` 文件，文件名为十六进制码点。内容为小端 uint32 数量，后接 N 个 uint32 诗句 ID，再接 N 个 uint16 元信息。元信息第 0–6 位表示命中字在第 1–7 字的出现，第 7–8 位为五言/七言标识，第 9–11 位为诗集编号。重复字的位置全部保留。首版飞花令只接受单个汉字。

分句不跨标点，不把包含缺字、拉丁符号或注记的分句清洗成虚构诗句。原作详情保留未进入索引的正文。简体转换并非校勘，不把「牀前看月光」等原始异文改为常见背诵版本。名字出处必须实际包含候选字与定位短语，构建失败必须修正候选。

## 增加工具或语料

1. 新工具添加独立页面入口、Vite input 与工具注册；复用收藏、来源和详情层。
2. 新语料在 COLLECTIONS 注册，并在构建脚本中添加适配器，避免将作者表、排行、重复选集当诗作。
3. 新候选加入 `site/src/data/naming/candidates.json`，使用稳定ID和编辑排序。按原始文件记录号、段落号和完整原文定位；取字位置以原文Unicode码点计数（含标点，从0开始），不直接使用简体下标。逐条编写释意、上下文提醒、偏好标签与真实审核记录；不用随机截字凑数。不要继续修改历史name-seeds期待它进入v2。
4. 审核区分AI辅助编辑、程序验证和真实人工复核；只写实际完成的主体/日期/证据。单字必须在候选singles中另行批准取用，新候选不会自动发布所有派生单字。读音默认是pinyin-pro词典建议，特殊语境选读在起名字典构建模块中明确记录；用户纠音只作用于当前结果，不改全局字典。
5. 汉字分类写入characters编辑数据：已复核需要部首、字义、规则和证据；争议/未知元素必须为空，不参与命中。发布统计记录候选唯一数、单字数、属性覆盖与编辑输入摘要。
   推荐v2.1的候选和单字逐维度填写labelEvidence（状态与依据）及labelReview（真实主体、类型、日期、版本）。明确中性与未知分开，未知/争议维度不填确定标签；同字多来源标签一致，否则构建阻断。单字按自身语义独立编辑，不能复制双字标签。构建生成naming-coverage.json，分别报告单/双字标签与150个偏好组合；生成产物仍不提交Git。
6. 若诗集超过 8 类、索引语义或分片合同变化，升级 manifest version 与二进制格式。

新增/修改后先运行 `npm run build`，再运行 `npm test` 和 `npm run test:browser`。本地测试可用 `CHROMIUM_EXECUTABLE_PATH` 指定已有浏览器；没有可执行浏览器时通过PR的CI检查，不把未执行记录为通过。安装包需保留OpenCC及pinyin-pro许可；不引入运行时第三方字典请求。

## GitHub Pages 首次启用

当前仓库已启用 Pages，选择 GitHub Actions，并完成首次上线。正常修改 master 的代码或语料会自动发布；下列步骤供新 fork 参考。

仓库是 fork，可能默认未开启 Actions、Issues、Pages；这三项需要仓库设置能力，代码提交本身不会开启。

1. 如 Actions 页面提示工作流停用，选择启用工作流。
2. Settings → Pages → Build and deployment → Source 选择 **GitHub Actions**。
3. 合并功能 PR 到 master；或在 Actions → Poetry toolbox → Run workflow 选择 master。
4. 等 build 和 deploy 都成功，使用 deploy 的 page_url；确认首页、naming/、feihua/ 直接访问及刷新可用，才能记录为已上线。
5. 本仓库Issues已按用户确认启用，起名v2任务见docs/tasks/naming-v2.md；新fork如需启用，在Settings → General → Features勾选Issues。首版已完成任务不要重复创建。

部署工作流不需要个人 token、付费服务或额外服务器；首次开启 Pages 不能仅靠 GITHUB_TOKEN 自动完成。后续 master 代码或语料变更会自动构建。

## 查诗与阅读

构建先运行原有语料处理，再由 scripts/build-search.mjs 单独生成检索数据。manifest 结构版本 2，search.version 为 1。飞花令继续使用原二进制合同。查诗以作品完整正文和标题为两个独立字段，按规范化码点记录位置。每个汉字的检索分片每项 5 字节，前四字节小端无符号整数依次容纳 19 位作品序号、1 位标题标记、12 位位置，末字节的低两位分别表示与前一字有间隔、当前字为末字。构建拒绝容量溢出。浏览器核对构建版本、长度和 SHA-256，通过有序位置求交识别重复和跨句命中。

作品序号只在当前构建内使用。作品页从 UID 分桶反查并再次核对 UID。署名与朝代组成作者键，佚名按诗集分组。检索入口在 site/src/tools/search/，用 HTTPS 或 localhost 以启用浏览器摘要校验。

完整验收先执行 `npm run check`，再执行 `npm run test:browser` 和 `npm run test:perf`。浏览器测试可读 CHROMIUM_EXECUTABLE_PATH，默认使用 Playwright 的 Chromium。性能测试使用本地压缩限速服务，不能替代公网实测。见[验收细节](docs/verification/search-v2-3/README.md)。
