// 完整 Manifest 与迅雷 API 类型参考，随 Skill 分发，无需安装依赖即可阅读。
// 对应类型包：@xunlei-open/miniapp-types
// 仅供查阅，不要复制到应用中替代正式类型依赖。

// ─── 微应用清单类型 ──────────────────────────────────────────────

/** 微应用清单，描述应用元数据、入口、权限和扩展能力。 */
export interface MiniappManifest {
  /** 清单格式版本,默认为 1 */
  manifest_version?: 1
  /**
   * ZIP 安装包可指定使用的微应用标识，由 32 个小写 Base32hex 字符（0–9、a–v）组成。
   * @since 迅雷客户端 >= 25.1.70
   */
  id?: string
  /** 微应用内部名称，仅用于元数据和展示，不参与微应用 ID 生成。 */
  name: string
  /** 面向用户展示的微应用名称。 */
  title: string
  /** 微应用简介，最多 1024 个字符。 */
  description?: string
  /** 微应用版本：遵循语义化版本规范，例如 "1.0.0" */
  version: string
  /** 微应用作者。 */
  author?: string
  /** 项目主页地址。 */
  homepage?: string
  /** 源代码仓库信息。 */
  repository?: MiniappRepositoryManifest
  /** 微应用图标，相对于微应用包根目录。 */
  icon?: string
  /** 页面入口配置。 */
  entry?: MiniappEntryManifest
  /** 窗口配置。 */
  window?: MiniappWindowOptions
  /** 申请使用的平台权限。 */
  permissions?: MiniappPermission[]
  /** 网络访问配置。 */
  network?: MiniappNetworkManifest
  /** 生命周期事件脚本配置。 */
  scripts?: MiniappScriptManifest[]
  /** 用户设置项。 */
  settings?: MiniappSettingManifest[]
}

export type MiniappPermission =
  /**
   * 允许页面单独发起迅雷登录。
   * @since 迅雷客户端 >= 25.1.80
   */
  | 'account.login'
  /**
   * 允许页面读取账号资料和订阅账号变化。
   * @since 迅雷客户端 >= 25.1.80
   */
  | 'account.read'
  /**
   * 允许页面打开超级会员收银台，支付流程可按需引导登录。
   * @since 迅雷客户端 >= 25.1.80
   */
  | 'account.pay'
  /**
   * 按云盘业务和操作申请权限。
   * @since 迅雷客户端 >= 25.1.90
   */
  | DrivePermission
  /**
   * 允许页面申请外部文件和目录的只读授权。访问微应用私有沙盒无需申请。
   * @since 迅雷客户端 >= 25.1.90
   */
  | 'files.read'
  /**
   * 允许页面申请外部文件和目录的读写授权，包含 files.read。
   * @since 迅雷客户端 >= 25.1.90
   */
  | 'files.read-write'
  | 'network'
  | 'tasks.create'
  | 'tasks.list'
  | 'tasks.detail'
  | 'tasks.file.access'
  | 'tasks.update'
  | 'tasks.delete'
  | 'blob'
  /**
   * 允许页面读取剪贴板内容。
   * @since 迅雷客户端 >= 25.1.44
   */
  | 'clipboard.read'
  /**
   * 允许页面写入剪贴板内容。
   * @since 迅雷客户端 >= 25.1.44
   */
  | 'clipboard.write'
  | 'webview'

export interface MiniappNetworkManifest {
  [key: string]: unknown
  /** 页面和事件脚本的网络白名单，需配合 network 权限；仅支持主机／路径规则（如 https://*），不支持 <all_urls> 或 <scheme>:*。 */
  urls?: string[]
}

export type MiniappEntryType = 'miniapp' | 'in_app_webview'

export interface MiniappEntryManifest {
  /** 默认为 miniapp，使用微应用自己的页面容器，可省略。 */
  type?: MiniappEntryType
  /** 微应用页面（miniapp）使用包内相对地址；内嵌网页（in_app_webview）使用完整的 HTTP 或 HTTPS 地址。 */
  url: string
  /**
   * 关联到此入口的文件后缀，如 .jpg、.tar.gz；忽略大小写，默认 []。非空列表仅支持 miniapp 入口。
   * @since 迅雷客户端 >= 25.1.70
   */
  file_associations?: string[]
}

export interface MiniappRepositoryManifest {
  url: string
  directory?: string
}

/** Electron 创建时将内容宽高分别提升到至少 480 / 320，拖动缩放的最小外框为 480 × 320，不锁定比例。 */
export interface MiniappWindowOptions {
  /** 内容可视区宽度，不含边框；Electron 默认 900。 */
  width?: number
  /** 内容可视区高度，不含标题栏和边框；Electron 默认 600。 */
  height?: number
}

export interface MiniappScriptManifest {
  event: MiniappLifecycleEventName
  match?: MiniappEventMatch
  entry: string
}

export type MiniappLifecycleEventName = 'onResolve' | 'onStart' | 'onError' | 'onDone'

/** urls 与 labels 按 OR 匹配；均未配置或为空时不匹配。 */
export type MiniappEventMatch = {
  /** 任一规则命中即可；支持 <all_urls>、<scheme>:* 和主机／路径规则，*:// 匹配任意协议。 */
  urls?: string[]
  /** 任一标签作为请求 labels 的 key 存在即可命中。 */
  labels?: string[]
}

export type MiniappSettingValue = string | number | boolean

export interface MiniappSettingManifest {
  name: string
  title: string
  description?: string
  type?: 'string' | 'number' | 'boolean'
  value?: MiniappSettingValue
  options?: MiniappSettingOption[]
}

export interface MiniappSettingOption {
  label: string
  value: MiniappSettingValue
}

// ─── 下载请求、资源与进度类型 ────────────────────────────────────

/** 下载协议类型。 */
export type Protocol = 'http' | 'bt' | 'ed2k'

export type TaskStatus = 'ready' | 'running' | 'pause' | 'wait' | 'error' | 'done'

/**
 * 文件下载状态：running 下载中，wait 等待下载，error 下载出错，done 下载完成。
 * @since 迅雷客户端 >= 25.1.44
 */
export type TaskFileStatus = Exclude<TaskStatus, 'ready' | 'pause'>

/** 当前迅雷宿主支持的 HTTP 请求头；运行时名称透传，具体适配由宿主负责。 */
export type HttpHeader = {
  'User-Agent'?: string
  Referer?: string
  Cookie?: string
  Authorization?: string
}

export interface HttpReqExtra {
  header?: HttpHeader
}

export type ReqExtra = HttpReqExtra

export interface Request {
  /** 请求地址，支持 HTTP、HTTPS、磁力链接、电驴链接和本地种子文件。 */
  url: string
  /** 请求的附加选项。 */
  extra?: ReqExtra
  /** 请求标签，以键值对形式保存。 */
  labels?: { [key: string]: string }
}

/** 已有任务的请求数据递归只读，通过请求对象上的方法修改。 */
export type ReadonlyExtra<T> = T extends object ? { readonly [K in keyof T]: ReadonlyExtra<T[K]> } : T

/** 任务事件请求，数据和修改方法均位于 task.meta.req；宿主不返回原有请求头，修改方法仍可用。 */
export interface MutateBaseRequest extends ReadonlyExtra<Omit<Request, 'extra'>> {
  /** 覆盖任务请求地址；当前宿主仅支持 HTTP 任务，其他协议调用会报 unsupported。 */
  setUrl(url: string): Promise<void>
  /** 全量覆盖任务请求的标签。 */
  setLabels(labels: Record<string, string>): Promise<void>
  /** 设置任务请求的单个标签。 */
  putLabel(key: string, value: string): Promise<void>
  /** 删除任务请求的单个标签。 */
  delLabel(key: string): Promise<void>
}

/** HTTP 请求修改方法，非 HTTP 任务调用无效果。 */
export interface MutateHttpRequest extends MutateBaseRequest {
  /** 全量替换请求头，空对象表示清空；运行时将值转为字符串，名称与重名处理交由宿主。 */
  setHeaders(headers: HttpHeader): Promise<void>
  /** 添加或替换单个请求头；运行时将名称和值转为字符串，大小写适配由宿主负责。 */
  putHeader(name: keyof HttpHeader, value: string): Promise<void>
  /** 删除单个请求头；运行时将名称转为字符串，大小写适配由宿主负责。 */
  delHeader(name: keyof HttpHeader): Promise<void>
}

/** BT 请求目前仅提供通用请求修改方法。 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface MutateBtRequest extends MutateBaseRequest {}

/** 组合所有协议的请求方法，无需类型断言即可获得提示；协议专属方法仅对对应协议生效。 */
export type MutateRequest = MutateHttpRequest & MutateBtRequest

