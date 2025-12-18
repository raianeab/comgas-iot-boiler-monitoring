import { processUserQuestion, generateQuestionSuggestions } from '../chatbotService'

jest.mock('@google/generative-ai', () => {
  const gen = {
    generateContent: jest.fn(async () => ({ response: { text: () => 'Resposta do Gemini' } }))
  }
  return {
    __esModule: true,
    GoogleGenerativeAI: class {
      getGenerativeModel() {
        return gen
      }
    },
    __mock: { gen }
  }
})

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: { query: jest.fn(async (sql: string) => ({ rows: [{ id: 1, can_access_device_id: 1 }] })) }
}))

jest.mock('../dataRetriever', () => ({
  getUserConsumptionData: jest.fn(async () => 'Consumo'),
  getUserAlerts: jest.fn(async () => 'Alertas'),
  detectPeriod: jest.fn(() => 7),
  getDeviceInfo: jest.fn(async () => 'INFORMAÇÕES DO DISPOSITIVO'),
  getSystemStats: jest.fn(async () => 'ESTATÍSTICAS'),
  getHourlyData: jest.fn(async () => 'Hora'),
  getPeakConsumption: jest.fn(async () => 'Picos'),
  getDailyData: jest.fn(async () => 'Diário'),
  getUsersInfo: jest.fn(async () => 'Usuários')
}))

jest.mock('../chartDataService', () => ({
  detectAndGenerateChart: jest.fn(async () => null)
}))

jest.mock('../weatherService', () => ({
  getDeviceWeather: jest.fn(async () => ({ current: { temp_c: 25 }, forecast: [] })),
  formatWeatherForChatbot: jest.fn(() => 'Clima formatado')
}))

test('processUserQuestion retorna texto do Gemini', async () => {
  const res = await processUserQuestion('u1', 'Qual é o status do sistema?', false)
  expect(typeof res).toBe('string')
})

test('generateQuestionSuggestions retorna lista', () => {
  const list = generateQuestionSuggestions()
  expect(Array.isArray(list)).toBe(true)
  expect(list.length).toBe(10)
})

test('processUserQuestion retorna objeto de gráfico quando detectado', async () => {
  const chart = (await import('../chartDataService')) as any
  chart.detectAndGenerateChart.mockResolvedValueOnce({ title: 'Graf', data: [] })
  const res = await processUserQuestion('u1', 'Mostre gráfico de consumo', false)
  expect(typeof res).toBe('object')
  expect(res.title).toBe('Graf')
})

test('processUserQuestion modo voz otimiza consultas', async () => {
  const res = await processUserQuestion('u1', 'Quais foram os picos?', true)
  expect(typeof res).toBe('string')
})

test('processUserQuestion inclui clima quando solicitado', async () => {
  const res = await processUserQuestion('u1', 'Qual é o clima e a previsão?', false)
  expect(typeof res).toBe('string')
})

test('processUserQuestion aplica fallback quando resposta negativa', async () => {
  const google: any = await import('@google/generative-ai')
  google.__mock.gen.generateContent
    .mockResolvedValueOnce({ response: { text: () => 'não posso responder' } })
    .mockResolvedValueOnce({ response: { text: () => 'Fallback útil' } })
  const res = await processUserQuestion('u1', 'Explique consumo', false)
  expect(res).toContain('Fallback útil')
})

test('processUserQuestion retorna erro específico para API key', async () => {
  const google: any = await import('@google/generative-ai')
  google.__mock.gen.generateContent.mockImplementationOnce(async () => { throw new Error('API key inválida') })
  const res = await processUserQuestion('u1', 'Qualquer', false)
  expect(res).toContain('Chave da API Gemini inválida')
})

test('processUserQuestion retorna erro genérico em falha', async () => {
  const google: any = await import('@google/generative-ai')
  google.__mock.gen.generateContent.mockImplementationOnce(async () => { throw new Error('falha genérica') })
  const res = await processUserQuestion('u1', 'Qualquer 2', false)
  expect(res).toContain('ocorreu um erro')
})