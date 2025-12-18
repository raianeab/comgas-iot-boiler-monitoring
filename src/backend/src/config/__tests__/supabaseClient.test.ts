import type { PoolConfig } from 'pg'

let capturedConfig: any = null
const handlers: Record<string, Function[]> = {}

jest.mock('pg', () => ({
  Pool: class MockPool {
    constructor(cfg: PoolConfig) { capturedConfig = cfg }
    on(ev: string, fn: Function) { (handlers[ev] = handlers[ev] || []).push(fn) }
    emit(ev: string, payload?: any) { (handlers[ev] || []).forEach((fn) => fn(payload)) }
  }
}))

jest.mock('dotenv', () => ({
  __esModule: true,
  default: { config: jest.fn(() => {}) },
  config: jest.fn(() => {})
}))

describe('supabaseClient config e eventos', () => {
  beforeEach(() => {
    jest.resetModules()
    process.env.DB_PASSWORD = 'test'
    delete process.env.DB_HOST
    delete process.env.DB_PORT
    delete process.env.DB_NAME
    delete process.env.DB_USER
  })

  test('usa valores padrão e não lança quando DB_PASSWORD está definido', async () => {
    const pool = (await import('../supabaseClient')).default as any
    expect(capturedConfig.host).toBe('localhost')
    expect(capturedConfig.port).toBe(5432)
    expect(capturedConfig.database).toBe('iot_database')
    expect(capturedConfig.user).toBe('postgres')
    expect(capturedConfig.password).toBe('test')
    const log = jest.spyOn(console, 'log').mockImplementation(() => {})
    pool.emit('connect')
    expect(log).toHaveBeenCalledWith('Conectado ao banco de dados PostgreSQL')
    log.mockRestore()
  })

  test('lança erro quando DB_PASSWORD não está definida', async () => {
    jest.resetModules()
    delete process.env.DB_PASSWORD
    await expect(import('../supabaseClient')).rejects.toThrow('DB_PASSWORD deve estar definida no arquivo .env')
  })

  test('log de erro no pool em evento error', async () => {
    const pool = (await import('../supabaseClient')).default as any
    const err = new Error('fail')
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    pool.emit('error', err)
    expect(errorSpy).toHaveBeenCalled()
    errorSpy.mockRestore()
  })
})