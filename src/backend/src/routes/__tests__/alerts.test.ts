import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    connect: async () => ({
      query: jest.fn(async () => ({ rows: [{ id: 1, message: 'Teste', severity: 'high', timestamp: new Date().toISOString() }] })),
      release: () => {}
    }),
    query: jest.fn(async () => ({ rows: [] }))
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

test('GET /api/alerts retorna lista', async () => {
  const token = makeToken('admin')
  const res = await request(app).get('/api/alerts').set('Authorization', `Bearer ${token}`)
  expect(res.status).toBe(200)
  expect(res.body.total).toBeGreaterThan(0)
})

test('PATCH /api/alerts/:id/acknowledge retorna 200', async () => {
  const token = makeToken('admin')
  const res = await request(app).patch('/api/alerts/1/acknowledge').set('Authorization', `Bearer ${token}`)
  expect(res.status).toBe(200)
})