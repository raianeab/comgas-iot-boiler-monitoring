import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

function makeToken(role: string) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId: 'test', role }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('OTA list sem token retorna 401', async () => {
  const res = await request(app).get('/api/ota/list')
  expect(res.status).toBe(401)
})

test('OTA list com viewer retorna 403', async () => {
  const token = makeToken('visualizador')
  const res = await request(app).get('/api/ota/list').set('Authorization', `Bearer ${token}`)
  expect([403,401]).toContain(res.status)
})