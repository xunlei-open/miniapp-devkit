// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { launch } from '../src'
import { dismissDialog } from '../src/dialog'

const app = { title: '应用', identity: 'test' }
const query = vi.fn()
const fetchVersion = vi.fn()

function decodeRequest(href: string) {
  return JSON.parse(Buffer.from(href.slice('thunderx://'.length), 'base64').toString('utf8'))
}

function dialog() {
  const node = document.body.lastElementChild?.shadowRoot?.querySelector('dialog')
  if (!node) throw new Error('Expected a guide dialog')
  return node
}

beforeEach(() => {
  vi.stubGlobal('navigator', { userAgent: 'Windows NT 10.0', permissions: { query } })
  vi.stubGlobal('fetch', fetchVersion)
  // jsdom 未实现浏览器的模态层。
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})

afterEach(() => {
  dismissDialog()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
  vi.useRealTimers()
})

it('uses the responding port and offers a download even for a compatible client', async () => {
  fetchVersion.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(Response.json({ ret: 0, version: '25.1.60.3' }))
  await launch(app)
  const root = dialog()
  const primary = root.querySelector<HTMLAnchorElement>('.primary')!
  expect(primary.textContent).toBe('打开应用')
  expect(decodeRequest(primary.href)).toEqual({ opt: 'miniapp:open', params: { identity: app.identity } })
  expect(root.querySelector('#message')?.textContent).toBe('')
  expect(root.querySelector('.fallback')?.textContent).toBe('未安装迅雷？点击安装')
  root.querySelector<HTMLButtonElement>('.actions button')!.click()
  expect(document.body.children).toHaveLength(0)
})

it('shows the URL-specific upgrade message and retains the link after download', async () => {
  fetchVersion.mockImplementation(() => Response.json({ ret: 0, version: '25.1.60' }))
  await launch({ title: '云盘', url: 'https://example.org/app.xla' })
  const root = dialog()
  expect(root.textContent).toContain('25.1.60')
  expect(root.textContent).toContain('25.1.70')
  expect(root.querySelector('.primary')?.textContent).toContain('升级迅雷')
  expect(root.querySelector('.actions a:not(.primary)')?.textContent).toBe('安装应用')
  const href = root.querySelector('a[href^="thunderx:"]')?.getAttribute('href')
  expect(decodeRequest(href!)).toEqual({ opt: 'miniapp:install', params: { url: 'https://example.org/app.xla' } })
  root.addEventListener('click', (event) => event.preventDefault())
  root.querySelector<HTMLElement>('.primary')!.click()
  expect(root.querySelector('.primary')?.getAttribute('href')).toBe(href)
  expect(root.querySelector('.primary')?.textContent).toBe('安装应用')
  expect(root.textContent).toContain('重新下载')
})

it.each(['denied', 'prompt'])('queries the local service without preflight when permission is %s', async (state) => {
  query.mockResolvedValue({ state })
  fetchVersion.mockResolvedValue(Response.json({ ret: 0, version: '25.1.60' }))
  await launch({ ...app, title: '<img>', description: '一\n<b>二</b>', icon: 'https://[invalid' })
  expect(query).not.toHaveBeenCalled()
  expect(fetchVersion).toHaveBeenCalledTimes(1)
  expect(fetchVersion.mock.calls[0]![0]).toBe(
    'http://127.0.0.1:28317/get_thunder_version/?thunderPid=11111&sign=f1bd42598d63f741eb48dbcaa8704e5a',
  )
  expect(dialog().querySelector('.app + .description')?.textContent).toBe('一\n<b>二</b>')
  expect(dialog().querySelector('img,b')).toBeNull()
  const href = dialog().querySelector<HTMLAnchorElement>('.primary')!.href
  expect(decodeRequest(href)).toEqual({ opt: 'miniapp:open', params: { identity: app.identity } })
  dialog().querySelector('button')!.click()
  expect(document.body.children).toHaveLength(0)
})

it('treats invalid responses as unknown installation status', async () => {
  fetchVersion
    .mockResolvedValueOnce(Response.json({ ret: -1, version: '25.1.70' }))
    .mockResolvedValueOnce(Response.json({ ret: 0, version: 'broken' }))
  await launch(app)
  expect(dialog().querySelector('.primary')?.textContent).toBe('下载迅雷')
  expect(dialog().textContent).not.toContain('尚未安装')
  expect(dialog().autofocus).toBe(true)
  const fallback = dialog().querySelector<HTMLAnchorElement>('.fallback a')!
  expect(fallback.textContent).toBe('点击打开')
  expect(decodeRequest(fallback.href)).toEqual({ opt: 'miniapp:open', params: { identity: app.identity } })
  expect(dialog().textContent?.match(/打开/g)).toHaveLength(1)
  expect(dialog().querySelectorAll('a')).toHaveLength(2)
})

