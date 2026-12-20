---
title: "AI 开发风向标 · 2026 年第 51 周"
published: 2026-12-21
description: "OpenAI 发布 GPT-Live-1.2 和 Skydive，Anthropic 放缓 Opus 预训练，社区争议升温。"
tags: [AI, AI 风向标, 周报]
category: AI 风向标
draft: false
---

> 本文由脚本自动抓取 2026-12-14 ～ 2026-12-21 的公开资讯，并由 DeepSeek 整理点评，内容以原文链接为准。

本周速览：12 月 14 日至 21 日，OpenAI 连发 GPT-Live-1.2 全双工视频、Skydive 电脑操作和 Intelligent UI 等交互层更新；Anthropic 则宣布放缓下一代 Opus 的预训练研究，并因生物相关代码拒答在开发者社区引发强烈反弹。Google 集中发布 Gemini Titanium、Gemini Live Duplex 1、Lyria 4 等模型与产品；Hugging Face 则带来 tokenizers 1.0 和浏览器端 Diffusers.js 等工程更新。开源与模型治理争议成为本周另一条主线，科学自由、许可证与 API 成本讨论升温。

## 🔥 本周重点

### OpenAI 发布 GPT-Live-1.2：全双工视频对话进入 ChatGPT 和 API
OpenAI 正式推出 GPT-Live-1.2，将全双工视频能力带入 ChatGPT 和 OpenAI API。该模型可以在听你说、回应你的同时，实时看到你分享的画面，让视频理解从“先上传再分析”变成“边看边聊”。
对开发者来说，这意味着可以构建更自然的视频助手、远程协作、实时监控和可穿戴场景，而不再受限于单摄像头截图或轮询模式。结合 OpenAI 发布的 Intelligent UI 实现文章，可以更完整地了解其新响应格式、服务端编译器、客户端 runtime 和平台原生渲染器，作为自己 Agent UI 的参考。

### Skydive 上线：ChatGPT 可以实时看到并操作 Mac
OpenAI 发布 Skydive，让 ChatGPT 实时查看和操作 Mac，用户可以用文字或语音下指令，并在它工作时随时引导。此产品在 Hacker News 上获得 1691 分关注，显示开发者对“计算机使用型 agent”仍然高度敏感。
对开发者而言，Skydive 是继 Codex 等编码 agent 之后，OpenAI 在 GUI 操作和本地自动化上的又一次接口化尝试。如果你正在做 RPA、测试或辅助工具，值得观察其权限控制与交互模型。

### Anthropic 放缓 Opus 预训练并限制生物相关研究，社区反弹明显
Anthropic 的 Responsible Scaling Officer Sam McCandlish 宣布，将阻止对下一代 Opus 模型进行预训练研究，并放慢 Claude 在 LLM 研究开发上的改进速度。官方说法是扩充安全措施。
但 Hacker News 上大量讨论显示，开发者的不满正在上升：有用户称 Opus 5.5 拒绝处理任何“生物学相邻”的代码；还有人发起“MIT + NO CLAUDE License”和屏蔽 Anthropic 爬虫等项目，担心科学自由受到威胁。对开发者来说，如果你依赖 Claude 做生物计算、药物发现或相关研究，需要评估模型拒答和政策风险，并准备替代模型。

### Google 把 Gemini 推进网络安全：Gemini Titanium 发布
Google 与 DeepMind 发布 Gemini Titanium，定位为前沿网络安全模型，并声明其在网络防御任务上达到最先进水平。官方博客和 Google AI 页面都同步发布了消息。
对安全工程师和 SOC 团队，这意味着在漏洞分析、威胁检测、攻防推演等方向可能出现新的模型能力。目前官方未给出完整 API 细节，但如果你的产品涉及安全自动化，应该把 Gemini Titanium 纳入下一轮评测。

### Claude Conjectures：Anthropic 开放生物学候选发现目录并配套 1 亿美元资助
Anthropic 科学家让 Claude 搜索公开科学数据，从海量模式中产生数万个候选生物学发现，并开放最值得关注的想法的目录，同时提供最多 1 亿美元资助，供科学家验证。
对开发者来说，这是一个值得关注的数据/研究资源：如果你做生物信息学、科学 LLM 或自动化发现管线，这个目录可能提供评测与验证信号；但结合本周科学自由争议，也需要关注其在数据获取和使用上的边界。

## 🧪 模型与产品

