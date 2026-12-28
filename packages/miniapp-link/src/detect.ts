// 迅雷网页下载 SDK 默认 PID 对应的固定版本查询参数，无需传递站点或微应用信息。
const query = 'thunderPid=11111&sign=f1bd42598d63f741eb48dbcaa8704e5a'

async function readVersion(port: number, signal: AbortSignal) {
  const response = await fetch(`http://127.0.0.1:${port}/get_thunder_version/?${query}`, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    redirect: 'error',
  })
  if (response.ok) {
    const { ret, version } = await response.json()
    if ((ret === 0 || ret === '0') && typeof version === 'string' && /^\d+\.\d+\.\d+(\.\d+)?$/.test(version)) {
      return version as string
    }
  }
  throw new Error('无法获取迅雷版本')
}

let pending: Promise<string> | undefined

// 只共享正在进行的查询，安装或升级后的下一次调用会重新检测。
export function detectVersion() {
  pending ??= queryVersion().finally(() => {
    pending = undefined
  })
  return pending
}

async function queryVersion() {
  if (typeof AbortController === 'undefined' || typeof fetch === 'undefined') return 'unreachable'
  for (const port of [28317, 36759]) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    try {
      return await readVersion(port, controller.signal)
    } catch {
      // 请求被拦截、超时或响应无效时继续尝试备用端口。
    } finally {
      clearTimeout(timeout)
    }
  }
  return 'unreachable'
}

export function meetsMinimum(version: string, minimum: string) {
  const actual = version.split('.').map(Number)
  for (const [i, part] of minimum.split('.').entries()) {
    const delta = actual[i]! - Number(part)
    if (delta !== 0) return delta > 0
  }
  return true
}
