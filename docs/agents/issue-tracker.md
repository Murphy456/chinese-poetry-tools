# Issue tracker: GitHub

本仓库已更名为 Murphy456/chinese-poetry-tools，以其 GitHub Issues 管理规格与任务；现有issue编号保持。

- 起名v2规格总任务：#2；本版实施：#3–#12；后续评估：#13–#24。
- 规格与文档索引：docs/specs/poetry-naming-v2.md、docs/tasks/naming-v2.md、docs/tasks/naming-backlog.md。
- 推荐改进v2.1：规格#26，实施#27–#33；文档docs/specs/poetry-naming-v2-1.md、docs/tasks/naming-v2-1.md。PR #34已合并部署，7项技术交付与公网验收完成；见docs/verification/2026-12-12-naming-v2-1-release.md。既有人工复核任务继续保留。
- 优先使用已连接的GitHub工具读取issue正文和评论、创建PR及同步状态；本地gh没有授权时不重复要求登录。
- 起名 V2.2 的规格与总任务为 #35，实施 #36–#43 随 PR #45 合并上线，见 docs/verification/2026-12-12-naming-v2-2-release.md。真实五人试用 #44 保持待开展，读音及旧数据人工未决项继续独立跟踪。
- ready-for-agent表示需求已准备好，仍需满足正文中的Blocked by；backlog表示后续待评估，不能自动扩大v2。
- PR以master为基线；代码提交关联对应issue。只有实际验收满足后才关闭任务，不因创建分支或通过一个测试就记完成。
- PRs as a request surface: no。
- 已有身份、原文、数据合同与部署约束由AGENTS、CONTRIBUTING及v2规格共同约定。没有额外代码风格文件时沿用现有ES模块与Node/Playwright验收方式。
- 诗间 V2.3 诗词检索与出处查询见 [正式规格](../specs/poetry-search-v2-3.md)、[实施索引](../tasks/search-v2-3.md)及[路线图](../roadmap.md)。总任务 #46，分项 #47–#57。已确认开工，验收见 [V2.3 记录](../verification/search-v2-3/README.md)，#21、#23 只纳入部分范围。

- 飞花令 V2.4 总任务 #59，实施 #60–#74，PR #75。规格 docs/specs/feihua-v2-4.md，依赖 docs/tasks/feihua-v2-4.md，规则校准和验收 docs/verification/feihua-v2-4/README.md。真实手机软键盘验证在 #76 独立跟踪。
- 全站体验 V2.5 见[规格](../specs/shijian-v2-5.md)、[依赖与 36 项决定](../tasks/shijian-v2-5.md)、[原型和现状诊断](../verification/shijian-v2-5/README.md)。总任务 [#77](https://github.com/Murphy456/chinese-poetry-tools/issues/77)，分项 [#78](https://github.com/Murphy456/chinese-poetry-tools/issues/78)–[#93](https://github.com/Murphy456/chinese-poetry-tools/issues/93)。首页采用 A「山水」，PR #94 和 #95 已合并上线，见[正式验收记录](../verification/shijian-v2-5/release/README.md)。[#92](https://github.com/Murphy456/chinese-poetry-tools/issues/92) 综合验收和 [#93](https://github.com/Murphy456/chinese-poetry-tools/issues/93) 整版发布分别留证，真实设备继续跟踪 [#76](https://github.com/Murphy456/chinese-poetry-tools/issues/76)。
