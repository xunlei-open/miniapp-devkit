import type { MiniappArgs, MiniappOpenArgs, XunleiRuntime } from '../src/index'

/** 普通启动可以为空，带参启动和再次唤起都能按来源确定文件标识。 */
export async function checkRuntimeArgs(runtime: XunleiRuntime) {
  const initial: MiniappArgs = await runtime.getArgs()
  const empty: MiniappArgs = {}
  const drive: MiniappOpenArgs = { from: 'drive', fileId: 'file-1' }
  if (initial.from === 'task') {
    const taskId: string = initial.taskId
    const fileIndex: number = initial.fileIndex
    void [taskId, fileIndex]
  } else if (initial.from === 'drive') {
    const fileId: string = initial.fileId
    void fileId
  }
  const unsubscribe: () => void = await runtime.onNewArgs(async (args) => {
    const id: string = args.from === 'drive' ? args.fileId : args.taskId
    void id
  })
  unsubscribe()
  const globalArgs: MiniappArgs = await xunlei.runtime.getArgs()
  return { initial, empty, drive, globalArgs }
}

/** 打开参数不能混用不同来源的字段，也不能通过 runtime.args 读取。 */
export function checkInvalidRuntimeArgs(runtime: XunleiRuntime) {
  // @ts-expect-error 任务来源必须包含 fileIndex。
  const missingIndex: MiniappOpenArgs = { from: 'task', taskId: 'task-1' }
  // @ts-expect-error 任务来源必须包含 taskId。
  const missingTask: MiniappOpenArgs = { from: 'task', fileIndex: 0 }
  // @ts-expect-error 云盘来源必须包含 fileId。
  const missingFile: MiniappOpenArgs = { from: 'drive' }
  // @ts-expect-error 云盘文件 ID 必须是字符串。
  const numericFile: MiniappOpenArgs = { from: 'drive', fileId: 1 }
  // @ts-expect-error 云盘来源不接受任务文件下标。
  const mixed: MiniappOpenArgs = { from: 'drive', fileId: 'file-1', fileIndex: 0 }
  // @ts-expect-error 当前不支持其它来源。
  const otherSource: MiniappOpenArgs = { from: 'url', taskId: 'task-1', fileIndex: 0 }
  // @ts-expect-error 文件下标必须是数字。
  const stringIndex: MiniappOpenArgs = { from: 'task', taskId: 'task-1', fileIndex: '0' }
  // @ts-expect-error 参数不能省略来源。
  const missingSource: MiniappArgs = { taskId: 'task-1', fileIndex: 0 }
  // @ts-expect-error 初始参数通过异步方法读取。
  void runtime.args
  return { missingIndex, missingTask, missingFile, numericFile, mixed, otherSource, stringIndex, missingSource }
}
