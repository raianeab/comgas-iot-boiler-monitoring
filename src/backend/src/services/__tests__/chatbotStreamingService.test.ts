import { processUserQuestionStreaming } from '../chatbotStreamingService'

jest.mock('@google/generative-ai', () => {
  const gen = {
    generateContentStream: jest.fn(async () => ({
      stream: {
        async *[Symbol.asyncIterator]() {
          yield { text: () => 'Parte 1 ' }
          yield { text: () => 'Parte 2' }
        }
      }
    }))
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

test('processUserQuestionStreaming produz chunks de texto', async () => {
  const chunks: string[] = []
  for await (const c of processUserQuestionStreaming('u1', 'status', false)) {
    chunks.push(c)
  }
  expect(chunks.join('')).toContain('Parte')
})

test('processUserQuestionStreaming lida com erro', async () => {
  const google: any = await import('@google/generative-ai')
  google.__mock.gen.generateContentStream.mockImplementationOnce(async () => { throw new Error('stream fail') })
  const chunks: string[] = []
  for await (const c of processUserQuestionStreaming('u1', 'status', false)) {
    chunks.push(c)
  }
  expect(chunks.join('')).toContain('Erro ao processar sua pergunta')
})