/** 任务资源中的文件信息。 */
export interface FileInfo {
  /** 文件名称。 */
  name: string
  /** 文件相对于资源根目录的路径。 */
  path: string
  /** 文件大小，单位为字节。 */
  size: number
  /**
   * 是否勾选下载。
   * @since 迅雷客户端 >= 25.1.44
   */
  download: boolean
  /**
   * 文件当前的下载状态。
   * @since 迅雷客户端 >= 25.1.44
   */
  status: TaskFileStatus
}

export interface Resource {
  /** 资源名称；资源为文件夹时，表示文件夹名称。 */
  name: string
  /** 资源总大小，单位为字节。 */
  size: number
  /** 资源包含的文件列表。 */
  files: FileInfo[]
}

export interface HttpOptsExtra {
  /** 并发连接数。 */
  connections?: number
}

export type OptsExtra = HttpOptsExtra

export interface Options {
  /** 指定保存的文件名。 */
  name?: string
  /**
   * 保存目录，支持绝对路径和相对路径。未指定或为空时使用迅雷默认下载目录。
   * 相对路径以迅雷默认下载目录为基准；组内子任务则以组目录为基准。
   * 组内子任务未指定目录时直接保存到组目录，不允许使用盘符或 `..` 路径段。
   */
  path?: string
  /** 下载的附加选项。 */
  extra?: OptsExtra
}

export interface TaskProgress {
  /** 下载已用时间，单位为纳秒。 */
  used: number
  /** 下载速度，单位为字节每秒。 */
  speed: number
  /** 已下载大小，单位为字节。 */
  downloaded: number
}

/**
 * 各下载来源的累计下载量，单位均为字节。
 * @since 迅雷客户端 >= 25.1.40
 */
export interface TaskStats {
  /** 从原始地址下载的大小。 */
  originSize: number
  /** 通过 P2P 下载的大小。 */
  p2pSize: number
  /** 通过镜像加速（P2S）下载的大小。 */
  p2sSize: number
  /** 通过会员加速下载的大小。 */
  vipSize: number
}

// ─── 任务类型 ────────────────────────────────────────────────────

export interface Task {
  type: 'single'
  /** 任务标识。 */
  id: string
  /** 下载协议类型。 */
  protocol: Protocol
  /** 任务展示名称。 */
  name: string
  /** 任务元数据，包含请求、资源和下载选项。 */
  meta: {
    /** 任务详情不返回请求的附加选项。 */
    req: Omit<Request, 'extra'>
    res: Resource
    /** 任务详情不返回下载的附加选项。 */
    opts: Omit<Options, 'extra'>
  }
  /** 任务状态。 */
  status: TaskStatus
  /** 任务进度。 */
  progress: TaskProgress
  /**
   * 当前任务的各下载来源统计。
   * @since 迅雷客户端 >= 25.1.40
   */
  stats: TaskStats
  /** 任务总大小，单位为字节。 */
  size: number
  /** 任务创建时间，采用 ISO 8601 格式。 */
  createdAt: string
  /** 任务更新时间，采用 ISO 8601 格式。 */
  updatedAt: string
}

/** 普通任务与任务组均使用 id 字段标识，通过 type 字段区分类型。 */
export type TaskDetailResult = Task | TaskGroup

export interface TaskGroup extends Omit<Task, 'type' | 'protocol' | 'meta'> {
  type: 'group'
  /** 组保存目录和名称，path 为包含组名的完整路径。 */
  opts: { path: string; name: string }
  /** 当前仍存在的子任务，不嵌套任务组。 */
  children: Task[]
}

export interface TaskFileAccessInput {
  /** 文件所属的任务标识；任务组中的文件使用对应子任务的 ID。 */
  taskId: string
  /** 文件在 task.meta.res.files 数组中的下标，从 0 开始。 */
  fileIndex: number
}

export interface TaskFileAccessResult {
  /** 用于只读访问任务文件内容的临时 HTTP 地址。 */
  url: string
}

/**
 * 可修改请求的任务类型，所有请求修改方法均位于 meta.req。
 * 用于任务开始（onStart）和任务出错（onError）事件的上下文。
 */
export interface MutateTask extends Omit<Task, 'meta'> {
  meta: Omit<Task['meta'], 'req'> & {
    readonly req: MutateRequest
  }
}

export interface MutateOnErrorTask extends MutateTask {
  /** 恢复任务。 */
  continue(): Promise<void>
}

/** 组本身没有请求修改方法；通过 children 的独立任务 ID 修改请求。 */
export interface MutateOnErrorTaskGroup extends Omit<TaskGroup, 'children'> {
  children: MutateOnErrorTask[]
  /** 恢复整个任务组；也可单独调用 child.continue()。 */
  continue(): Promise<void>
}

export interface TaskCreateInput {
  req: Request
  opts?: Options & {
    /**
     * 是否创建后台任务，不显示在宿主界面的任务列表中；当前仅 tasks.create 的 HTTP(S) 单任务支持。
     * @since 迅雷客户端 >= 25.1.40
     */
    background?: boolean
    /**
     * 任务大小，用于预设任务文件大小，单位为字节；当前仅 tasks.create 的 HTTP(S) 单任务支持。
     * @since 迅雷客户端 >= 25.1.44
     */
    size?: number
  }
}

/** 创建一组共享下载目录的任务，复用 tasks.create 权限。 */
export interface TaskCreateGroupInput {
  /** 组目录名，不允许包含路径分隔符，也不能为 `.` 或 `..`。 */
  name: string
  /** 子任务列表，各子任务的 opts.path 相对于组目录。 */
  tasks: TaskCreateInput[]
  /** 任务组选项，opts.path 指定组目录的父目录。 */
  opts?: Options
}

export interface TaskListInput {
  /** 跳过的任务数量，默认从 0 开始。 */
  offset?: number
  /** 每页最多返回的任务数量，宿主默认值由运行时约定。 */
  limit?: number
  /** 按任务状态筛选。 */
  status?: Task['status'] | Task['status'][]
  /** 创建时间排序方式，默认倒序。 */
  sort?: 'createdAtAsc' | 'createdAtDesc'
}

export interface TaskListResult {
  /** 当前页的任务标识；详情通过 tasks.detail 单独查询。 */
  ids: string[]
  /** 满足筛选条件的任务总数。 */
  total: number
}

export interface TaskDetailInput {
  id: string
}

export interface TaskUpdateInput {
  /** 要更新的任务标识。 */
  id: string
  /** 要更新的请求字段；当前仅支持 labels。 */
  req?: {
    /** 替换任务请求的标签。 */
    labels?: { [key: string]: string }
  }
}

/**
 * 已完成任务更名，同时修改对应的磁盘文件或根目录。
 * @since 迅雷客户端 >= 25.1.60
 */
export interface TaskRenameInput {
  /** 普通任务、任务组或组内子任务的 ID；不接受 BT 子文件索引。 */
  id: string
  /** 新文件名或目录名，不接受路径，保留合法空格。 */
  name: string
}

/**
 * 移动已完成的独立任务或整个任务组。
 * @since 迅雷客户端 >= 25.1.60
 */
export interface TaskMoveInput {
  /** 独立任务或任务组的 ID；不接受组内子任务或 BT 子文件索引。 */
  id: string
  /** 目标父目录，必须为非空绝对路径；任务名称保持不变。 */
  path: string
}

export interface TaskDeleteInput {
  id: string
  deleteFiles?: boolean
}

export interface TaskDeleteResult {
  id: string
  deleted: boolean
}

// ─── 事件上下文类型 ──────────────────────────────────────────────

/** onResolve 解析结果中的文件必须指定下载请求，其他文件信息可省略。 */
export type OnResolveFileInfo = {
  name?: FileInfo['name']
  path?: FileInfo['path']
  size?: FileInfo['size']
  req: Request
}

/** 资源解析事件（onResolve）的结果允许省略名称和总大小。 */
export type OnResolveResource = {
  name?: Resource['name']
  size?: Resource['size']
  files: OnResolveFileInfo[]
}

/** 资源解析事件（onResolve）的上下文。 */
export interface OnResolveContext {
  /** 用户请求信息，不提供任务修改方法。 */
  req: Request
  /** 解析结果，由事件脚本填充。 */
  res?: OnResolveResource
}

/** 任务开始事件（onStart）的上下文。 */
export interface OnStartContext {
  /** 当前任务信息。 */
  task: MutateTask
}

/** 任务出错事件（onError）的上下文。 */
export interface OnErrorContext {
  /** 出错时的任务信息。 */
  task: MutateOnErrorTask | MutateOnErrorTaskGroup
  /** 错误详情（只读）。 */
  error: Error
}

/** 任务完成事件（onDone）的上下文。 */
export interface OnDoneContext {
  /** 完成时的任务信息，只读，不提供修改请求地址或标签等控制方法。 */
  task: Task | TaskGroup
}

