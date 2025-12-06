import request from 'supertest'
import jwt from 'jsonwebtoken'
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
    connect: async () => ({
      query: jest.fn(async (sql: string, params: any[]) => {
        if (sql.includes('FROM devices') && sql.includes('SELECT *')) {
          return { rows: [{ id: 1, device_uuid: 'uuid', name: 'Device 1' }] }
        }
        if (sql.includes('FROM sensor_readings')) {
          return { rows: [{ time: new Date().toISOString(), device_id: 1, calculated_kwh: 1.2 }] }
        }
        if (sql.includes('FROM device_configs')) {
          return { rows: [{ efficiency: 0.8, calorific_value: 10.5, reading_interval_sec: 10, sending_interval_sec: 30 }] }
        }
        if (sql.includes('FROM devices WHERE id = $1')) {
          return { rows: [{ device_uuid: 'uuid' }] }
        }
        return { rows: [] }
      }),
      release: () => {}
    })
  }
}))

jest.mock('../../services/mqttService', () => ({
  __esModule: true,
  getMqttClient: () => ({ connected: true, publish: jest.fn() })
}))

function token(role: string) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId: 'u1', role, deviceId: 1 }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('GET /api/devices retorna lista', async () => {
  const res = await request(app).get('/api/devices').set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(res.body.devices.length).toBeGreaterThan(0)
})

test('GET /api/devices/data retorna dados', async () => {
  const res = await request(app).get('/api/devices/data').query({ deviceId: '1', limit: '10' }).set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(res.body.data.length).toBeGreaterThan(0)
})

test('GET /api/devices/:id/config retorna configuração', async () => {
  const res = await request(app).get('/api/devices/1/config').set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(res.body.config.efficiency).toBeDefined()
})

test('PUT /api/devices/:id/config atualiza configuração', async () => {
  const res = await request(app)
    .put('/api/devices/1/config')
    .set('Authorization', `Bearer ${token('admin')}`)
    .send({ efficiency: 0.8, calorific_value: 11, reading_interval_sec: 15, sending_interval_sec: 60 })
  expect(res.status).toBe(200)
  expect(res.body.config).toBeDefined()
})

test('POST /api/devices/:id/ota inicia OTA', async () => {
  const res = await request(app).post('/api/devices/1/ota').set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(res.body.status).toBe('pending')
})