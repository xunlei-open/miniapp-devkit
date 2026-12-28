export type LaunchOptions = {
  title: string
  icon?: string
  /** 纯文本，保留换行。 */
  description?: string
} & ({ identity: string; url?: never } | { url: string; identity?: never })

function nonEmpty(value: unknown, key: string) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${key} 必须是非空字符串`)
  return value.trim()
}

export function createRequest(options: LaunchOptions) {
  const title = nonEmpty(options?.title, 'title')
  const { identity, url, description, icon } = options
  if ((identity === undefined) === (url === undefined)) throw new TypeError('identity 和 url 必须且只能传一个')
  if (description !== undefined && typeof description !== 'string') throw new TypeError('description 必须是字符串')
  if (icon !== undefined && typeof icon !== 'string') throw new TypeError('icon 必须是字符串')

  const params = identity !== undefined ? { identity: nonEmpty(identity, 'identity') } : { url: nonEmpty(url, 'url') }
  if (params.url && !['http:', 'https:'].includes(new URL(params.url).protocol)) {
    throw new TypeError('url 必须是 HTTP(S) 安装包地址')
  }

  // 保留原始签名链接，包类型由客户端根据原始或重定向后的路径判断。
  const opt = params.identity ? 'miniapp:open' : 'miniapp:install'
  const bytes = new TextEncoder().encode(JSON.stringify({ opt, params }))
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return {
    title,
    opt,
    icon: icon?.trim(),
    description: description?.trim(),
    minimum: params.identity ? '25.1.60' : '25.1.70',
    href: 'thunderx://' + btoa(binary),
  }
}

export type InstallRequest = ReturnType<typeof createRequest>
