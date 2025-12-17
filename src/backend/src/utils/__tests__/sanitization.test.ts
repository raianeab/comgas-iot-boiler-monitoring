import {
  sanitizeString,
  sanitizeEmail,
  sanitizeUrl,
  sanitizePhone,
  sanitizeCEP,
  sanitizeObject,
  sanitizeTextInput,
  isAlphanumericSafe,
  escapeSqlString,
  removeInvisibleChars,
  sanitizeFilename
} from '../sanitization'
import validator from 'validator'

test('sanitizeString remove tags e scripts', () => {
  const s = '<script>alert(1)</script><b>ok</b>'
  const out = sanitizeString(s)
  expect(out).not.toContain('<script')
  expect(out).toContain('ok')
})

test('sanitizeEmail normaliza e valida', () => {
  const e = 'test@mail.com'
  const out = sanitizeEmail(e)
  expect(validator.isEmail(out)).toBe(true)
  expect(out).toBe('test@mail.com')
  // inválido retorna original
  const bad = '  TEST@Mail.COM  '
  expect(sanitizeEmail(bad)).toBe(bad)
})

test('sanitizeUrl aceita http/https com protocolo, caso contrário vazio', () => {
  expect(sanitizeUrl('http://example.com')).toBe('http://example.com')
  expect(sanitizeUrl('ftp://example.com')).toBe('')
  expect(sanitizeUrl('example.com')).toBe('')
})

test('sanitizePhone mantém apenas dígitos e símbolos permitidos', () => {
  const p = '+55 (11) 9-8765-4321 abc'
  expect(sanitizePhone(p)).toBe('+55(11)9-8765-4321')
})

test('sanitizeCEP mantém dígitos e hífen', () => {
  const v = '12a345-67b8'
  expect(sanitizeCEP(v)).toBe('12345-678')
})

test('sanitizeObject aplica recursivamente em objetos e arrays', () => {
  const obj = { a: '<b>x</b>', b: ['<i>y</i>', { c: '<script>z</script>' }] }
  const out = sanitizeObject(obj)
  expect(out.a).toContain('x')
  expect(out.b[0]).toContain('y')
  expect(out.b[1].c).toBe('')
})

test('sanitizeTextInput trim, limita tamanho, remove controle e XSS', () => {
  const long = 'a'.repeat(2100)
  const out = sanitizeTextInput('  <b>abc</b>\x00  ', 5)
  expect(out).toBe('ab')
  const outLong = sanitizeTextInput(long, 2000)
  expect(outLong.length).toBe(2000)
})

test('isAlphanumericSafe aceita caracteres seguros e rejeita outros', () => {
  expect(isAlphanumericSafe('ABC abc 123 _-.,!?@#$%&*()[]{}:;\'"+=/\\')).toBe(true)
  expect(isAlphanumericSafe('inseguro<>')).toBe(false)
})

test('escapeSqlString escapa caracteres especiais', () => {
  const inp = "O'Reilly\\\n\r\x1a\x00"
  const out = escapeSqlString(inp)
  expect(out).toContain("O''Reilly")
  expect(out).toContain('\\\\')
  expect(out).toContain('\\n')
  expect(out).toContain('\\r')
  expect(out).toContain('\\Z')
  expect(out).toContain('\\0')
})

test('removeInvisibleChars elimina zero-width e marcas de direção', () => {
  const inp = 'a\u200Ba\u202Ea'
  const out = removeInvisibleChars(inp)
  expect(out).toBe('aaa')
})

test('sanitizeFilename remove perigosos, colapsa pontos e limita tamanho', () => {
  const inp = 'na/me..perigoso../arquivo..txt'
  const out = sanitizeFilename(inp)
  expect(out).toBe('na_me.perigoso._arquivo.txt')
  const veryLong = 'a'.repeat(300)
  expect(sanitizeFilename(veryLong).length).toBe(255)
})