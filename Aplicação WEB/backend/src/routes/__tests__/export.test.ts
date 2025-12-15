import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: { query: jest.fn().mockResolvedValue({ rows: [
    { time: new Date().toISOString(), energy_kwh: 1.23, gas_m3: 0.456, temp_in: 38.4, temp_out: 30.1, flow_rate: 15.2 }
  ] }) }
}))
jest.mock('../../utils/dbHelpers', () => ({
  __esModule: true,
  getUserDeviceIdOrDefault: jest.fn().mockResolvedValue(1),
}))

function makeToken(role: string) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId: 'test', role }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('Export CSV com auth e CSRF retorna arquivo', async () => {
  const token = makeToken('admin')
  const csrf = 'a'.repeat(64)
  const res = await request(app)
    .post('/api/export')
    .set('Authorization', `Bearer ${token}`)
    .set('X-CSRF-Token', csrf)
    .set('Cookie', [`csrf_token=${csrf}`])
    .send({ startDate: '2025-01-01', endDate: '2025-01-02', granularity: 'hourly', metrics: ['energy','gas'], format: 'csv' })
  expect(res.status).toBe(200)
  expect(res.headers['content-type']).toContain('text/csv')
  expect(res.text.startsWith('\uFEFF')).toBe(true)
})

test('Export XLSX com auth retorna arquivo', async () => {
  const token = makeToken('admin')
  const csrf = 'a'.repeat(64)
  const res = await request(app)
    .post('/api/export')
    .set('Authorization', `Bearer ${token}`)
    .set('X-CSRF-Token', csrf)
    .set('Cookie', [`csrf_token=${csrf}`])
    .send({ startDate: '2025-01-01', endDate: '2025-01-02', granularity: 'daily', metrics: ['energy','gas'], format: 'xlsx' })
  expect(res.status).toBe(200)
  expect(res.headers['content-type']).toContain('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
})