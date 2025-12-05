import { getUserDeviceId, getUserDeviceIdOrDefault, canUserAccessDevice, getUserInfo, executeQuery, findOneOrFail } from '../dbHelpers'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    connect: async () => ({
      query: jest.fn(async (sql: string, params: any[]) => {
        if (sql.includes('FROM user_profiles WHERE id = $1')) {
          if (params[0] === 'u1') return { rows: [{ can_access_device_id: 1, id: 'u1', email: 'u1@example.com', role: 'operador' }] }
          if (params[0] === 'admin') return { rows: [{ can_access_device_id: 1, id: 'admin', email: 'admin@example.com', role: 'admin' }] }
          return { rows: [] }
        }
        if (sql.includes('SELECT id FROM devices LIMIT 1')) {
          return { rows: [{ id: 2 }] }
        }
        if (sql.includes('SELECT * FROM devices WHERE id = $1')) {
          return { rows: [{ id: params[0], name: 'Device' }] }
        }
        return { rows: [] }
      }),
      release: () => {}
    })
  }
}))

test('getUserDeviceId retorna id do dispositivo do usuário', async () => {
  const id = await getUserDeviceId('u1')
  expect(id).toBe(1)
})

test('getUserDeviceIdOrDefault retorna fallback quando usuário não possui', async () => {
  const id = await getUserDeviceIdOrDefault('nope')
  expect(id).toBe(2)
})

test('canUserAccessDevice permite admin para qualquer device', async () => {
  const ok = await canUserAccessDevice('admin', 999, 'admin')
  expect(ok).toBe(true)
})

test('getUserInfo retorna dados do usuário', async () => {
  const user = await getUserInfo('u1')
  expect(user.email).toBe('u1@example.com')
})

test('executeQuery e findOneOrFail funcionam', async () => {
  const rows = await executeQuery('SELECT * FROM devices WHERE id = $1', [1])
  expect(rows.length).toBe(1)
  const one = await findOneOrFail('SELECT * FROM devices WHERE id = $1', [1], 'Device não encontrado')
  expect(one.id).toBe(1)
})