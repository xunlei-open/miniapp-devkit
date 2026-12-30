# 平台 API

完整签名见 [类型参考](api-types.ts) 中的 `Xunlei`。以下说明权限与运行行为。

## 页面创建任务

```ts
async function createDownload(url: string) {
  if (typeof xunlei === 'undefined') {
    throw new Error('请在迅雷中使用下载功能')
  }
  const value = url.trim()
  if (!value) throw new Error('请输入下载地址')
  const task = await xunlei.tasks.create({ req: { url: value } })
  xunlei.logger.info('任务已创建', task.id)
  return task
}
```

下载请求头填写在 `req.extra.header`（单数），使用字符串值。按业务需要支持 HTTP(S)、磁力和本地种子，避免使用仅接受 HTTP 的校验逻辑排除其他下载协议。

### 下载目录与任务组路径

- `opts.path` 支持绝对路径和相对路径，未指定或为空时使用迅雷默认下载目录；相对路径以默认下载目录为基准。
- 任务组目录由 `opts.path` 和 `name` 组成。子任务的 `opts.path` 相对于组目录，未指定时直接保存到组目录，不允许使用盘符或 `..` 路径段。
- 路径分隔符由宿主统一处理。

### 文件相对于任务目录的路径

以下假设示例文件存在。`join` 表示工程中的路径拼接工具，按宿主系统处理分隔符并跳过空目录段。

```ts
const task = await xunlei.tasks.detail({ id })

if (task.type === 'group') {
  const subtask = task.children[0]
  const file = subtask.meta.res.files[0]
  const relativePath = join(subtask.meta.opts.path, file.path, file.name) // encoding\tests\test.json
  const fullPath = join(task.opts.path, relativePath) // D:\下载\模型\encoding\tests\test.json
} else {
  const file = task.meta.res.files[0]
  const relativePath = join(file.path, file.name) // ubuntu.iso
  const fullPath = join(task.meta.opts.path, relativePath) // D:\下载\ubuntu.iso
}
```

使用详情返回的路径，不额外拼任务名；参与拼接的相对目录都为空时，相对路径就是文件名。

## 权限与接口

| 能力                                              | 权限                | 关键行为                                                         |
| ------------------------------------------------- | ------------------- | ---------------------------------------------------------------- |
| `account.login()`                                 | `account.login`     | 主动发起迅雷登录                                                 |
| `account.getProfile()`                            | `account.read`      | 读取当前账号资料和超级会员状态                                   |
| `account.onChange(handler)`                       | `account.read`      | 订阅账号变化，返回取消订阅函数                                   |
| `account.openPayDialog(options?)`                 | `account.pay`       | 打开超级会员收银台，可按需引导登录                               |
| `tasks.create({ req, opts? })`                    | `tasks.create`      | 返回单任务                                                       |
| `tasks.createGroup({ name, tasks, opts? })`       | `tasks.create`      | 共享下载目录；name 是单个目录名；tasks 中每项为 `{ req, opts? }` |
| `tasks.list({ offset?, limit?, status?, sort? })` | `tasks.list`        | 返回 `{ ids, total }`，不是任务数组                              |
| `tasks.detail({ id })`                            | `tasks.detail`      | 返回 `Task \| TaskGroup`                                         |
| `tasks.update({ id, req: { labels } })`           | `tasks.update`      | 当前只支持更新标签                                               |
| `tasks.rename({ id, name })`                      | `tasks.update`      | 更名已完成任务及磁盘文件或根目录，返回最新详情                   |
| `tasks.move({ id, path })`                        | `tasks.update`      | 移动已完成的独立任务或整个任务组，返回最新详情                   |
| `tasks.delete({ id, deleteFiles? })`              | `tasks.delete`      | deleteFiles 默认 false                                           |
| `tasks.file.access({ taskId, fileIndex })`        | `tasks.file.access` | 返回只读临时 URL                                                 |
| `runtime.blob.*`                                  | `blob`              | 用于下载时还需 tasks.create                                      |
| `runtime.webview.*`                               | `webview`           | 未声明时 isAvailable 返回 false                                  |
| `host.env.*`                                      | 无                  | 页面和事件脚本均可用                                             |
| `host.ui.*`                                       | 无                  | 仅页面可用，事件脚本不注入                                       |
| `host.player.play(...)`                           | 无                  | 仅页面可用，使用迅雷内嵌播放器                                   |
| 直接网络请求                                      | `network`           | 同时需要 network.urls 匹配                                       |
| storage / settings / info / logger / 事件注册     | 无                  | 仍受所在运行环境限制                                             |