// ─── 事件处理函数类型 ────────────────────────────────────────────

export type XunleiOnResolveHandler = (ctx: OnResolveContext) => Promise<void> | void

export type XunleiOnStartHandler = (ctx: OnStartContext) => Promise<void> | void

export type XunleiOnErrorHandler = (ctx: OnErrorContext) => Promise<void> | void

export type XunleiOnDoneHandler = (ctx: OnDoneContext) => Promise<void> | void

// ─── 平台接口类型 ────────────────────────────────────────────────

/** 微应用信息（只读）。 */
export interface XunleiInfo {
  /** 微应用稳定标识。普通 ZIP 优先使用清单 id，缺省时按 ZIP 路径生成。开发目录按路径生成，签名包按公钥生成。 */
  identity: string
  /** 微应用内部名称，对应清单中的 name 字段。 */
  name: string
  /** 微应用作者。 */
  author: string
  /** 微应用展示名称，对应清单中的 title 字段。 */
  title: string
  /** 微应用版本，对应清单中的 version 字段。 */
  version: string
}

/** 微应用日志接口。 */
export interface XunleiLogger {
  debug(message?: unknown, ...optionalParams: unknown[]): void
  info(message?: unknown, ...optionalParams: unknown[]): void
  warn(message?: unknown, ...optionalParams: unknown[]): void
  error(message?: unknown, ...optionalParams: unknown[]): void
}

/** 微应用设置接口。 */
export interface XunleiSettings {
  /** 以清单中各设置项的 name 字段为键，提供对应的设置值。 */
  [key: string]: MiniappSettingValue | undefined
}

/** 微应用键值对存储接口。 */
export interface XunleiStorage {
  /**
   * 获取指定键的值，键不存在时返回空字符串。
   */
  get(key: string): Promise<string>
  /**
   * 设置指定键的值，键不存在时创建。
   */
  set(key: string, value: string): Promise<void>
  /**
   * 移除指定键对应的键值对。
   */
  remove(key: string): Promise<void>
  /**
   * 清除所有键值对。
   */
  clear(): Promise<void>
  /**
   * 返回已存储的所有键。
   */
  keys(): Promise<string[]>
}

/** 任务管理接口，可用于页面和事件脚本。 */
export interface XunleiTasks {
  /** 创建下载任务。 */
  create(input: TaskCreateInput): Promise<Task>
  /** 创建共享下载目录的任务组。 */
  createGroup(input: TaskCreateGroupInput): Promise<TaskGroup>
  /** 按分页和筛选条件查询任务标识列表。 */
  list(input?: TaskListInput): Promise<TaskListResult>
  /** 查询普通任务或任务组的详情。 */
  detail(input: TaskDetailInput): Promise<TaskDetailResult>
  /** 更新任务标签；当前仅支持 req.labels。 */
  update(input: TaskUpdateInput): Promise<Task>
  /**
   * 更名已完成任务并返回最新详情，需 tasks.update 权限；BT 多文件任务仅修改根目录名。
   * @since 迅雷客户端 >= 25.1.60
   */
  rename(input: TaskRenameInput): Promise<TaskDetailResult>
  /**
   * 移动已完成任务并返回最新详情，需 tasks.update 权限；任务组整体移动。
   * @since 迅雷客户端 >= 25.1.60
   */
  move(input: TaskMoveInput): Promise<TaskDetailResult>
  /** 删除任务，并按参数决定是否删除文件。 */
  delete(input: TaskDeleteInput): Promise<TaskDeleteResult>
}

export interface XunleiMiniappTasks extends XunleiTasks {
  /** 任务文件访问接口。 */
  file: {
    /** 获取用于只读访问任务文件的临时地址。 */
    access(input: TaskFileAccessInput): Promise<TaskFileAccessResult>
  }
}

export interface XunleiEvents {
  /** 注册资源解析事件处理函数。 */
  onResolve(handler: XunleiOnResolveHandler): void
  /** 注册任务开始事件处理函数。 */
  onStart(handler: XunleiOnStartHandler): void
  /** 注册任务出错事件处理函数。 */
  onError(handler: XunleiOnErrorHandler): void
  /** 注册任务完成事件处理函数。 */
  onDone(handler: XunleiOnDoneHandler): void
}

// ─── 内嵌网页类型 ────────────────────────────────────────────────

/** 打开内嵌网页时的窗口配置。 */
export interface WebviewOpenOptions {
  /**
   * 是否隐藏网页窗口，默认为 false（显示窗口）。
   * 非本地开发环境中，事件脚本打开的网页窗口会被强制隐藏。
   */
  headless?: boolean
  /** 窗口标题。 */
  title?: string
  /** 窗口宽度。 */
  width?: number
  /** 窗口高度。 */
  height?: number
  /** WebView 使用的 User-Agent。 */
  userAgent?: string
}

export interface WebviewGotoOptions {
  /** 导航超时时间，单位为毫秒。 */
  timeoutMs?: number
  /** 等待页面加载完成的阶段。 */
  waitUntil?: 'load' | 'domcontentloaded'
}

export interface WebviewClickOptions {
  /** 点击前等待的时间，单位为毫秒。 */
  delay?: number
}

export interface WebviewTypeOptions {
  /** 输入字符之间的延迟，单位为毫秒。 */
  delay?: number
}

export interface WebviewWaitOptions {
  /** 最长等待时间，单位为毫秒。 */
  timeoutMs?: number
  /** 轮询间隔，单位为毫秒。 */
  pollIntervalMs?: number
}

export interface WebviewWaitForSelectorOptions extends WebviewWaitOptions {
  /** 只在元素可见时视为匹配。 */
  visible?: boolean
  /** 只在元素隐藏或不存在时视为匹配。 */
  hidden?: boolean
}

export interface WebviewCookie {
  /** Cookie 名称。 */
  name: string
  /** Cookie 值。 */
  value: string
  /** Cookie 作用域。 */
  domain?: string
  /** Cookie 路径。 */
  path?: string
  /** 过期时间，可传日期字符串、Unix 时间戳或 Date。 */
  expires?: string | number | Date
  /** 是否仅通过 HTTPS 发送。 */
  secure?: boolean
  /** 是否禁止页面脚本读取。 */
  httpOnly?: boolean
}

/** 可直接执行的 JavaScript 字符串，或会被序列化到 WebView 中执行的函数。 */
export type WebviewExecutable<T = unknown> = string | ((...args: unknown[]) => T | Promise<T>)

/** WebView 事件及其回调参数。导航和加载事件仅针对主页面，不包含 iframe。 */
export interface WebviewEventMap {
  /** 实际地址发生变化，包含同一文档内的导航；不表示页面已加载完成。 */
  'url-changed': {
    url: string
    /** 是否为 hash、History API 等同一文档内的地址变化。 */
    sameDocument: boolean
  }
  /**
   * 主页面触发 window.load，表示文档及阻塞 load 的资源已结束加载，不代表业务异步任务完成。
   * 刷新页面会触发；仅 hash 或 History API 引起的同一文档内导航不触发。
   */
  load: {
    url: string
  }
  /** 页面加载失败。 */
  'load-error': {
    url: string
    message: string
  }
  /** 页面已关闭。 */
  closed: {
    /** 用户关闭窗口，或通过 close() 关闭页面。 */
    reason: 'user' | 'api'
  }
}

/** 取消本次监听，可重复调用，页面关闭后调用也安全。 */
export type WebviewUnsubscribe = () => Promise<void>

export interface WebviewPage {
  /**
   * 注册事件监听；Promise 完成表示监听已就绪，并返回取消监听函数。
   * 不回放当前状态；需要监听导航时，应在 goto() 前完成注册。
   * 页面关闭时先通知 closed 监听器，再自动释放全部监听。
   * 回调仅用于通知，不能阻止导航；宿主不等待异步回调，异步错误由调用方处理。
   */
  on<K extends keyof WebviewEventMap>(
    event: K,
    handler: (data: WebviewEventMap[K]) => void,
  ): Promise<WebviewUnsubscribe>
  /** 在后续导航的页面上下文创建前注入脚本。 */
  addInitScript(script: string): Promise<void>
  /** 导航到指定网址。 */
  goto(url: string, opts?: WebviewGotoOptions): Promise<void>
  /** 在 WebView 页面上下文中执行脚本。 */
  execute<T = unknown>(scriptOrFn: WebviewExecutable<T>, ...args: unknown[]): Promise<T>
  /** 聚焦指定元素。 */
  focus(selector: string): Promise<void>
  /** 点击指定元素。 */
  click(selector: string, opts?: WebviewClickOptions): Promise<void>
  /** 向指定元素输入文本。 */
  type(selector: string, text: string, opts?: WebviewTypeOptions): Promise<void>
  /** 等待选择器匹配；超时时返回 false。 */
  waitForSelector(selector: string, opts?: WebviewWaitForSelectorOptions): Promise<boolean>
  /** 等待脚本返回真值；超时时返回 null。 */
  waitForFunction<T = unknown>(scriptOrFn: WebviewExecutable<T>, ...args: unknown[]): Promise<T | null>
  /** 读取当前 WebView 的 Cookie。 */
  getCookies(): Promise<WebviewCookie[]>
  /** 写入一个 Cookie。 */
  setCookie(cookie: WebviewCookie): Promise<void>
  /** 删除一个 Cookie。 */
  deleteCookie(cookie: WebviewCookie): Promise<void>
  /** 清空当前 WebView session 的 Cookie。 */
  clearCookies(): Promise<void>
  /** 返回当前页面地址。 */
  url(): Promise<string>
  /** 返回当前页面的 HTML。 */
  content(): Promise<string>
  /** 关闭当前 WebView 页面。 */
  close(): Promise<void>
}

