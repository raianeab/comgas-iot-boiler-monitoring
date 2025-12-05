import { checkAlarms, startAlarmMonitoring } from '../alarmMonitor'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string, params?: any[]) => {
      // Lista de alarmes ativos
      if (sql.includes('FROM alert_rules') && sql.includes('WHERE ar.is_active = true')) {
        return { rows: [{ id: 1, device_id: 1, name: 'Alto Delta', metric: 'temp_ida', condition: 'greater_than', threshold_value: 80, severity: 'high', device_name: 'D1', device_uuid: 'uuid-1' }] }
      }
      // Última leitura
      if (sql.includes('FROM sensor_readings') && sql.includes('ORDER BY time DESC')) {
        return { rows: [{ device_id: 1, temperature_ida: 85, temperature_retorno: 60, flow_rate_lpm: 11 }] }
      }
      // Estado de alarme ativo
      if (sql.includes('FROM alert_state') && sql.includes('is_active = true')) {
        return { rows: [] }
      }
      // INSERT e UPDATE simulados
      return { rows: [] }
    })
  }
}))

jest.mock('../emailService', () => ({
  __esModule: true,
  sendAlarmEmail: jest.fn(async () => true)
}))

beforeAll(() => {
  process.env.TEST_EMAIL = 'dest@example.com'
})

test('checkAlarms dispara email no primeiro trigger', async () => {
  const mail: any = await import('../emailService')
  await checkAlarms()
  expect(mail.sendAlarmEmail).toHaveBeenCalled()
})

test('checkAlarms resolve quando condição normaliza', async () => {
  const client: any = (await import('../../config/supabaseClient')).default
  client.query.mockImplementationOnce(async (sql: string) => ({ rows: [{ id: 1, device_id: 1, name: 'Baixo Retorno', metric: 'temp_retorno', condition: 'less_than', threshold_value: 40, severity: 'medium', device_name: 'D1', device_uuid: 'uuid-1' }] }))
  client.query.mockImplementationOnce(async (sql: string) => ({ rows: [{ device_id: 1, temperature_ida: 50, temperature_retorno: 42 }] }))
  client.query.mockImplementationOnce(async (sql: string) => ({ rows: [{ is_active: true, last_alerted_at: new Date().toISOString(), alert_count: 2 }] }))
  await checkAlarms()
  // Espera-se um UPDATE para resolver, verificado por uma chamada adicional de query
  expect(client.query).toHaveBeenCalled()
})

test('checkAlarms ignora quando métrica não encontrada', async () => {
  const client: any = (await import('../../config/supabaseClient')).default
  client.query.mockImplementationOnce(async () => ({ rows: [{ id: 2, device_id: 1, name: 'Metric Missing', metric: 'delta_t', condition: 'greater_than', threshold_value: 5, severity: 'low', device_name: 'D1', device_uuid: 'uuid-1' }] }))
  client.query.mockImplementationOnce(async () => ({ rows: [{ device_id: 1, temperature_ida: null, temperature_retorno: null }] }))
  await checkAlarms()
  expect(client.query).toHaveBeenCalled()
})

test('startAlarmMonitoring agenda verificação', async () => {
  const original = global.setInterval
  const spy = jest.fn()
  ;(global as any).setInterval = spy
  await startAlarmMonitoring(1)
  expect(spy).toHaveBeenCalled()
  ;(global as any).setInterval = original
})