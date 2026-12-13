# 诗间 V2.5 · 正式验收与发布记录

2026 年 12 月 13 日，北京时间。 [正式站点](https://murphy456.github.io/chinese-poetry-tools/) · [总任务 #77](https://github.com/Murphy456/chinese-poetry-tools/issues/77) · [36 项决定与任务依赖](../../../tasks/shijian-v2-5.md) · [正式规格](../../../specs/shijian-v2-5.md) · [代码审查与复测](review.md)

**结论**　两轮候选综合验收通过，整版已上线，选目修正已部署并在公网复测。桌面与窄屏均能从「松间照」进入王维《山居秋暝》，选「清泉」查名字、选「月」练习，再回到高亮处。原始语料、许可和既有业务规则保持不变。按 Q35，真实手机专项仍在 [#76](https://github.com/Murphy456/chinese-poetry-tools/issues/76) 记录。此处不计入 [#44](https://github.com/Murphy456/chinese-poetry-tools/issues/44) 的真人试用。

## 版本与证据范围

| 阶段 | 可复查记录 |
| --- | --- |
| 上一稳定版本 | [V2.4 线上提交 0b9eea2](https://github.com/Murphy456/chinese-poetry-tools/commit/0b9eea25f3ef747b878472de4f9df46e9e47db45)。行为基线 [ab5a0c6](https://github.com/Murphy456/chinese-poetry-tools/tree/ab5a0c6226dfb0aa01583cbc530765cae56a937e)，合并前主干 [06629d6](https://github.com/Murphy456/chinese-poetry-tools/commit/06629d6f0669d6ea3e29a9826e4ea04857fd0657)。 |
| 首次整合 | [PR #94](https://github.com/Murphy456/chinese-poetry-tools/pull/94) 候选 `fcaa13c6b5ecf2672ef21ffcc6cbfe6a1ae2cf93` 的 [站点检查](https://github.com/Murphy456/chinese-poetry-tools/actions/runs/49069045173) 和 [Test](https://github.com/Murphy456/chinese-poetry-tools/actions/runs/49069045185) 通过。合并后文件树一致。 |
| 首次上线 | [70a1505](https://github.com/Murphy456/chinese-poetry-tools/commit/70a1505c3b2b13a5c8462b532b36c62cf5daf308) 的 [Pages](https://github.com/Murphy456/chinese-poetry-tools/actions/runs/49091669734) 于 17:21:35 部署成功。360 与 1280 两轮公网上的完整流程通过。随后复核全年选目发现 5 组异题同句，单独补测并修正。 |
| 选目修正 | [PR #95](https://github.com/Murphy456/chinese-poetry-tools/pull/95) 候选 `eb87347cd7b9d80d31aa7ba4e4464f2ef1399299`，仅涉及选目、构建校验、日历测试。[站点检查](https://github.com/Murphy456/chinese-poetry-tools/actions/runs/49092653336) 和 [Test](https://github.com/Murphy456/chinese-poetry-tools/actions/runs/49092653318) 均通过。 |
| 线上复核 | 合并提交 [`1efde851e14fa7f60326a4b2b61ce021df35fd1c`](https://github.com/Murphy456/chinese-poetry-tools/commit/1efde851e14fa7f60326a4b2b61ce021df35fd1c)，文件树与候选均为 `2a8b85c5f6e607e43f4afec3da5f00a7eeea093b`。[主干 Test](https://github.com/Murphy456/chinese-poetry-tools/actions/runs/49093122191) 和 [Pages 构建、部署](https://github.com/Murphy456/chinese-poetry-tools/actions/runs/49093122164) 均成功。[部署日志](https://github.com/Murphy456/chinese-poetry-tools/actions/runs/49093122164/job/151015479338)于北京时间 17:37:25 报告成功。 |

## U01–U14 · 逐项验收

同一项目路径 `/chinese-poetry-tools/`，使用完整数据。以下各行记录输入与结果。[原型对照](../README.md)保留最初画面和取舍。下表所链图片均来自正式构建。

| 任务 | 实测操作与结果 | 画面或检查依据 |
| --- | --- | --- |
| U01 · #78 | 规范页可直达、刷新。在 360、768、1280 用 Tab 和 Enter 打开外观，改深色后刷新，切回跟随系统后模拟系统改变。Esc 关闭示例弹窗，焦点回到打开按钮。 | [深色规范](guide-dark-768.jpg) · [替代字体与大字号](reader-light-zoom.jpg) |
| U02 · #79 | 人为将首页查诗框最小宽度设成 800 像素，检查退出码为 1。移除故障后所有页面通过。此图只展示检查能发现的问题。 | [故障对照](injected-overflow.jpg) · [布局结果](layout.json) |
| U03 · #80 | 360 × 800 与 1280 × 900 首屏都能直接查诗并看到起名、飞花令。桌面有顶栏，窄屏有品牌、主题和底栏。正式站无原型切换器。 | [窄屏](home-light-360.jpg) · [桌面深色](home-dark-1280.jpg) |
| U04 · #81 | 北京时间跨日，三地同一时刻指向同一首作品。读原作、作者、收藏使用主库身份。缺失、过期或超时不显示错误诗句，仍能查诗。 | [精选清单](../../../../site/src/data/daily.json) · [日历测试](../../../../tests/calendar.test.mjs) |
| U05 · #82 | 「李白」「山居秋暝」「松间照」「月」首组依次为作者、篇名、诗句、诗句。「照清泉」核对跨句和只看同句。快速连查、分页、重叠命中、旧请求与重试独立检查。 | [查诗](search-dark-360.jpg) · [组内顺序与总数](baseline.json) |
| U06 · #83 | 《山居秋暝》切字号与简繁再看作者，返回仍有命中。长篇《离骚》用「兮」核对多次命中、越界位置、行距、刷新和重置。无效作品可重试。 | [原作](reader-light-768.jpg) · [阅读与失败场景](../../../../tests/v25-resilience.mjs) |
| U07 · #84 | 固定七组起名输入。未命中全部偏好时保留其他灵感，硬条件无解时仅给调整建议。候选列出声调、释意、原句与提醒。 | [起名](naming-light-1280.jpg) · [起名测试](../../../../tests/naming-workflow.test.mjs) |
| U08 · #85 | 跨批选 2 至 4 个，最多 4 个，少于 2 个不能发起对比。原作返回保留名单，重开不恢复私密输入。篡改测试快照中的来源摘要后要求重新核对。 | [复姓与四名对比](compare-dark-360.jpg) |
| U09 · #86 | 查句、背诵、拼句、填空、挑战入口分组。带令字、诗集、句长和位置的旧链接可打开并刷新。 | [雅集](game-dark-1280.jpg) · [旧书签](https://murphy456.github.io/chinese-poetry-tools/feihua/?char=月&collection=tang&length=5&position=2) |
| U10 · #87 | 模拟输入法组合阶段的回车不提交。缩短可用视口至 360 × 412 后再改至 800 × 360。旧版分片和损坏数据不计错，成功重试只加 10 分。计时核验保留原提交时间。 | [接诗](play-light-360.jpg) · [对局测试](../../../../tests/game-browser.mjs) |
| U11 · #88 | 自由练习区分独答和待核对。分别运行 60、180、300 秒、五档对手、跨日与放弃每日挑战。文字和海报不包含待核对原输入，解码二维码只得到公开雅集入口。 | [实际导出样张](poster.png) · [对局记录](../../../../tests/game-records.test.mjs) |
| U12 · #89 | 收藏页刷新，按类型和文字筛选，检查旧姓名、拼音、作品和句子。移除旧测试姓名后今日作品仍在，不影响对比与练习。 | [收藏](saved-light-360.jpg) · [收藏入口](https://murphy456.github.io/chinese-poetry-tools/favorites/) |
| U13 · #90 | V1 收藏 4 MiB、V2 综合备份 8 MiB。验证预览与取消、重复、冲突、无效链接、超限、并发变化、配额和第二次写入失败回退。收藏页只取收藏。在新会话完整恢复 11 局，未主动勾选的待核对原文不进导出。 | [导入校验](../../../../tests/backup.test.mjs) · [三浏览器路径](../../../../tests/v25-browser.mjs) |
| U14 · #91 | 选「清泉」带入指定字，返回后选「月」接诗，复盘查看出处再回到原命中。跨标点或第三个字提示重选。「清羽」没有因为仅在原文出现就成为审核推荐。 | [检索与返回](../../../../tests/search-browser.mjs) · [公网原句](https://murphy456.github.io/chinese-poetry-tools/poem/?id=tang-00f12a19-bb96-4980-a4f5-11a1b9d604dd&q=松间照&at=15) |

### 今日一诗专项

首次复核中，365 个 UID 对应 360 种摘句。例子是白居易的《杂曲歌辞 忆江南 三》与《忆江南 三》，两者均以「江南忆，其次忆吴宫。」起句。新增测试先在原清单复现失败。修订后构建同时检查作品编号、摘句、去掉标点与空白后的全文。主库继续保留不同题名和版本。

只调整下标 34、61、234、256、264，依次补入柳宗元《江雪》、张若虚《春江花月夜》、王维《辋川集 鹿柴》、孟浩然《宿建德江》与韦应物《滁州西涧》。逐条和主库分片核对作者、篇名、原文、来源、编号、摘句，三种去重结果均为 365。唐诗 188、宋词 109、宋诗 44、诗经 22、楚辞 2。

固定时钟，分别用上海、纽约和奥克兰时区，12 月 13 日北京时间 23:59:59.999 到次日零点恢复前台，均从「花间一壶酒，独酌无相亲。」切换到「大江东去，浪淘尽、千古风流人物。」另测闰日、跨年与首尾循环。模拟精选分片 404、版本失效、延迟 14 秒，均能继续查「松间照」。

## U15 · 同一候选的综合检查

### 环境与复现

修正后检出 `eb87347`，Linux，Node 24.24.0，Playwright 1.62.1。Chromium 158.0.8127.0、Firefox 153.0、WebKit 26.5。以下命令在仓库根目录运行，依赖对应浏览器及其系统库。性能检查单独执行，避免与布局测试竞争资源。

```sh
npm ci
npm run check
npm run test:game-data
npm run test:perf
node tests/v25-baseline.mjs
npm run test:browser
ENGINE=firefox node tests/v25-browser.mjs
ENGINE=webkit node tests/v25-browser.mjs
WIDTH=1280 node tests/v25-browser.mjs
npx --yes modern-web-guidance@1.0.4 legacy-scan site --json
```

- **数据与规则**　首次整合 55 项测试，新增选目回归后 56 项全过，无跳过。[333,211 篇](game-data.json)、2,978,156 条原作分句关联、2,872,536 种分句、3,467 条精选题目，无失效关联。全量语料检验和样例行为回放分别执行。
- **基线对照**　将 [回放脚本](../../../../tests/v25-baseline.mjs) 作用于 `ab5a0c6` 与候选源码，使用同一份构建数据，逐字节比较 [JSON 结果](baseline.json) 一致。7 个检索词覆盖综合、仅同句、第二页、作者及篇名，包含「照清泉」。起名种子 `shijian-25`，七组的合格／推荐／其他灵感依次为 69／0／69、69／2／67、1／1／0、1／1／0、236／13／223、25／1／24、69／3／66。核对完整候选、排序与换批摘要。六次接句累计得分依次为 10、10、20、30、40、60，第二次重复提交没加分。
- **浏览器与布局**　Chromium、Firefox、WebKit 均完成首页、检索与原作、起名与对比、练习与复盘、收藏与导入、主题与焦点任务。Chromium 另跑桌面 1280 全流程。固定北京时间 2026-12-13 12:00、随机样例、减少动效及本机 Noto Serif CJK SC 和 Noto Sans CJK SC 字体。12 种页面状态 × 7 档宽度（320、360、600、601、768、1280、1506）× 深浅两色，共 168 组，检查页面与重点控件横向溢出。360、768、1280 留存 72 幅常规画面，6 个状态另做 12 幅根字号 200% 与无衬线后备字体检查。[生成命令](../../../../tests/v25-layout.mjs)为 `npm run test:layout`。完整输出由 PR 工作流的 `browser-evidence` 保存，此目录保留代表图和汇总。
- **无障碍与目视复核**　axe-core 4.10.3 按 wcag2a、wcag2aa、wcag21aa 在 360 和 1280 共检查 48 组。开发时发现行号与背景对比度仅 1.37∶1、1.71∶1，改用辅助文字颜色后复查，自动检查未再报告违规。对照首屏和代表图复看了标题、山景、输入、对比、长诗、接诗区与底栏的位置。人工判断与自动检测范围不同，本次没有做完整读屏器认证。
- **故障复现**　可用 `INJECT_OVERFLOW=1 npm run test:layout` 复现布局检查失败，恢复时去掉该变量重跑。故意挂起检索索引，8,949 毫秒后出现可操作的重试入口，解除故障后能查到李白。核验数据过期、断网、导入中途失败和存储禁用分别验证。
- **兼容取舍**　[最初 8 处建议](../README.md)中，关闭按钮采用 `commandfor` 与 `command`，普通遮罩采用 `closedby`，均按浏览器支持情况保留脚本路径。3 处清空改用 `replaceChildren()`。保留飞花令熟句、拼句及起名查询 3 处复制后排序，维持旧引擎兼容与原有比较器。[复扫结果](guidance.json)仅余这 3 处。关闭相关增强、`toSorted` 及画布绘制后仍可搜索、收藏、进入原作、选字、返回和练习。

### 首页与发布体积

在本地 gzip 服务冷开首页，5 个请求共传输 54,355 字节，其中压缩响应体 52,855 字节，解压后 150,277 字节。和上一版 4 个请求相比，多了当日诗作一个小文件。山景由前端绘制，无外部图片和字体请求。未预取搜索索引、名字库、判题数据或整库正文分片。旧版测量使用的服务不同，不据此推算提速百分比。

| 内容 | 解压字节 | 压缩字节 | 目的 |
| --- | ---: | ---: | --- |
| 首页文档 | 1,087 | 735 | 入口及路径 |
| 应用脚本 | 102,761 | 40,283 | 导航、交互与山水绘制 |
| 样式 | 42,763 | 9,928 | 主题与布局 |
| 数据清单 | 2,527 | 1,175 | 版本、数量和精选规模 |
| 当日分片 | 1,139 | 734 | 摘句、作者、收藏与原作 |

按文件逻辑字节计算，数据目录 683,032,375 字节（651.39 MiB），完整发布目录 684,593,845 字节（652.88 MiB），低于 850 MiB 上限。

### 查诗与答题性能

[查诗实测](search-perf.json)采用 gzip 响应、基础延迟 100 毫秒、共享队列每毫秒传输 1,250 字节。从提交开始计到目标组首批结果可用。每词新会话冷查 5 次，同一会话再热查 5 次，60 次均成功。各词冷查中位数要求 ≤3,000 毫秒，热查 ≤1,000 毫秒。

| 查询 | 冷查中位数（毫秒） | 冷查最慢 | 热查中位数（毫秒） | 热查最慢 | 失败次数 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 月 | 1778 | 1837 | 148 | 220 | 0 |
| 明月 | 1761 | 1821 | 61 | 73 | 0 |
| 清安 | 1589 | 1595 | 32 | 38 | 0 |
| 松间照 | 1423 | 1436 | 32 | 49 | 0 |
| 李白 | 1600 | 1636 | 46 | 57 | 0 |
| 山居秋暝 | 1813 | 1820 | 46 | 49 | 0 |

[本地判题实测](game-perf.json)使用独立服务。三句分别测首次和重复提交，限值分别为 3,000、1,000 毫秒。明月松间照 83／36 毫秒，秦时明月汉时关 62／31 毫秒，烟笼寒水月笼沙 64／33 毫秒。最慢 83／36 毫秒，零失败，重复均保持 10 分。

## U16 · 发布后的公网检查

无参数[线上清单](https://murphy456.github.io/chinese-poetry-tools/data/manifest.json)返回 `1efde851e14fa7f60326a4b2b61ce021df35fd1c`，333,211 篇，轮换 365 篇。另读回五个替换位置及当天的第 360 号分片，除发布版本字段外，全部字段与通过测试的候选相同。报告本身随文档提交归档，不改变站点版本标识。

[360 × 800 首页](online-360.jpg) · [1280 × 900 首页](online-1280.jpg) · [第一次发布 360](first-360.json) · [第一次发布 1280](first-1280.json) · [修正后 360](release360.json) · [修正后 1280](release1280.json)

从公网打开[首页](https://murphy456.github.io/chinese-poetry-tools/)，核对「花间一壶酒，独酌无相亲。」和主库原作。由[片段](https://murphy456.github.io/chinese-poetry-tools/search/?q=松间照)进入王维作品，刷新后仍有高亮。「松间照」对应的[源文件](https://github.com/Murphy456/chinese-poetry-tools/blob/1efde851e14fa7f60326a4b2b61ce021df35fd1c/全唐诗/poet.tang.6000.json)包含同一作品编号和「明月松間照，清泉石上流。」。另查[作者](https://murphy456.github.io/chinese-poetry-tools/search/?q=李白)和[篇名](https://murphy456.github.io/chinese-poetry-tools/search/?q=山居秋暝)，再到[起名](https://murphy456.github.io/chinese-poetry-tools/naming/)跨批选两个名字、比较、查出处并返回。

[旧查句链接](https://murphy456.github.io/chinese-poetry-tools/feihua/?char=月&collection=tang&length=5&position=2)可直达与刷新。[雅集](https://murphy456.github.io/chinese-poetry-tools/feihua/play/)提交「明月松间照」得 10 分，复盘查看原作并返回。隔离会话的[收藏](https://murphy456.github.io/chinese-poetry-tools/favorites/)读取旧姓名和拼音，删除旧项后仍有新收藏。[数据说明](https://murphy456.github.io/chinese-poetry-tools/about/)和[规范页](https://murphy456.github.io/chinese-poetry-tools/style-guide/)可访问，切换深色并刷新后保留。

| 公网操作 | 360 视口（毫秒） | 1280 视口（毫秒） |
| --- | ---: | ---: |
| 首页 | 9,764 | 9,751 |
| 今日一诗与主库返回 | 1,645 | 1,139 |
| 松间照 | 918 | 944 |
| 原作、刷新与王维作品 | 1,393 | 1,720 |
| 李白 | 864 | 885 |
| 山居秋暝 | 858 | 859 |
| 起名、换批对比、原作返回 | 1,148 | 1,713 |
| 旧查句链接与刷新 | 1,763 | 1,731 |
| 雅集开局 | 629 | 492 |
| 首次判题 | 249 | 182 |
| 复盘与原作返回 | 441 | 522 |
| 旧姓名与新增收藏 | 252 | 203 |
| 数据与规范、主题刷新 | 405 | 326 |

这是 Chromium 158 经测试环境代理进行的单次分段计时，每一行从上一步结束算起，包含该段页面跳转、交互和等待，首页包含启动浏览器、首次建连与当日分片。另一次导航计时显示，从开始导航到发出首页请求用时 8,952–8,988 毫秒。此处不推断读者日常网速，也不混用本地的限速中位数。浏览器测试走代理，独立会话忽略代理证书错误。另用启用证书校验的 HTTPS 请求核对版本和分片。

**跨工具复测**　[360 触控模拟](flow360.json)、[768 鼠标](flow768.json)、[1280 键盘](flow1280.json) 均成功完成查诗、选字「清泉」、查看读音和出处、返回选「月」、得 10 分、复盘查看出处、两次后退回到原命中。三份记录里的 `timing` 依次为域名查找结束、连接结束、请求开始、响应开始、响应结束、文档就绪和采样时刻，单位为毫秒。以上五次公网检查均无页面脚本异常和 HTTP 失败响应。

### 后续与回退

- 已知严重回归均已修复并复测。触控模拟、缩小视口和 Linux WebKit 不代表真机通过。[#76](https://github.com/Murphy456/chinese-poetry-tools/issues/76) 保持待测，覆盖 Android Chrome 和 iOS Safari 真键盘、中文候选回车、旋转、后台恢复、PNG 存入相册。人工读音及出处复核、五人试用仍独立跟踪。
- 若发生严重回归，先保存失败 URL、输入、时间、浏览器、版本和可复现步骤，避免记录私密表单。仅选目修正出错时，基于最新主干另建回退分支，执行 `git revert -m 1 1efde85` 回到 #94 的功能。若要回退整个 V2.5，接着执行 `git revert -m 1 70a1505`。确认和 `06629d6` 对比仅有预期差异，保留上游数据、许可和本机记录。
- 对回退分支按目标版本复跑构建、检索、对局、备份和链接检查，合入后核对 Pages 成功和新回退提交的线上版本。重走上述路径与旧书签，更新实际状态。回退方案本次未在生产执行。
