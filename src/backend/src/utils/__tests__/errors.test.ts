import { formatErrorResponse, ValidationError, AuthenticationError } from '../errors'

test('formatErrorResponse inclui status e mensagem', () => {
  const err = new ValidationError('inválido')
  const res = formatErrorResponse(err)
  expect(res.status).toBe(400)
  expect(res.error).toContain('inválido')
})

test('AuthenticationError resulta em 401', () => {
  const err = new AuthenticationError('no token')
  const res = formatErrorResponse(err)
  expect(res.status).toBe(401)
})