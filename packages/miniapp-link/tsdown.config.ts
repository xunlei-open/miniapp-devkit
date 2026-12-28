import { readFile } from 'node:fs/promises'
import { defineConfig, type UserConfig } from 'tsdown'

const browserConfig = {
  platform: 'browser',
  target: 'es2020',
  plugins: [
    {
      name: 'inline-dialog-css',
      async load(id) {
        if (id.endsWith('.css?inline')) {
          return { code: await readFile(id.split('?')[0]!, 'utf8'), moduleType: 'text' }
        }
      },
    },
  ],
} satisfies UserConfig

export default defineConfig([
  {
    ...browserConfig,
    entry: ['src/index.ts'],
    clean: true,
    fixedExtension: true,
    format: {
      esm: { dts: {} },
      iife: {
        globalName: 'XunleiMiniapp',
        minify: true,
        dts: false,
        outputOptions: { entryFileNames: 'miniapp-link.min.js' },
      },
    },
  },
])
