import { describe, expect, it } from 'vitest'
import { createRequest, type LaunchOptions } from '../src/protocol'
import { meetsMinimum } from '../src/detect'

describe('miniapp launch protocol', () => {
  it.each([
    [{ identity: '云盘 ✨' }, 'miniapp:open', '25.1.60'],
    [{ url: 'https://cdn.example.com/下载?key=a%2Fb+c&token=🌟' }, 'miniapp:install', '25.1.70'],
  ] as const)('encodes only %j in UTF-8 and keeps the original URL', (target, opt, minimum) => {
    const request = createRequest({ ...target, title: '标题', icon: 'logo.png', description: '第一行\n第二行' })
    expect(request.minimum).toBe(minimum)
    expect(request.href).toMatch(/^thunderx:\/\//)
    const json = Buffer.from(request.href.slice(11), 'base64').toString('utf8')
    expect(JSON.parse(json)).toEqual({ opt, params: target })
  })

  it.each([
    {},
    { identity: '  ' },
    { identity: 'id', title: ' ' },
    { identity: 'id', url: 'https://example.org/app.xla' },
    { url: '/example.zip' },
    { url: 'javascript:alert(0)' },
    { identity: 'id', description: ['text'] },
    { identity: 'id', icon: 123 },
  ])('rejects invalid input %j', (input) => {
    expect(() => createRequest({ title: 'demo', ...input } as LaunchOptions)).toThrow(TypeError)
  })

  it.each([
    ['25.1.9', '25.1.60', false],
    ['25.1.60', '25.1.60', true],
    ['25.1.60.1000', '25.1.70', false],
    ['25.1.70.1', '25.1.70', true],
    ['25.1.100', '25.1.70', true],
    ['25.2.0', '25.1.70', true],
  ])('compares %s to %s numerically', (version, minimum, result) => {
    expect(meetsMinimum(version, minimum)).toBe(result)
  })
})