权限逐项声明，不支持 `tasks` 或 `tasks.*` 通配。异步宿主 API 使用 await；`info`、`settings` 读取与 `logger.*` 同步。平台错误按 `{ code, message, details }` 处理，权限错误先查声明和是否重新加载清单。

页面与事件运行时均暴露完整的 `xunlei.tasks`；缺少对应权限时调用返回 `PERMISSION_DENIED`，不会移除 API。

### 任务操作

- `tasks.update` 仅支持更新 `req.labels`。
- `tasks.rename` 仅用于已完成任务，同时修改对应磁盘文件或根目录。`id` 可为普通任务、任务组或组内子任务；`name` 是单个文件名或目录名，不接受路径，保留合法空格。BT 多文件任务仅修改根目录名，不支持传 `fileIndex` 更名子文件。与任务标签修改共用 `tasks.update` 权限。
- `tasks.move` 仅用于已完成的独立任务或整个任务组，不接受组内子任务或 BT 子文件索引。`path` 是非空绝对路径的目标父目录，任务名称保持不变；不要套用创建任务时的相对路径规则。与任务标签修改共用 `tasks.update` 权限。页面可通过 `host.ui.pickDirectory()` 获取目标目录，取消时不发起移动。
- 按 `detail.type` 区分任务：单任务读取 `meta`、`protocol`，任务组读取 `children`。
- `tasks.rename` 和 `tasks.move` 均返回 `TaskDetailResult`（`Task | TaskGroup`），同样按 `type` 收窄，并使用返回的最新详情更新页面中的名称、路径和子任务。
- 页面维护分页参数 `offset` / `limit`。
- `deleteFiles` 仅用于明确要求同时删除文件的功能，不默认打开。文件访问 URL 即取即用，不持久化。

任务详情的 `Task.meta.res.files` 使用 `FileInfo`，包含名称、路径、大小、`download: boolean`（是否勾选下载）和 `status: TaskFileStatus`。文件状态包括 `running`（下载中）、`wait`（等待下载）、`error`（下载出错）和 `done`（下载完成）。任务组中各子任务的文件也使用 `FileInfo`。`onResolve` 的解析结果使用 `OnResolveFileInfo`：`req` 必填，`name`、`path` 和 `size` 可选。

## 网络与静态资源

开发资源加载和主页面与辅助 WebView 的跨域差异见 [运行环境与构建选择](runtime.md)。

直接请求远程接口时合并所需权限和规则，不覆盖已有配置：

```json
{
  "permissions": ["tasks.create", "network"],
  "network": { "urls": ["https://api.example.com/*"] }
}
```

只声明实际请求范围。`network.urls` 支持 `<scheme>://<host>/<path>` 及省略路径的写法，如 `https://*`；`*://` 覆盖任意协议，包括 WS/WSS。`<all_urls>` 和 `<scheme>:*` 仅用于事件匹配，不会授予网络访问权限。仅声明 network 权限或 URL 规则、规则为空或无效、请求未命中时，直接网络请求均被拒绝。任务下载地址、辅助 WebView 不受该白名单约束，不要仅因下载域名就增加 network。

静态 JS、CSS、字体、图片、媒体随包构建，不能用远程 CDN 或 iframe 绕过限制。动态图片可在允许的数据请求后转成浏览器 Blob URL 展示并及时释放，但这不会启用浏览器原生下载。

### 网络请求与 Fetch 适配

浏览器的 Fetch 和 AJAX（`XMLHttpRequest`）受 WebView 的网络规则约束，例如部分请求头无法自定义。需要通过宿主发起 HTTP(S) 请求时，可在微应用主页面或事件脚本中使用原生网络请求模块 `xunlei.request`。首跳和每次重定向都受 manifest 的 `network` 权限和 `network.urls` 约束。读取包内资源使用浏览器 `fetch`。

