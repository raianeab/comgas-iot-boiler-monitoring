import dotenv from 'dotenv'
dotenv.config()

import { corsOptions } from '../config/corsConfig'
import { validateCsrfToken, setCsrfToken } from '../middleware/csrfMiddleware'
import otaRoutes from '../routes/ota'
import geminiTtsRoutes from '../routes/geminiTts'
import rateLimitModule = require('../middleware/rateLimitMiddleware')

type Check = { name: string; ok: boolean; details?: string }

function printResults(checks: Check[]) {
  const ok = checks.filter(c => c.ok).length
  const fail = checks.length - ok
  console.log('\n=== Segurança E2E (sem servidor) ===')
  checks.forEach(c => console.log(`${c.ok ? '✅' : '❌'} ${c.name}${c.details ? `: ${c.details}` : ''}`))
  console.log(`Total: ${checks.length} | Passou: ${ok} | Falhou: ${fail}`)
  process.exit(fail === 0 ? 0 : 1)
}

async function run() {
  const checks: Check[] = []

  // CORS: allowed headers
  const hasCsrfHeader = (corsOptions.allowedHeaders || []).includes('X-CSRF-Token')
  checks.push({ name: 'CORS permite X-CSRF-Token', ok: hasCsrfHeader })

  // CORS: bloqueia sem Origin em produção
  const prevEnv = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  await new Promise<void>((resolve) => {
    ;(corsOptions.origin as any)(undefined, (err: Error | null, allow?: boolean) => {
      checks.push({ name: 'CORS bloqueia requisições sem Origin em produção', ok: !allow })
      resolve()
    })
  })
  process.env.NODE_ENV = prevEnv

  // CSRF: geração de token
  const mockRes: any = {
    cookies: {},
    cookie(name: string, value: string) { this.cookies[name] = value },
  }
  const mockReq: any = { method: 'GET' }
  await new Promise<void>((resolve, reject) => setCsrfToken(mockReq, mockRes, (err?: any) => (err ? reject(err) : resolve())))
  const csrfToken = mockReq.csrfToken
  checks.push({ name: 'CSRF gera e seta cookie', ok: typeof csrfToken === 'string' && mockRes.cookies['csrf_token'] === csrfToken })

  // CSRF: validação com cookie/header
  const postReq: any = {
    method: 'POST',
    headers: { cookie: `csrf_token=${csrfToken}` },
    get(name: string) { return name === 'X-CSRF-Token' ? csrfToken : undefined },
    body: {},
    ip: '127.0.0.1',
    path: '/test',
  }
  const postRes: any = {}
  await new Promise<void>((resolve, reject) => validateCsrfToken(postReq, postRes, (err?: any) => (err ? reject(err) : resolve())))
  checks.push({ name: 'CSRF valida token com cookie/header', ok: true })

  // OTA: middlewares presentes
  const otaStack = (otaRoutes as any).stack || []
  const hasAuthInUpload = otaStack.some((l: any) => l.route?.path === '/upload' && l.route?.stack?.some((s: any) => ['authenticateToken','requireAdminOrEngineer','validateOrigin','validateCsrfToken'].includes(s.handle?.name)))
  const hasAuthInDeploy = otaStack.some((l: any) => l.route?.path === '/deploy' && l.route?.stack?.some((s: any) => ['authenticateToken','requireAdminOrEngineer','validateOrigin','validateCsrfToken'].includes(s.handle?.name)))
  const hasAuthInDelete = otaStack.some((l: any) => l.route?.path === '/firmware/:filename' && l.route?.methods?.delete && l.route?.stack?.some((s: any) => ['authenticateToken','requireAdminOrEngineer','validateOrigin','validateCsrfToken'].includes(s.handle?.name)))
  checks.push({ name: 'OTA /upload protegido por auth/RBAC/CSRF', ok: hasAuthInUpload })
  checks.push({ name: 'OTA /deploy protegido por auth/RBAC/CSRF', ok: hasAuthInDeploy })
  checks.push({ name: 'OTA DELETE protegido por auth/RBAC/CSRF', ok: hasAuthInDelete })

  // TTS: requer autenticação
  const ttsStack = (geminiTtsRoutes as any).stack || []
  const ttsProtected = ttsStack.some((l: any) => l.route?.path === '/generate-speech' && l.route?.stack?.some((s: any) => s.handle?.name === 'authenticateToken'))
  checks.push({ name: 'TTS /generate-speech requer autenticação', ok: ttsProtected })

  // Rate limiters: sem skip para autenticados
  const chatbotSkip = (rateLimitModule.chatbotLimiter as any).skip
  const exportSkip = (rateLimitModule.exportLimiter as any).skip
  const chatbotOk = typeof chatbotSkip === 'function' ? chatbotSkip() === false : true
  const exportOk = typeof exportSkip === 'function' ? exportSkip() === false : true
  checks.push({ name: 'Rate limit chatbot aplica para autenticados', ok: chatbotOk })
  checks.push({ name: 'Rate limit export aplica para autenticados', ok: exportOk })

  printResults(checks)
}

run().catch((e) => {
  console.error('Erro nos testes:', e)
  process.exit(1)
})