import { devicesAPI } from '../api'

// Mock global fetch
// Mock localStorage
// @ts-ignore
global.localStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
} as any

global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input)
  if (!url.startsWith('http://localhost:3000')) {
    throw new Error('URL base inesperada')
  }
  return {
    ok: true,
    json: async () => ({ ok: true }),
  } as any
})

test('devicesAPI.getAll usa base padrão quando VITE_API_URL ausente', async () => {
  const res = await devicesAPI.getAll()
  expect(res).toEqual({ ok: true })
})