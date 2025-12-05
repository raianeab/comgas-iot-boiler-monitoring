import { encrypt, decrypt } from '../encryption'

process.env.ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'

test('encrypt/decrypt ciclo completo', async () => {
  const msg = 'dados sigilosos'
  const enc = await encrypt(msg)
  expect(typeof enc).toBe('string')
  const dec = await decrypt(enc)
  expect(dec).toBe(msg)
})