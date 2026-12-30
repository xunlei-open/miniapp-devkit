import type { DriveError, DriveFile, DrivePage, MiniappPermission, XunleiScriptDrive } from '../src/index'

/** 验证清单仅接受按业务划分的云盘权限。 */
export const drivePermissions: MiniappPermission[] = [
  'drive.files.read',
  'drive.files.write',
  'drive.files.trash',
  'drive.files.deletePermanently',
  'drive.files.download',
  'drive.shares.read',
  'drive.shares.create',
  'drive.shares.cancel',
  'drive.shareLinks.read',
  'drive.shareLinks.saveAs',
  'drive.shareLinks.subscribe',
  'drive.savedAs.read',
  'drive.savedAs.remove',
  'drive.uploads.create',
  'drive.uploads.read',
  'drive.uploads.manage',
  'drive.cloudAdd.create',
  'drive.cloudAdd.read',
  'drive.cloudAdd.remove',
  // @ts-expect-error 无全盘通用权限。
  'drive.read',
]

/** 检查目录分页、四种改名方式和本机取回的边界。 */
export async function checkDriveFiles() {
  const { files } = xunlei.drive
  const first: DrivePage<DriveFile> = await files.list()
  await files.list({ fileId: 'F1', types: ['video'], sortBy: 'modifiedTime', order: 'desc', cursor: first.nextCursor })
  await files.list({ view: 'document' })
  const file = await files.detail({ fileId: 'F1' })
  const preview = await files.detail({ fileId: file.fileId, includeAccessUrl: true })
  const accessUrl: string | undefined = preview.accessUrl
  void accessUrl
  await files.detail({ fileId: 'F1', includeAccessUrl: false })
  // @ts-expect-error 仅布尔值可请求原文件临时地址。
  await files.detail({ fileId: 'F1', includeAccessUrl: 'true' })
  // @ts-expect-error 列表不返回原文件临时地址。
  void first.items[0]?.accessUrl
  // @ts-expect-error 详情只接受单个文件 ID。
  await files.detail({ fileIds: ['F1'] })
  const folderType: string | undefined = first.items[0]?.folderType
  const space: string | undefined = file.space
  if (folderType === 'SAFE' || space === 'SPACE_SAFE') return
  await files.search({ keyword: file.name })
  await files.locate({ fileId: file.fileId })
  // @ts-expect-error 定位不接受保险箱密码。
  await files.locate({ fileId: file.fileId, password: 'sample' })
  const { fileId } = await files.createFolder({ name: '文档' })
  await files.move({ fileIds: ['F1'], targetDirId: fileId })
  await files.copy({ fileIds: ['F1'], targetDirId: '' })
  await files.rename({ fileIds: ['F1'], name: '新文件' })
  await files.rename({ fileIds: [fileId], prefix: '旧', suffix: '备份' })
  await files.rename({ fileIds: ['F1'], replaceFrom: '旧', replaceTo: '' })
  await files.rename({ items: [{ fileId, name: '整理' }] })
  await files.remove({ fileIds: ['F1'], permanent: true })
  const { taskIds } = await files.download({ fileIds: [fileId] })
  const background = await files.download({ fileIds: [fileId], background: true })
  const [id] = background.taskIds
  if (!id) throw new Error('未取得下载任务 ID')
  const task = await xunlei.tasks.detail({ id })
  if (task.type === 'single' && task.status === 'done') {
    await xunlei.tasks.file.access({ taskId: task.id, fileIndex: 0 })
  }
  // @ts-expect-error 后台开关只接受布尔值。
  await files.download({ fileIds: [fileId], background: 'true' })
  // @ts-expect-error 后台取回只写入宿主临时目录。
  await files.download({ fileIds: [fileId], background: true, path: '归档' })
  await files.download({ fileIds: [fileId], background: false, path: '归档' })
  await files.download({ fileIds: [fileId], path: 'C:/downloads' })
  await files.download({ fileIds: [fileId], path: '归档' })
  // @ts-expect-error 云端目录只用 ID 定位。
  await files.list({ path: '/备份' })
  // @ts-expect-error 文件 ID 不能混用云端路径。
  await files.detail({ fileId, path: '/备份' })
  // @ts-expect-error 移动目标是目录 ID。
  await files.move({ fileIds: [fileId], targetDir: '/备份' })
  // @ts-expect-error 逐项改名也只接受文件 ID。
  await files.rename({ items: [{ path: '/备份', name: '归档' }] })
  // @ts-expect-error 下载来源只接受云端 ID。
  await files.download({ paths: ['/资料.txt'], path: '归档' })
  // @ts-expect-error 全盘分类不能限定当前目录。
  await files.list({ view: 'video', fileId })
  // @ts-expect-error 跨目录分类和目录筛选互斥。
  await files.list({ view: 'image', types: ['video'] })
  // @ts-expect-error 文件必须指定定位条件。
  await files.detail({})
  // @ts-expect-error 复制必须指定目标。
  await files.copy({ fileIds: [fileId] })
  // @ts-expect-error 规则改名和逐项改名互斥。
  await files.rename({ items: [{ fileId, name: '整理' }], prefix: '旧' })
  // @ts-expect-error 本机下载路径的字段名是 path。
  await files.download({ fileIds: [fileId], localDir: 'C:/downloads' })
  // @ts-expect-error 选择外部目录统一使用 xunlei.files.pick。
  await files.download({ fileIds: [fileId], pickDirectory: true })
  return taskIds
}