`xunlei.request` 兼容标准 Fetch 调用，第三方库提供自定义 Fetch 选项时可以直接传入。使用 Axios 时，选择 Fetch adapter，并在 `env.fetch` 中传入该函数。可选的第三个参数用于原生请求配置。例如，调用 `xunlei.request(url, undefined, { disableCompression: true })` 可关闭主动请求服务器压缩响应。

第三个参数的 `proxy` 默认使用系统代理，也可选 `"direct"` 或指定 HTTP、HTTPS、SOCKS5 代理 URL。`network.urls` 只匹配请求目标和重定向目标。

```ts
import axios from 'axios'

const client = axios.create({
  adapter: 'fetch',
  env: { fetch: xunlei.request },
})
const { data } = await client.get('https://api.example.com/items')
```

## 存储和设置

`await storage.get(key)` 得到字符串，缺失时为 `''`；对象自行 JSON 序列化。`settings` 是按 `manifest.settings[].name` 注入的只读快照，未配置时可能为 `undefined`；设置 UI 由宿主生成，赋值不能更新持久化设置。

## 迅雷账号与超级会员

迅雷客户端 25.1.80 起在微应用包内主页面提供 `xunlei.account`。事件脚本和辅助 WebView 无法使用。兼容旧客户端或浏览器预览时，先检查 `typeof xunlei !== 'undefined' && xunlei.account`，不可用时隐藏入口或提示使用支持该能力的迅雷客户端。

### 按功能声明权限

将需要的权限合并到 `manifest.json` 的 `permissions` 中。仅展示会员状态用 `account.read`，仅打开收银台用 `account.pay`。例如，导出 PDF 前需要判断会员资格，并允许用户开通或续费，可声明以下两项。

```json
{
  "permissions": ["account.read", "account.pay"]
}
```

- 单独提供「登录迅雷」按钮时再加 `account.login`。点击时调用 `await xunlei.account.login()`，已登录或登录成功返回 `signed_in`，取消或超时返回 `not_completed`。
- 点击「开通」或「续费」时直接调用 `await xunlei.account.openPayDialog({ position: 'export_pdf' })`。未登录时宿主可引导登录，无需额外声明 `account.login` 或 `account.read`。`position` 是开发者指定的付费位置标识，省略参数或传空白值时使用 `default`。应用身份和支付来源由宿主填写。
- `requested` 只表示已调起收银台。取消前置登录或调起失败返回 `open_failed`。收银台没有向微应用提供订单结果回调，不能据此发放权益。

### 读取与刷新会员资料

`await xunlei.account.getProfile()` 无需入参。未登录时返回 `null`。已登录时返回 [MiniappProfile](api-types.ts)，其中 `nickname` 为昵称，`avatar` 为头像。有效超级会员的 `isVip` 为 `true`，`vipInfo` 包含会员详情。其余账号的 `isVip` 为 `false`，`vipInfo` 为 `null`。

- 使用 `profile?.isVip === true` 判断权益。`vipInfo.level` 为超级会员等级，缺失时为 `0`。`vipInfo.expiresAt` 是 `YYYY-MM-DD` 格式的到期日期，缺失时为 `null`。
- `avatar` 和 `vipInfo.icon` 是可直接赋给 `<img src>` 的 Base64 Data URL，图片不可用时为 `null`。等级为 `0` 时图标也为 `null`。

页面只需一次快照时直接读取。需要跟随登录、切号、退出或续费更新时，先订阅再读取初始资料。`session` 表示登录状态或账号变化，`profile` 表示资料变化。两者都要重新读取资料，`profile` 也可能由其他资料更新触发，不能当作支付成功通知。

```ts
async function bindMembership(label: HTMLElement) {
  const account = xunlei.account
  let revision = 0

  async function refresh() {
    const request = ++revision
    try {
      const profile = await account.getProfile()
      if (request !== revision) return // 切号后忽略旧账号的查询结果
      const expiresAt = profile?.vipInfo?.expiresAt
      if (!profile) label.textContent = '未登录'
      else if (!profile.isVip) label.textContent = '非超级会员'
      else label.textContent = expiresAt ? '超级会员，到期日 ' + expiresAt : '超级会员'
    } catch {
      if (request === revision) label.textContent = '暂时无法读取账号资料'
    }
  }

  const unsubscribe = await account.onChange((change) => {
    if (change === 'session') label.textContent = ''
    void refresh()
  })
  void refresh()
  return () => {
    revision++
    unsubscribe()
  }
}
```