export interface XunleiRuntimeWebview {
  /** 检查内嵌网页能力是否可用。 */
  isAvailable(): Promise<boolean>
  /**
   * 打开内嵌网页并返回页面操作接口。
   *
   * WebView 页面不会注入 `xunlei`，页面操作应通过返回的 `WebviewPage` 完成。
   *
   * @example
   * ```ts
   * if (!(await xunlei.runtime.webview.isAvailable())) {
   *   throw new Error("当前宿主不支持 WebView");
   * }
   *
   * const page = await xunlei.runtime.webview.open({
   *   headless: true,
   *   title: "页面探测",
   *   width: 960,
   *   height: 720,
   * });
   *
   * try {
   *   await page.addInitScript(
   *     "window.__miniappStartedAt = Date.now()",
   *   );
   *   await page.goto("https://example.com", {
   *     waitUntil: "domcontentloaded",
   *     timeoutMs: 10_000,
   *   });
   *
   *   if (!(await page.waitForSelector("body", { timeoutMs: 5_000 }))) {
   *     throw new Error("页面未加载完成");
   *   }
   *
   *   const title = await page.execute(() => document.title);
   *   const ready = await page.waitForFunction(
   *     () => document.readyState === "complete",
   *   );
   *   const result = {
   *     title,
   *     ready,
   *     url: await page.url(),
   *     html: await page.content(),
   *     cookies: await page.getCookies(),
   *   };
   *
   *   console.log(result);
   * } finally {
   *   await page.close();
   * }
   * ```
   */
  open(opts?: WebviewOpenOptions): Promise<WebviewPage>
}

// ─── 二进制数据与运行时类型 ──────────────────────────────────────

export interface BlobOpenRequest {
  /** 起始字节偏移量，包含该位置的字节。 */
  offset: number
  /** 结束字节偏移量，包含该位置的字节；未指定结束位置时为 -1。 */
  end: number
}

export type BlobOpener = (request: BlobOpenRequest) => ReadableStream<Uint8Array> | Promise<ReadableStream<Uint8Array>>

export interface BlobObjectURLOptions {
  /** 本地 HTTP 服务返回的媒体类型（MIME）。 */
  contentType?: string
  /** 数据源总大小，单位为字节；启用字节范围请求（range 为 true）时必填。 */
  size?: number
  /** 数据源是否支持字节范围请求。 */
  range?: boolean
}

export interface XunleiRuntimeBlob {
  /**
   * 为二进制数据对象或按需打开的数据流创建本地 HTTP 地址。
   *
   * @example 直接传入 Blob
   * ```ts
   * const blob = new Blob(["由微应用生成的内容\n"], {
   *   type: "text/plain",
   * });
   * const url = await xunlei.runtime.blob.createObjectURL(blob);
   *
   * try {
   *   const task = await xunlei.tasks.create({
   *     req: { url },
   *     opts: { name: "generated.txt" },
   *   });
   *   console.log(task.id);
   *   // 等任务或其他消费者不再使用 url 后再撤销。
   * } catch (error) {
   *   await xunlei.runtime.blob.revokeObjectURL(url);
   *   throw error;
   * }
   * ```
   *
   * @example 传入 BlobOpener，按需返回新的流
   * ```ts
   * const sourceUrl = "https://cdn.example.com/video.mp4";
   * const contentLength = 100 * 1024 * 1024;
   *
   * const url = await xunlei.runtime.blob.createObjectURL(
   *   async ({ offset, end }) => {
   *     const rangeEnd = end >= 0 ? end : "";
   *     const response = await fetch(sourceUrl, {
   *       headers: { Range: `bytes=${offset}-${rangeEnd}` },
   *     });
   *     if (response.status !== 206 || !response.body) {
   *       throw new Error("源文件未返回可用的分段数据");
   *     }
   *     return response.body;
   *   },
   *   {
   *     contentType: "video/mp4",
   *     size: contentLength,
   *     range: true,
   *   },
   * );
   *
   * await xunlei.tasks.create({
   *   req: { url },
   *   opts: { name: "video.mp4" },
   * });
   * // 每次 opener 调用都要返回新的 ReadableStream；确认任务不再需要 url 后再撤销。
   * ```
   */
  createObjectURL(source: Blob | BlobOpener, options?: BlobObjectURLOptions): Promise<string>
  /**
   * 撤销此前由 createObjectURL 创建的地址。
   *
   * @example
   * ```ts
   * await xunlei.runtime.blob.revokeObjectURL(url);
   * ```
   */
  revokeObjectURL(url: string): Promise<void>
}

/**
 * 冷启动和再次唤起共用的文件参数。按 from 区分下载任务和个人云盘文件。
 * 云盘来源只传文件 ID，读取文件详情和内容需要 drive.files.read 权限。
 * @since 迅雷客户端 >= 25.1.70 支持下载任务来源
 * @since 迅雷客户端 >= 25.1.90 支持云盘来源
 */
export type MiniappOpenArgs =
  | {
      from: 'task'
      /** 任务标识；任务组内指定文件时使用对应子任务的 ID。 */
      taskId: string
      /** 文件在 task.meta.res.files 数组中的下标，从 0 开始。 */
      fileIndex: number
    }
  /** @since 迅雷客户端 >= 25.1.90 */
  | ({ from: 'drive' } & DriveFileLocator)

/**
 * 微应用页面冷启动时的初始打开参数；普通打开时为空对象。
 * @since 迅雷客户端 >= 25.1.70
 * @since 迅雷客户端 >= 25.1.90 支持云盘文件参数
 */
export type MiniappArgs = MiniappOpenArgs | Record<string, never>

/** 运行时提供的页面打开参数、本地数据源和辅助 WebView 能力。 */
export interface XunleiRuntime {
  /**
   * 读取微应用页面冷启动时的初始打开参数；普通打开和事件脚本返回 {}。
   * 已有页面再次唤起时，新参数通过 onNewArgs 交付，不会覆盖此方法返回的初始参数。
   * @since 迅雷客户端 >= 25.1.70
   * @since 迅雷客户端 >= 25.1.90 支持接收云盘文件参数 `{ from: 'drive', fileId }`
   */
  getArgs(): Promise<MiniappArgs>
  /**
   * 接收已有微应用页面再次唤起时的新打开参数，不回放冷启动时的初始参数。
   * 仅在宿主再次带参打开页面时通知；普通无参唤起或仅切回页面不会触发，不能用作通用的页面显示或恢复事件。
   * 返回取消订阅函数；宿主不等待回调中的异步业务完成。
   * @since 迅雷客户端 >= 25.1.70
   * @since 迅雷客户端 >= 25.1.90 支持接收云盘文件参数 `{ from: 'drive', fileId }`
   */
  onNewArgs(handler: (args: MiniappOpenArgs) => void | Promise<void>): Promise<() => void>
  blob: XunleiRuntimeBlob
  webview: XunleiRuntimeWebview
}

// ─── 宿主环境、UI 与播放器类型 ────────────────────────────────────

/** 宿主环境信息查询接口，页面和事件脚本均可用。 */
export interface XunleiHostEnv {
  /**
   * 获取当前迅雷版本，示例：25.1.44.5464。
   * @since 迅雷客户端 >= 25.1.44
   */
  version(): Promise<string>
  /**
   * 宿主默认下载目录，绝对路径。
   * 用户在宿主中修改后，后续调用返回新值。
   */
  defaultDownloadDir(): Promise<string>
}

/** 宿主目录选择器的打开选项。 */
export interface UiPickDirectoryOptions {
  /** 对话框初始定位的目录，绝对路径；未指定时定位到宿主默认下载目录。 */
  defaultPath?: string
}

/** 目录选择结果。 */
export interface UiPickDirectoryResult {
  /** 用户选择的目录绝对路径。 */
  path: string
}

