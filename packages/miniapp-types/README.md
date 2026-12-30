# @xunlei-open/miniapp-types

迅雷微应用清单、任务 API、生命周期事件和运行时能力的 TypeScript 类型。

```bash
pnpm add -D @xunlei-open/miniapp-types
```

在 `tsconfig.json` 的 `compilerOptions.types` 中加入：

```json
{
  "compilerOptions": {
    "types": ["@xunlei-open/miniapp-types"]
  }
}
```

可获得全局 `xunlei`、`MessageError` 的类型提示，也可按需导入：

```ts
import type { MiniappManifest, OnResolveContext } from '@xunlei-open/miniapp-types'
```

本包只提供类型，运行时能力由迅雷宿主注入。API 用法见[官方文档](https://open.xunlei.com/doc/miniapp/platform-api)。

在微应用页面中，用系统默认程序打开已完成的下载文件：

```ts
await xunlei.host.ui.openTaskFile({ taskId: '123', fileIndex: 0 })
```

`fileIndex` 是该任务 `meta.res.files` 数组中的下标，从 0 开始；任务组中的文件使用对应子任务 ID。该接口无需声明权限。返回的 `Promise<void>` 在系统接受打开请求后完成，不代表文件已被查看；文件未完成、不存在、无法访问或宿主不支持该能力时 reject。

## 使用迅雷云盘

`xunlei.drive` 使用当前登录账号。按功能在清单的 `permissions` 中申请相应权限。调用时未登录会收到 `LOGIN_REQUIRED`，主页面可在用户选择登录时调用 `xunlei.account.login()`，该方法另需 `account.login`。

| 业务                         | 接口         | 权限前缀           |
| ---------------------------- | ------------ | ------------------ |
| 个人云盘文件                 | `files`      | `drive.files`      |
| 本人创建的分享               | `shares`     | `drive.shares`     |
| 指定分享中的文件、转存和订阅 | `shareLinks` | `drive.shareLinks` |
| 转存记录和已转存文件         | `savedAs`    | `drive.savedAs`    |
| 本机上传任务                 | `uploads`    | `drive.uploads`    |
| 通过下载链接添加到云盘的任务 | `cloudAdd`   | `drive.cloudAdd`   |

例如，浏览文件和查看上传进度只需声明下面两项权限。

```json
{
  "permissions": ["drive.files.read", "drive.uploads.read"]
}
```

调用前先检查当前宿主是否提供相应方法。列表和搜索每次只读取一页。`limit` 可传正整数，省略时沿用客户端对应视图的默认值。

云端文件和目录按 ID 定位。`files.list()` 查根目录，展开子目录或查询详情传 `fileId`。批量操作和创建分享传 `fileIds`，逐项改名传 `items: [{ fileId, name }]`。结果中的 `fullPath` 用于展示，不能用作云端定位参数。

移动、复制必须传 `targetDirId`。新建目录、转存、上传和云添加也可用它指定云端目标。空字符串 `""` 指定个人云盘根目录。上传时省略 `targetDirId` 也会上传到个人云盘根目录，其他操作沿用各自的默认目录。

| 列表或视图 | 默认条数 | 可传的最大值 |
| --- | ---: | ---: |
| 文件目录、视频、图片 | 200 | 200 |
| 文档、转存文件事件、云添加 | 100 | 100 |
| 搜索 | 10 | 100 |
| 我的分享 | 999 | 999 |
| 分享链接内的目录 | 40 | 100 |
| 转存记录、更新记录 | 50 | 100 |
| 上传中、已完成 | 200 | 200 |

`limit` 表示单页请求条数。部分云盘接口设有最小分页条数，传入较小的值时，实际返回的 `count` 可能超过 `limit`。例如，请求 10 条、返回 19 条时，应保留全部 19 条，直接截断再翻页会跳过其中 9 条。即使 `count` 为 0 也可能还有下一页。将非空的 `nextCursor` 原样传入下一次查询的 `cursor`，空字符串表示已到末页。翻页沿用原查询条件，展开子目录时使用子目录的 ID 并重置游标。

```ts
const files = xunlei.drive?.files
if (!files?.list) throw new Error('当前迅雷版本不支持云盘文件列表')

const first = await files.list()
if (first.nextCursor) {
  const next = await files.list({ cursor: first.nextCursor })
  console.log(next.items)
}

const folder = first.items.find((item) => item.kind === 'folder')
if (folder) {
  const children = await files.list({ fileId: folder.fileId })
  console.log(children.items)
}
```

### 搜索和定位文件

`files.search({ keyword })` 使用迅雷搜索框的云端关键词检索，可返回文件夹和各级目录中的文件。它不接受目录 ID，也不按路径逐层查找。结果只保留普通云盘和流畅播中未删除的内容，`total` 是服务端提供的过滤前总数。默认每页请求 10 条，即使本页为空，也要看 `nextCursor` 判断是否还有下一页。

在微应用主页面调用 `await xunlei.drive.files.locate({ fileId })`，即使窗口未聚焦，迅雷也会打开所在目录并高亮该文件或文件夹。搜索、定位都需要 `drive.files.read`，不支持超级保险箱。若只需要路径和父目录 ID，读取 `files.detail({ fileId })` 的 `fullPath` 和 `parentId`。要查看文件夹的直接子项，调用 `files.list({ fileId })`。

### 获取原文件访问链接

主页面和事件脚本声明 `drive.files.read` 后，均可查询文件详情。默认只查元数据，省略 `includeAccessUrl` 或传入 `false` 时不请求也不返回原文件临时地址。需要预览时传入 `true`。

```ts
const files = xunlei.drive?.files
if (!files?.detail) throw new Error('当前迅雷版本不支持查询云盘文件详情')
const { accessUrl, mimeType } = await files.detail({ fileId: 'F1', includeAccessUrl: true })
if (!accessUrl) throw new Error('当前文件没有可用的原文件链接')
```

图片、视频和文档均使用原文件临时 URL，服务端未提供 MIME 类型时省略 `mimeType`。文件夹、流畅播空间或原文件不可读时，详情不含 `accessUrl`。查询详情不会创建下载任务，也不提供视频转码或 Office 在线预览。

链接可能包含访问凭据并允许读取完整文件，请按需获取，失效后重新请求，避免写入日志或长期保存。微应用使用链接时仍受 `network` 权限和 `network.urls` 限制。

### 查看本人分享

`drive.shares.read` 允许通过 `shares.list()` 查看当前账号创建的所有分享，包括链接和提取码。`drive.shares.create` 允许创建分享并获取本次分享的链接和提取码。两者均返回不含查询参数的 `shareUrl`，有提取码时单独返回字符串 `passcode`。请勿将提取码写入日志。

查看分享属性及分享内文件还需 `drive.shareLinks.read`。以下两个查询可传入提取码，结果不会回传提取码。

```ts
const { shares, shareLinks } = xunlei.drive
const [item] = (await shares.list()).items
if (item) {
  const { shareId, passcode } = item
  const detail = await shareLinks.detail({ shareId, passcode })
  const files = await shareLinks.list({ shareId, passcode })
}
```

要撤销本人分享，向 `shares.cancel` 传入 `shareIds` 或 `shareUrls`。浏览分享内的子目录和查询单项详情时使用 `shareLinks.list` 返回的 `fileId`。转存时使用 `selectedFileIds` 选择分享内的文件，或传入 `all: true` 转存整份分享。

查询转存记录详情传入原分享 ID，例如 `savedAs.detail({ shareId: record.shareId })`。清理记录传入转存记录 ID，例如 `savedAs.remove({ savedAsIds: [record.savedAsId] })`。`records`（默认）和 `updated` 视图都返回这两个 ID。

持有 `drive.savedAs.read` 权限时，`records`、`updated` 和 `savedAs.detail` 还会返回原分享地址 `shareUrl` 和可用的提取码 `passcode`。要浏览原分享，需声明 `drive.shareLinks.read` 并调用 `shareLinks.list({ shareUrl: record.shareUrl, passcode: record.passcode })`。

`savedAs.list({ view: 'files' })` 返回已转存文件事件，不返回 `savedAsId` 或 `passcode`。有文件信息时，可用 `event.file.fileId` 定位个人云盘中的文件。

### 上传和云添加任务

上传列表按 `uploading`（默认，上传中）和 `uploaded`（已完成）分别查询。传入目录任务的 `uploadId` 时，沿用当前页签并重置游标。返回的本机子任务可能平铺展示文件。要查看云端目录层级和空文件夹，请使用 `xunlei.drive.files.list()` 逐层查询。`detail` 立即读取单个任务，`watch` 只返回一次完成或失败的结果。超时会结束等待，任务仍可继续。云添加任务使用 `cloudAddId`，本机下载任务仍通过 `xunlei.tasks.list()` 查询。

云添加列表 `cloudAdd.list` 的 `status` 只能选 `all`（默认，全部记录）或 `adding`（添加中）。每条任务的 `state` 是 `wait`（等待）、`running`（运行）、`done`（完成）或 `error`（失败）。「添加中」页签也包含失败任务。

`cloudAdd.detail` 和 `cloudAdd.watch` 只返回父任务详情，失败时可从 `errorMessage` 获取可用的任务错误信息。

```ts
const uploads = xunlei.drive?.uploads
if (!uploads?.list || !uploads.watch) throw new Error('当前迅雷版本不支持查看上传进度')

const page = await uploads.list({ status: 'uploading' })
const task = page.items.find((item) => item.state === 'running')
if (task) {
  const result = await uploads.watch({ uploadId: task.uploadId, timeout: 60 })
  if (result.state === 'error') console.warn(result.errorMessage)
}
```

微应用可以通过 `files.list` 和 `files.detail` 识别超级保险箱入口，云盘的 `folder_type` 映射为 `folderType`，入口值为 `SAFE`。入口只返回基本信息，不提供内容链接。不能展开保险箱、查看内部文件或对其执行编辑、分享和传输操作。请勿按名称判断入口。流畅播仍可通过 `FAVORITE` 和 `SPACE_FAVORITE` 识别。

云盘接口不接受保险箱密码，也不会唤起迅雷验密窗口。已识别的保险箱上传记录不会出现在上传列表中，按 ID 访问或控制这些任务会被拒绝。

清除上传或云添加记录默认保留文件，同时处置文件还需相应的 `drive.files.trash` 或 `drive.files.deletePermanently` 权限。批量操作遇到 `PARTIAL_FAILURE` 时，应先核对 `error.details?.succeededIds` 和失败项，避免整批重复提交。

### 上传本地文件和文件夹

创建上传任务需要 `drive.uploads.create`，仅包内主页面可调用，无需窗口聚焦。调用 `uploads.create()` 选择文件，或传入 `{ kind: 'directory' }` 选择文件夹，选定即上传。选择器跟随发起调用的微应用窗口，取消选择会返回 `CANCELLED`，不创建任务。

传入 `sources` 时不能再传 `kind`。沙盒相对路径和已授权的外部文件或文件夹引用须分批上传，均无需再次确认。两者混用时返回 `INVALID_ARGUMENT`，不创建任务。

使用 `xunlei.files` 读写私有沙盒无需额外申请文件权限。沙盒内的文件和文件夹都可以用相对路径上传，路径分隔符使用 `/`。

```ts
const { files, drive } = xunlei
await files.mkdir('报告', { recursive: true })
await files.writeFile('报告/本周.txt', '本周进度')
await files.writeFile('摘要.txt', '摘要')
const { uploadIds } = await drive.uploads.create({ sources: ['摘要.txt', '报告'], targetDirId: '' })
```

使用外部文件或文件夹引用还需 `files.read` 或 `files.read-write`。在用户点击时调用 `pick`，取消选择会返回空数组。可用 `listBookmarks()` 读取已保存的根授权，或用 `forget(ref)` 撤销授权。请直接传入授权引用，不能把本机绝对路径作为上传来源。宿主会在提交前重新核验权限。上传数量限制与迅雷客户端一致，已提交的任务由迅雷客户端管理。

```ts
const sources = await xunlei.files.pick({ type: 'file', multiple: true })
if (sources.length) {
  await xunlei.drive.uploads.create({ sources })
}
```

### 从云盘下载到本机

下载需要 `drive.files.download`。默认创建普通取回任务，显示在迅雷下载列表中，保存到云盘默认下载目录。普通取回可以用 `path` 指定本机绝对目录或云盘默认下载目录下的相对目录。

设置 `background: true` 后，宿主在后台新建任务，文件保存到该应用的系统临时目录，Windows 下为 `%TEMP%\XLMiniapp\<identity>\`。不同迅雷账号共用该目录。任务不显示在普通下载列表。后台取回传入 `path` 或 `destination` 会返回 `INVALID_ARGUMENT`，不会创建任务。

保留两种模式返回的 `taskIds`，按需刷新进度。清单中需分别声明 `tasks.detail` 和 `tasks.file.access` 才能查询进度和读取内容。

```ts
const { taskIds } = await xunlei.drive.files.download({ fileIds: ['F1'], background: true })

// 每次刷新只查询已有任务，避免重复创建下载。
async function refresh(id: string) {
  const task = await xunlei.tasks.detail({ id })
  const { downloaded, speed } = task.progress
  const percent = task.size > 0 ? (downloaded / task.size) * 100 : undefined
  const files = task.type === 'group' ? task.children : [task]
  return { status: task.status, downloaded, speed, percent, files }
}

for (const id of taskIds) {
  const { files } = await refresh(id)
  for (const file of files) {
    if (file.status !== 'done') continue
    const { url } = await xunlei.tasks.file.access({ taskId: file.id, fileIndex: 0 })
    // 将临时只读 URL 交给预览组件，或通过 fetch(url) 读取内容。
  }
}
```

其他微应用拿到后台任务 ID 并具备对应权限后，也可以查询进度、读取已完成的文件或管理任务。切换或退出迅雷账号后仍可凭 ID 操作这些本机任务。跨应用协作时传递任务 ID，由读取方调用 `tasks.file.access` 获取自己的临时 URL。

任务记录仅在本次迅雷运行期间有效，客户端重启后不要复用旧 ID。宿主管理的后台目录独立于 `xunlei.files` 的浏览器沙盒。任务记录失效不会自动清理本地文件，按需在任务有效期内使用 `tasks.delete({ id, deleteFiles: true })` 清理，需声明 `tasks.delete`。

普通取回若要复用用户授权的外部目录，清单还需声明 `files.read-write`，该权限已包含 `files.read`。在主页面调用 `pick` 申请目录读写授权，将返回的目录引用传入 `destination`。`path` 和 `destination` 只能传一个。

```ts
const [directory] = await xunlei.files.pick({ type: 'directory', mode: 'readwrite' })
if (directory) {
  await xunlei.drive.files.download({ fileIds: ['F1'], destination: directory })
}
```

事件脚本不能使用 `xunlei.files` 或创建上传任务，下载时可以使用默认目录或传入 `path`。从本包导入 `XunleiScriptDrive`，用 `const drive: XunleiScriptDrive = xunlei.drive` 限制可调用的方法和参数。

### 云盘调用限流

每个 `xunlei.drive` 方法分别统计最近 1 秒和 60 秒的调用次数。本机同账号下所有微应用的页面和事件脚本共享该方法的额度。以 `files.list` 为例，最近 1 秒最多调用 10 次，最近 60 秒最多调用 240 次。一个应用可以用满额度，其他应用调用同一方法时也会受到限制。翻页也计一次。切换账号后，原账号的记录保留到自然过期。

本机同账号最多同时等待 6 个上传任务和 4 个云添加任务。一次 `watch` 只记一次调用，内部轮询和最终详情不另计。可以先创建任务，再由应用按可用名额依次调用 `watch`。

超限会立即抛出 `RATE_LIMITED`，宿主不排队、不自动重试。频率超限时可参考 `error.details?.retryAfterMs` 决定何时重试。只有并发名额不足时，该值会省略，请等已有的 `watch` 结束再发起新的等待。不要重复创建原任务。

## 打开外部链接

在微应用主页面的点击处理函数中调用 `openExternal`，用系统默认应用打开网页、邮件或自定义协议链接。

```ts
document.querySelector('#open-docs')?.addEventListener('click', async () => {
  await xunlei.host.ui.openExternal({ url: 'https://open.xunlei.com/' })
})
```

此接口无需声明权限。请传入完整 URL，避免在调用前等待耗时操作导致用户激活过期。文件路径、受限协议、缺少用户交互或系统打开失败会使 Promise 拒绝。Promise 完成仅表示系统接受了请求。

## 文件关联

页面入口通过文件后缀声明关联类型：

```json
{
  "entry": {
    "url": "index.html",
    "file_associations": [".jpg", ".jpeg", ".png", ".tar.gz"]
  }
}
```

后缀带前导点，支持复合后缀，不接受空白、路径分隔符或 `*`、`?` 通配符。
运行时将后缀转为小写并去重。未声明或空列表表示不参与文件打开方式的候选匹配，
仍可普通打开。非空列表仅支持 `miniapp` 页面入口；文件内容访问仍需相应平台权限。

## 打开参数：冷启动与再次唤起

例如，用户通过“打开方式”用微应用打开一张图片：页面尚未创建时，宿主创建页面并传入初始参数；页面已经存在时，宿主复用页面并通知新的打开参数。这两种场景分别称为**冷启动**和**再次唤起**：

| 场景                             | 微应用处理方式                                           |
| -------------------------------- | -------------------------------------------------------- |
| 冷启动：创建新页面               | 页面初始化时调用 `xunlei.runtime.getArgs()` 读取初始参数 |
| 再次唤起：已有页面再次被带参打开 | 通过 `xunlei.runtime.onNewArgs(handler)` 接收新参数      |

两种场景可以复用同一份业务处理逻辑：

```ts
import type { MiniappArgs } from '@xunlei-open/miniapp-types'

async function handleArgs(args: MiniappArgs) {
  if (args.from === 'task') {
    // 使用 args.taskId 和从 0 开始的 args.fileIndex 定位任务文件。
  } else if (args.from === 'drive') {
    // 预览个人云盘文件时，在清单中声明 drive.files.read。
    const { accessUrl } = await xunlei.drive.files.detail({ fileId: args.fileId, includeAccessUrl: true })
    if (!accessUrl) return
    // 将临时地址 accessUrl 交给应用的预览组件。
  }
}

// 冷启动：读取并处理当前页面的初始参数。
await handleArgs(await xunlei.runtime.getArgs())
// 再次唤起：处理已有页面后续收到的打开参数。
const unsubscribe = await xunlei.runtime.onNewArgs(handleArgs)
// 页面业务不再接收参数时调用 unsubscribe()。
```

普通打开页面时，初始参数为 `{}`。任务文件传入 `{ from: 'task', taskId, fileIndex }`，个人云盘文件传入 `{ from: 'drive', fileId }`。两种来源可以交替打开，每次都要判断 `from`。接收文件标识无需权限，访问文件内容仍需对应权限。

`getArgs()` 始终返回当前页面的初始参数，后续带参打开不会覆盖它。`onNewArgs` 不回放初始参数，只通知已有页面再次被带参打开的情况；普通无参唤起或仅切回页面不会触发通知，因此它不能用作通用的页面显示或恢复事件。