- **Gemini Live 1 与 Gemini Live Duplex 1**：Google DeepMind 推出自然对话前沿模型，覆盖实时语音与双工场景，语音 agent 开发者可重点关注。[原文](https://deepmind.google/blog/introducing-gemini-live-duplex-1-and-gemini-live-1/)
- **Gemini Decision 2**：Google DeepMind 发布前沿决策模型，面向 agent 的决策与控制场景。[原文](https://deepmind.google/blog/gemini-decision-2-a-frontier-decision-model/)
- **Lyria 4**：Google DeepMind 把音乐生成升级成“共同创作”，生成式音乐从一次性输出转向可协作流程。[原文](https://deepmind.google/blog/lyria-4-evolving-music-generation-into-co-production/)
- **EmbeddingGemma for Biomedicine**：Google 推出生物医学方向的嵌入模型，支持文本、图像和单细胞数据的私有多模态搜索与分类。[原文](https://blog.google/innovation-and-ai/technology/health/embeddinggemma-biomed/)
- **Google Flow agent**：实验性创意 agent，进入 AI Ultra 预览，可在同一工作区内将 brief 转成完整多镜头视频。[原文](https://blog.google/innovation-and-ai/models-and-research/google-labs/google-flow-agent-preview/)
- **OpenAI Marketing Plugin**：可将客户研究转化为 brief、邮件、广告和视频，面向营销自动化场景。[原文](https://openai.com/index/market-beyond-your-means)

## 📄 值得一读的论文

- **360°-JEPA**：用潜在预测目标把冻结视觉编码器适配到 360° 全景，提升几何和语义性能且不增加推理成本。[原文](https://huggingface.co/papers/2612.22573)
- **HiDream Video**：从原生生成走向可编程、可交互世界，强调视频生成中的物理与因果智能。[原文](https://huggingface.co/papers/2612.22396)
- **AASIST4**：大规模语音深度伪造检测研究，发现既有检测器在面对新生成器、新语言和新信道时泛化差，并提出更鲁棒方案。[原文](https://huggingface.co/papers/2612.23279)
- **ARC-AGI-3D**：基于物理模拟的 3D 智能体基准，评测从抽象目标到具体 3D 任务的执行能力。[原文](https://huggingface.co/papers/2612.28817)
- **ESPA**：面向消费设备的高效私有个人助手，通过协同优化内存、计算和上下文，让万亿参数模型本地运行。[原文](https://huggingface.co/papers/2612.29160)

## 🛠️ 开发者工具与社区

- **tokenizers v1.0.0**：Hugging Face 发布重大版本，主打更快、更正确、跨平台一致，推荐升级依赖。[原文](https://huggingface.co/blog/tokenizers-v1-release)
- **Diffusers.js**：在浏览器本地生成图像、视频和音乐，适合构建前端生成应用。[原文](https://huggingface.co/blog/diffusersjs)
- **Qwen4 harness adapters**：一个 LoRA 适配器即可在多种推理级别高效进行 agentic coding，降低多模型适配成本。[原文](https://huggingface.co/blog/qwen4-harness-adapters)
- **Phonon small TTS**：开源三款 12–22MB 的文本转语音模型，适合边缘设备与嵌入式场景。[原文](https://huggingface.co/blog/phonon-small)
- **MIT + NO CLAUDE License**：社区新许可证，在 MIT 基础上增加对 Claude 输出的限制，反映开发者对 Anthropic 政策的情绪。[原文](https://github.com/the-shop/mitnc)
- **openpilot 1.0**：comma.ai 发布开源驾驶系统 1.0，Hacker News 讨论热烈，适合自动驾驶领域开发者关注。[原文](https://blog.comma.ai/openpilot1.0/)
- **Model Hardware Standard with Arm**：Anthropic 与 Arm、HHMI Janelia 合作推进 AI agent 可操作物理设备的标准，硬件/机器人开发者可跟踪。[原文](https://www.anthropic.com/news/model-hardware-standard-arm)

## 💡 编辑点评
本周最明显的趋势是交互层与安全治理同步升级：OpenAI 继续把视频、屏幕和 GUI 操作纳入实时 agent 接口，Google 则把 Gemini 能力切进网络安全和实时对话等垂直场景。与此同时，Anthropic 主动放缓最前沿模型的自改进，说明头部实验室正在把“可控性”置于能力扩张之前。对开发者来说，短期内需要重新评估对单一闭源模型的依赖；中长期则应关注可解释的拒绝机制、开源替代和基于标准硬件/协议的 agent 互操作。