挂载时调用 `const stop = await bindMembership(label)`，卸载时调用 `stop()`。开通后检查最新的 `isVip`，续费后检查 `vipInfo.expiresAt`。仅有 `account.pay` 权限时无法读取资料或订阅变化。

账号接口调用失败时检查异常的 `code`。`permission_denied` 时检查清单权限、是否已[重载应用](project.md#调试和打包)以及调用页面。`login()` 和 `openPayDialog()` 还要求窗口处于焦点状态。`unavailable` 表示宿主服务不可用或调用失败，应提示稍后重试，避免将读取失败当作未登录或非会员。

## 宿主环境、UI 与播放器

`host.env.version()` 获取当前迅雷版本，`host.env.defaultDownloadDir()` 查询宿主默认下载目录，页面和事件脚本均可用；`host.ui` 操作宿主界面，`host.player` 调用宿主内嵌播放器，均仅页面可用，事件脚本不注入。这些接口均无权限要求。用户修改下载目录后，后续查询返回新值，不要缓存当常量。深浅主题通过媒体查询自动跟随宿主，见 [主题适配](responsive-ui.md#主题适配)。

```ts
const xunleiVersion = await xunlei.host.env.version()

// 选目录、建任务、跳转高亮。
const dir = await xunlei.host.env.defaultDownloadDir()
const picked = await xunlei.host.ui.pickDirectory({ defaultPath: dir })
const task = await xunlei.tasks.create({
  req: { url },
  opts: { path: picked?.path ?? dir },
})
await xunlei.host.ui.openTaskList({ taskId: task.id })
```

`pickDirectory` 用户取消时返回 `null`，不抛错，不要用 try/catch 区分取消；错误处理只留给真错误。`openTaskList` 的 `taskId` 不存在或列表中不可见时仅跳转、不高亮，不报错。

`host.ui.openDirectory({ path, selectFileName? })` 在系统文件管理器中打开已存在的目录，返回 `Promise<void>`，仅页面可用。`path` 须为非空绝对文件系统路径，不能包含 NUL 字符，也不接受 URL。省略 `selectFileName` 时仅打开目录，系统打开失败时 reject；提供时，按名称选中 `path` 目录下的普通文件。文件名保留原始名称及扩展名，须为非空字符串，不能是 `.` 或 `..`，不能包含 `/`、`\`、`:` 或 NUL 字符，不接受完整路径或子目录路径。选中文件不存在时仅打开目录，不选中任何文件；目录不存在、目录或文件不可访问或类型不符时 reject。

选中文件时，Promise 完成仅表示已完成校验并调用系统定位，不保证文件管理器已打开并选中。文件选中能力要求运行时与宿主同步更新，仅升级类型包不能使旧宿主支持新参数。打开任务目录应使用任务详情提供的实际保存路径，不能用当前默认下载目录替代。

```ts
const selected = await xunlei.host.ui.pickDirectory()
if (selected) {
  await xunlei.host.ui.openDirectory({ path: selected.path })
}

// 打开目录并选中指定文件。
await xunlei.host.ui.openDirectory({
  path: 'D:\\Downloads',
  selectFileName: 'example.zip',
})
```

`host.ui.openTaskFile({ taskId, fileIndex })` 用系统默认程序打开指定的已完成下载文件，仅页面可用，无需声明权限。`taskId` 为文件所属任务 ID；任务组中的文件使用对应子任务 ID。`fileIndex` 必填，是该任务 `meta.res.files` 数组中从 0 开始的下标；展示时若过滤或排序文件，仍传原数组下标。

即使任务仍在下载中，只要目标文件的 `status === 'done'`，即可调用 `openTaskFile` 打开该文件，无需等待整个任务下载完成。

```ts
await xunlei.host.ui.openTaskFile({ taskId: task.id, fileIndex: 0 })
```

返回的 `Promise<void>` 在系统接受打开请求后完成，不代表文件已被查看；文件未完成、不存在、无法访问或宿主不支持该能力时 reject。需要在应用内读取文件内容时使用 `tasks.file.access` 并声明其权限；使用迅雷内嵌播放器播放音视频时使用下述 `host.player.play`。

`host.ui.openExternal({ url })` 用系统默认应用打开网页、邮件或自定义协议链接，仅微应用主页面在用户激活有效期内可用，无需声明权限。在点击处理函数中直接调用，例如 `await xunlei.host.ui.openExternal({ url: 'https://example.com/' })`。请传入完整 URL。文件路径、受限协议、用户激活失效或系统打开失败会使 Promise 拒绝。成功仅表示系统接受了请求。

`host.player.play(...)` 使用迅雷内嵌播放器，支持播放下载任务中的音视频和音视频资源链接，通过 `source` 指定播放来源。返回的 `Promise<void>` 在播放请求被接受时完成，此时媒体可能仍在加载。目标不存在或不支持播放时，Promise 拒绝，不会打开文件、目录或系统关联程序。

- `source: 'task'`：`taskId` 必填。`fileIndex` 可选，表示文件在 `task.meta.res.files` 数组中的下标，从 0 开始；指定时播放该文件，省略时由宿主自动选择播放文件。任务组内指定文件时，使用对应子任务的 ID。
- `source: 'url'`：`url` 必填，为宿主支持的音视频资源链接；`name` 可选，用作媒体展示名称。`addToLinkHistory` 默认为 false，设为 true 时将链接添加到“我的链接”历史记录。

播放记录和续播位置由播放器自动维护。

```ts
await xunlei.host.player.play({ source: 'task', taskId: task.id })
await xunlei.host.player.play({ source: 'task', taskId: task.id, fileIndex: 0 })
await xunlei.host.player.play({
  source: 'url',
  url: 'https://example.com/video.mp4',
  name: '示例视频',
  addToLinkHistory: true,
})
```

## 导出 Blob

```ts
const data = new Blob(['示例内容'], { type: 'text/plain;charset=utf-8' })
const url = await xunlei.runtime.blob.createObjectURL(data)
await xunlei.tasks.create({ req: { url }, opts: { name: 'export.txt' } })
```

不要在 tasks.create 返回后立即 revoke，下载器可能尚未读取。URL 不持久化，运行环境销毁、停用或空闲可能回收。大文件按需用 opener；每次调用返回新的流，开启 Range 时提供总大小并正确处理区间。

### 下载流的重复读取与取消

下载器可能探测后断开、重试或多次读取同一 URL，不能假定一个下载任务只打开一次流。

- 每次 opener 调用返回新的流；取消一次读取，只停止该次数据生产并释放所属资源，不影响其他读取，也不立即撤销整个 URL。
- 在任务结束或明确停止时统一清理剩余读取并撤销 URL；异步准备期间发生取消，也要回收随后返回的资源。
- 从头重开不等于断点续传。不支持范围读取时使用 `range: false` 并拒绝非零偏移；不知道准确大小时省略 `size`。
- 验证取消后重开、并发读取互不影响，以及任务结束后的资源释放。

## 辅助 WebView

动态页面提取或用户登录时使用；普通数据接口优先 fetch。页面中需要用户交互时 headless 为 false；非本地开发环境中，事件脚本打开的 WebView 会被强制隐藏，不依赖它完成交互式登录。辅助 WebView 用于页面数据提取或登录等辅助流程，微应用本身仍使用包内 UI 页面入口。

```ts
async function readPageTitle(url: string) {
  if (!(await xunlei.runtime.webview.isAvailable())) {
    throw new Error('辅助 WebView 不可用，请检查权限和客户端支持')
  }
  const page = await xunlei.runtime.webview.open({ headless: true })
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeoutMs: 10_000 })
    if (!(await page.waitForSelector('title', { timeoutMs: 5_000 }))) {
      throw new Error('等待页面超时')
    }
    return await page.execute<string>(() => document.title)
  } finally {
    await page.close()
  }
}
```

目标页面的 Cookie 与微应用页面隔离。`waitForSelector()` 超时返回 `false`，`waitForFunction()` 超时返回 `null`，调用方应检查结果，用完后关闭页面。

### 在辅助 WebView 中执行异步函数

脚手架默认以 `es2015` 为构建目标，而 `async/await` 是 ES2017 语法。生产构建会把直接写在源码里的异步函数降级，产物可能引用 `__async` 等编译辅助函数。`page.execute()` 和 `page.waitForFunction()` 只把函数源码和显式参数送到目标页面。编译辅助函数留在原 bundle 中，目标页面访问这些引用时会抛出 `ReferenceError`。

**使用脚手架默认配置时，凡是交给这两个 API 执行的函数包含 `async/await`，都必须把自包含的函数表达式写成字符串。** 目标 WebView 直接解析字符串中的 JavaScript。动态数据通过参数传入。

```ts
const data = await page.execute(
  `(async (url) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error('HTTP ' + response.status)
    return response.json()
  })`,
  apiUrl,
)
```

函数可引用函数内声明、显式参数和目标页面已有的全局对象。需要 npm 依赖或 Node 垫片时，先用 Vite 的 IIFE 库模式将它们打进自包含脚本，再将脚本作为可执行表达式传入。`?raw` 只读取文件文本，依赖需要先打包。用生产构建产物在目标客户端验证页面脚本。

## 文件关联与打开参数

例如，制作一个视频播放器，希望用户能在迅雷任务文件的“打开方式”中选择它来打开 `.mp4` 视频，可以在 `manifest.json` 中声明关联后缀：

```json
{
  "entry": {
    "url": "index.html",
    "file_associations": [".mp4"]
  }
}
```

后缀必须带前导点，支持复合后缀，不接受空白、路径分隔符或 `*`、`?` 通配符。运行时转为小写并去重。未声明或空列表表示不参与文件“打开方式”候选匹配，仍可普通打开。非空列表仅支持 `miniapp` 页面入口，`in_app_webview` 不支持。

用户首次用该播放器打开视频时，页面通过 `getArgs()` 获取文件参数并加载视频。播放器已经打开时，再选择另一个 `.mp4` 文件，通过 `onNewArgs` 接收新参数并切换视频。同样，图片查看器可以关联 `.jpg`、`.png`，压缩包工具可以关联 `.zip`、`.tar.gz`。只声明应用实际支持处理的格式。

迅雷客户端 25.1.70 起支持下载任务文件参数，25.1.90 起支持个人云盘文件参数和 `xunlei.drive`。微应用需要同时处理冷启动和已有页面再次唤起两种情况。

- **冷启动**时，页面调用 `await xunlei.runtime.getArgs()` 获取初始参数。普通打开返回 `{}`，任务文件返回 `{ from: 'task', taskId, fileIndex }`，个人云盘文件返回 `{ from: 'drive', fileId }`。
- **再次唤起**：宿主向已有页面交付新的打开参数，通过 `await xunlei.runtime.onNewArgs(handler)` 订阅。此接口不回放初始参数，后续参数也不会覆盖 `getArgs()` 的结果。普通无参唤起或仅切回页面不会触发通知，不能用作通用的页面显示或恢复事件。

```ts
import type { MiniappArgs } from '@xunlei-open/miniapp-types'

