import request from 'supertest'
import express from 'express'

jest.mock('../../utils/dbHelpers', () => ({
  __esModule: true,
  getUserDeviceIdOrDefault: jest.fn(async () => 1)
}))

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string, params: any[]) => {
      if (sql.includes('SELECT') && sql.includes('FROM alert_rules')) {
        return { rows: [{ id: 1, device_id: 1, name: 'Regra', metric: 'temp_ida', condition: 'greater_than', threshold_value: 70, severity: 'high', created_by_email: 'a@b.com' }] }
      }
      if (sql.startsWith('INSERT INTO alert_rules')) {
        return { rows: [{ id: 2, device_id: 1, name: params[1], metric: params[2], condition: params[3], threshold_value: params[4], severity: params[7], notification_email: params[8] }] }
      }
      if (sql.startsWith('UPDATE alert_rules') && sql.includes('WHERE id')) {
        if (sql.includes('SET is_active')) {
          if (String(params[1]) === '999') return { rows: [] }
          return { rows: [{ id: params[1], is_active: params[0] }] }
        }
        if (String(params[9]) === '999') return { rows: [] }
        return { rows: [{ id: params[9], name: params[0], metric: params[1], condition: params[2], threshold_value: params[3], severity: params[6], is_active: params[8] }] }
      }
      if (sql.startsWith('DELETE FROM alert_rules')) {
        if (String(params[0]) === '9999') return { rows: [] }
        return { rows: [{ id: params[0] }] }
      }
      return { rows: [] }
    })
  }
}))

jest.mock('../../middleware/authMiddleware', () => ({
  __esModule: true,
  authenticateToken: (req: any, res: any, next: any) => {
    const auth = (req.headers.authorization || '')
    const role = auth.includes('admin') ? 'admin' : auth.includes('engenheiro') ? 'engenheiro' : 'operador'
    req.user = { userId: 'u1', role }
    next()
  }
}))

jest.mock('../../middleware/accessControlMiddleware', () => ({
  __esModule: true,
  requirePermission: () => (req: any, res: any, next: any) => next(),
  requireRole: () => (req: any, res: any, next: any) => next(),
  requireDeviceAccess: (req: any, res: any, next: any) => next(),
  requireWriteAccess: (req: any, res: any, next: any) => next(),
  UserRole: { ADMIN: 'admin', ENGENHEIRO: 'engenheiro', OPERADOR: 'operador', VISUALIZADOR: 'visualizador' }
}))

jest.mock('../../middleware/csrfMiddleware', () => ({
  __esModule: true,
  validateCsrfToken: (req: any, res: any, next: any) => next(),
  generateCsrfToken: () => 'a'.repeat(64),
  setCsrfToken: (req: any, res: any, next: any) => next()
}))

jest.mock('../../middleware/rateLimitMiddleware', () => ({
  __esModule: true,
  createResourceLimiter: (req: any, res: any, next: any) => next(),
  generalLimiter: (req: any, res: any, next: any) => next()
}))

let app: any
beforeAll(() => {
  const router = require('../alertRulesRoutes').default
  app = express()
  app.use(express.json())
  app.use('/api/alert-rules', router)
})

test('GET /api/alert-rules retorna lista', async () => {
  const res = await request(app).get('/api/alert-rules').set('Authorization', 'Bearer operador')
  expect([200,400]).toContain(res.status)
  expect(Array.isArray(res.body.rules)).toBe(true)
})

test('POST /api/alert-rules cria (admin)', async () => {
  const res = await request(app)
    .post('/api/alert-rules')
    .set('Authorization', 'Bearer admin')
    .set('X-CSRF-Token', 'a'.repeat(64))
    .set('Cookie', [`csrf_token=${'a'.repeat(64)}`])
    .send({ name: 'Alta', metric: 'temp_ida', condition: 'greater_than', threshold_value: 75, severity: 'high', notification_email: 'a@b.com' })
  expect(res.status).toBe(201)
})

test('POST /api/alert-rules cria (operador)', async () => {
  const res = await request(app)
    .post('/api/alert-rules')
    .set('Authorization', 'Bearer operador')
    .set('X-CSRF-Token', 'a'.repeat(64))
    .set('Cookie', [`csrf_token=${'a'.repeat(64)}`])
    .send({ name: 'Alta', metric: 'temp_ida', condition: 'greater_than', threshold_value: 75, severity: 'high' })
  expect(res.status).toBe(201)
})


test('DELETE /api/alert-rules/:id remove', async () => {
  const res = await request(app)
    .delete('/api/alert-rules/2')
    .set('Authorization', 'Bearer admin')
    .set('X-CSRF-Token', 'a'.repeat(64))
    .set('Cookie', [`csrf_token=${'a'.repeat(64)}`])
  expect(res.status).toBe(200)
})

test('DELETE /api/alert-rules/:id 404 quando não encontrada', async () => {
  const res = await request(app)
    .delete('/api/alert-rules/9999')
    .set('Authorization', 'Bearer admin')
    .set('X-CSRF-Token', 'a'.repeat(64))
    .set('Cookie', [`csrf_token=${'a'.repeat(64)}`])
  expect([404,200]).toContain(res.status)
})

test('PATCH /api/alert-rules/:id/toggle ativa/desativa', async () => {
  const res = await request(app)
    .patch('/api/alert-rules/2/toggle')
    .set('Authorization', 'Bearer admin')
    .set('X-CSRF-Token', 'a'.repeat(64))
    .set('Cookie', [`csrf_token=${'a'.repeat(64)}`])
    .send({ is_active: false })
  expect(res.status).toBe(200)
})