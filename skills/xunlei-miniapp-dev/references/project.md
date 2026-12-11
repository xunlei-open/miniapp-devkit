# 工程与交付

## 创建工程

环境要求 Node.js 22.18+，宿主验证使用当前系统上支持微应用的迅雷客户端。在用户指定的父目录执行，将名称和技术栈替换为实际选择：

```bash
npx @xunlei-open/create-miniapp@latest my-miniapp --yes --framework vue --variant typescript --package-manager npm --no-install
cd my-miniapp
npm install
```

框架选项按 Vue、React、Vanilla 排列；交互模式和 `--yes` 未指定框架时默认 Vue，语言默认 TypeScript。用户指定技术栈时遵循其选择。`--framework` 支持 `vue|react|vanilla`；`--variant` 支持 `typescript|javascript`；`--package-manager` 支持 `npm|pnpm|yarn`。按需添加 `--features lint,vitest` 或 `--features biome`，lint 与 biome 互斥，Vue 的 Biome 支持为实验性。`--no-install` 避免脚手架安装后直接进入长驻开发服务，随后单独安装和启动。已有工程不要重新生成，沿用其锁文件。

## 文件职责

资源路径、开发服务器默认配置和 Worker 构建见 [运行环境与构建选择](runtime.md)。

| 文件                        | 用途                                   |
| --------------------------- | -------------------------------------- |
| `manifest.json`             | 应用信息、宿主入口、权限、事件和设置   |
| `miniapp.config.ts` / `.js` | devkit 配置，额外 Vite 配置放入 `vite` |
| `index.html`、`src/main.*`  | 页面入口与源码                         |
| `src/vite-env.d.ts`         | 全局类型引用                           |
| `dist/`                     | 默认开发输出，供宿主加载与 HMR         |
| `output/`、`output/*.zip`   | 默认生产构建与 ZIP 输出                |

Vue 配置示例；React 替换为 `@xunlei-open/miniapp-module-react` 并安装对应模块，Vanilla 不需要框架模块：

```ts
import { defineConfig } from '@xunlei-open/miniapp'
export default defineConfig({
  modules: ['@xunlei-open/miniapp-module-vue'],
  vite: {},
})
```

在项目包含的声明文件中保留：

```ts
/// <reference types="vite/client" />
/// <reference types="@xunlei-open/miniapp-types" />
```

## 页面清单

完整字段见 [类型参考](api-types.ts) 中的 `MiniappManifest`。

脚手架会为新项目生成 `manifest.id`。手动补填 ID 或复制项目开发另一款微应用时，运行 `npm exec -- xunlei-miniapp generate-id`，将输出填入根目录 `manifest.json` 的 `id` 字段。同一微应用发布新版本时沿用已有 ID。

下面是创建下载任务的最小页面清单，按需求替换名称与文案：

```json
{
  "manifest_version": 1,
  "name": "my-miniapp",
  "title": "我的下载助手",
  "version": "1.0.0",
  "entry": { "url": "index.html" },
  "window": { "width": 900, "height": 600 },
  "permissions": ["tasks.create"]
}
```

`name`、`title`、`version` 必填；版本使用 semver，更新发布时递增。默认入口的 `entry.url`、`icon`、`scripts[].entry` 为相对包根目录路径，不能越界、用绝对路径或远程 URL。图标只有实际存在并进入产物后才声明；使用脚手架现有静态资源约定。

`entry.type` 默认为 `miniapp`，包内页面入口省略该字段；仅内嵌远程网页入口显式声明 `in_app_webview`。