/** 主页面可直接上传沙盒文件和目录，也可以复用外部授权。 */
export async function checkDriveLocalSources() {
  const { files, drive } = xunlei
  const [directory] = await files.pick({ type: 'directory', mode: 'readwrite' })
  const [file] = await files.pick({ extensions: ['txt'] })
  if (!directory || !file) return
  const subdir = files.resolve(directory, '子目录', 'directory')
  await drive.uploads.create()
  await drive.uploads.create({ sources: ['报告.txt', '归档'], targetDirId: 'D1' })
  await drive.uploads.create({ sources: [file, directory, subdir], targetDirId: 'D1' })
  // @ts-expect-error 沙盒路径和外部授权引用必须分批上传。
  await drive.uploads.create({ sources: ['报告.txt', file] })
  await drive.files.download({ fileIds: ['F1'], destination: directory })
  await drive.files.download({ fileIds: ['F1'], destination: subdir })
  // @ts-expect-error 后台取回不能改用已授权的外部目录。
  await drive.files.download({ fileIds: ['F1'], background: true, destination: directory })
  // @ts-expect-error 上传的目标只接受目录 ID。
  await drive.uploads.create({ sources: ['报告.txt'], targetDir: '/备份' })
  // @ts-expect-error 宿主选择器和指定来源互斥。
  await drive.uploads.create({ kind: 'file', sources: [file] })
  // @ts-expect-error 上传引用需要由文件授权接口提供完整字段。
  await drive.uploads.create({ sources: [{ id: 'F1' }] })
  // @ts-expect-error 文件不能作为下载目录。
  await drive.files.download({ fileIds: ['F1'], destination: file })
  // @ts-expect-error 下载路径和授权目录互斥。
  await drive.files.download({ fileIds: ['F1'], path: '归档', destination: directory })
  // @ts-expect-error 授权目录不能用字符串代替。
  await drive.files.download({ fileIds: ['F1'], destination: '归档' })
  const script: XunleiScriptDrive = drive
  // @ts-expect-error 事件脚本没有文件授权接口。
  await script.files.download({ fileIds: ['F1'], destination: directory })
}

