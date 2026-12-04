export function checkNativeRequest(request: Request) {
  const fetchAdapter: typeof globalThis.fetch = xunlei.request
  void fetchAdapter(request)
  const systemFetch: typeof globalThis.fetch = (input, init) =>
    xunlei.request(input, init, { proxy: 'system', disableCompression: true })
  void systemFetch(request)
  void xunlei.request(request, undefined, { disableCompression: true })
  void xunlei.request(request, undefined, { proxy: 'direct' })
  void xunlei.request(request, {}, { proxy: 'socks5://localhost:1080' })
  // @ts-expect-error 代理地址必须使用受支持的协议。
  void xunlei.request(request, undefined, { proxy: 'ftp://localhost:21' })
  // @ts-expect-error 原生网络配置独立于标准 RequestInit。
  void xunlei.request(request, { disableCompression: true })
}
