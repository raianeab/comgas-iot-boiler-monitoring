import { evaluateAlertRules, evaluateDailyRules, getActiveRules } from '../alertEvaluationService'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string, params?: any[]) => {
      // Regras ativas
      if (sql.includes('FROM alert_rules') && sql.includes('is_active = true')) {
        return { rows: [
          { id: 1, device_id: 1, name: 'Temp Ida Alta', metric: 'temp_ida', condition: 'greater_than', threshold_value: 70, severity: 'high' },
          { id: 2, device_id: 1, name: 'Delta T baixo', metric: 'delta_t', condition: 'less_than', threshold_value: 2, severity: 'medium' }
        ] }
      }
      // Estado do alarme
      if (sql.includes('FROM alert_state') && sql.includes('WHERE device_id')) {
        return { rows: [] }
      }
      // Nome do dispositivo
      if (sql.includes('SELECT name FROM devices')) {
        return { rows: [{ name: 'Dispositivo 1' }] }
      }
      // Diário
      if (sql.includes('SUM(calculated_kwh)')) {
        return { rows: [{ energy_daily: '3.0', gas_daily: '1.0' }] }
      }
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

beforeEach(async () => {
  const mail: any = await import('../emailService')
  mail.sendAlarmEmail.mockClear()
})

test('getActiveRules retorna lista não vazia', async () => {
  const rules = await getActiveRules(1)
  expect(rules.length).toBeGreaterThan(0)
})

test('evaluateAlertRules cria alerta no primeiro trigger', async () => {
  const data = { temperature_ida: 75, temperature_retorno: 74, flow_rate_lpm: 10 }
  await evaluateAlertRules(1, data)
  const mail: any = await import('../emailService')
  expect(mail.sendAlarmEmail).toHaveBeenCalled()
})

test('evaluateAlertRules não cria alerta quando métrica ausente', async () => {
  const data = { flow_rate_lpm: 10 }
  await evaluateAlertRules(1, data)
  const mail: any = await import('../emailService')
  expect(mail.sendAlarmEmail).not.toHaveBeenCalled()
})

test('evaluateDailyRules avalia e envia email quando acima do limite', async () => {
  const client: any = (await import('../../config/supabaseClient')).default
  // Ajusta regras ativas para diário
  client.query.mockImplementationOnce(async () => ({ rows: [ { id: 3, device_id: 1, name: 'Energia diária alta', metric: 'energy_daily', condition: 'greater_than', threshold_value: 2.0, severity: 'high' } ] }))
  // SUMs já mockados no provider
  await evaluateDailyRules(1)
  const mail: any = await import('../emailService')
  expect(mail.sendAlarmEmail).toHaveBeenCalled()
})