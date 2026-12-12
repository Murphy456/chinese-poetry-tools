# 诗间 V2.4 · 飞花令实施任务与依赖

[总任务 #59](https://github.com/Murphy456/chinese-poetry-tools/issues/59) · [正式规格](../specs/feihua-v2-4.md) · [术语](../../CONTEXT.md) · [路线图](../roadmap.md)

已完成实现、本地验证和公网发布，见[规则与验收记录](../verification/feihua-v2-4/README.md)。完整流程由代理自主试用，未将其记录为人工确认。PR #75 已合并，Pages 部署与公网复测通过。真实手机软键盘验证在 #76 保留。

## 顺序

| 任务 | 交付结果 | 直接前置 | 规格 |
| --- | --- | --- | --- |
| [H01 · #60](https://github.com/Murphy456/chinese-poetry-tools/issues/60) | 完成四种玩法的交互原型并记录规则评审 | 无 | §01–08 |
| [H02 · #61](https://github.com/Murphy456/chinese-poetry-tools/issues/61) | 让自背的完整诗句在全库中找到可靠出处 | 无 | §02、§04、§07 |
| [H03 · #62](https://github.com/Murphy456/chinese-poetry-tools/issues/62) | 建立可追溯的精选题库，让每个令字能选到可玩的规则 | [#61](https://github.com/Murphy456/chinese-poetry-tools/issues/61) | §02–03、§08 |
| [H04 · #63](https://github.com/Murphy456/chinese-poetry-tools/issues/63) | 从独立首页开一局自由背诵，保留查句直达 | [#60](https://github.com/Murphy456/chinese-poetry-tools/issues/60)、[#61](https://github.com/Murphy456/chinese-poetry-tools/issues/61) | §01–04、§05 |
| [H05 · #64](https://github.com/Murphy456/chinese-poetry-tools/issues/64) | 在五七言循环中使用提示并正确累计得分 | [#62](https://github.com/Murphy456/chinese-poetry-tools/issues/62)、[#63](https://github.com/Murphy456/chinese-poetry-tools/issues/63) | §02–04、§08 |
| [H06 · #65](https://github.com/Murphy456/chinese-poetry-tools/issues/65) | 用选字拼句和填空完成练习并查看出处 | [#64](https://github.com/Murphy456/chinese-poetry-tools/issues/64) | §03–05 |
| [H07 · #66](https://github.com/Murphy456/chinese-poetry-tools/issues/66) | 完成 60、180、300 秒限时挑战并可靠恢复 | [#65](https://github.com/Murphy456/chinese-poetry-tools/issues/65) | §03–05、§08 |
| [H08 · #67](https://github.com/Murphy456/chinese-poetry-tools/issues/67) | 与五级有限储备的对手接诗并判定胜负 | [#64](https://github.com/Murphy456/chinese-poetry-tools/issues/64) | §03–05、§08 |
| [H09 · #68](https://github.com/Murphy456/chinese-poetry-tools/issues/68) | 在同一北京时间日期完成每日挑战并保留首局与最佳 | [#66](https://github.com/Murphy456/chinese-poetry-tools/issues/66) | §03、§06、§08 |
| [H10 · #69](https://github.com/Murphy456/chinese-poetry-tools/issues/69) | 从结算回看原句、收藏并重新练习错题 | [#66](https://github.com/Murphy456/chinese-poetry-tools/issues/66)、[#67](https://github.com/Murphy456/chinese-poetry-tools/issues/67)、[#68](https://github.com/Murphy456/chinese-poetry-tools/issues/68) | §04、§06 |
| [H11 · #70](https://github.com/Murphy456/chinese-poetry-tools/issues/70) | 按玩法和答题方式查看个人纪录、打卡及徽章 | [#69](https://github.com/Murphy456/chinese-poetry-tools/issues/69) | §03、§06、§08 |
| [H12 · #71](https://github.com/Murphy456/chinese-poetry-tools/issues/71) | 备份和恢复练习记录，兼容旧收藏且失败可回退 | [#70](https://github.com/Murphy456/chinese-poetry-tools/issues/70) | §06–08 |
| [H13 · #72](https://github.com/Murphy456/chinese-poetry-tools/issues/72) | 完成五名原创角色、答题反馈与手机键盘适配 | [#69](https://github.com/Murphy456/chinese-poetry-tools/issues/69) | §03、§05、§07 |
| [H14 · #73](https://github.com/Murphy456/chinese-poetry-tools/issues/73) | 复制成绩并保存带出处和入口二维码的国风海报 | [#70](https://github.com/Murphy456/chinese-poetry-tools/issues/70) | §05–07 |
| [H15 · #74](https://github.com/Murphy456/chinese-poetry-tools/issues/74) | 完成全站回归、移动端与性能验收，提交统一发布建议 | [#71](https://github.com/Murphy456/chinese-poetry-tools/issues/71)、[#72](https://github.com/Murphy456/chinese-poetry-tools/issues/72)、[#73](https://github.com/Murphy456/chinese-poetry-tools/issues/73) | §07–08 |

## 并行安排

1. H01 评审玩法，H02 对照全库，两项可并行。H02 完成后 H03 检查题库覆盖，H01 和 H02 完成后 H04 可以接通第一局。
2. H05 汇合选字、判题和练习。H06 与 H08 可并行。H06 → H07 → H09 依次接入拼句填空、计时和每日规则。
3. H07、H08、H09 完成后，H10 验证跨玩法复盘。H11 记录成长，随后 H12 负责备份，H14 负责海报。H13 可从 H10 完成后并行，基础键盘与手机体验随各玩法交付。
4. H12、H13、H14 汇入 H15。统一验收后再安排发布，保留一份对照提交和实际环境的结果记录。

## 结项

- 每项描述交付路径、前置和可复测的条件。交付时附提交或原型、测试输入、结果及遗留问题。需要试局或真机的项目记录实际完成情况。
- H01 不能用 29 句样例替代完整体验。H02 不能用查句首批或正文片段替代分句核验。§08 中的建议只有在记录评审结论后才作为相应任务的最终口径。
- H15 给出发布建议。总任务记录合并、Pages 工作流和公网复测结果后再结项。[#23](https://github.com/Murphy456/chinese-poetry-tools/issues/23) 中的主题选句和 [#21](https://github.com/Murphy456/chinese-poetry-tools/issues/21) 中的云端协作保留原有范围。
