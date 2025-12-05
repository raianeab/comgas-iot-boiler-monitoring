import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async () => ({ rows: [{
      total_readings: '10',
      total_energy_kwh: '5.4',
      total_gas_m3: '1.2',
      avg_temp_ida: '70.1',
      avg_temp_retorno: '50.2',
      avg_flow_rate: '15.6',
      first_reading: new Date().toISOString(),
      last_reading: new Date().toISOString(),
      server_time: new Date().toISOString(),
      query_date: new Date().toISOString().split('T')[0]
    }] }) )
  }
}))
jest.mock('../../utils/dbHelpers', () => ({
  __esModule: true,
  getUserDeviceIdOrDefault: jest.fn(async () => 1)
}))

function makeToken(role: string) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId: 'test', role }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('GET /api/daily-stats retorna estatísticas do dia', async () => {
  const token = makeToken('admin')
  const res = await request(app).get('/api/daily-stats').set('Authorization', `Bearer ${token}`)
  expect(res.status).toBe(200)
  expect(res.body.stats.totalReadings).toBe(10)
})