/** 宿主任务列表的跳转选项。 */
export interface UiOpenTaskListOptions {
  /** 跳转后高亮选中的任务标识；任务不存在或不可见时仅跳转，不高亮。 */
  taskId?: string
}

/**
 * 下载任务中的音视频播放参数。
 * @since 迅雷客户端 >= 25.1.44
 */
export interface TaskPlayOptions {
  /** 播放来源：下载任务。 */
  source: 'task'
  /** 要播放的任务标识；任务组内指定文件时使用对应子任务的 ID。 */
  taskId: string
  /** 文件在 task.meta.res.files 数组中的下标，从 0 开始；省略时由宿主自动选择播放文件。 */
  fileIndex?: number
}

/**
 * 音视频资源链接的播放参数。
 * @since 迅雷客户端 >= 25.1.44
 */
export interface UrlPlayOptions {
  /** 播放来源：资源链接。 */
  source: 'url'
  /** 宿主支持的音视频资源链接。 */
  url: string
  /** 媒体展示名称。 */
  name?: string
  /** 是否将链接添加到“我的链接”历史记录，默认为 false。 */
  addToLinkHistory?: boolean
}

/**
 * 宿主内嵌播放器接口，仅微应用页面可用，事件脚本不注入。
 * @since 迅雷客户端 >= 25.1.44
 */
export interface XunleiHostPlayer {
  /**
   * 使用迅雷内嵌播放器播放任务文件或音视频资源链接。
   * 播放记录和续播位置由播放器自动维护。
   * @since 迅雷客户端 >= 25.1.44
   */
  play(opts: TaskPlayOptions | UrlPlayOptions): Promise<void>
}

/** 宿主 UI 操作接口，仅微应用页面可用，事件脚本不注入。 */
export interface XunleiHostUi {
  /** 打开宿主目录选择器；用户取消时返回 null，不视为错误。 */
  pickDirectory(opts?: UiPickDirectoryOptions): Promise<UiPickDirectoryResult | null>
  /**
   * 在系统文件管理器中打开已存在的目录，可按文件名选中直属文件；path 须为非空绝对路径。
   * 选中文件不存在时仅打开目录；其他校验或目录打开失败时 reject。
   * 选中文件时完成仅表示已调用系统定位，不保证界面已选中。
   * @since 迅雷客户端 >= 25.1.60
   */
  openDirectory(opts: {
    path: string
    /**
     * path 目录下需要选中的普通文件的名称，保留原始名称及扩展名。
     * 须为非空文件名，不能是 . 或 ..，不能包含 /、\、: 或 NUL 字符。
     * @since 迅雷客户端 >= 25.1.60
     */
    selectFileName?: string
  }): Promise<void>
  /**
   * 用系统默认程序打开指定的已完成任务文件；系统接受请求后完成，文件不可用或打开失败时 reject。
   * @since 迅雷客户端 >= 25.1.60
   */
  openTaskFile(opts: TaskFileAccessInput): Promise<void>
  /**
   * 使用系统默认应用打开完整的外部 URL，仅微应用主页面在用户激活有效期内可调用。
   * 系统接受请求后完成。文件路径、受限协议、缺少用户交互或系统打开失败时 reject。
   * @since 迅雷客户端 >= 25.1.71
   */
  openExternal(opts: { url: string }): Promise<void>
  /** 跳转到宿主任务列表页，可选高亮指定任务。 */
  openTaskList(opts?: UiOpenTaskListOptions): Promise<void>
}

/**
 * 宿主环境查询、界面操作和音视频播放接口。
 * env 可用于页面和事件脚本；ui 和 player 仅页面可用。
 */
export interface XunleiHost {
  /** 宿主环境信息。 */
  env: XunleiHostEnv
  /** 宿主 UI 操作，仅页面可用。 */
  ui: XunleiHostUi
  /**
   * 宿主内嵌播放器，仅页面可用。
   * @since 迅雷客户端 >= 25.1.44
   */
  player: XunleiHostPlayer
}

/**
 * 原生网络请求的可选配置，作为 `xunlei.request` 的第三个参数传入。
 * @since 迅雷客户端 >= 25.1.70
 */
export interface NativeRequestOptions {
  /** 省略或传 `'system'` 时使用系统代理，`'direct'` 表示直连，也可指定 HTTP、HTTPS 或 SOCKS5 代理地址。 */
  proxy?: 'system' | 'direct' | `http://${string}` | `https://${string}` | `socks5://${string}`
  /**
   * 关闭主动请求服务器压缩响应。默认为 `false`。
   * 关闭后仍可通过 `Accept-Encoding` 指定接受的内容编码。
   */
  disableCompression?: boolean
}

/**
 * 当前登录账号的展示资料，仅包含微应用可用的字段。
 * @since 迅雷客户端 >= 25.1.80
 */
export interface MiniappProfile {
  /** 昵称，缺失时为空字符串。 */
  nickname: string
  /** 头像的 Base64 Data URL，图片不可用时为 null。 */
  avatar: string | null
  /**
   * 当前账号是否为有效的迅雷超级会员。
   * @since 迅雷客户端 >= 25.1.80
   */
  isVip: boolean
  /** 仅 isVip 为 true 时返回会员资料，其他账号为 null。 */
  vipInfo: {
    /** 超级会员等级，缺失时为 0。 */
    level: number
    /** 等级图标的 Base64 Data URL，等级为 0 或图片不可用时为 null。 */
    icon: string | null
    /** 超级会员到期日期，格式为 YYYY-MM-DD，缺失时为 null。 */
    expiresAt: string | null
  } | null
}

/**
 * 迅雷账号和超级会员收银台，仅供微应用包内主页面使用。
 * @since 迅雷客户端 >= 25.1.80
 */
export interface XunleiAccount {
  /** 需要 account.login。已登录或登录成功返回 signed_in，取消或超时返回 not_completed。 */
  login(): Promise<'signed_in' | 'not_completed'>
  /** 需要 account.read。未登录返回 null，读取失败抛出 unavailable。 */
  getProfile(): Promise<MiniappProfile | null>
  /** 需要 account.read。通知仅携带变化类型，订阅成功后返回取消监听函数。 */
  onChange(handler: (change: 'session' | 'profile') => void): Promise<() => void>
  /**
   * 仅需 account.pay。可选位置标识 position 默认为 default。
   * requested 仅表示已调起收银台，会员权益以 getProfile() 的最新结果为准。
   */
  openPayDialog(options?: { position?: string }): Promise<'requested' | 'open_failed'>
}

/** 外部引用仅用于定位资源，实际访问权限由宿主逐次校验。 */
interface ExternalRefBase {
  /** 用户授权的标识，同一授权目录的子项复用此标识。 */
  id: string
  name: string
  mode: 'read' | 'readwrite'
  /** 相对于授权根目录的子路径，根引用省略。 */
  path?: string
}

/**
 * 用户授权的外部文件。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface FileRef extends ExternalRefBase {
  kind: 'file'
}

/**
 * 用户授权的外部目录。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DirectoryRef extends ExternalRefBase {
  kind: 'directory'
}

/**
 * 外部文件或目录的授权引用，不能用系统绝对路径代替。
 * @since 迅雷客户端 >= 25.1.90
 */
export type ExternalEntryRef = FileRef | DirectoryRef

/**
 * 单次选择文件或目录。默认只读、单选，文件扩展名不带前导点。
 * @since 迅雷客户端 >= 25.1.90
 */
export type FilePickOptions = { multiple?: boolean; mode?: 'read' | 'readwrite' } & (
  { type?: 'file'; extensions?: string[] } | { type: 'directory'; extensions?: never }
)

/**
 * 本地文件或目录信息。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface FileStat {
  name: string
  kind: 'file' | 'directory'
  isSymbolicLink?: boolean
  /** 文件大小，单位为字节，目录为 null。 */
  size: number | null
  /** Unix 毫秒时间戳，无法获取时为 null。 */
  modifiedAt: number | null
}

/**
 * 本地目录的一页直接子项。沙盒条目提供 path，外部条目提供 ref，不可访问的符号链接只提供名称和类型。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DirectoryPage {
  entries: {
    name: string
    kind: 'file' | 'directory' | 'symlink'
    isSymbolicLink?: boolean
    path?: string
    ref?: ExternalEntryRef
  }[]
  /** 传给同一目录下一次查询，末页为 null。 */
  nextCursor: string | null
}

