import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string) => {
      if (sql.includes('FROM price_config')) {
        return { rows: [{ gas_price_per_m3: '7.5' }] }
      }
      if (sql.includes('FROM sensor_readings') && sql.includes('GROUP BY time::date')) {
        return { rows: [
          { date: new Date().toISOString().split('T')[0], total_energy_kwh: '1.2', total_gas_m3: '0.3' },
          { date: new Date().toISOString().split('T')[0], total_energy_kwh: '1.0', total_gas_m3: '0.25' }
        ] }
      }
      return { rows: [] }
    })
  }
}))
jest.mock('../../utils/dbHelpers', () => ({
  __esModule: true,
  getUserDeviceIdOrDefault: jest.fn(async () => 1)
}))

function token(role: string) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId: 'u1', role }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('GET /api/monthly-estimate retorna 200 e projection', async () => {
  const res = await request(app).get('/api/monthly-estimate').set('Authorization', `Bearer ${token('engenheiro')}`)
  expect(res.status).toBe(200)
  expect(res.body.projection).toBeDefined()
})