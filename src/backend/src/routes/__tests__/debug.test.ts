import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string) => {
      if (sql.includes('FROM sensor_readings') && sql.includes('LIMIT 10')) {
        return { rows: [{ time: new Date().toISOString(), temperature_ida: 70, temperature_retorno: 50, flow_rate_lpm: 15, calculated_kwh: 1.2, gas_m3: 0.3, seconds_ago: 10 }] }
      }
      if (sql.includes('COUNT(*) as total_count')) {
        return { rows: [{ total_count: '10', first_reading: new Date().toISOString(), last_reading: new Date().toISOString(), readings_with_energy: '9', readings_with_gas: '8', total_energy: '12.3', total_gas: '3.4' }] }
      }
      if (sql.includes('time::date = CURRENT_DATE')) {
        return { rows: [{ today_count: '2', today_energy: '0.5', today_gas: '0.2', first_today: new Date().toISOString(), last_today: new Date().toISOString(), current_date: new Date().toISOString().split('T')[0], server_time_br: new Date().toISOString() }] }
      }
      if (sql.includes('information_schema.columns')) {
        return { rows: [{ column_name: 'time', data_type: 'timestamp', is_nullable: 'NO' }] }
      }
      if (sql.includes('SELECT COUNT(*) as total FROM sensor_readings')) {
        return { rows: [{ total: '100' }] }
      }
      if (sql.includes('SELECT id, device_uuid, name FROM devices')) {
        return { rows: [{ id: 1, device_uuid: 'uuid', name: 'Device' }] }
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

test('GET /debug/latest-readings retorna 200', async () => {
  const res = await request(app).get('/debug/latest-readings').set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(res.body.latestReadings.length).toBeGreaterThan(0)
})

test('GET /debug/table-structure retorna 200', async () => {
  const res = await request(app).get('/debug/table-structure').set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(res.body.tableColumns.length).toBeGreaterThan(0)
})