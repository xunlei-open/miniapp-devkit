# @xunlei-open/miniapp-link

**Miniapp Link** 是连接 Web 与迅雷微应用的 JavaScript SDK。

可用于一键拉起迅雷客户端，进行微应用的安装、打开等操作。

## 功能预览

![在网站点击「立即使用」，在弹窗中确认「打开应用」，进入迅雷微应用](./docs/miniapp-link.gif)

## 安装

### npm

```sh
npm install @xunlei-open/miniapp-link
```

### CDN

#### jsDelivr

```html
<script src="https://cdn.jsdelivr.net/npm/@xunlei-open/miniapp-link@latest/dist/miniapp-link.min.js"></script>
```

#### UNPKG

```html
<script src="https://unpkg.com/@xunlei-open/miniapp-link@latest/dist/miniapp-link.min.js"></script>
```

## 快速开始

### 打开微应用

```html
<button id="open-miniapp" type="button">立即使用</button>
<script src="https://cdn.jsdelivr.net/npm/@xunlei-open/miniapp-link@latest/dist/miniapp-link.min.js"></script>
<script>
  document.querySelector('#open-miniapp').addEventListener('click', () => {
    XunleiMiniapp.launch({
      identity: 'your-miniapp-identity',
      title: '云盘取回',
      icon: '/assets/cloud-recall.png',
      description: '一键将云盘文件保存到本地\n支持整目录和超大文件',
    })
  })
</script>
```

### 安装微应用

```js
import { launch } from '@xunlei-open/miniapp-link'

document.querySelector('#install-miniapp').addEventListener('click', () => {
  launch({
    url: 'https://example.com/apps/cloud-recall.xla',
    title: '云盘取回',
    description: '安装后即可将云盘文件取回本地',
  })
})
```

调用应放在用户点击等明确的交互回调中，浏览器可能会要求用户确认打开迅雷。

## 参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `title` | `string` | 必填，弹窗中的应用名称 |
| `identity` | `string` | 和 `url` 二选一，微应用标识，要求迅雷 25.1.60 或更高版本 |
| `url` | `string` | 和 `identity` 二选一，HTTP(S) 微应用安装包地址，要求迅雷 25.1.70 或更高版本 |
| `icon` | `string` | 可选，HTTP(S) 图片地址或相对地址 |
| `description` | `string` | 可选文本描述，支持换行 |
