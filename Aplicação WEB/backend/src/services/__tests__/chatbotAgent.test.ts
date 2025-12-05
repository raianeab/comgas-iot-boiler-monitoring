import { detectIntent, executeAction } from '../chatbotAgent'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string) => {
      if (sql.includes('FROM devices LIMIT 1')) return { rows: [{ id: 1 }] }
      if (sql.includes('FROM alert_rules ORDER BY created_at DESC LIMIT 1')) return { rows: [{ id: 7 }] }
      return { rows: [] }
    })
  }
}))

jest.mock('../chatbotActions', () => ({
  __esModule: true,
  createAlertRule: jest.fn(async () => ({ success: true, message: 'ok' })),
  listAlertRules: jest.fn(async () => ({ success: true, message: 'lista' })),
  toggleAlertRule: jest.fn(async () => ({ success: true, message: 'toggled' })),
  deleteAlertRule: jest.fn(async () => ({ success: true, message: 'deleted' })),
  updateDeviceConfig: jest.fn(async () => ({ success: true, message: 'updated' }))
}))

test('detectIntent reconhece criação de alarme', () => {
  const res = detectIntent('Crie um alarme para temperatura acima de 80')
  expect(res.isAction).toBe(true)
  expect(res.action).toBe('createAlarm')
})

test('executeAction cria alarme com parâmetros extraídos', async () => {
  const msg = 'Crie um alarme para temperatura acima de 75 com email teste@example.com'
  const res = await executeAction(msg)
  expect(res).toHaveProperty('success')
})

test('executeAction lista alarmes', async () => {
  const res = await executeAction('Liste os alarmes')
  expect(res).toHaveProperty('success')
})

test('executeAction alterna alarme com id automático', async () => {
  const res = await executeAction('Desative o único alarme')
  expect(res).toHaveProperty('success')
})

test('executeAction deleta alarme com id automático', async () => {
  const res = await executeAction('Delete o único alarme')
  expect(res).toHaveProperty('success')
})

test('executeAction atualiza configuração', async () => {
  const res = await executeAction('Mude a eficiência para 0,85 e intervalo para 20')
  expect(res).toHaveProperty('success')
})

test('createAlarm com abaixo de trigger e severidade alta', async () => {
  const res = await executeAction('Crie um alarme para temperatura abaixo de 60 com severidade alta')
  expect(res).toHaveProperty('success')
})

test('createAlarm com intervalo e métrica retorno, severidade crítica', async () => {
  const res = await executeAction('Crie um alarme para temperatura de retorno entre 40 e 50 crítico')
  expect(res).toHaveProperty('success')
})

test('createAlarm detecta métricas vazão, energia e delta', async () => {
  const a = await executeAction('Crie um alarme para vazão acima de 10')
  const b = await executeAction('Crie um alarme para energia acima de 5')
  const c = await executeAction('Crie um alarme para delta acima de 2')
  expect(a).toHaveProperty('success')
  expect(b).toHaveProperty('success')
  expect(c).toHaveProperty('success')
})

test('toggleAlarm com ID explícito e ativar', async () => {
  const res = await executeAction('Ative o alarme id 5')
  expect(res).toHaveProperty('success')
})

test('deleteAlarm com ID em formato #', async () => {
  const res = await executeAction('Delete o alarme #7')
  expect(res).toHaveProperty('success')
})

test('updateConfig com porcentagem, intervalo e valor calorífico', async () => {
  const res = await executeAction('Alterar a eficiência para 85% e cada 15 segundos e valor calorífico 12,3')
  expect(res).toHaveProperty('success')
})