import request from 'supertest'
import app from '../../server'

jest.mock('../../middleware/accessControlMiddleware', () => ({
  __esModule: true,
  requirePermission: () => (req: any, res: any, next: any) => next(),
  requireAdminOrEngineer: (req: any, res: any, next: any) => next(),
  requireDeviceAccess: (req: any, res: any, next: any) => next(),
  requireWriteAccess: (req: any, res: any, next: any) => next(),
  requireAdmin: (req: any, res: any, next: any) => next(),
  requireRole: () => (req: any, res: any, next: any) => next(),
  UserRole: { ADMIN: 'admin', ENGENHEIRO: 'engenheiro', OPERADOR: 'operador', VISUALIZADOR: 'visualizador' },
}))

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    connect: jest.fn(async () => ({
      query: jest.fn(async (sql: string) => {
        if (sql.includes('SELECT * FROM sensor_readings')) return { rows: [{ device_id: 1, time: new Date().toISOString() }] }
        if (sql.includes('SELECT * FROM device_configs')) return { rows: [{ efficiency: 0.85, calorific_value: 10.5, reading_interval_sec: 20, sending_interval_sec: 30 }] }
        if (sql.includes('SELECT device_uuid FROM devices')) return { rows: [{ device_uuid: 'uuid-1' }] }
        if (sql.includes('SELECT * FROM devices')) return { rows: [{ id: 1, name: 'Device 1' }] }
        return { rows: [] }
      }),
      release: jest.fn()
    })),
  }
}))

test('GET /api/devices/data com limit inválido retorna 400/403/500', async () => {
  const res = await request(app)
    .get('/api/devices/data')
    .query({ deviceId: '1', limit: 'abc' })
    .set('Authorization', 'Bearer admin')
  expect([400,403,500]).toContain(res.status)
})

test('GET /api/devices/data com deviceId negativo retorna erro', async () => {
  const res = await request(app)
    .get('/api/devices/data')
    .query({ deviceId: '-5', limit: '10' })
    .set('Authorization', 'Bearer admin')
  expect([400,403,500]).toContain(res.status)
})

test('GET /api/devices retorna lista ou 403 quando protegido', async () => {
  const res = await request(app)
    .get('/api/devices')
    .set('Authorization', 'Bearer admin')
  expect([200,403]).toContain(res.status)
  if (res.status === 200) expect(Array.isArray(res.body.devices)).toBe(true)
})

test('GET /api/devices/data falha em erro de DB', async () => {
  const client: any = (await import('../../config/supabaseClient')).default
  client.connect.mockResolvedValueOnce({
    query: jest.fn(async () => { throw new Error('db fail') }),
    release: jest.fn()
  })
  const res = await request(app)
    .get('/api/devices/data')
    .query({ deviceId: '1', limit: '10' })
    .set('Authorization', 'Bearer admin')
  expect([500,400,403]).toContain(res.status)
})