/**
 * 仅包内主页面可用。字符串表示私有沙盒内以 / 分隔的相对路径，外部文件和目录使用授权引用。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface XunleiFiles {
  /** 用户取消时返回空数组。只读需 files.read，读写需 files.read-write。 */
  pick(options: FilePickOptions & { type: 'directory' }): Promise<DirectoryRef[]>
  pick(options?: FilePickOptions & { type?: 'file' }): Promise<FileRef[]>
  pick(options: FilePickOptions): Promise<ExternalEntryRef[]>
  /** 读取当前微应用保存的根授权。 */
  listBookmarks(): Promise<ExternalEntryRef[]>
  /** 仅可撤销根授权，其下所有子项引用一并失效。 */
  forget(ref: ExternalEntryRef): Promise<void>
  /** 同步构造子项引用，不检查子项是否存在，也不扩大授权。 */
  resolve(directory: DirectoryRef, path: string, kind: 'directory'): DirectoryRef
  resolve(directory: DirectoryRef, path: string, kind?: 'file'): FileRef
  resolve(directory: DirectoryRef, path: string, kind: 'file' | 'directory'): ExternalEntryRef
  stat(target: string | ExternalEntryRef): Promise<FileStat>
  mkdir(target: string | DirectoryRef, options?: { recursive?: boolean }): Promise<void>
  /** 不能跨沙盒和外部目录移动。默认不覆盖目标。 */
  move(source: string, destination: string, options?: { overwrite?: boolean }): Promise<void>
  move(source: ExternalEntryRef, destination: ExternalEntryRef, options?: { overwrite?: boolean }): Promise<void>
  remove(target: string | ExternalEntryRef, options?: { recursive?: boolean }): Promise<void>
  /** 默认列出沙盒根目录，limit 默认 100，范围 1 到 1000。 */
  readdir(target?: string | DirectoryRef, options?: { cursor?: string; limit?: number }): Promise<DirectoryPage>
  /** 最多读取 16 MiB，较大文件使用 openRead。 */
  readFile(target: string | FileRef, options: { encoding: 'utf8' }): Promise<string>
  readFile(target: string | FileRef, options?: { encoding?: never }): Promise<Uint8Array>
  readFile(target: string | FileRef, options?: { encoding?: 'utf8' }): Promise<string | Uint8Array>
  /** 默认覆盖已有文件，父目录须已存在。 */
  writeFile(target: string | FileRef, data: string | Uint8Array, options?: { overwrite?: boolean }): Promise<void>
  /** 读取范围的偏移量和长度均按字节计算。 */
  openRead(
    target: string | FileRef,
    options?: { offset?: number; length?: number },
  ): Promise<ReadableStream<Uint8Array>>
  /** 默认覆盖已有文件，关闭流时提交。 */
  openWrite(target: string | FileRef, options?: { overwrite?: boolean }): Promise<WritableStream<Uint8Array>>
}

/**
 * 各组云盘能力独立授权，账号登录和下载任务权限不包含这些权限。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DrivePermission =
  | 'drive.files.read'
  | 'drive.files.write'
  | 'drive.files.trash'
  | 'drive.files.deletePermanently'
  | 'drive.files.download'
  | 'drive.shares.read'
  | 'drive.shares.create'
  | 'drive.shares.cancel'
  | 'drive.shareLinks.read'
  | 'drive.shareLinks.saveAs'
  | 'drive.shareLinks.subscribe'
  | 'drive.savedAs.read'
  | 'drive.savedAs.remove'
  | 'drive.uploads.create'
  | 'drive.uploads.read'
  | 'drive.uploads.manage'
  | 'drive.cloudAdd.create'
  | 'drive.cloudAdd.read'
  | 'drive.cloudAdd.remove'

/**
 * 云盘接口拒绝请求时返回的错误码。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveErrorCode =
  | 'RATE_LIMITED'
  | 'PERMISSION_DENIED'
  | 'INVALID_ARGUMENT'
  | 'UNAVAILABLE'
  | 'LOGIN_REQUIRED'
  | 'TIMEOUT'
  | 'CANCELLED'
  | 'NOT_FOUND'
  | 'PARTIAL_FAILURE'
  | 'OPERATION_DENIED'
  | 'FAILED'

/**
 * 批量操作可能部分成功。发生错误后先核对已成功的 ID，避免整批重复提交。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveError extends Error {
  code: DriveErrorCode
  details?: {
    /** RATE_LIMITED 时建议等待的毫秒数。仅 watch 并发已满时没有固定释放时间。 */
    retryAfterMs?: number
    /** 使用外部授权引用时，还会检查对应的本地文件权限。 */
    permission?: DrivePermission | 'files.read' | 'files.read-write'
    succeededIds?: string[]
    failures?: { index?: number; message: string }[]
  }
}

/**
 * 云盘分页参数。翻页时沿用原筛选和排序，切换目录或视图时重置游标。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DrivePageOptions {
  /**
   * 单页请求条数，取正整数。省略时使用客户端对应视图的默认值。
   * 部分云盘接口设有最小分页条数，实际返回条数可能超过 limit。请完整处理 items，并用 nextCursor 判断是否还有下一页。
   * 目录、视频、图片和上传默认 200，文档、转存文件事件和云添加默认 100。
   * 搜索默认 10，我的分享默认 999，分享目录默认 40，转存记录和更新记录默认 50。
   * 目录、视频、图片和上传最多请求 200 条，我的分享最多 999 条，其余最多 100 条。
   */
  limit?: number
  cursor?: string
}

/**
 * 云盘列表的一页数据。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DrivePage<T> {
  items: T[]
  /** 本页条数。 */
  count: number
  /** 底层返回的游标。即使本页为空，仍可将非空值原样传给同一查询的 cursor。空字符串表示已到末页。 */
  nextCursor: string
}

/**
 * 个人和分享目录支持的排序字段。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveSortOptions {
  sortBy?: 'modifiedTime' | 'createdTime' | 'name' | 'size'
  order?: 'asc' | 'desc'
}

/**
 * 当前目录内可筛选的文件类别。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveFileType =
  'video' | 'audio' | 'image' | 'text' | 'font' | 'subtitle' | 'installer' | 'archive' | 'bt' | 'unknown'

/**
 * 使用文件列表或搜索结果中的 ID 指定云文件或目录。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveFileLocator = { fileId: string }

/**
 * 按 ID 选择一批云文件或目录。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveFileSelection = { fileIds: string[] }

/**
 * 个人云盘中的目标目录 ID。空字符串指定云盘根目录。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveTarget = { targetDirId: string }

/**
 * 默认查根目录的直接子项。全盘分类视图不接受目录或当前目录的筛选条件。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveFileListOptions = DrivePageOptions &
  DriveSortOptions &
  (
    | { view?: 'all'; fileId?: string; types?: DriveFileType[] }
    | { view: 'video' | 'image' | 'document'; fileId?: never; types?: never }
  )

/**
 * 云文件摘要。目录的 fileId 可用于继续展开一层。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveFile {
  fileId: string
  name: string
  kind: 'folder' | 'file'
  /** 目录业务类型。SAFE 仅可查看入口信息，不能展开或编辑。FAVORITE 为流畅播入口。 */
  folderType?: string
  /** 所属空间，普通空间可能为空字符串。 */
  space?: string
  /** 字节数，未知时为 null。 */
  size: number | null
  updatedAt?: string
}

/**
 * 云文件详情，目录统计按可用信息返回。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveFileDetail extends DriveFile {
  parentId: string
  type?: DriveFileType
  mimeType?: string
  createdAt?: string
  thumbnailUrl?: string
  /** 仅 includeAccessUrl 为 true 且原文件可读时返回临时地址。过期后需带同一参数重新查询。 */
  accessUrl?: string
  fullPath?: string
  statistics?: {
    fileCount: number | null
    folderCount: number | null
    totalSize: number | null
  }
}

