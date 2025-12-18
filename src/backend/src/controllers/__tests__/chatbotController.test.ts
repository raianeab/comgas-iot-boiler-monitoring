import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

jest.mock('../../middleware/rateLimitMiddleware', () => ({
  __esModule: true,
  chatbotLimiter: (req: any, res: any, next: any) => next(),
  authLimiter: (req: any, res: any, next: any) => next(),
  exportLimiter: (req: any, res: any, next: any) => next(),
  createResourceLimiter: (req: any, res: any, next: any) => next(),
  generalLimiter: (req: any, res: any, next: any) => next()
}))

jest.mock('../../middleware/csrfMiddleware', () => ({
  __esModule: true,
  validateCsrfToken: (req: any, res: any, next: any) => next(),
  generateCsrfToken: () => 'csrf'
}))

jest.mock('../../services/chatbotService', () => ({
  __esModule: true,
  processUserQuestion: jest.fn(async () => 'Olá do chatbot'),
  generateQuestionSuggestions: jest.fn(() => Array.from({ length: 10 }, (_, i) => `Sugestão ${i + 1}`))
}))

jest.mock('../../services/chatbotStreamingService', () => ({
  __esModule: true,
  processUserQuestionStreaming: jest.fn(async function* () {
    yield 'Parte A'
    yield 'Parte B'
  })
}))

function token(userId: string) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId, role: 'operador' }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('POST /api/chatbot/message retorna sucesso', async () => {
  const res = await request(app)
    .post('/api/chatbot/message')
    .set('Authorization', `Bearer ${token('u1')}`)
    .send({ message: 'status', isVoiceMode: false })
  expect(res.status).toBe(200)
  expect(res.body.success).toBe(true)
  expect(typeof res.body.reply).toBe('string')
})

test('POST /api/chatbot/message-stream envia chunks', async () => {
  const res = await request(app)
    .post('/api/chatbot/message-stream')
    .set('Authorization', `Bearer ${token('u1')}`)
    .send({ message: 'status', isVoiceMode: false })
  expect([200,204]).toContain(res.status)
})

test('GET /api/chatbot/suggestions retorna lista', async () => {
  const res = await request(app)
    .get('/api/chatbot/suggestions')
    .set('Authorization', `Bearer ${token('u1')}`)
  expect(res.status).toBe(200)
  expect(Array.isArray(res.body.suggestions)).toBe(true)
})

test('GET /api/chatbot/health indica online', async () => {
  const res = await request(app)
    .get('/api/chatbot/health')
    .set('Authorization', `Bearer ${token('u1')}`)
  expect(res.status).toBe(200)
  expect(res.body.status).toBe('online')
})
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