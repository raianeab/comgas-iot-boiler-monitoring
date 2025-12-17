import request from 'supertest'

describe('Server routes', () => {
  let app: any
  beforeAll(() => {
    process.env.NODE_ENV = 'test'
    jest.resetModules()
    app = require('../server').default
  })

  test('GET / retorna health ok', async () => {
    const res = await request(app).get('/')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
  })

  test('GET /direct-test retorna mensagem', async () => {
    const res = await request(app).get('/direct-test')
    expect(res.status).toBe(200)
    expect(res.body.message).toContain('Rota direta')
  })

  test('rota desconhecida responde 404', async () => {
    const res = await request(app).get('/nao-existe')
    expect(res.status).toBe(404)
    expect(res.body.error).toBe('Rota não encontrada')
  })
})

describe('Server service initialization (non-test)', () => {
  beforeEach(() => {
    jest.resetModules()
  })

  test('inicializa MQTT e email válidos e inicia alarmes', async () => {
    process.env.NODE_ENV = 'development'
    const startMqttClient = jest.fn()
    const startAlarmMonitoring = jest.fn()
    const testEmailConfiguration = jest.fn(async () => true)

    jest.mock('express', () => {
      const app: any = {
        use: jest.fn(),
        get: jest.fn(),
        listen: jest.fn((port: any, cb: any) => cb && cb()),
      }
      const exp = () => app
      ;(exp as any).json = () => (req: any, res: any, next: any) => next()
      ;(exp as any).urlencoded = () => (req: any, res: any, next: any) => next()
      const handler = jest.fn()
      const router = new Proxy({}, { get: () => handler })
      return { __esModule: true, default: exp, Router: () => router }
    })
    jest.mock('../services/mqttService', () => ({ startMqttClient }))
    jest.mock('../services/alarmMonitor', () => ({ startAlarmMonitoring }))
    jest.mock('../services/emailService', () => ({ testEmailConfiguration }))
    jest.mock('../utils/logger', () => ({ logInfo: jest.fn(), logError: jest.fn() }))
    jest.mock('cors', () => () => (req: any, res: any, next: any) => next())
    jest.mock('helmet', () => () => (req: any, res: any, next: any) => next())
    const mw = () => (req: any, res: any, next: any) => next()
    jest.mock('../routes/authRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/apiRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/exportRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/alertsRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/deviceStatusRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/dailyStatsRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/alertRulesRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/chatbotRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/deviceLocationRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/priceConfigRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/monthlyEstimateRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/costAnalysisRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/testRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/geminiTts', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/ota', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/debugRoutes', () => ({ __esModule: true, default: mw }))

    const mod = require('../server')
    expect(mod.default).toBeTruthy()
    await mod.__startBackground(true)
    expect(startMqttClient).toHaveBeenCalled()
    expect(testEmailConfiguration).toHaveBeenCalled()
    expect(startAlarmMonitoring).toHaveBeenCalledWith(30)
  })

  test('email inválido não inicia alarmes', async () => {
    process.env.NODE_ENV = 'development'
    const startMqttClient = jest.fn()
    const startAlarmMonitoring = jest.fn()
    const testEmailConfiguration = jest.fn(async () => false)

    jest.mock('express', () => {
      const app: any = {
        use: jest.fn(),
        get: jest.fn(),
        listen: jest.fn((port: any, cb: any) => cb && cb()),
      }
      const exp = () => app
      ;(exp as any).json = () => (req: any, res: any, next: any) => next()
      ;(exp as any).urlencoded = () => (req: any, res: any, next: any) => next()
      const handler = jest.fn()
      const router = new Proxy({}, { get: () => handler })
      return { __esModule: true, default: exp, Router: () => router }
    })
    jest.mock('../services/mqttService', () => ({ startMqttClient }))
    jest.mock('../services/alarmMonitor', () => ({ startAlarmMonitoring }))
    jest.mock('../services/emailService', () => ({ testEmailConfiguration }))
    jest.mock('../utils/logger', () => ({ logInfo: jest.fn(), logError: jest.fn() }))
    jest.mock('cors', () => () => (req: any, res: any, next: any) => next())
    jest.mock('helmet', () => () => (req: any, res: any, next: any) => next())
    const mw = () => (req: any, res: any, next: any) => next()
    jest.mock('../routes/authRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/apiRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/exportRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/alertsRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/deviceStatusRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/dailyStatsRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/alertRulesRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/chatbotRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/deviceLocationRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/priceConfigRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/monthlyEstimateRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/costAnalysisRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/testRoutes', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/geminiTts', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/ota', () => ({ __esModule: true, default: mw }))
    jest.mock('../routes/debugRoutes', () => ({ __esModule: true, default: mw }))

    const mod = require('../server')
    await mod.__startBackground(true)
    expect(startMqttClient).toHaveBeenCalled()
    expect(testEmailConfiguration).toHaveBeenCalled()
    expect(startAlarmMonitoring).not.toHaveBeenCalled()
  })
})