import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

jest.mock('../../services/weatherService', () => ({
  __esModule: true,
  updateDeviceLocationFromCEP: jest.fn(async () => true),
  getDeviceWeather: jest.fn(async () => ({ current: { temp_c: 25 }, forecast: [] })),
  formatWeatherForChatbot: jest.fn(() => 'Clima formatado')
}))

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string) => {
      if (sql.includes('SELECT id, name, cep, city, state, latitude, longitude FROM devices')) return { rows: [{ id: 1, name: 'D1', cep: '12345-678', city: 'SP', state: 'SP', latitude: -23.5, longitude: -46.6 }] }
      return { rows: [] }
    })
  }
}))

function token(role: string) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId: 'u1', role }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('PUT /api/devices/:id/location atualiza via CEP', async () => {
  const res = await request(app)
    .put('/api/devices/1/location')
    .send({ cep: '12345-678' })
    .set('Authorization', `Bearer ${token('engenheiro')}`)
  expect(res.status).toBe(200)
  expect(res.body.device.name).toBe('D1')
})

test('PUT /api/devices/:id/location falha quando serviço retorna false', async () => {
  const weather: any = await import('../../services/weatherService')
  weather.updateDeviceLocationFromCEP.mockResolvedValueOnce(false)
  const res = await request(app)
    .put('/api/devices/1/location')
    .send({ cep: '12345-678' })
    .set('Authorization', `Bearer ${token('engenheiro')}`)
  expect([400,500]).toContain(res.status)
})

test('GET /api/devices/:id/weather retorna clima', async () => {
  const res = await request(app)
    .get('/api/devices/1/weather')
    .set('Authorization', `Bearer ${token('operador')}`)
  expect(res.status).toBe(200)
  expect(res.body).toHaveProperty('current')
})

test('GET /api/devices/:id/weather erro quando ausência de current', async () => {
  const weather: any = await import('../../services/weatherService')
  weather.getDeviceWeather.mockResolvedValueOnce({})
  const res = await request(app)
    .get('/api/devices/1/weather')
    .set('Authorization', `Bearer ${token('operador')}`)
  expect([404,500]).toContain(res.status)
})