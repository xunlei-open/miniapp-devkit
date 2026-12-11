import { randomBytes } from 'node:crypto'

export function generateManifestId(): string {
  const bytes = randomBytes(20)
  return BigInt(`0x${bytes.toString('hex')}`)
    .toString(32)
    .padStart(32, '0')
}
