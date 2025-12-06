jest.mock('mqtt', () => {
  const events: Record<string, Function[]> = {}
  const client = {
    on: (event: string, handler: Function) => {
      events[event] = events[event] || []
      events[event].push(handler)
      return client
    },
    end: () => {}
  }
  return {
    connect: () => client
  }
})

jest.mock('pg', () => {
  class MockPool {
    query = jest.fn(async () => ({ rows: [] }))
    on = jest.fn()
    connect = jest.fn(async () => ({
      query: jest.fn(async () => ({ rows: [] })),
      release: jest.fn()
    }))
  }
  return { Pool: MockPool }
})

;(global as any).fetch = jest.fn(async () => ({ ok: false, status: 500, text: async () => 'mocked error' }))

process.env.JWT_SECRET = process.env.JWT_SECRET || 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
process.env.GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || 'test'
process.env.GOOGLE_TTS_API_KEY = process.env.GOOGLE_TTS_API_KEY || 'test'
process.env.ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'test'
process.env.NODE_ENV = 'test'