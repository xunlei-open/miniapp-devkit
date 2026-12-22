import type { InstallRequest } from './protocol'
import styles from './dialog.css?inline'

type UpdateGuide = (state: 'missing' | 'upgrade', version?: string) => void

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

function appIcon(src?: string) {
  const icon = element('span', 'icon')
  icon.setAttribute('aria-hidden', 'true')
  if (src) {
    const image = element('img')
    image.alt = ''
    image.referrerPolicy = 'no-referrer'
    image.onerror = () => image.remove()
    try {
      const url = new URL(src, document.baseURI)
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        image.src = url.href
        icon.append(image)
      }
    } catch {
      // 图标地址无效时使用内置图标。
    }
  }
  return icon
}

let current: (() => void) | undefined

export function dismissDialog() {
  current?.()
}

export function showDialog(request: InstallRequest, initial: 'ready' | 'unsupported') {
  let update: UpdateGuide | undefined
  const dialog = element('dialog')
  dialog.autofocus = true
  dialog.lang = 'zh-CN'
  dialog.dir = 'ltr'
  dialog.setAttribute('aria-labelledby', 'title')
  dialog.setAttribute('aria-describedby', request.description ? 'description message' : 'message')

  const close = element('button', 'close')
  close.setAttribute('aria-label', '关闭')
  close.onclick = dismissDialog

  const title = element('h2', '', request.title)
  title.id = 'title'
  const message = element('p')
  message.id = 'message'
  message.setAttribute('role', 'status')
  const app = element('div', 'app')
  app.append(appIcon(request.icon), title)
  dialog.append(close, app)
  if (request.description) {
    const description = element('p', 'description', request.description)
    description.id = 'description'
    dialog.append(description)
  }

  const actions = element('div', 'actions')
  dialog.append(message, actions)

  if (initial === 'unsupported') {
    message.textContent = `请在 Windows 电脑上使用迅雷 ${request.minimum} 或更高版本。`
    const done = element('button', 'primary', '知道了')
    done.onclick = dismissDialog
    actions.append(done)
  } else {
    const actionLabel = request.opt === 'miniapp:open' ? '打开应用' : '安装应用'
    const launch = element('a', 'primary', actionLabel)
    launch.href = request.href
    launch.target = '_self'
    const download = element('a', '', '点击安装')
    download.href = 'https://down.sandai.net/thunderx/XunLeiWebSetupjs.exe'
    download.target = '_blank'
    download.rel = 'noopener noreferrer'
    const cancel = element('button', '', '取消')
    cancel.onclick = dismissDialog
    actions.append(launch, cancel)
    const fallback = element('p', 'fallback', '未安装迅雷？')
    fallback.append(download)
    dialog.append(fallback)

    // 用户已选定操作时，不能再把原位置的按钮换成下载或升级。
    let engaged = false
    const protect = () => {
      engaged = true
    }
    dialog.addEventListener('pointerdown', protect)
    dialog.addEventListener('click', protect, true)
    actions.addEventListener('focusin', protect)
    fallback.addEventListener('focusin', protect)
    update = (state, version) => {
      if (engaged || !dialog.hasAttribute('open') || !dialog.isConnected) return
      const hovered = dialog.querySelector('a:hover, button:hover')
      if (hovered) {
        hovered.addEventListener('mouseleave', () => update?.(state, version), { once: true })
        return
      }
      launch.className = ''
      download.className = 'primary'
      actions.insertBefore(download, launch)
      if (state === 'upgrade') {
        message.textContent = `当前迅雷版本为 ${version}，请升级至 ${request.minimum} 或更高版本。`
        download.textContent = '升级迅雷'
        cancel.remove()
        fallback.remove()
      } else {
        message.textContent = `此应用需要 Windows 版迅雷 ${request.minimum} 或更高版本。`
        download.textContent = '下载迅雷'
        launch.textContent = '点击打开'
        fallback.textContent = '已安装迅雷？'
        fallback.append(launch)
      }
    }

    download.onclick = () => {
      message.textContent = '请运行下载的安装程序，完成后回到此页继续。'
      fallback.remove()
      launch.textContent = actionLabel
      download.textContent = '重新下载'
      download.className = ''
      launch.className = 'primary'
      actions.textContent = ''
      actions.append(launch, download)
      launch.focus()
    }
  }

  const host = element('div')
  if (
    typeof host.attachShadow === 'function' &&
    typeof dialog.showModal === 'function' &&
    typeof dialog.close === 'function'
  ) {
    const root = host.attachShadow({ mode: 'open' })
    if ('adoptedStyleSheets' in root && 'replaceSync' in CSSStyleSheet.prototype) {
      const sheet = new CSSStyleSheet()
      sheet.replaceSync(styles)
      root.adoptedStyleSheets = [sheet]
    } else {
      root.append(element('style', '', styles))
    }
    root.append(dialog)
    document.body.append(host)
    const closeModal = () => dialog.close()
    dialog.onclose = () => {
      if (current === closeModal) current = undefined
      host.remove()
    }
    dialog.showModal()
    current = closeModal
  } else {
    showFrame(dialog, request.title)
  }
  return update
}

// 旧版 WebView 使用同源空白页隔离样式，同时避免依赖原生 dialog。
function showFrame(dialog: HTMLDialogElement, title: string) {
  const previous = document.activeElement
  const frame = element('iframe')
  frame.title = title
  frame.style.cssText =
    'all:initial;display:block;position:fixed;top:0;left:0;width:100%;height:100%;border:0;z-index:2147483647'
  document.body.append(frame)
  const doc = frame.contentDocument!
  doc.head.append(element('style', '', styles))
  doc.body.className = 'overlay'
  dialog.setAttribute('open', '')
  dialog.setAttribute('role', 'dialog')
  dialog.setAttribute('aria-modal', 'true')
  dialog.tabIndex = -1
  const launch = dialog.querySelector<HTMLAnchorElement>('a[target="_self"]')
  if (launch) launch.target = '_parent'
  doc.body.append(dialog)
  current = () => {
    current = undefined
    dialog.removeAttribute('open')
    frame.remove()
    if (previous instanceof HTMLElement) previous.focus()
  }
  doc.onkeydown = (event) => {
    if (event.key === 'Escape') dismissDialog()
    if (event.key !== 'Tab') return
    const controls = dialog.querySelectorAll<HTMLElement>('button, a[href]')
    const first = controls[0]!
    const last = controls[controls.length - 1]!
    if (doc.activeElement === dialog || doc.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault()
      ;(event.shiftKey ? last : first).focus()
    }
  }
  dialog.focus()
}
