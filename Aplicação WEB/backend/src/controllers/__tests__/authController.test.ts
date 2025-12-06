import request from 'supertest'
import app from '../../server'

jest.mock('../../services/authService', () => ({
  __esModule: true,
  authenticateUser: jest.fn(async () => ({ token: 'jwt', user: { id: 'u1', email: 'a@b.com', fullName: 'Alice', role: 'admin' } })),
  registerUser: jest.fn(async ({ email, fullName, role }) => ({ id: 'u2', email, fullName, role }))
}))

jest.mock('../../middleware/rateLimitMiddleware', () => ({
  __esModule: true,
  authLimiter: (req: any, res: any, next: any) => next(),
  chatbotLimiter: (req: any, res: any, next: any) => next(),
  exportLimiter: (req: any, res: any, next: any) => next(),
  createResourceLimiter: (req: any, res: any, next: any) => next(),
  generalLimiter: (req: any, res: any, next: any) => next()
}))

jest.mock('../../middleware/csrfMiddleware', () => ({
  __esModule: true,
  generateCsrfToken: () => 'csrf',
  validateCsrfToken: (req: any, res: any, next: any) => next()
}))

jest.mock('../../middleware/accessControlMiddleware', () => ({
  __esModule: true,
  requireRole: () => (req: any, res: any, next: any) => next(),
  requirePermission: () => (req: any, res: any, next: any) => next(),
  requireDeviceAccess: (req: any, res: any, next: any) => next(),
  requireWriteAccess: (req: any, res: any, next: any) => next(),
  requireAdminOrEngineer: (req: any, res: any, next: any) => next(),
  requireAdmin: (req: any, res: any, next: any) => next(),
  UserRole: { ADMIN: 'admin', ENGENHEIRO: 'engenheiro', OPERADOR: 'operador', VISUALIZADOR: 'visualizador' }
}))

test('POST /auth/login retorna JWT e csrf', async () => {
  const res = await request(app).post('/auth/login').send({ email: 'a@b.com', password: 'secret123' })
  expect(res.status).toBe(200)
  expect(res.body).toHaveProperty('token')
  expect(res.body).toHaveProperty('csrfToken')
})

test('POST /auth/register cria usuário', async () => {
  const res = await request(app).post('/auth/register').send({ email: 'new@b.com', password: 'secret123', full_name: 'Novo', role: 'operador' })
  expect(res.status).toBe(201)
  expect(res.body.user.email).toBe('new@b.com')
})

test('POST /auth/login falha validação quando vazio', async () => {
  const res = await request(app).post('/auth/login').send({ email: '', password: '' })
  expect(res.status).toBe(400)
})

test('POST /auth/register falha validação quando payload inválido', async () => {
  const res = await request(app).post('/auth/register').send({ email: 'bad', password: '1', full_name: 'A', role: 'foo' })
  expect(res.status).toBe(400)
})