/**
 * 单个改名、批量添加前后缀、文本替换和逐项改名四种模式互斥。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveRenameOptions =
  | (DriveFileSelection & {
      name: string
      items?: never
      prefix?: never
      suffix?: never
      replaceFrom?: never
      replaceTo?: never
    })
  | (DriveFileSelection &
      ({ prefix: string; suffix?: string } | { suffix: string; prefix?: string }) & {
        items?: never
        name?: never
        replaceFrom?: never
        replaceTo?: never
      })
  | (DriveFileSelection & {
      replaceFrom: string
      replaceTo: string
      items?: never
      name?: never
      prefix?: never
      suffix?: never
    })
  | {
      items: (DriveFileLocator & { name: string })[]
      fileIds?: never
      name?: never
      prefix?: never
      suffix?: never
      replaceFrom?: never
      replaceTo?: never
    }

/**
 * 从个人云盘取回到本机。普通取回可用 path 指定绝对目录或云盘默认下载目录下的相对目录。
 * 普通和后台取回均不支持超级保险箱。
 * 仅包内主页面的普通取回可传 destination，指定已获读写授权的外部目录。
 * 后台取回固定使用该应用的系统临时目录，切换迅雷账号后仍共用此目录。任务不显示在普通列表，任务 ID 仅本次客户端运行有效。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveDownloadOptions = DriveFileSelection &
  (
    | { background?: boolean; path?: never; destination?: never }
    | { background?: false; path: string; destination?: never }
    | { background?: false; destination: DirectoryRef; path?: never }
  )

/**
 * 管理当前账号的个人云盘文件。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface XunleiDriveFiles {
  /** 需要 drive.files.read。默认按修改时间降序。 */
  list(options?: DriveFileListOptions): Promise<DrivePage<DriveFile>>
  /** 需要 drive.files.read。默认只查询详情，传入 includeAccessUrl: true 时同时请求原文件临时地址。 */
  detail(options: DriveFileLocator & { includeAccessUrl?: boolean }): Promise<DriveFileDetail>
  /** 需要 drive.files.read。跨目录搜索文件和文件夹，total 为可选的过滤前总数。 */
  search(options: DrivePageOptions & { keyword: string }): Promise<DrivePage<DriveFile> & { total?: number }>
  /** 需要 drive.files.read。仅包内主页面可调用，无需窗口聚焦。在迅雷中打开所在目录并高亮目标，不支持保险箱。 */
  locate(options: DriveFileLocator): Promise<void>
  /** 需要 drive.files.write。默认在根目录创建文件夹。 */
  createFolder(options: Partial<DriveTarget> & { name: string }): Promise<{ fileId: string; fullPath: string }>
  /** 需要 drive.files.write。移动到指定云目录。 */
  move(options: DriveFileSelection & DriveTarget): Promise<void>
  /** 需要 drive.files.write。复制到指定云目录。 */
  copy(options: DriveFileSelection & DriveTarget): Promise<void>
  /** 需要 drive.files.write。name 只适用于单项，批量最多 500 项。 */
  rename(options: DriveRenameOptions): Promise<void>
  /** 默认需要 drive.files.trash。permanent 为 true 时需要 drive.files.deletePermanently。 */
  remove(options: DriveFileSelection & { permanent?: boolean }): Promise<void>
  /** 需要 drive.files.download。一次最多取回 10 项。两种模式均可用 tasks.detail 查询进度，完成后用 tasks.file.access 读取。 */
  download(options: DriveDownloadOptions): Promise<{ taskIds: string[] }>
}

/**
 * 本人创建的分享摘要。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveShare {
  shareId: string
  /** 不含提取码或其他查询参数的分享地址。 */
  shareUrl: string
  /**
   * 本人分享的提取码，仅 shares.list 和 shares.create 在服务提供时返回。
   * @since 迅雷客户端 >= 25.1.90
   */
  passcode?: string
  title?: string
  status?: string
  expiresAt?: string
}

/**
 * 指定一个分享链接或分享 ID，受保护的分享可附带提取码。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveShareLocator = ({ shareId: string; shareUrl?: never } | { shareUrl: string; shareId?: never }) & {
  passcode?: string
}

/**
 * 同一批分享统一使用 ID 或链接。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveShareSelection = { shareIds: string[]; shareUrls?: never } | { shareUrls: string[]; shareIds?: never }

/**
 * 分享详情，当前账号与分享相关的状态按可用信息返回。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveShareDetail extends Omit<DriveShare, 'passcode'> {
  sharerName?: string
  hasRestored?: boolean
  hasSubscribed?: boolean
  isOwner?: boolean
  createdAt?: string
  remainingExtractCount?: number
}

/**
 * 管理当前账号发布的分享。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface XunleiDriveShares {
  /** 需要 drive.shares.read。可查询本人创建的所有分享，包括链接和提取码。 */
  list(options?: DrivePageOptions): Promise<DrivePage<DriveShare>>
  /** 需要 drive.shares.create。返回本次分享的链接和可用的提取码。多个文件合成一份分享，有效天数和转存次数均为正整数或 -1，默认 -1 表示不限。 */
  create(options: DriveFileSelection & { expirationDays?: number; saveAsLimit?: number }): Promise<DriveShare>
  /** 需要 drive.shares.cancel。按分享 ID 或链接撤销本人指定的分享。 */
  cancel(options: DriveShareSelection): Promise<void>
}

/**
 * 分享范围内的文件摘要，完整路径从分享根目录开始。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveSharedFile extends DriveFile {
  fullPath: string
}

/**
 * 分享内文件详情，父目录 ID 仅描述分享范围。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveSharedFileDetail extends DriveSharedFile {
  parentId: string
  thumbnailUrl?: string
  createdAt?: string
}

/**
 * 将整份分享或按分享内文件 ID 选定的内容转存至个人云盘。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveSaveAsOptions = DriveShareLocator &
  Partial<DriveTarget> &
  ({ all: true; selectedFileIds?: never } | { selectedFileIds: string[]; all?: never })

/**
 * 一次转存可能拆成多组。submitted 表示后台已受理，done 表示该组已完成。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveSaveAsResult {
  items: ({ state: 'submitted'; taskId: string } | { state: 'done' })[]
}

/**
 * 在指定分享的范围内浏览、转存或订阅。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface XunleiDriveShareLinks {
  /** 需要 drive.shareLinks.read。省略目录时查分享根目录，省略排序时沿用分享顺序。 */
  list(
    options: DriveShareLocator & Partial<DriveFileLocator> & DrivePageOptions & DriveSortOptions,
  ): Promise<DrivePage<DriveSharedFile>>
  /** 需要 drive.shareLinks.read。按分享内文件 ID 查询文件或目录。 */
  detail(options: DriveShareLocator & DriveFileLocator): Promise<DriveSharedFileDetail>
  /** 需要 drive.shareLinks.read。只传分享时查询分享属性。 */
  detail(options: DriveShareLocator & { fileId?: never }): Promise<DriveShareDetail>
  /** 需要 drive.shareLinks.saveAs。转存受理状态按分组返回。 */
  saveAs(options: DriveSaveAsOptions): Promise<DriveSaveAsResult>
  /** 需要 drive.shareLinks.subscribe。按分享 ID 去重后最多 100 份。 */
  subscribe(options: DriveShareSelection): Promise<void>
  /** 需要 drive.shareLinks.subscribe。取消订阅分享更新。 */
  unsubscribe(options: DriveShareSelection): Promise<void>
}

/**
 * 转存记录摘要，savedAsId 标识本人的记录，shareId 标识原分享。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveSavedAsRecord {
  savedAsId: string
  shareId: string
  /** 原分享地址，不含提取码或其他查询参数。 */
  shareUrl: string
  /**
   * 原分享的提取码，转存记录、有更新的记录及记录详情在服务提供时返回。
   * @since 迅雷客户端 >= 25.1.90
   */
  passcode?: string
  title?: string
  updatedAt?: string
  hasRestored?: boolean
  hasSubscribed?: boolean
  hasUpdates?: boolean
}

/**
 * 转存记录详情，未读状态按服务端提供的时间判断。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveSavedAsDetail extends DriveSavedAsRecord {
  sharerName?: string
  status?: string
  createdAt?: string
  reviewedAt?: string
  unread?: boolean
}

/**
 * 已转存文件事件不返回 savedAsId。有文件信息时，使用 file.fileId 定位个人云盘文件。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveSavedAsFileEvent {
  createdAt?: string
  file?: DriveFile
}

/**
 * 转存记录、有更新和已转存文件使用独立游标。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface XunleiDriveSavedAs {
  /** 需要 drive.savedAs.read。files 视图返回文件事件。 */
  list(options: DrivePageOptions & { view: 'files' }): Promise<DrivePage<DriveSavedAsFileEvent>>
  /** 需要 drive.savedAs.read。records（默认）和 updated 均返回含 savedAsId 的记录，updated 只查有更新的记录。 */
  list(options?: DrivePageOptions & { view?: 'records' | 'updated' }): Promise<DrivePage<DriveSavedAsRecord>>
  /** 需要 drive.savedAs.read。按原分享的 shareId 查询转存记录详情。 */
  detail(options: { shareId: string }): Promise<DriveSavedAsDetail>
  /** 需要 drive.savedAs.remove。只清理转存记录，保留云文件和原分享。 */
  remove(options: { savedAsIds: string[] }): Promise<void>
}

/**
 * 上传状态，完成和失败会结束本次等待。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveUploadState = 'wait' | 'running' | 'pause' | 'done' | 'error'

/**
 * 本机上传任务摘要。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveUpload {
  uploadId: string
  parentUploadId?: string
  name: string
  isDirectory: boolean
  state: DriveUploadState
  /** 字节数。 */
  size?: number
  /** 上传百分比，完成时为 100。 */
  progress?: number
  /** 上传速度，单位 MiB/s。 */
  speed?: number
}

