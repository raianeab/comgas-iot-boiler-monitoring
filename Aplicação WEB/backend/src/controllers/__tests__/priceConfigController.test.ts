import { getPriceConfig, updatePriceConfig } from '../priceConfigController'
import { AuthorizationError } from '../../utils/errors'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: { query: jest.fn() },
}))
jest.mock('../../utils/dbHelpers', () => ({
  __esModule: true,
  getUserDeviceIdOrDefault: jest.fn().mockResolvedValue(1),
}))
jest.mock('../../utils/roleNormalizer', () => ({
  __esModule: true,
  normalizeRole: (r: string) => r,
}))

const pool = require('../../config/supabaseClient').default

function mkRes() {
  const res: any = {}
  res.status = jest.fn(() => res)
  res.json = jest.fn(() => res)
  return res
}

test('getPriceConfig retorna padrão quando não há configuração', async () => {
  pool.query.mockResolvedValueOnce({ rows: [] })
  const req: any = { user: { userId: 'uuid', role: 'admin' } }
  const res = mkRes()
  const next = jest.fn()
  await getPriceConfig(req, res, next)
  await new Promise((r) => setTimeout(r, 0))
  expect(res.status).toHaveBeenCalledWith(200)
  expect(res.json).toHaveBeenCalledWith({ gasPricePerM3: 5.0, updatedAt: null })
})

test('getPriceConfig retorna configuração existente', async () => {
  pool.query.mockResolvedValueOnce({ rows: [{ gas_price_per_m3: '7.5', updated_at: '2025-11-01' }] })
  const req: any = { user: { userId: 'uuid', role: 'admin' } }
  const res = mkRes()
  const next = jest.fn()
  await getPriceConfig(req, res, next)
  await new Promise((r) => setTimeout(r, 0))
  expect(res.json).toHaveBeenCalledWith({ gasPricePerM3: 7.5, updatedAt: '2025-11-01' })
})

test('updatePriceConfig bloqueia role não permitido', async () => {
  const req: any = { user: { userId: 'uuid', role: 'visualizador' }, body: { gasPricePerM3: 7.5 } }
  const res = mkRes()
  const next = jest.fn()
  await updatePriceConfig(req, res, next)
  await new Promise((r) => setTimeout(r, 0))
  await new Promise((r) => setTimeout(r, 0))
  expect(next).toHaveBeenCalled()
  const err = (next.mock.calls[0][0]) as Error
  expect(err).toBeInstanceOf(AuthorizationError)
})

test('updatePriceConfig valida preço positivo', async () => {
  const req: any = { user: { userId: 'uuid', role: 'admin' }, body: { gasPricePerM3: -1 } }
  const res = mkRes()
  const next = jest.fn()
  await updatePriceConfig(req, res, next)
  expect(res.status).toHaveBeenCalledWith(400)
})

test('updatePriceConfig cria nova configuração quando não existe', async () => {
  pool.query
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({ rows: [{ gas_price_per_m3: '7.5', updated_at: '2025-11-01' }] })
  const req: any = { user: { userId: 'uuid', role: 'admin' }, body: { gasPricePerM3: 7.5 } }
  const res = mkRes()
  const next = jest.fn()
  await updatePriceConfig(req, res, next)
  await new Promise((r) => setTimeout(r, 0))
  const calls: string[] = pool.query.mock.calls.map((c: any[]) => String(c[0]))
  expect(calls.some((sql) => sql.includes('INSERT INTO price_config'))).toBe(true)
})