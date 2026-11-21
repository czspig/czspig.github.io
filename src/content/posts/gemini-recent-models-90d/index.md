---
title: "近90天 Gemini 模型盘点"
published: 2026-11-22
description: "2026 年 8 月 24 日到 11 月 21 日，Google 放出 17 个 Gemini 模型或变体：3.8 系列补齐 Flash、语音和 TTS，Gemini 4 用元素名分出 Argon、Carbon、Hydrogen 和 Neon。本文按官方公告整理，不是实测。"
tags: [AI, Gemini, Google, 模型发布]
category: AI 风向标
draft: false
---

> 本文整理自 Google 官方博客、DeepMind 公告和 [Gemini API 更新日志](https://ai.google.dev/gemini-api/docs/changelog)，信息以文末链接的官方原文为准。部分模型先向受限渠道放出、再对开发者开放，推出过程中细节可能还会变。

8 月 24 日到 11 月 21 日（北京时间）这 90 天里，Google 发布了 **17 个 Gemini 模型或变体**，对应下面 14 条记录。只计明确冠以 Gemini 之名的新模型或新版本；已有模型的功能更新、托管 Agent 迭代，以及 Veo、Imagen、Lyria、Genie，都不算。价格和第三方评测数字也不写入，以免过时。

这段时间最大的变化，是 **Gemini 4 在 10–11 月密集公开**，命名从「版本号 + Flash/Pro」改成了元素名。Argon、Carbon 先走 Fairwind，再对开发者和付费用户开放；Hydrogen 面向更广的用户；Neon 被放在「接近前沿、但更强调把任务做完」的位置。9 月则是 3.8 系列把 Flash、实时语音和 TTS 补齐。默认选型不能再只记一个 Flash，得先看任务类型、调用层，以及是不是已经公开可调用。

还要分清两类日期。Argon 9 月 30 日宣布、10 月 13 日对更广泛用户开放；Carbon 10 月 28 日宣布、11 月 10 日开放。宣布往往只覆盖受信任防守方，公开日才对应 API 付费层和部分消费产品。窗口内列入的公开条目，更新日志或官方博客几乎都写成正式发布（GA）；没有把仍停留在 preview 的模型单独算进来。Flash Cyber 走 Fairwind，Robotics 2.5 走合作伙伴渠道，二者都不是面向所有开发者的 GA。Decision 1 在更新日志里只写了「Released」，没有写 GA，表中单独标出。

## 这 90 天发了什么

| 发布/公开日期 | 模型 | API 代号（如有） | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| 2026-08-26 | Gemini 3.5 Transcribe / Transcribe Live | `gemini-3.5-transcribe`、`gemini-3.5-transcribe-live` | GA | 语音转写，后者走 Live API 流式转写 |
| 2026-08-27 | Gemini Omni 1.1 Flash | `gemini-omni-1.1-flash` | GA | 视频生成和对话式剪辑；后续以 1.2 的路由说明为准 |
| 2026-09-02 | Gemini 3.8 Flash | `gemini-3.8-flash` | GA | 当时的 Flash 主力，面向工程与 Agent |
| 2026-09-02 | Gemini 3.8 Flash Cyber | 未在 API 更新日志中给出公开代号 | 受限 | 经 Fairwind 向受信任防守方开放 |
| 2026-09-15 | Gemini 3.8 Live / Live Extended Thinking | `gemini-3.8-live`、`gemini-3.8-live-extended-thinking` | GA | 实时语音对话；后者面向需要更深推理的语音 Agent |
| 2026-09-22（更新日志）/ 09-23（官方博客） | Gemini 3.8 Flash TTS / Flash-Lite TTS | `gemini-3.8-flash-tts`、`gemini-3.8-flash-lite-tts` | GA | 两处官方日期相差一天，并存注明 |
| 2026-09-30 公告，2026-10-13 公开 | Gemini 4 Argon | `gemini-4-argon` | 先受限，后 GA | 先向 Fairwind 放出，再对 API 付费层等开放 |
| 2026-10-06 | Gemini Nano Banana 2.1 | `gemini-nano-banana-2.1` | GA | Gemini 图像模型；未见 blog.google 单独长文，日期以 API 更新日志为准 |
| 2026-10-28 公告，2026-11-10 公开 | Gemini 4 Carbon | `gemini-4-carbon` | 先受限，后 GA | 官方称适合更长、更难的任务；Argon 仍被描述为多数工程与知识工作的选择 |
| 2026-11-05 | Gemini Omni 1.2 Flash | `gemini-omni-1.2-flash` | GA | 官方称支持更长片段与多轮对话式剪辑 |
| 2026-11-10 | Gemini Robotics 2.5 | 未见于同期 API 更新日志 | 合作伙伴 | DeepMind 宣布的视觉-语言-动作模型，面向机器人合作伙伴 |
| 2026-11-11 | Gemini Decision 1 | `gemini-decision-1` | 已发布（日志未写 GA） | 校准过的分类和量表决策，不是通用对话模型 |
| 2026-11-12 | Gemini 4 Hydrogen | `gemini-4-hydrogen` | GA | 日常编码与 Agent；覆盖面最广，含免费层 |
| 2026-11-18 | Gemini 4 Neon | `gemini-4-neon` | GA | 官方把它放在 Carbon 与 Hydrogen 之间；网络安全能力另有 Fairwind 安排 |

以上共 **14 条发布记录、17 个模型或变体**（Transcribe、Live、TTS 各计两个变体）。窗口开始前的 Gemini 3.7 Flash（2026-08-13）不计入。同期还有 Lyria 3.5（音乐，9 月 3 日）和 Genie 4（可交互世界，11 月 19 日），官方未将其称作 Gemini，故不列入。Nano Banana 2.1 是 Gemini 图像模型，Omni 是 Gemini 视频模型，二者都计入，但不要和 Imagen、Veo 混用名称。

## 在哪能用

免费层、付费 API、Gemini 应用、Search、Antigravity 的开放范围并不相同。Argon、Carbon、Neon 的官方博客都写了分表面、分订阅档的差异，同一天「发布」并不等于每个入口都能选到。3.8 Flash Cyber，以及 4 系面向防守方的安排，普遍走 Fairwind，不能当成默认公开 API。Robotics 2.5 目前是合作伙伴渠道。目录价和促销截止日变化很快，以官网当时页面为准。

已有流量如果还停在 3.7 或更早的别名，最好先查更新日志里的弃用和自动路由说明，避免模型字符串没改、计费和行为却已经变了。

## 我的看法

先看通用文本和 Agent，再看模态。日常编码、迭代和一般 Agent 编排，官方把 **Hydrogen** 写成面向更广用户的执行模型，并提示可从 3.8 Flash 迁移；它也是这段时间里公开面最广的 Gemini 4。更长、更难、需要反复验证的任务，官方把 **Carbon** 放在最上沿，同时明确 **Argon** 仍适合大多数软件工程和知识工作。需要接近前沿、但又更在意完成速度和频繁调用时，可看 **Neon**。官方还提到可以把深层模型和更快的执行模型搭配使用，这是产品说明，不是我这边的评测。

3.8 Flash 在 9 月仍是公开的工作主力，到了 11 月更宜看成过渡选项：新项目应先核对 Hydrogen 或 Neon 是否已经覆盖你的调用层。

语音、图像、视频不要默认「上最新的 Gemini 4」。实时对话用 3.8 Live，需要更深背景推理再用 Extended Thinking；配音和长内容生成用 3.8 TTS，量大、成本敏感时看 Flash-Lite TTS。图像用 Nano Banana 2.1。视频用 Omni，当前公开主线是 1.2 Flash，不要和 Veo 混称。Decision 1 只适合结构化判定，不适合拿来当通用生成模型。

## 参考来源

- [Gemini 3.8 Flash / Flash Cyber](https://blog.google/innovation-and-ai/models-and-research/gemini-models/3-8-flash-and-3-8-flash-cyber/)
- [Gemini 4 Argon 公告](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-argon/)
- [Gemini 4 Argon 公开](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/)
- [Gemini 4 Carbon 公告](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/)
- [Gemini 4 Carbon 公开](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-carbon-now-available/)
- [Gemini 4 Hydrogen](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-hydrogen/)
- [Gemini 4 Neon](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/)
- [Gemini 3.8 Live](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-8-live-gemini-3-8-live-extended-thinking/)
- [Gemini 3.8 TTS](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-8-text-to-speech/)
- [Gemini Omni 1.2 Flash](https://blog.google/innovation-and-ai/technology/developers-tools/introducing-gemini-omni-1-2-flash/)
- [Gemini Robotics 2.5](https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/)
- [Gemini API 更新日志](https://ai.google.dev/gemini-api/docs/changelog)
- [Gemini API 模型目录](https://ai.google.dev/gemini-api/docs/models)
- [Nano Banana 2.1 模型页](https://ai.google.dev/gemini-api/docs/models/gemini-nano-banana-2.1)
