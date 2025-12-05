import { corsOptions } from '../../config/corsConfig'
import { validateOrigin } from '../../config/corsConfig'

test('CORS permite X-CSRF-Token nos allowedHeaders', () => {
  expect((corsOptions.allowedHeaders || [])).toContain('X-CSRF-Token')
})

test('CORS bloqueia requisições sem Origin em produção', (done) => {
  const prev = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  ;(corsOptions.origin as any)(undefined, (err: Error | null, allow?: boolean) => {
    expect(allow).toBe(false)
    process.env.NODE_ENV = prev
    done()
  })
})

test('CORS permite sem Origin em desenvolvimento', (done) => {
  const prev = process.env.NODE_ENV
  process.env.NODE_ENV = 'development'
  ;(corsOptions.origin as any)(undefined, (err: Error | null, allow?: boolean) => {
    expect(allow).toBe(true)
    process.env.NODE_ENV = prev
    done()
  })
})

test('CORS permite origem na whitelist', (done) => {
  ;(corsOptions.origin as any)('http://localhost:3000', (err: Error | null, allow?: boolean) => {
    expect(err).toBeNull()
    expect(allow).toBe(true)
    done()
  })
})

test('CORS bloqueia origem não permitida com erro', (done) => {
  ;(corsOptions.origin as any)('http://malicioso.com', (err: Error | null) => {
    expect(err).toBeInstanceOf(Error)
    done()
  })
})

test('validateOrigin permite requisições sem origin', () => {
  const req: any = { get: () => undefined }
  const res: any = {}
  const next = jest.fn()
  validateOrigin(req, res, next)
  expect(next).toHaveBeenCalled()
})

test('validateOrigin bloqueia origem desconhecida', () => {
  const req: any = { get: () => 'http://evil.com', path: '/x', method: 'GET', ip: '1.2.3.4' }
  const json = jest.fn()
  const res: any = { status: jest.fn(() => ({ json })) }
  const next = jest.fn()
  validateOrigin(req, res, next)
  expect(res.status).toHaveBeenCalledWith(403)
  expect(json).toHaveBeenCalled()
  expect(next).not.toHaveBeenCalled()
})

test('validateOrigin permite origem conhecida', () => {
  const req: any = { get: () => 'http://localhost:3000' }
  const res: any = {}
  const next = jest.fn()
  validateOrigin(req, res, next)
  expect(next).toHaveBeenCalled()
})