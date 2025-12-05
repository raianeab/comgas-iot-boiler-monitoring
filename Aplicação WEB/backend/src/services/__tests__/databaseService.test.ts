import { saveTelemetryData, saveAlert, updateDeviceHeartbeat } from '../databaseService'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    connect: jest.fn(async () => ({
      query: jest.fn(async (sql: string, params: any[]) => {
        if (sql.includes('SELECT id FROM devices WHERE device_uuid')) {
          return { rows: [{ id: 1 }] }
        }
        if (sql.includes('SELECT energy_daily, gas_daily')) {
          return { rows: [{ energy_daily: 3.0, gas_daily: 0.5 }] }
        }
        return { rows: [] }
      }),
      release: jest.fn()
    }))
  }
}))

test('saveTelemetryData retorna true com dados válidos', async () => {
  const ok = await saveTelemetryData('uuid-1', { calculated_kwh: 1.2, gas_m3: 0.3 })
  expect(ok).toBe(true)
})

test('saveAlert retorna true com dados válidos', async () => {
  const ok = await saveAlert('uuid-1', { type: 'temp', severity: 'high', message: 'Alto', timestamp: new Date().toISOString() })
  expect(ok).toBe(true)
})

test('updateDeviceHeartbeat retorna true', async () => {
  const ok = await updateDeviceHeartbeat('uuid-1')
  expect(ok).toBe(true)
})

test('saveTelemetryData retorna false quando dispositivo não encontrado', async () => {
  const client = (await import('../../config/supabaseClient')).default as any
  client.connect.mockResolvedValueOnce({
    query: jest.fn(async (sql: string) => ({ rows: [] })),
    release: jest.fn()
  })
  const ok = await saveTelemetryData('uuid-missing', { calculated_kwh: 1.0 })
  expect(ok).toBe(false)
})

test('saveAlert retorna false em erro de inserção', async () => {
  const client = (await import('../../config/supabaseClient')).default as any
  client.connect.mockResolvedValueOnce({
    query: jest.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM devices WHERE device_uuid')) return { rows: [{ id: 1 }] }
      throw new Error('insert fail')
    }),
    release: jest.fn()
  })
  const ok = await saveAlert('uuid-1', { type: 'temp', severity: 'high', message: 'Alto', timestamp: new Date().toISOString() })
  expect(ok).toBe(false)
})

test('updateDeviceHeartbeat retorna false em erro', async () => {
  const client = (await import('../../config/supabaseClient')).default as any
  client.connect.mockResolvedValueOnce({
    query: jest.fn(async () => { throw new Error('heartbeat fail') }),
    release: jest.fn()
  })
  const ok = await updateDeviceHeartbeat('uuid-err')
  expect(ok).toBe(false)
})