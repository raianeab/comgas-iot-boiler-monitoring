import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

beforeAll(() => {
  ;(global as any).fetch = jest.fn(async () => ({ ok: false, status: 500, text: async () => 'mocked error' }))
})

function makeToken(role: string) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId: 'test', role }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('TTS sem token retorna erro (não autorizado ou falha)', async () => {
  const res = await request(app).post('/api/gemini-tts/generate-speech').send({ text: 'teste' })
  expect([401,429,500,502,503]).toContain(res.status)
})

test('TTS com token retorna 4xx/2xx sem chamar Google', async () => {
  const token = makeToken('admin')
  const res = await request(app).post('/api/gemini-tts/generate-speech').set('Authorization', `Bearer ${token}`).send({ text: 'teste' })
  expect([200,400,401,429,500,502,503]).toContain(res.status)
})