async function handleArgs(args: MiniappArgs) {
  if (args.from === 'task') {
    // 用 args.taskId 和 args.fileIndex 定位任务文件，交给应用的文件处理逻辑。
  } else if (args.from === 'drive') {
    // 用 args.fileId 定位云盘文件。需要预览时再申请临时访问地址。
  }
}

// 冷启动：处理当前页面的初始参数。
await handleArgs(await xunlei.runtime.getArgs())
// 再次唤起：处理已有页面后续收到的打开参数。
const unsubscribe = await xunlei.runtime.onNewArgs(handleArgs)
// 页面业务不再接收参数时调用 unsubscribe()。
```

每次都按 `from` 判断文件来源。接收标识无需权限，读取内容时根据来源获取临时 URL。

- 下载任务需声明 `tasks.file.access` 并调用 `xunlei.tasks.file.access({ taskId, fileIndex })`。任务组内使用子任务 ID，`fileIndex` 是该任务 `meta.res.files` 数组中从 0 开始的下标。
- 个人云盘需声明 `drive.files.read`，`fileId` 保留为字符串。默认调用 `xunlei.drive.files.detail({ fileId })` 只查元数据。需要读取原文件时传入 `includeAccessUrl: true` 并检查可选字段 `accessUrl`，链接过期后用相同参数重新查询。

宿主不等待 `onNewArgs` 回调中的异步业务完成，应用按需管理处理中状态和错误反馈。
