import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

jest.mock('../../middleware/accessControlMiddleware', () => ({
  __esModule: true,
  requireRole: () => (req: any, res: any, next: any) => next(),
  requireAdminOrEngineer: (req: any, res: any, next: any) => next(),
  requirePermission: () => (req: any, res: any, next: any) => next(),
  requireDeviceAccess: (req: any, res: any, next: any) => next(),
  requireWriteAccess: (req: any, res: any, next: any) => next(),
  requireAdmin: (req: any, res: any, next: any) => next(),
  UserRole: { ADMIN: 'admin', ENGENHEIRO: 'engenheiro', OPERADOR: 'operador', VISUALIZADOR: 'visualizador' }
}))

jest.mock('../../utils/dbHelpers', () => ({
  __esModule: true,
  getUserDeviceIdOrDefault: jest.fn(async () => 1)
}))

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string) => {
      if (sql.includes('SELECT id, name')) return { rows: [{ id: 1, name: 'D1' }] }
      if (sql.includes('DATE_TRUNC')) return { rows: [{ period: new Date().toISOString(), device_id: 1, total_gas_m3: '1.2', total_energy_kwh: '3.4', total_readings: '10', gas_price_per_m3: '5.0', total_cost: '6.0' }] }
      if (sql.includes('CASE')) return { rows: [{ device_id: 1, bucket_label: 'Manhã (6-11h)', bucket_order: 2, total_gas_m3: '1.0', total_energy_kwh: '2.0', total_readings: '5', total_cost: '5.0' }] }
      if (sql.includes('TO_CHAR')) return { rows: [{ device_id: 1, bucket_label: '12h', bucket_order: 12, total_gas_m3: '0.5', total_energy_kwh: '1.0', total_readings: '2', total_cost: '2.5' }] }
      return { rows: [] }
    })
  }
}))

function token(userId: string) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId, role: 'admin' }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('GET /api/cost-analysis/historical retorna dados', async () => {
  const res = await request(app)
    .get('/api/cost-analysis/historical')
    .query({ startDate: '2025-01-01', endDate: '2025-01-10', granularity: 'day', metrics: 'cost,gas' })
    .set('Authorization', `Bearer ${token('u1')}`)
  expect(res.status).toBe(200)
  expect(res.body.datasets.primary.totals.cost).toBeGreaterThanOrEqual(0)
})

test('GET /api/cost-analysis/breakdown retorna dados', async () => {
  const res = await request(app)
    .get('/api/cost-analysis/breakdown')
    .query({ startDate: '2025-01-01', endDate: '2025-01-10' })
    .set('Authorization', `Bearer ${token('u1')}`)
  expect(res.status).toBe(200)
  expect(Array.isArray(res.body.byPeriodOfDay)).toBe(true)
})

test('GET /api/cost-analysis/efficiency retorna métricas', async () => {
  const res = await request(app)
    .get('/api/cost-analysis/efficiency')
    .query({ startDate: '2025-01-01', endDate: '2025-01-10' })
    .set('Authorization', `Bearer ${token('u1')}`)
  expect(res.status).toBe(200)
  expect(res.body.efficiency).toHaveProperty('unit')
})