# 诗间产品路线图

2026-12-13 更新。进度以 [GitHub Issues](https://github.com/Murphy456/chinese-poetry-tools/issues) 和各版本验收记录为准。

## 当前线上

[诗间 V2.5 正式站](https://murphy456.github.io/chinese-poetry-tools/) · [验收数据、画面与发布记录](verification/shijian-v2-5/release/README.md)

起名 V2.2 [已发布](verification/2026-12-12-naming-v2-2-release.md)。[后续修复](https://github.com/Murphy456/chinese-poetry-tools/commit/ead377748c6283c8c44b477d2dbe8e43ffbbe23c)处理高级筛选布局、飞花令热门字首屏和超时恢复。[五人试用 #44](https://github.com/Murphy456/chinese-poetry-tools/issues/44)及人工读音与出处复核独立跟踪，不作为查诗开工前置。

## 诗词检索 V2.3 已上线

[正式规格](specs/poetry-search-v2-3.md) · [实施任务与先后顺序](tasks/search-v2-3.md)。[本地验收记录](verification/search-v2-3/README.md) · [发布与公网复测 #46](https://github.com/Murphy456/chinese-poetry-tools/issues/46)。

1. 用完整语料验证静态检索能否又快又准，特别核对跨句、重字、位置和热门词。先看实测，再确定技术方案。
2. 打通首页查诗、上下文与筛选、全文和诗人页，让读者从几个字找到作品并继续阅读。
3. 接入选字起名、分类收藏和本地备份。共用组件贯穿开发，收尾做跨工具走查和性能验收。

[工具扩展 #23](https://github.com/Murphy456/chinese-poetry-tools/issues/23)仅纳入出处检索，[收藏 #21](https://github.com/Murphy456/chinese-poetry-tools/issues/21)仅纳入本地备份。两个旧任务均保留其余范围。

## 飞花令 V2.4 已上线

[正式规格](specs/feihua-v2-4.md) · [15 项实施任务与依赖](tasks/feihua-v2-4.md) · [总任务 #59](https://github.com/Murphy456/chinese-poetry-tools/issues/59)

本轮承接 #23 的飞花令练习与挑战。保留查句入口，新增自由练习、限时挑战、人机对战和每日挑战。复盘后可查出处、重练、备份或分享成绩。成绩海报限定在本次挑战，通用诗词图片和起名分享卡片继续独立规划。

先并行评审完整原型、核验全库分句，再按依赖逐项开发。确认的 32 项选择见规格 §08。[规则校准与本地验收](verification/feihua-v2-4/README.md)已记录，PR #75 已合并，[Pages 与公网复测](verification/feihua-v2-4/README.md)通过。真实手机软键盘验证继续跟踪 #76。

## 全站体验 V2.5 · 山水首页已上线

[正式规格](specs/shijian-v2-5.md) · [16 项任务、依赖与需求对照](tasks/shijian-v2-5.md) · [原型参考图与基线](verification/shijian-v2-5/README.md) · [总任务 #77](https://github.com/Murphy456/chinese-poetry-tools/issues/77)

从「松间照」找到王维原作，再选「清泉」起名、以「月」接诗或收藏。首页采用 A「山水」，桌面与手机同等优先。保留全库检索、起名推荐与飞花令规则。

[PR #94](https://github.com/Murphy456/chinese-poetry-tools/pull/94) 整版合入，[PR #95](https://github.com/Murphy456/chinese-poetry-tools/pull/95) 修正今日一诗的异题同句。16 项任务已完成。[完整验收与公网复测](verification/shijian-v2-5/release/README.md)包含版本、测量、旧数据恢复和回退步骤。真实手机键盘与保存海报继续跟踪 [#76](https://github.com/Murphy456/chinese-poetry-tools/issues/76)。

## 后续方向

以下均未排入 V2.5。再次立项时按实际反馈决定顺序。

| 方向 | 启动前要回答的问题 |
| --- | --- |
| 翻译、注释、赏析 | 内容从哪里来，如何标注许可、版本、校对责任与异说？ |
| 朗读与拼音 | 多音字、古今读音和音频来源如何核验？ |
| 多人飞花令 | 同屏轮流和联网对战分别有哪些实际使用场景？ |
| 意境、情感与主题选句 | 在哪些真实写作场景下，读者愿意采用推荐？ |
| 诗词分享图片 | 先验证文字链接分享的缺口，再评估图片排版与出处保留。 |
| 元曲、五代词等新语料 | 按缺失检索案例评估 [#22](https://github.com/Murphy456/chinese-poetry-tools/issues/22) 的适配、许可、跨集去重和容量。 |
| AI 自然语言检索 | 专项评估基于真实原文的召回、误引、隐私和成本。 |
| 账户、云同步与协作 | 暂缓。观察本地导入导出是否满足换机需求。 |

[起名与工具历史待办](tasks/naming-backlog.md)继续保留。扩大起名审核规模参考试用结果，诗中出现某词不构成推荐依据。
