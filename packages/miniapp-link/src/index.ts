import { detectVersion, meetsMinimum } from './detect'
import { dismissDialog, showDialog } from './dialog'
import { createRequest, type LaunchOptions } from './protocol'

export type { LaunchOptions }

let latest = 0

/** 在用户点击时调用。Promise 仅代表已展示引导或被后续调用取代，不代表客户端安装结果。 */
export async function launch(options: LaunchOptions): Promise<void> {
  const request = createRequest(options)
  const id = ++latest
  dismissDialog()
  if (!/Windows NT/i.test(navigator.userAgent)) {
    showDialog(request, 'unsupported')
    return
  }

  const version = await detectVersion()
  if (id !== latest) return
  if (version === 'unreachable') {
    showDialog(request, 'missing')
  } else if (!meetsMinimum(version, request.minimum)) {
    showDialog(request, 'upgrade', version)
  } else {
    showDialog(request, 'ready')
  }
}