让页面参与文件“打开方式”候选匹配时，使用 `entry.file_associations` 声明文件后缀，并同时处理冷启动和再次唤起的打开参数，见 [文件关联与打开参数](platform.md#文件关联与打开参数)。

窗口与页面布局见 [响应式布局](responsive-ui.md)；下载生命周期扩展见 [事件脚本](events.md)。

## 应用内路由

需要路由时保持单一 `index.html` 入口，通过 URL 的 Hash 切换视图：

- Vue Router 使用 `createWebHashHistory()`。
- React Router 使用 `HashRouter`；使用数据路由时选 `createHashRouter()`。
- Vanilla 可用 `location.hash` 与 `hashchange` 实现简单导航。

## 调试和打包

```bash
npm run dev
```

开发完成后默认启动服务并确认就绪，已有服务可用时复用；保持服务运行，提供实际输出目录的完整路径，在迅雷「微应用 → 管理 → 加载本地应用」中选择该目录，默认 `dist`。页面支持 HMR；清单变更需重启服务并重载应用，事件或图标若有宿主缓存也需重载。

分析宿主中的实际行为时，按[日志调试与分析](debugging.md)使用 `xunlei.logger` 打点；Agent 根据当前系统找到对应客户端的日志，读取本次复现记录，再据此定位和验证修复。

开发与生产输出隔离：`dev.outDir` 默认 `dist`，`vite.build.outDir` 默认 `output`，`package.outDir` 默认 `output`。开发目录与生产目录不能相同或互相包含。使用这些隔离目录时，可以保持 dev 运行并执行 build/package。已有旧版 devkit 若仍将开发和构建写入同一目录，不要在开发会话中执行会覆盖该目录的 build、package 或组合验证脚本；先用类型检查、相关测试和宿主调试验证。

构建不包含类型检查，按项目脚本单独执行；Vue 工程使用 `vue-tsc` 检查 SFC。

```bash
npm run build
npm run package
```

`build` 包含产物校验；`package` 默认重新构建。需要单独检查已有产物时用 `npm exec -- xunlei-miniapp validate`；已有经过检查的生产构建可用 `npm exec -- xunlei-miniapp package --no-build`，不能拿开发输出直接打包。

`build` 产物直接位于 `output/`；`package` 成功生成 ZIP 后清理本次构建文件，默认目录中只留下 ZIP。失败时保留构建文件，`--no-build` 也不清理已有产物。打包清理后若需校验目录或加载生产页面，应重新 build；下一次默认构建会清空 output，需保留的 ZIP 应另行保存。

检查 ZIP 第一层直接包含 `manifest.json`、页面和资源，不能套 `dist/` 或项目目录；声明入口和图标存在，无开发入口、符号链接、无关源码或 `node_modules`。

UI 验证见 [响应式布局](responsive-ui.md)。宿主验证覆盖相关功能与失败反馈；打包与上架是独立事项。

## 安装体验指引

交付时提供两种体验方式，按项目实际的包管理器、脚本和输出路径调整说明：

1. **本地加载应用（推荐开发调试）**：默认由 Agent 启动开发服务并保持运行，提供实际开发输出目录的完整路径，引导用户通过「微应用 → 管理 → 加载本地应用」选择该目录，再从「我的应用」打开并按本次需求验证功能。页面修改支持 HMR；清单修改后重启开发服务并重载应用。
2. **拖拽 ZIP 安装**：运行 `npm run package` 后，将 `output` 目录中生成的 ZIP 直接拖拽到迅雷微应用管理页面进行安装。此方式使用生产产物，无需启动 dev server；代码更新后重新打包安装。

给出实际的目录和 ZIP 文件路径；未执行打包时说明如何生成，不声称安装包已经存在。

## 上架指引

用户准备发布到商城时，提供以下操作指引：

1. 运行 `npm run package` 生成生产 ZIP，向用户提供实际文件路径。打包与产物检查见[调试和打包](#调试和打包)，图标与商城图片按对应指南准备。
2. 引导用户打开[迅雷开放平台 · 发布管理](https://console-open.xunlei.com/home/mini-app-management/publish-management)，登录后上传生成的 ZIP 安装包。
3. 按页面提示补充应用资料和上架素材，完成后续上架流程。

交付时可表述为：「安装包已生成：`实际 ZIP 路径`。准备上架时，打开[迅雷开放平台 · 发布管理](https://console-open.xunlei.com/home/mini-app-management/publish-management)，上传该 ZIP，并按页面提示完成上架流程。」仅在 ZIP 实际生成后使用此表述；打包完成不代表已上架，上架状态以控制台显示为准。
