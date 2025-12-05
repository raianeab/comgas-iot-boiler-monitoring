import dotenv from 'dotenv'
dotenv.config()

import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../server'

function makeToken(role: string) {
  const secret = process.env.JWT_SECRET as string
  return jwt.sign(
    { userId: 'test-user', role },
    secret,
    { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' }
  )
}

async function run() {
  const adminToken = makeToken('admin')
  const viewerToken = makeToken('visualizador')

  const results: { name: string; ok: boolean; status?: number }[] = []

  const r1 = await request(app)
    .post('/api/gemini-tts/generate-speech')
    .send({ text: 'teste' })
  results.push({ name: 'TTS não autentica sem token', ok: r1.status === 401, status: r1.status })

  const r2 = await request(app)
    .options('/api/ota/list')
    .set('Origin', 'http://localhost:5173')
    .set('Access-Control-Request-Method', 'GET')
    .set('Access-Control-Request-Headers', 'X-CSRF-Token')
  results.push({ name: 'CORS preflight aceita X-CSRF-Token', ok: r2.status === 204, status: r2.status })

  const r3 = await request(app)
    .get('/api/ota/list')
  results.push({ name: 'OTA /list bloqueia sem token', ok: r3.status === 401, status: r3.status })

  const r4 = await request(app)
    .get('/api/ota/list')
    .set('Authorization', `Bearer ${viewerToken}`)
  results.push({ name: 'OTA /list bloqueia role visualizador', ok: r4.status === 403, status: r4.status })

  const r5 = await request(app)
    .get('/api/ota/list')
    .set('Authorization', `Bearer ${adminToken}`)
  results.push({ name: 'OTA /list permite admin', ok: r5.status === 200, status: r5.status })

  const r6 = await request(app)
    .put('/api/price-config')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ gasPricePerM3: 7.5 })
  results.push({ name: 'CSRF bloqueia PUT /price-config sem token', ok: r6.status === 401, status: r6.status })

  const csrf = 'a'.repeat(64)
  const r7 = await request(app)
    .put('/api/price-config')
    .set('Authorization', `Bearer ${adminToken}`)
    .set('X-CSRF-Token', csrf)
    .set('Cookie', [`csrf_token=${csrf}`])
    .send({ gasPricePerM3: 7.5 })
  results.push({ name: 'CSRF permite PUT /price-config com header+cookie', ok: r7.status !== 401, status: r7.status })

  let lastStatus = 200
  for (let i = 0; i < 31; i++) {
    const ri = await request(app)
      .post('/api/chatbot/message')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({})
    lastStatus = ri.status
  }
  results.push({ name: 'Rate limit chatbot retorna 429 após 30 req/min', ok: lastStatus === 429, status: lastStatus })

  const okCount = results.filter(r => r.ok).length
  const failCount = results.length - okCount
  console.log('\n=== Segurança HTTP ===')
  results.forEach(r => console.log(`${r.ok ? '✅' : '❌'} ${r.name} (status ${r.status})`))
  console.log(`Total: ${results.length} | Passou: ${okCount} | Falhou: ${failCount}`)
  process.exit(failCount === 0 ? 0 : 1)
}

run().catch((e) => { console.error('Erro nos testes HTTP', e); process.exit(1) })