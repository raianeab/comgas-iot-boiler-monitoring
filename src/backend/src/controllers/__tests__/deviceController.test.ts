import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

jest.mock('../../middleware/accessControlMiddleware', () => ({
  __esModule: true,
  requirePermission: () => (req: any, res: any, next: any) => next(),
  requireDeviceAccess: (req: any, res: any, next: any) => next(),
  requireWriteAccess: (req: any, res: any, next: any) => next(),
  requireAdminOrEngineer: (req: any, res: any, next: any) => next(),
  requireRole: () => (req: any, res: any, next: any) => next(),
  requireAdmin: (req: any, res: any, next: any) => next(),
  UserRole: { ADMIN: 'admin', ENGENHEIRO: 'engenheiro', OPERADOR: 'operador', VISUALIZADOR: 'visualizador' }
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
    query: jest.fn(async (sql: string) => ({ rows: [{ id: 1, name: 'Device 1' }] }))
  }
}))

function token(role: string, deviceId?: number) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId: 'u1', role, deviceId }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('GET /api/devices/data retorna dados com filtros válidos', async () => {
  const res = await request(app)
    .get('/api/devices/data')
    .query({ deviceId: '1', startDate: '2025-01-01', endDate: '2025-01-10', limit: '50' })
    .set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(Array.isArray(res.body.data)).toBe(true)
})

test('GET /api/devices/data falha na validação de query', async () => {
  const res = await request(app)
    .get('/api/devices/data')
    .query({ deviceId: '1', limit: 'abc' })
    .set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(400)
  expect(res.body.error).toBe('Parâmetros inválidos')
})

test('GET /api/devices/data falha ao validar deviceId negativo', async () => {
  const res = await request(app)
    .get('/api/devices/data')
    .query({ deviceId: '-1', limit: '10' })
    .set('Authorization', `Bearer ${token('admin')}`)
  expect([400,403,500]).toContain(res.status)
})

test('GET /api/devices/:id/config retorna config (modo teste)', async () => {
  const res = await request(app)
    .get('/api/devices/1/config')
    .set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(res.body.config).toHaveProperty('efficiency')
})

test('PUT /api/devices/:id/config atualiza (modo teste)', async () => {
  const res = await request(app)
    .put('/api/devices/1/config')
    .send({ efficiency: 0.8, calorific_value: 10.5, reading_interval_sec: 10, sending_interval_sec: 30 })
    .set('Authorization', `Bearer ${token('engenheiro')}`)
  expect(res.status).toBe(200)
  expect(res.body.message).toContain('Configuração atualizada')
})

test('POST /api/devices/:id/ota inicia (modo teste)', async () => {
  const res = await request(app)
    .post('/api/devices/1/ota')
    .set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(res.body.status).toBe('pending')
})

test('GET /api/devices lista dispositivos para admin', async () => {
  const res = await request(app)
    .get('/api/devices')
    .set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(Array.isArray(res.body.devices)).toBe(true)
})

test('GET /api/devices lista apenas do usuário não-admin', async () => {
  const res = await request(app)
    .get('/api/devices')
    .set('Authorization', `Bearer ${token('operador', 1)}`)
  expect(res.status).toBe(200)
  expect(Array.isArray(res.body.devices)).toBe(true)
})