/** 检查分享属性、分享内文件及转存记录和事件的返回类型。 */
export async function checkDriveShares() {
  const { shares, shareLinks, savedAs } = xunlei.drive
  const page = await shares.list({ limit: 10 })
  const code: string | undefined = page.items[0]?.passcode
  const { shareId, shareUrl, passcode } = await shares.create({ fileIds: ['F1'], expirationDays: -1, saveAsLimit: 2 })
  await shareLinks.list({ shareUrl, passcode })
  const detail = await shareLinks.detail({ shareId, passcode })
  const owner: boolean | undefined = detail.isOwner
  // @ts-expect-error 分享链接详情不会回传提取码。
  void detail.passcode
  const path: string = (await shareLinks.detail({ shareId, fileId: 'F1' })).fullPath
  const result = await shareLinks.saveAs({ shareId, selectedFileIds: ['F1'], targetDirId: 'D1' })
  // @ts-expect-error 分享内路径仅用于展示。
  await shareLinks.saveAs({ shareId, selectedPaths: [path] })
  // @ts-expect-error 分享详情不能按文件路径查询。
  await shareLinks.detail({ shareId, path })
  // @ts-expect-error 创建分享只接受云端 ID。
  await shares.create({ paths: [path] })
  for (const item of result.items) {
    if (item.state === 'submitted') {
      const id: string = item.taskId
    } else {
      // @ts-expect-error 已完成的组无需后台任务 ID。
      void item.taskId
    }
  }
  await shareLinks.subscribe({ shareUrls: [shareUrl] })
  await shareLinks.unsubscribe({ shareIds: [shareId] })
  await shares.cancel({ shareIds: [shareId] })
  await shares.cancel({ shareUrls: [shareUrl] })
  // @ts-expect-error 撤销时必须指定分享。
  await shares.cancel({ all: true })
  const records = await savedAs.list()
  const updated = await savedAs.list({ view: 'updated' })
  const events = await savedAs.list({ view: 'files' })
  const id: string | undefined = events.items[0]?.file?.fileId
  const record = updated.items[0] ?? records.items[0]
  if (record) {
    const saved = await savedAs.detail({ shareId: record.shareId })
    await shareLinks.list({ shareUrl: record.shareUrl, passcode: record.passcode })
    await shareLinks.detail({ shareId: saved.shareId, passcode: saved.passcode })
    // @ts-expect-error 记录 ID 用于清理，详情按分享 ID 查询。
    await savedAs.detail({ savedAsId: record.savedAsId })
    await savedAs.remove({ savedAsIds: [record.savedAsId] })
  }
  // @ts-expect-error 分享 ID 与 URL 二选一。
  await shareLinks.detail({ shareId, shareUrl })
  // @ts-expect-error 批量订阅不可混合两类定位条件。
  await shareLinks.subscribe({ shareIds: [shareId], shareUrls: [shareUrl] })
  // @ts-expect-error 转存全部时不能再指定部分文件。
  await shareLinks.saveAs({ shareId, all: true, selectedFileIds: ['F1'] })
  // @ts-expect-error 转存记录没有文件事件字段。
  void records.items[0]?.file
  // @ts-expect-error files 视图不返回转存记录 ID。
  void events.items[0]?.savedAsId
  // @ts-expect-error 已转存文件事件不返回原分享提取码。
  void events.items[0]?.passcode
  // @ts-expect-error 清理转存记录不能处置文件。
  await savedAs.remove({ savedAsIds: ['S1'], fileAction: 'trash' })
}

/** 验证任务 ID 的作用域、终态和清理记录时的关联文件选项。 */
export async function checkDriveTransfers(error: DriveError) {
  if (error.code === 'PERMISSION_DENIED' && error.details?.permission === 'files.read') {
    const permission: MiniappPermission = error.details.permission
  }
  if (error.code === 'RATE_LIMITED') {
    const retryAfterMs: number | undefined = error.details?.retryAfterMs
  }
  const { uploads, cloudAdd } = xunlei.drive
  const { uploadIds } = await uploads.create({ kind: 'directory', targetDirId: 'F1' })
  const uploadId = uploadIds[0]!
  await uploads.list({ status: 'uploading', uploadId })
  // @ts-expect-error 上传列表只接受客户端的两个页签。
  await uploads.list({ status: 'all' })
  // @ts-expect-error 单项任务状态不作为列表筛选参数。
  await uploads.list({ status: 'running' })
  const detail = await uploads.detail({ uploadId })
  await uploads.pause({ uploadIds })
  await uploads.resume({ all: true })
  const uploadState: 'done' | 'error' = (await uploads.watch({ uploadId, timeout: 60 })).state
  await uploads.cancel({ uploadIds })
  await uploads.remove({ uploadIds, fileAction: 'trash' })
  await uploads.remove({ all: true, fileAction: 'deletePermanently' })
  const { cloudAddIds } = await cloudAdd.create({ urls: ['https://example.com/a.zip'], targetDirId: '' })
  // @ts-expect-error 云添加目标统一为 targetDirId。
  await cloudAdd.create({ urls: ['https://example.com/a.zip'], cloudDir: '/' })
  const cloudAddId = cloudAddIds[0]!
  const all = await cloudAdd.list({ status: 'all' })
  const states: ('wait' | 'running' | 'done' | 'error')[] = all.items.map((item) => item.state)
  await cloudAdd.list({ status: 'adding', order: 'desc' })
  // @ts-expect-error 单条任务的状态不能用作列表页签。
  await cloudAdd.list({ status: states[0]! })
  const cloudDetail = await cloudAdd.detail({ cloudAddId })
  const message: string | undefined = cloudDetail.errorMessage
  // @ts-expect-error 云添加详情只返回父任务信息。
  void cloudDetail.fileErrors
  const cloudState: 'done' | 'error' = (await cloudAdd.watch({ cloudAddId })).state
  await cloudAdd.remove({ cloudAddIds })
  if (error.code === 'PARTIAL_FAILURE') {
    const succeeded: string[] | undefined = error.details?.succeededIds
  }
  // @ts-expect-error 禁止直接传入任意本机路径。
  await uploads.create({ paths: ['C:/private.txt'] })
  // @ts-expect-error 详情不向微应用暴露本机路径。
  void detail.localPath
  // @ts-expect-error 同一批上传不能混用指定任务和全部任务。
  await uploads.resume({ all: true, uploadIds })
  // @ts-expect-error 清理全部记录时不能选择移入回收站。
  await uploads.remove({ all: true, fileAction: 'trash' })
  // @ts-expect-error 云添加记录没有移入回收站选项。
  await cloudAdd.remove({ cloudAddIds, fileAction: 'trash' })
  // @ts-expect-error 云添加需要单独的任务 ID。
  await cloudAdd.detail({ uploadId })
  // @ts-expect-error 状态查询只由宿主内部使用。
  await uploads.status({ uploadId })
}

