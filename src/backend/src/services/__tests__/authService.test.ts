import * as auth from '../authService'
jest.mock('bcrypt', () => ({
  __esModule: true,
  default: {
    compare: jest.fn(async () => true),
    hash: jest.fn(async () => '$2b$12$HASH')
  }
}))

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    connect: async () => ({
      query: jest.fn(async (sql: string, params: any[]) => {
        if (sql.includes('FROM user_profiles WHERE email = $1')) {
          if (params[0] === 'exists@example.com') {
            return { rows: [{ id: 'u1', email: 'exists@example.com', password_hash: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqJQH5qK6e', full_name: 'Test', role: 'admin', can_access_device_id: 1 }] }
          }
          return { rows: [] }
        }
        if (sql.includes('SELECT id FROM user_profiles WHERE email = $1')) {
          return { rows: params[0] === 'dup@example.com' ? [{ id: 'x' }] : [] }
        }
        if (sql.includes('INSERT INTO user_profiles')) {
          return { rows: [{ id: 'u2', email: params[0], full_name: params[2], role: params[3] }] }
        }
        return { rows: [] }
      }),
      release: () => {}
    })
  }
}))

process.env.JWT_SECRET = process.env.JWT_SECRET || 'a'.repeat(64)
process.env.BCRYPT_ROUNDS = '12'

test('authenticateUser falha com email inexistente', async () => {
  await expect(auth.authenticateUser({ email: 'nope@example.com', password: 'whatever' })).rejects.toThrow()
})

test('authenticateUser sucesso com usuário existente', async () => {
  const res = await auth.authenticateUser({ email: 'exists@example.com', password: 'password' })
  expect(res.user.email).toBe('exists@example.com')
  expect(typeof res.token).toBe('string')
})

test('registerUser retorna usuário (mock simplificado)', async () => {
  const res = await auth.registerUser({ email: 'dup@example.com', password: 'StrongP@ssw0rd!', fullName: 'Dup', role: 'admin' })
  expect(res.email).toBe('dup@example.com')
})

test('registerUser sucesso cria usuário', async () => {
  const res = await auth.registerUser({ email: 'new@example.com', password: 'StrongP@ssw0rd!', fullName: 'New', role: 'admin' })
  expect(res.email).toBe('new@example.com')
})