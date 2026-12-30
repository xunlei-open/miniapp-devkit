import type { DirectoryRef, ExternalEntryRef, FileRef, MiniappPermission } from '../src/index'

/** 文件权限限制申请范围，是否能访问指定的外部资源还取决于用户授权。 */
export const filePermissions: MiniappPermission[] = [
  'files.read',
  'files.read-write',
  // @ts-expect-error 读写模式名和权限名不同。
  'files.readwrite',
]

/** 验证选择器类型推导、根授权和子项，以及读写 API 的返回类型。 */
export async function checkLocalFiles() {
  const { files } = xunlei
  const folders: DirectoryRef[] = await files.pick({ type: 'directory', mode: 'readwrite' })
  const selected: FileRef[] = await files.pick({ multiple: true, extensions: ['txt'] })
  const bookmarks: ExternalEntryRef[] = await files.listBookmarks()
  const [dir] = folders
  if (!dir) return
  const child: DirectoryRef = files.resolve(dir, '文档', 'directory')
  const note: FileRef = files.resolve(child, '笔记.txt')
  await files.mkdir(child, { recursive: true })
  await files.writeFile(note, '正文')
  const text: string = await files.readFile(note, { encoding: 'utf8' })
  const bytes: Uint8Array = await files.readFile(note)
  await files.writeFile('备份.txt', bytes, { overwrite: false })
  const input: ReadableStream<Uint8Array> = await files.openRead(note, { offset: 1, length: 2 })
  const output: WritableStream<Uint8Array> = await files.openWrite('片段.bin')
  await input.pipeTo(output)
  const page = await files.readdir(child, { limit: 10 })
  if (page.nextCursor) await files.readdir(child, { cursor: page.nextCursor })
  for (const entry of page.entries) {
    if (entry.ref?.kind === 'file') await files.readFile(entry.ref)
  }
  const size: number | null = (await files.stat(note)).size
  await files.move('备份.txt', '历史.txt')
  await files.move(note, files.resolve(child, '存档.txt'))
  await files.remove(child, { recursive: true })
  await files.forget(dir)
  // @ts-expect-error 选择目录时不能过滤文件扩展名。
  await files.pick({ type: 'directory', extensions: ['txt'] })
  // @ts-expect-error 文件引用没有子项。
  files.resolve(note, '子项.txt')
  // @ts-expect-error 目录不能作为文件读取。
  await files.readFile(dir)
  // @ts-expect-error 不支持跨沙盒和外部目录移动。
  await files.move('备份.txt', note)
  // @ts-expect-error 只接受 utf8 编码。
  await files.readFile(note, { encoding: 'base64' })
}