/** 事件脚本可以查询任务和指定下载路径，不能创建上传任务。 */
export async function checkScriptDrive(drive: XunleiScriptDrive = xunlei.drive) {
  const { accessUrl } = await drive.files.detail({ fileId: 'F1', includeAccessUrl: true })
  void accessUrl
  await drive.uploads.list({ status: 'uploaded' })
  await drive.files.download({ fileIds: ['F1'] })
  await drive.files.download({ fileIds: ['F1'], path: '归档' })
  await drive.files.download({ fileIds: ['F1'], background: true })
  // @ts-expect-error 事件脚本的后台取回也不能指定路径。
  await drive.files.download({ fileIds: ['F1'], background: true, path: '归档' })
  // @ts-expect-error 事件脚本不能调用云盘定位。
  await drive.files.locate({ fileId: 'F1' })
  // @ts-expect-error 上传选择器仅主页面可用。
  await drive.uploads.create()
  // @ts-expect-error 指定沙盒来源也不能在事件脚本中上传。
  await drive.uploads.create({ sources: ['报告.txt'] })
}

/** 云盘只开放保险箱入口信息，文件操作与上传控制均不接受密码。 */
export async function checkSafeBox(password: string) {
  const { files, uploads } = xunlei.drive
  const fileIds = ['file']
  // @ts-expect-error 云盘不接收保险箱密码。
  await files.list({ fileId: 'folder', password })
  // @ts-expect-error 云盘不接收保险箱密码。
  await files.detail({ fileId: 'file', password })
  // @ts-expect-error 云盘不接收保险箱密码。
  await files.createFolder({ targetDirId: 'folder', name: 'name', password })
  // @ts-expect-error 云盘不接收保险箱密码。
  await files.rename({ items: [{ fileId: 'file', name: 'new' }], password })
  // @ts-expect-error 云盘不接收保险箱密码。
  await files.copy({ fileIds, targetDirId: 'folder', password })
  // @ts-expect-error 云盘不接收保险箱密码。
  await files.move({ fileIds, targetDirId: '', password })
  // @ts-expect-error 云盘不接收保险箱密码。
  await files.remove({ fileIds, permanent: true, password })
  // @ts-expect-error 云盘不接收保险箱密码。
  await files.download({ fileIds, password })
  // @ts-expect-error 云盘不接收保险箱密码。
  await uploads.create({ targetDirId: 'folder', sources: ['doc.txt'], password })
  // @ts-expect-error 云盘不接收保险箱密码。
  await uploads.resume({ uploadIds: ['upload'], password })
  // @ts-expect-error 云盘不接收保险箱密码。
  await uploads.remove({ all: true, fileAction: 'deletePermanently', password })
  // @ts-expect-error 全盘视图不提供保险箱验密。
  await files.list({ view: 'video', password })
  // @ts-expect-error 暂停本机任务不需要保险箱密码。
  await uploads.pause({ all: true, password })
  // @ts-expect-error 分享文件无保险箱密码参数。
  await xunlei.drive.shares.create({ fileIds, password })
}