/**
 * 上传详情仅公开云端位置，目录任务可包含子项错误。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveUploadDetail extends DriveUpload {
  uploadedSize: number | null
  totalCount?: number
  uploadedCount?: number
  cloudFileId?: string
  cloudFullPath?: string
  createdAt?: string
  completedAt?: string
  errorMessage?: string
  fileErrors?: { message: string }[]
}

/**
 * 默认查询上传中页签。传入目录任务 ID 可查询本机子任务。要查看云端目录层级和空文件夹，请使用 drive.files.list。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveUploadListOptions extends DrivePageOptions {
  uploadId?: string
  /** 选择上传中或已完成页签。单项任务状态由返回值中的 state 表示。 */
  status?: 'uploading' | 'uploaded'
}

/**
 * 省略 sources 时由用户在宿主选择文件或目录，默认选文件。
 * sources 每批只能传沙盒相对路径或已授权的外部引用，两者不能混用。不接受本机绝对路径。
 * 省略 targetDirId 或传入空字符串时，上传到个人云盘根目录。
 * 不支持向超级保险箱上传。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveUploadCreateOptions = Partial<DriveTarget> &
  ({ kind?: 'file' | 'directory'; sources?: never } | { sources: string[] | ExternalEntryRef[]; kind?: never })

/**
 * 上传任务可按 ID 选择，也可明确指定全部适用的任务。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveUploadSelection = { uploadIds: string[]; all?: never } | { all: true; uploadIds?: never }

/**
 * 清理已完成记录时默认保留文件，仅指定记录可同时把关联文件移入回收站。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveUploadRemoveOptions =
  | { uploadIds: string[]; all?: never; fileAction?: 'keep' | 'trash' | 'deletePermanently' }
  | { all: true; uploadIds?: never; fileAction?: 'keep' | 'deletePermanently' }

/**
 * 单次等待的超时时间，单位为秒。默认 60 秒，超时只结束等待。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveWatchOptions {
  timeout?: number
}

/**
 * 查询和控制当前账号在本机的云盘上传任务。已识别的保险箱任务不予展示或控制。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface XunleiDriveUploads {
  /** 需要 drive.uploads.create，仅包内主页面可调用，无需窗口聚焦。沙盒路径和已授权的外部引用须分批上传，均无需再次确认。外部引用还需 files.read 或 files.read-write。省略 sources 时打开选择器。 */
  create(options?: DriveUploadCreateOptions): Promise<{ uploadIds: string[] }>
  /** 需要 drive.uploads.read。按上传中或已完成页签查询，单条任务的状态见返回值中的 state。 */
  list(options?: DriveUploadListOptions): Promise<DrivePage<DriveUpload>>
  /** 需要 drive.uploads.read。立即查询单项状态和云端位置。 */
  detail(options: { uploadId: string }): Promise<DriveUploadDetail>
  /** 需要 drive.uploads.read。等待完成或失败，只返回一次结果。 */
  watch(options: DriveWatchOptions & { uploadId: string }): Promise<DriveUploadDetail & { state: 'done' | 'error' }>
  /** 需要 drive.uploads.manage。暂停上传。 */
  pause(options: DriveUploadSelection): Promise<void>
  /** 需要 drive.uploads.manage。继续已暂停任务、启动等待任务或重试失败任务。 */
  resume(options: DriveUploadSelection): Promise<void>
  /** 需要 drive.uploads.manage。取消未完成的任务。 */
  cancel(options: DriveUploadSelection): Promise<void>
  /** 需要 drive.uploads.manage。处置关联文件时还需 drive.files.trash 或 drive.files.deletePermanently。 */
  remove(options: DriveUploadRemoveOptions): Promise<void>
}

/**
 * 云添加状态，完成和失败会结束本次等待。
 * @since 迅雷客户端 >= 25.1.90
 */
export type DriveCloudAddState = 'wait' | 'running' | 'done' | 'error'

/**
 * 云添加任务摘要。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveCloudAdd {
  cloudAddId: string
  name: string
  state: DriveCloudAddState
  progress?: number
  size?: number
}

/**
 * 云添加父任务详情，失败时按可用信息返回任务错误。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveCloudAddDetail extends DriveCloudAdd {
  createdAt?: string
  updatedAt?: string
  errorMessage?: string
}

/**
 * 按客户端页签查询，默认 all（全部记录）。adding（添加中）包含等待、运行和失败的任务。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveCloudAddListOptions extends DrivePageOptions {
  status?: 'all' | 'adding'
  /** 按更新时间排序，默认降序。 */
  order?: 'asc' | 'desc'
}

/**
 * 每批最多 10 个不同的下载链接，仅单链接可命名。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface DriveCloudAddCreateOptions extends Partial<DriveTarget> {
  urls: string[]
  name?: string
}

/**
 * 直接将下载链接对应的资源添加到云盘。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface XunleiDriveCloudAdd {
  /** 需要 drive.cloudAdd.create。禁止包含账号密码的 FTP 或 FTPS 链接。 */
  create(options: DriveCloudAddCreateOptions): Promise<{ cloudAddIds: string[] }>
  /** 需要 drive.cloudAdd.read。按页签读取任务，单条任务的状态见返回值中的 state。 */
  list(options?: DriveCloudAddListOptions): Promise<DrivePage<DriveCloudAdd>>
  /** 需要 drive.cloudAdd.read。立即查询单个任务的状态和失败原因。 */
  detail(options: { cloudAddId: string }): Promise<DriveCloudAddDetail>
  /** 需要 drive.cloudAdd.read。等待完成或失败，只返回一次结果。 */
  watch(options: DriveWatchOptions & { cloudAddId: string }): Promise<DriveCloudAddDetail & { state: 'done' | 'error' }>
  /** 需要 drive.cloudAdd.remove。默认只清记录，永久删除关联文件还需 drive.files.deletePermanently。 */
  remove(options: { cloudAddIds: string[]; fileAction?: 'keep' | 'deletePermanently' }): Promise<void>
}

/**
 * 当前登录账号的云盘能力，每次调用都校验所需权限。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface XunleiDrive {
  files: XunleiDriveFiles
  shares: XunleiDriveShares
  shareLinks: XunleiDriveShareLinks
  savedAs: XunleiDriveSavedAs
  uploads: XunleiDriveUploads
  cloudAdd: XunleiDriveCloudAdd
}

/**
 * 事件脚本不可定位云盘文件或创建上传任务，下载时只能使用默认目录或传入 path。
 * @since 迅雷客户端 >= 25.1.90
 */
export interface XunleiScriptDrive extends Omit<XunleiDrive, 'files' | 'uploads'> {
  files: Omit<XunleiDriveFiles, 'download' | 'locate'> & {
    download(options: Extract<DriveDownloadOptions, { destination?: never }>): Promise<{ taskIds: string[] }>
  }
  uploads: Omit<XunleiDriveUploads, 'create'>
}

export interface Xunlei {
  /**
   * 迅雷账号和超级会员收银台，仅包内主页面可用。
   * @since 迅雷客户端 >= 25.1.80
   */
  account: XunleiAccount
  /**
   * 云盘文件、分享、转存、上传和云添加。调用前检查旧宿主是否提供该方法。
   * @since 迅雷客户端 >= 25.1.90
   */
  drive: XunleiDrive
  /**
   * 私有沙盒与用户授权的外部文件和目录，仅包内主页面可用。
   * @since 迅雷客户端 >= 25.1.90
   */
  files: XunleiFiles
  /** 微应用信息（只读）。 */
  info: XunleiInfo
  /**
   * 原生网络请求功能，适用于微应用浏览器运行时的内置网络请求能力无法满足需求的场景。
   * @since 迅雷客户端 >= 25.1.70
   */
  request: typeof globalThis.fetch &
    ((
      ...args: [...Parameters<typeof globalThis.fetch>, options?: NativeRequestOptions]
    ) => ReturnType<typeof globalThis.fetch>)
  /** 日志接口。 */
  logger: XunleiLogger
  /** 设置接口。 */
  settings: XunleiSettings
  /** 键值对存储接口。 */
  storage: XunleiStorage
  /** 页面和事件脚本均可用的任务管理接口；调用受对应任务权限控制。 */
  tasks: XunleiMiniappTasks
  /** 事件注册接口。 */
  events: XunleiEvents
  /** 运行时能力接口。 */
  runtime: XunleiRuntime
  /** 宿主环境、UI 与播放器接口。 */
  host: XunleiHost
}

// ─── 其他类型 ────────────────────────────────────────────────────

export interface MiniappInfo {
  id: string
  name: string
  version: string
  root?: string
  entry?: MiniappEntryManifest
  dev?: boolean
}

export type MessageError = Error

/** 用户可见错误的构造接口；微应用抛出此类错误后，宿主可通过轻提示展示错误消息。 */
export interface MessageErrorConstructor {
  new (message?: string): MessageError
  (message?: string): MessageError
}

declare global {
  const xunlei: Xunlei
  const MessageError: MessageErrorConstructor
}
