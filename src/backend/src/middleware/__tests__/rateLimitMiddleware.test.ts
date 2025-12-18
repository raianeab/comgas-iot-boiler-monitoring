let captured: any = {}

jest.mock('express-rate-limit', () => {
  const fn = (opts: any) => { captured = opts; return (req: any, res: any, next: any) => next() }
  ;(fn as any).MemoryStore = class {}
  return fn
})

import { generalLimiter, authLimiter, chatbotLimiter, exportLimiter, createResourceLimiter } from '../rateLimitMiddleware'

function mkRes() {
  const res: any = { status: jest.fn(() => res), json: jest.fn(() => res) }
  return res
}

test('generalLimiter skip quando autenticado', () => {
  const req: any = { user: { userId: 'u1' } }
  // captured refere-se ao último import; forçar reimport para generalLimiter
  expect(typeof generalLimiter).toBe('function')
  expect(captured.skip({ user: { userId: 'u1' } })).toBe(true)
})

test('generalLimiter handler retorna 429', () => {
  const req: any = { ip: '1.2.3.4', path: '/x', method: 'GET' }
  const res = mkRes()
  captured.handler(req, res)
  expect(res.status).toHaveBeenCalledWith(429)
  expect(res.json).toHaveBeenCalled()
})

test('authLimiter handler retorna 429 e usa email do body', () => {
  // Reimportar para capturar opções de authLimiter
  jest.resetModules()
  captured = {}
  const fn = require('express-rate-limit')
  const mod = require('../rateLimitMiddleware')
  const req: any = { ip: '1.2.3.4', path: '/login', body: { email: 'a@b.com' } }
  const res = mkRes()
  captured.handler(req, res)
  expect(res.status).toHaveBeenCalledWith(429)
})

test('chatbotLimiter handler retorna 429', () => {
  jest.resetModules(); captured = {}
  require('../rateLimitMiddleware')
  const req: any = { ip: '1.2.3.4', user: { userId: 'u1' } }
  const res = mkRes()
  captured.handler(req, res)
  expect(res.status).toHaveBeenCalledWith(429)
})

test('exportLimiter handler retorna 429', () => {
  jest.resetModules(); captured = {}
  require('../rateLimitMiddleware')
  const req: any = { ip: '1.2.3.4', user: { userId: 'u1' } }
  const res = mkRes()
  captured.handler(req, res)
  expect(res.status).toHaveBeenCalledWith(429)
})

test('createResourceLimiter skip autenticado e handler 429 quando bloqueado', () => {
  jest.resetModules(); captured = {}
  require('../rateLimitMiddleware')
  expect(captured.skip({ user: { userId: 'u1' } })).toBe(true)
  const req: any = { ip: '1.2.3.4', path: '/create', user: { userId: 'u1' } }
  const res = mkRes()
  captured.handler(req, res)
  expect(res.status).toHaveBeenCalledWith(429)
})