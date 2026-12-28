---
name: xunlei-miniapp-dev
description: 使用 miniapp-devkit 创建、开发、调试和打包迅雷微应用，接入 xunlei API 或下载事件，生成应用图标与商城上架图片，指导用户上传 ZIP 上架。
---

# 迅雷微应用开发

迅雷微应用是由客户端 WebView 加载的轻量 Web 应用，包内包含 `manifest.json`、页面与静态资源，通过宿主注入的 `xunlei` 调用平台能力。

默认开发带 UI 的包内 `index.html` 页面；需要介入下载生命周期时添加对应事件，用户明确要求纯事件应用时可省略页面。新工程使用官方脚手架，已有工程沿用其技术栈与约定。

## 参考文档

- 创建工程、配置、调试、打包、安装与上架：[工程与交付](references/project.md)。
- 接入 Node.js/npm 库、配置 Node 垫片、资源加载、Worker/WASM 或判断主页面与辅助页面差异：[运行环境与构建选择](references/runtime.md)。
- 编写或调整 UI：[响应式布局](references/responsive-ui.md)，包含默认 900 × 600、无应用级 Header 和一屏布局约定。
- 下载任务与目录、任务组、已完成任务的重命名与移动、存储、网络、Blob、辅助 WebView：[平台 API](references/platform.md)。
- 登录迅雷、读取用户资料、判断会员资格、开通或续费超级会员，见 [迅雷账号与超级会员](references/platform.md#迅雷账号与超级会员)。
- 获取普通任务或任务组中文件的相对路径和完整路径：[文件相对于任务目录的路径](references/platform.md#文件相对于任务目录的路径)。
- 调试或分析运行问题，通过 `xunlei.logger` 打点并由 Agent 读取本机日志：[日志调试与分析](references/debugging.md)，按 Windows / macOS 定位当前客户端和日志文件。
- 实现 Blob 下载流时，注意 [重复读取与取消](references/platform.md#下载流的重复读取与取消)。
- 跟随宿主切换深浅主题：[主题适配](references/responsive-ui.md#主题适配)。
- 读取下载目录、选择或打开目录、用系统默认程序打开已完成文件、调用播放器：[宿主环境、UI 与播放器](references/platform.md#宿主环境ui-与播放器)。
- 自动解析链接或处理下载生命周期：[事件脚本](references/events.md)。
- 查询字段与签名：[完整类型参考](references/api-types.ts)。清单从 `MiniappManifest`、平台 API 从 `Xunlei`、事件从 `XunleiEvents` 及对应 Context 定位。
- 生成或调整应用图标：[微应用图标生成指南](references/icon.md)。
- 制作商城封面与宣传图：[商城上架图片生成指南](references/marketplace-images.md)。
- 为视频播放器、图片工具等声明文件关联，处理冷启动和再次唤起的打开参数：[文件关联与打开参数](references/platform.md#文件关联与打开参数)。

只读取任务涉及的参考。类型参考随 Skill 分发，无需先安装依赖；已有工程以其依赖版本为准。类型未说明的运行行为查客户端开发文档或在目标客户端验证。

## 平台约束

- `xunlei` 是全局对象，类型包无需运行时 import。
- 页面依赖与静态资源随包构建。容器限制远程资源加载、iframe、外部跳转和 `window.open`；`network` 权限仅用于允许的数据请求。开发模式的本机资源例外见运行环境说明，不套用为生产能力。
- 应用内导航使用单一页面的 Hash 路由，配置见 [应用内路由](references/project.md#应用内路由)。
- 下载使用 `xunlei.tasks.create`；内存数据经 `xunlei.runtime.blob.createObjectURL` 转为任务地址，不使用浏览器原生下载。

## 最佳实践

- **版本管理**：除非用户明确要求，否则不要主动修改 `manifest.json` 的 `version` 字段；功能开发、修复、构建或打包均不视为更新版本的授权。
- **构建配置**：优先使用 devkit 默认配置和 Vite 原生能力；业务需求或具体兼容问题需要时再增加自定义适配。
- **Node.js 库**：微应用可通过 Node 垫片接入兼容的 npm 库。遇到 Node 依赖时先检查工程已有的垫片和依赖实际使用的 API，按需使用 `vite-plugin-node-polyfills` 等构建适配并验证；不要仅因运行于 WebView 就判定 Node 库不可用。配置与能力边界见 [Node.js 库与垫片](references/runtime.md#nodejs-库与垫片)。
- **持久化设置**：优先考虑在应用内开发设置 UI，并通过 `xunlei.storage` 读写持久化数据。`manifest.settings` 声明式配置一般用于用户不想开发设置 UI，或需求简单且用户明确指定使用的场景；具体 API 行为见 [存储和设置](references/platform.md#存储和设置)。
- **数据获取**。普通数据接口优先使用浏览器 `fetch`。浏览器 Fetch 或 AJAX 请求遇到 WebView 网络限制时，可使用宿主提供的原生网络请求模块 `xunlei.request`。需要目标站点页面状态、登录或执行网页脚本时使用辅助 WebView，并在结束后关闭。[网络请求与 Fetch 适配](references/platform.md#网络请求与-fetch-适配) · [辅助 WebView](references/platform.md#辅助-webview)
- **图片展示**：远程图片通过允许的 `fetch` 请求转为 Blob，再用浏览器 `URL.createObjectURL` 生成 `<img src>`，不再使用时调用 `URL.revokeObjectURL` 释放，见 [网络与静态资源](references/platform.md#网络与静态资源)。

## 完成与交付

创建应用时完成核心功能、相关检查和可加载的产物：开发调试使用 `dist/`，生产构建使用 `output/`，ZIP 默认输出到 `output/`；已有工程以其 devkit 版本与配置为准，修改按影响范围验证。构建和打包不自动做类型检查，浏览器预览也不能替代宿主验证。

开发前检查 Node.js 环境并安装项目依赖。完成开发后，默认启动开发服务并确认就绪，保持运行供用户体验；已有服务可用时复用。向用户提供实际开发输出目录的完整路径（默认 `dist`），引导其在迅雷中通过「微应用 → 管理 → 加载本地应用 → 选择 dist 目录」加载，再从「我的应用」打开，给出与本次需求对应的功能验证步骤。说明页面支持热重载，修改后即时生效；清单变更按[调试和打包](references/project.md#调试和打包)处理。服务未成功启动时说明具体阻碍，不声称已可体验。

交付说明功能、实际产物路径、已执行检查及待做的宿主验证；提供 [本地加载与 ZIP 安装](references/project.md#安装体验指引) 两种体验方式。没有支持微应用的迅雷客户端时，明确说明未完成宿主联调。

首次交付新应用或用户准备上架时，主动说明可按本 Skill 的指南继续生成应用图标和商城图片，并根据现有素材给出建议：

- 缺少正式图标时，建议按[图标生成指南](references/icon.md)制作并接入应用。
- 准备上架且缺少商城图片时，建议按[商城图片生成指南](references/marketplace-images.md)制作 1 张 640 × 360 封面和 3–5 张 1280 × 768 宣传图；暂未准备上架时，简要介绍这项能力即可。

用户询问发布或准备上架、或已完成上架所需的打包与素材准备时，按[上架指引](references/project.md#上架指引)提供开放平台发布管理入口，引导用户打开页面并上传生产 ZIP，同时给出实际 ZIP 路径。
