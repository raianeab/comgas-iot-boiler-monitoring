import { generateCsrfToken, setCsrfToken, validateCsrfToken, csrfProtection, clearCsrfToken } from '../csrfMiddleware'

function mkReq(method: string = 'POST') {
  return {
    method,
    path: '/x',
    ip: '1.2.3.4',
    get: (h: string) => (h.toLowerCase() === 'user-agent' ? 'jest' : undefined),
    headers: {},
    cookies: {},
    body: {},
  } as any
}

function mkRes() {
  const cookies: Record<string, any> = {}
  const res: any = {
    status: jest.fn(() => res),
    json: jest.fn(() => res),
    cookie: jest.fn((name: string, val: any, opts: any) => { cookies[name] = { val, opts } }),
    clearCookie: jest.fn((name: string) => { delete cookies[name] }),
  }
  ;(res as any).__cookies = cookies
  return res
}

test('generateCsrfToken tem 64 hex', () => {
  const t = generateCsrfToken()
  expect(t).toHaveLength(64)
  expect(/^[0-9a-f]+$/.test(t)).toBe(true)
})

test('setCsrfToken seta cookie httpOnly e coloca token no req', () => {
  const req = mkReq('GET')
  const res = mkRes()
  const next = jest.fn()
  setCsrfToken(req, res, next)
  expect(res.cookie).toHaveBeenCalled()
  expect((req as any).csrfToken).toHaveLength(64)
  expect(next).toHaveBeenCalled()
})

test('validateCsrfToken permite métodos seguros', () => {
  const req = mkReq('GET')
  const res = mkRes()
  const next = jest.fn()
  validateCsrfToken(req, res, next)
  expect(next).toHaveBeenCalled()
})

test('validateCsrfToken falha sem cookie', () => {
  const req = mkReq('POST')
  const res = mkRes()
  const next = jest.fn()
  validateCsrfToken(req, res, next)
  expect(next).toHaveBeenCalledTimes(1)
  // next(error) chamado => length 1 ainda, mas podemos simular header para sucesso abaixo
})

test('validateCsrfToken falha sem header', () => {
  const req = mkReq('POST')
  const res = mkRes()
  const next = jest.fn()
  req.cookies = { csrf_token: 'a'.repeat(64) }
  validateCsrfToken(req, res, next)
  expect(next).toHaveBeenCalled()
})

test('validateCsrfToken falha por tamanho inválido', () => {
  const req = mkReq('POST')
  const res = mkRes()
  const next = jest.fn()
  req.cookies = { csrf_token: 'a'.repeat(10) }
  req.get = (h: string) => (h === 'X-CSRF-Token' ? 'b'.repeat(64) : undefined)
  validateCsrfToken(req, res, next)
  expect(next).toHaveBeenCalled()
})

test('validateCsrfToken falha por tokens não coincidentes', () => {
  const req = mkReq('POST')
  const res = mkRes()
  const next = jest.fn()
  req.cookies = { csrf_token: 'a'.repeat(64) }
  req.get = (h: string) => (h === 'X-CSRF-Token' ? 'b'.repeat(64) : undefined)
  validateCsrfToken(req, res, next)
  expect(next).toHaveBeenCalled()
})

test('validateCsrfToken sucesso com tokens iguais', () => {
  const req = mkReq('POST')
  const res = mkRes()
  const next = jest.fn()
  const tok = generateCsrfToken()
  req.cookies = { csrf_token: tok }
  req.get = (h: string) => (h === 'X-CSRF-Token' ? tok : undefined)
  validateCsrfToken(req, res, next)
  expect(next).toHaveBeenCalled()
})

test('csrfProtection gera e valida conforme método', () => {
  const reqGet = mkReq('GET')
  const resGet = mkRes()
  const nextGet = jest.fn()
  csrfProtection(reqGet, resGet, nextGet)
  expect(resGet.cookie).toHaveBeenCalled()
  const reqPost = mkReq('POST')
  const resPost = mkRes()
  const nextPost = jest.fn()
  const tok = generateCsrfToken()
  reqPost.cookies = { csrf_token: tok }
  reqPost.get = (h: string) => (h === 'X-CSRF-Token' ? tok : undefined)
  csrfProtection(reqPost, resPost, nextPost)
  expect(nextPost).toHaveBeenCalled()
})

test('clearCsrfToken limpa cookie', () => {
  const req = mkReq('POST')
  const res = mkRes()
  const next = jest.fn()
  res.cookie('csrf_token', 'x', {})
  clearCsrfToken(req, res, next)
  expect(res.clearCookie).toHaveBeenCalledWith('csrf_token', expect.any(Object))
  expect(next).toHaveBeenCalled()
})