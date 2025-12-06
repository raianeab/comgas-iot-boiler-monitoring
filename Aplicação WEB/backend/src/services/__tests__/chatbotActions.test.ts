import { createAlertRule, listAlertRules, toggleAlertRule, deleteAlertRule, updateDeviceConfig } from '../chatbotActions'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string, params: any[]) => {
      if (sql.startsWith('INSERT INTO alert_rules')) {
        return { rows: [{ id: 99, device_id: params[0] }] }
      }
      if (sql.startsWith('SELECT * FROM alert_rules')) {
        return { rows: [{ id: 1, is_active: true, metric: 'temp_ida', condition: 'greater_than', threshold: 80, severity: 'high' }] }
      }
      if (sql.startsWith('UPDATE alert_rules SET is_active')) {
        return { rows: [{ id: params[1], is_active: params[0] }] }
      }
      if (sql.startsWith('DELETE FROM alert_rules')) {
        return { rows: [{ id: params[0] }] }
      }
      if (sql.startsWith('UPDATE device_configs')) {
        return { rows: [{ device_id: params[4], efficiency: params[0], calorific_value: params[1], reading_interval_sec: params[2] }] }
      }
      if (sql.startsWith('SELECT device_uuid FROM devices WHERE id')) {
        return { rows: [{ device_uuid: 'uuid-1' }] }
      }
      return { rows: [] }
    })
  }
}))

jest.mock('mqtt', () => {
  const handlers: Record<string, Function[]> = {}
  const connect = jest.fn(() => ({
    connected: true,
    publish: jest.fn((topic: string, payload: string, cb?: Function) => cb && cb(undefined)),
    on: (ev: string, fn: Function) => { (handlers[ev] = handlers[ev] || []).push(fn) }
  }))
  return { connect }
})

test('createAlertRule cria e retorna sucesso', async () => {
  const res = await createAlertRule({ name: 'Alarme', metric: 'temp_ida', condition: 'greater_than', threshold: 75, severity: 'high', deviceId: 1 })
  expect(res.success).toBe(true)
  expect(res.message).toContain('✅ Alarme criado')
})

test('listAlertRules retorna lista formatada', async () => {
  const res = await listAlertRules()
  expect(res.success).toBe(true)
  expect(res.message).toContain('📋')
})

test('toggleAlertRule ativa/desativa', async () => {
  const res = await toggleAlertRule(1, true)
  expect(res.success).toBe(true)
})

test('deleteAlertRule exclui', async () => {
  const res = await deleteAlertRule(1)
  expect(res.success).toBe(true)
})

test('updateDeviceConfig atualiza e publica via MQTT', async () => {
  const res = await updateDeviceConfig({ deviceId: 1, efficiency: 0.85, calorificValue: 10.5, readingInterval: 20 })
  expect(res.success).toBe(true)
  expect(res.message).toContain('✅')
})

test('createAlertRule suporta intervalo e email', async () => {
  const res = await createAlertRule({ name: 'Alarme', metric: 'flow', condition: 'between', thresholdMin: 10, thresholdMax: 20, severity: 'medium', deviceId: 1, notificationEmail: 'n@example.com' })
  expect(res.success).toBe(true)
  expect(res.message).toContain('Notificações serão enviadas')
})

test('listAlertRules trata erro', async () => {
  const client = (await import('../../config/supabaseClient')).default as any
  client.query.mockImplementationOnce(async () => { throw new Error('falha') })
  const res = await listAlertRules()
  expect(res.success).toBe(false)
})

test('toggleAlertRule retorna não encontrado', async () => {
  const client = (await import('../../config/supabaseClient')).default as any
  client.query.mockImplementationOnce(async () => ({ rows: [] }))
  const res = await toggleAlertRule(999, true)
  expect(res.success).toBe(false)
})

test('updateDeviceConfig sem parâmetros retorna erro', async () => {
  const res = await updateDeviceConfig({ deviceId: 1 })
  expect(res.success).toBe(false)
})

test('updateDeviceConfig trata dispositivo não encontrado', async () => {
  const client = (await import('../../config/supabaseClient')).default as any
  client.query.mockImplementationOnce(async () => ({ rows: [] }))
  const res = await updateDeviceConfig({ deviceId: 1, efficiency: 0.9 })
  expect(res.success).toBe(false)
})

// erro de MQTT não impede sucesso geral (branch coberto indiretamente)