it('stops waiting for a stalled local service', async () => {
  vi.useFakeTimers()
  fetchVersion.mockImplementation(
    (_, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', reject)),
  )
  const pending = Promise.all([launch(app), launch(app), launch(app)])
  const root = dialog()
  expect(root.open).toBe(true)
  expect(root.querySelector('.primary')?.textContent).toBe('打开应用')
  expect(root.querySelector('.fallback a')?.textContent).toBe('点击安装')
  await vi.advanceTimersByTimeAsync(4999)
  expect(fetchVersion).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(1)
  expect(fetchVersion).toHaveBeenCalledTimes(2)
  expect(fetchVersion.mock.calls[1]![0]).toContain('127.0.0.1:36759/get_thunder_version/')
  await vi.advanceTimersByTimeAsync(5000)
  await pending
  expect(fetchVersion).toHaveBeenCalledTimes(2)
  expect(dialog()).toBe(root)
  expect(dialog().textContent).toContain('下载迅雷')
})

it('only acts on the last click when detection overlaps', async () => {
  fetchVersion.mockImplementation(() => Response.json({ ret: 0, version: '25.1.60' }))
  await Promise.all([launch(app), launch({ title: '第二个', url: 'https://example.org/b.zip' })])
  expect(fetchVersion).toHaveBeenCalledTimes(1)
  expect(dialog().querySelector('.primary')?.textContent).toBe('升级迅雷')
  expect(dialog().textContent).toContain('第二个')
  expect(document.body.children).toHaveLength(1)
})

it('avoids Windows downloads and detection on other platforms', async () => {
  vi.stubGlobal('navigator', { userAgent: 'Macintosh' })
  await launch(app)
  expect(fetchVersion).not.toHaveBeenCalled()
  expect(dialog().textContent).toContain('Windows')
  expect(dialog().querySelector('a')).toBeNull()
  expect(query).not.toHaveBeenCalled()
})

it('keeps the app name visible when its icon fails and no description was provided', async () => {
  fetchVersion.mockResolvedValue(Response.json({ ret: 0, version: '25.1.60' }))
  await launch({ ...app, icon: 'https://example.org/logo.png' })
  const root = dialog()
  const image = root.querySelector('img')!
  image.dispatchEvent(new Event('error'))
  expect(root.querySelector('.icon')?.children).toHaveLength(0)
  expect(root.querySelector('.description')).toBeNull()
  expect(root.getAttribute('aria-describedby')).toBe('message')
  expect(root.querySelector('header')).toBeNull()
  expect(root.querySelector('#title')?.textContent).toBe(app.title)
  expect(root.querySelector('.actions')?.firstElementChild?.textContent).toBe('打开应用')
})

it('keeps the identity open action when switching from download to retry', async () => {
  fetchVersion.mockRejectedValue(new Error())
  await launch(app)
  const root = dialog()
  root.addEventListener('click', (event) => event.preventDefault())
  root.querySelector<HTMLElement>('a[target="_blank"]')!.click()
  const primary = root.querySelector<HTMLAnchorElement>('.primary')!
  expect(decodeRequest(primary.href)).toEqual({ opt: 'miniapp:open', params: { identity: app.identity } })
  expect(root.querySelector('.fallback')).toBeNull()
  expect(root.querySelectorAll('.actions a')).toHaveLength(2)
  expect(root.querySelector('.actions')?.firstElementChild).toBe(primary)
  expect(root.getRootNode()).toBeInstanceOf(ShadowRoot)
  expect((root.getRootNode() as ShadowRoot).activeElement).toBe(primary)
  expect(root.querySelector('[role="status"]')?.textContent).toContain('安装程序')
})

it('keeps the original URL install action in the fallback link', async () => {
  fetchVersion.mockRejectedValue(new Error())
  await launch({ title: '云盘', url: 'https://example.org/demo.zip' })
  const fallback = dialog().querySelector<HTMLAnchorElement>('.fallback a')!
  expect(decodeRequest(fallback.href)).toEqual({
    opt: 'miniapp:install',
    params: { url: 'https://example.org/demo.zip' },
  })
  expect(dialog().querySelector('h3, strong')).toBeNull()
  expect(dialog().querySelector('#message')?.textContent).toContain('25.1.70')
})

it('retains the URL install action after downloading from the ready dialog', async () => {
  fetchVersion.mockImplementation(() => Response.json({ ret: 0, version: '25.1.70' }))
  const url = 'https://example.org/demo.zip'
  await launch({ title: '云盘', url })
  const root = dialog()
  const download = root.querySelector<HTMLAnchorElement>('.fallback a')!
  expect(download.href).toBe('https://down.sandai.net/thunderx/XunLeiWebSetupjs.exe')
  expect(download.target).toBe('_blank')
  root.addEventListener('click', (event) => event.preventDefault())
  download.click()
  expect(root.querySelector('.fallback')).toBeNull()
  expect(download.textContent).toBe('重新下载')
  const primary = root.querySelector<HTMLAnchorElement>('.primary')!
  expect(primary.textContent).toBe('安装应用')
  expect(decodeRequest(primary.href)).toEqual({ opt: 'miniapp:install', params: { url } })
})

it.each([
  [Element.prototype, 'attachShadow'],
  [HTMLDialogElement.prototype, 'showModal'],
] as const)('isolates the guide in a frame when %s lacks %s', async (prototype, method) => {
  const descriptor = Object.getOwnPropertyDescriptor(prototype, method)!
  Object.defineProperty(prototype, method, { value: undefined, configurable: true })
  try {
    fetchVersion.mockRejectedValue(new Error())
    await launch(app)
    const frame = document.querySelector('iframe')!
    const doc = frame.contentDocument!
    expect(document.querySelector('style, dialog')).toBeNull()
    expect(doc.querySelector('dialog[open] .primary')?.textContent).toBe('下载迅雷')
    const link = doc.querySelector<HTMLAnchorElement>('.fallback a')!
    expect(decodeRequest(link.href)).toEqual({ opt: 'miniapp:open', params: { identity: 'test' } })
    doc.addEventListener('click', (event) => event.preventDefault())
    doc.querySelector<HTMLElement>('.primary')!.click()
    expect(doc.querySelector('.primary')).toBe(link)
    doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(frame.isConnected).toBe(false)
    await launch(app)
    document.querySelector('iframe')!.contentDocument!.querySelector<HTMLButtonElement>('.actions button')!.click()
    expect(document.body.children).toHaveLength(0)
  } finally {
    Object.defineProperty(prototype, method, descriptor)
  }
})

it('checks again after detection completes', async () => {
  fetchVersion
    .mockResolvedValueOnce(Response.json({ ret: 0, version: '25.1.50' }))
    .mockResolvedValueOnce(Response.json({ ret: 0, version: '25.1.70' }))
  await launch(app)
  expect(dialog().querySelector('.primary')?.textContent).toBe('升级迅雷')
  await launch(app)
  expect(fetchVersion).toHaveBeenCalledTimes(2)
  expect(dialog().querySelector('.primary')?.textContent).toBe('打开应用')
})

it('does not reopen a dismissed dialog when a late result arrives', async () => {
  fetchVersion.mockRejectedValue(new Error())
  const pending = launch(app)
  dialog().querySelector<HTMLButtonElement>('.close')!.click()
  await pending
  expect(document.body.children).toHaveLength(0)
})

it.each(['pointerdown', 'focus', 'click', 'download'])('preserves the current action after %s', async (action) => {
  fetchVersion.mockResolvedValue(Response.json({ ret: 0, version: '25.1.50' }))
  const pending = launch(app)
  const root = dialog()
  const primary = root.querySelector<HTMLAnchorElement>('.primary')!
  root.addEventListener('click', (e) => e.preventDefault())
  if (action === 'focus') primary.focus()
  if (action === 'pointerdown') primary.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  if (action === 'click') primary.click()
  if (action === 'download') root.querySelector<HTMLAnchorElement>('.fallback a')!.click()
  await pending
  expect(dialog()).toBe(root)
  expect(root.querySelector('.primary')).toBe(primary)
  expect(root.textContent).not.toContain('升级迅雷')
  if (action === 'download') expect(root.textContent).toContain('重新下载')
})

it('still updates when the browser initially focuses the close button', async () => {
  fetchVersion.mockResolvedValue(Response.json({ ret: 0, version: '25.1.50' }))
  const pending = launch(app)
  dialog().querySelector<HTMLButtonElement>('.close')!.focus()
  await pending
  expect(dialog().querySelector('.primary')?.textContent).toBe('升级迅雷')
})
