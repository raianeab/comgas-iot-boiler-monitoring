# 🔐 OWASP: Cross-Site Request Forgery (CSRF) - Análise e Implementação

## 📊 Status Atual

**Data:** 09/11/2025  
**Categoria:** OWASP Top 10 (relacionado a #1 Broken Access Control)  
**Status Atual:** 🟡 PARCIALMENTE PROTEGIDO

---

## 🔍 Análise da Proteção Atual

### ✅ Proteções Já Implementadas

#### 1. CORS Configurado Corretamente
**Arquivo:** `src/config/corsConfig.ts`

```typescript
export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Origem não permitida pelo CORS'));
    }
  },
  credentials: true, // ✅ Permite cookies
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
};
```

**Proteção:** ✅ Bloqueia requisições de origens não autorizadas

#### 2. Helmet Configurado
**Arquivo:** `src/server.ts`

```typescript
app.use(helmet({
  frameguard: { action: 'deny' }, // ✅ Previne clickjacking
  noSniff: true, // ✅ Previne MIME sniffing
  xssFilter: true, // ✅ XSS protection
}));
```

**Proteção:** ✅ Headers de segurança básicos

#### 3. Autenticação JWT
**Arquivo:** `src/middleware/authMiddleware.ts`

```typescript
// Token JWT no header Authorization
const token = req.cookies?.auth_token;
```

**Proteção:** ✅ Requer autenticação para rotas protegidas

---

## ⚠️ Vulnerabilidades CSRF Identificadas

### 1. 🔴 Falta de Tokens CSRF (CRÍTICO)

**Problema:**
- Não há geração de tokens CSRF
- Não há validação de tokens CSRF em requisições state-changing
- Requisições POST/PUT/DELETE não verificam tokens CSRF

**Impacto:**
- Atacante pode criar página maliciosa que faz requisições autenticadas
- Se usuário estiver logado, requisições serão aceitas
- Possível modificação/exclusão de dados

**Exemplo de Ataque:**
```html
<!-- Página maliciosa do atacante -->
<form action="https://thermoflow.com/api/devices/1/config" method="POST">
  <input type="hidden" name="efficiency" value="0">
  <input type="hidden" name="calorific_value" value="0">
</form>
<script>
  // Submete automaticamente quando usuário visita a página
  document.forms[0].submit();
</script>
```

Se o usuário estiver logado no ThermoFlow, a requisição será aceita!

---

### 2. 🟡 Rotas Sem Autenticação (MÉDIA)

**Rotas Vulneráveis:**
```typescript
// Sem autenticação - vulnerável a CSRF
app.use('/api/gemini-tts', geminiTtsRoutes);
app.use('/api/ota', otaRoutes);
```

**Problema:**
- Qualquer site pode fazer requisições para essas rotas
- Não há validação de origem além do CORS
- CORS pode ser bypassado em alguns cenários

---

### 3. 🟡 Falta de SameSite em Cookies (MÉDIA)

**Problema:**
- Cookies não têm atributo `sameSite` configurado
- Permite que cookies sejam enviados em requisições cross-site

**Solução:** Configurar `sameSite: 'strict'` ou `sameSite: 'lax'`

---

## 🛡️ Implementação de Proteção CSRF

### Estratégia: Double Submit Cookie Pattern

**Por que não usar tokens de sessão?**
- API é stateless (JWT)
- Não há sessão no servidor
- Double Submit Cookie é ideal para APIs stateless

**Como funciona:**
1. Servidor gera token CSRF aleatório
2. Token é enviado em cookie httpOnly
3. Token também é enviado no body/header da resposta
4. Cliente armazena token (localStorage/memory)
5. Cliente envia token em header `X-CSRF-Token`
6. Servidor compara token do cookie com token do header

---

## 📝 Implementação

### 1. Instalar Dependência

```bash
npm install csurf
npm install --save-dev @types/csurf
```

**Alternativa:** Implementação manual (recomendado para APIs stateless)

---

### 2. Criar Middleware CSRF

**Arquivo:** `src/middleware/csrfMiddleware.ts`

```typescript
import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { AuthenticationError } from '../utils/errors';
import { logWarn } from '../utils/logger';

/**
 * Gera um token CSRF aleatório
 */
export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Middleware para gerar e enviar token CSRF
 * Usado em rotas de login/autenticação
 */
export function setCsrfToken(req: Request, res: Response, next: NextFunction) {
  // Gerar token CSRF
  const csrfToken = generateCsrfToken();
  
  // Enviar em cookie httpOnly
  res.cookie('csrf_token', csrfToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 24 * 60 * 60 * 1000, // 24 horas
    path: '/',
  });
  
  // Disponibilizar token para resposta
  (req as any).csrfToken = csrfToken;
  
  next();
}

/**
 * Middleware para validar token CSRF
 * Usado em rotas state-changing (POST, PUT, DELETE, PATCH)
 */
export function validateCsrfToken(req: Request, res: Response, next: NextFunction) {
  // Ignorar métodos seguros (GET, HEAD, OPTIONS)
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  
  // Obter token do cookie
  const cookieToken = req.cookies?.csrf_token;
  
  // Obter token do header
  const headerToken = req.get('X-CSRF-Token') || req.body?._csrf;
  
  // Validar presença dos tokens
  if (!cookieToken || !headerToken) {
    logWarn('Tentativa de requisição sem token CSRF', {
      method: req.method,
      path: req.path,
      ip: req.ip,
      hasCookie: !!cookieToken,
      hasHeader: !!headerToken,
    });
    
    throw new AuthenticationError('Token CSRF ausente');
  }
  
  // Comparar tokens (timing-safe)
  if (!crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))) {
    logWarn('Token CSRF inválido', {
      method: req.method,
      path: req.path,
      ip: req.ip,
    });
    
    throw new AuthenticationError('Token CSRF inválido');
  }
  
  next();
}

/**
 * Middleware combinado: gera e valida CSRF
 * Para rotas que precisam de ambos
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  // Se é GET, apenas gera token
  if (req.method === 'GET') {
    return setCsrfToken(req, res, next);
  }
  
  // Se é POST/PUT/DELETE, valida token
  return validateCsrfToken(req, res, next);
}
```

---

### 3. Atualizar authController para Enviar Token

**Arquivo:** `src/controllers/authController.ts`

```typescript
export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;
    
    const result = await authenticateUser({ email, password });
    
    // Configurar cookie httpOnly com JWT
    setAuthCookie(res, result.token);
    
    // Gerar e enviar token CSRF
    const csrfToken = generateCsrfToken();
    res.cookie('csrf_token', csrfToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });
    
    // Retornar dados do usuário + token CSRF
    res.json({
      user: result.user,
      csrfToken, // ✅ Cliente armazena isso
      message: 'Login bem-sucedido'
    });
  } catch (error) {
    // ...
  }
}
```

---

### 4. Aplicar Middleware nas Rotas

**Arquivo:** `src/server.ts`

```typescript
import { validateCsrfToken } from './middleware/csrfMiddleware';

// Aplicar CSRF em todas as rotas /api (exceto GET)
app.use('/api', validateCsrfToken);

// Ou aplicar em rotas específicas
app.use('/auth', authRoutes); // Login gera token
app.use('/api', validateCsrfToken, apiRoutes); // API valida token
```

---

### 5. Atualizar Frontend

**Arquivo:** `frontend/src/services/api.ts`

```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  withCredentials: true, // Enviar cookies
});

// Armazenar token CSRF após login
let csrfToken: string | null = null;

export function setCsrfToken(token: string) {
  csrfToken = token;
}

// Interceptor para adicionar token CSRF
api.interceptors.request.use((config) => {
  // Adicionar token CSRF em requisições state-changing
  if (['post', 'put', 'delete', 'patch'].includes(config.method?.toLowerCase() || '')) {
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

// Após login, armazenar token
export async function login(email: string, password: string) {
  const response = await api.post('/auth/login', { email, password });
  
  // Armazenar token CSRF
  if (response.data.csrfToken) {
    setCsrfToken(response.data.csrfToken);
  }
  
  return response.data;
}
```

---

## 🧪 Testes de Validação

### Teste 1: Requisição sem Token CSRF
```bash
# Deve falhar
curl -X POST http://localhost:3000/api/devices/1/config \
  -H "Content-Type: application/json" \
  -d '{"efficiency": 0.5}'

# Esperado: 401 - Token CSRF ausente
```

### Teste 2: Requisição com Token Inválido
```bash
# Deve falhar
curl -X POST http://localhost:3000/api/devices/1/config \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: invalid-token" \
  -d '{"efficiency": 0.5}'

# Esperado: 401 - Token CSRF inválido
```

### Teste 3: Requisição com Token Válido
```bash
# Deve funcionar
curl -X POST http://localhost:3000/api/devices/1/config \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: <token-válido>" \
  -b "csrf_token=<token-válido>" \
  -d '{"efficiency": 0.5}'

# Esperado: 200 - Sucesso
```

### Teste 4: Ataque CSRF Simulado
```html
<!-- Página maliciosa -->
<form action="http://localhost:3000/api/devices/1/config" method="POST">
  <input type="hidden" name="efficiency" value="0">
</form>
<script>
  document.forms[0].submit();
</script>

<!-- Esperado: Falha - sem token CSRF -->
```

---

## ✅ Checklist de Implementação

### Backend
- [ ] Instalar dependências (ou implementar manualmente)
- [ ] Criar middleware CSRF (`csrfMiddleware.ts`)
- [ ] Atualizar `authController` para gerar token no login
- [ ] Aplicar middleware em rotas protegidas
- [ ] Configurar cookies com `sameSite: 'strict'`
- [ ] Adicionar logging de tentativas de CSRF
- [ ] Testar rotas POST/PUT/DELETE

### Frontend
- [ ] Armazenar token CSRF após login
- [ ] Adicionar interceptor para enviar token
- [ ] Atualizar todas as requisições state-changing
- [ ] Implementar renovação de token
- [ ] Testar fluxo completo

### Testes
- [ ] Teste de requisição sem token
- [ ] Teste de requisição com token inválido
- [ ] Teste de requisição com token válido
- [ ] Teste de ataque CSRF simulado
- [ ] Teste de renovação de token

---

## 📊 Proteções Adicionais

### 1. SameSite Cookies

```typescript
res.cookie('auth_token', token, {
  httpOnly: true,
  secure: true,
  sameSite: 'strict', // ✅ Previne CSRF
  maxAge: 24 * 60 * 60 * 1000,
});
```

**Valores:**
- `strict`: Cookie nunca é enviado em requisições cross-site
- `lax`: Cookie é enviado apenas em navegação top-level (GET)
- `none`: Cookie é sempre enviado (requer `secure: true`)

**Recomendação:** Use `strict` para máxima proteção

---

### 2. Verificação de Referer/Origin

```typescript
export function validateReferer(req: Request, res: Response, next: NextFunction) {
  const referer = req.get('referer');
  const origin = req.get('origin');
  
  const allowedDomains = [
    'http://localhost:3000',
    'https://thermoflow.com',
  ];
  
  if (referer && !allowedDomains.some(domain => referer.startsWith(domain))) {
    logWarn('Referer inválido', { referer, path: req.path });
    return res.status(403).json({ error: 'Referer inválido' });
  }
  
  if (origin && !allowedDomains.includes(origin)) {
    logWarn('Origin inválido', { origin, path: req.path });
    return res.status(403).json({ error: 'Origin inválido' });
  }
  
  next();
}
```

---

### 3. Métodos HTTP Seguros

```typescript
// ✅ GET não modifica estado - sem proteção CSRF necessária
app.get('/api/devices', getDevices);

// ❌ POST modifica estado - REQUER proteção CSRF
app.post('/api/devices', validateCsrfToken, createDevice);

// ❌ PUT modifica estado - REQUER proteção CSRF
app.put('/api/devices/:id', validateCsrfToken, updateDevice);

// ❌ DELETE modifica estado - REQUER proteção CSRF
app.delete('/api/devices/:id', validateCsrfToken, deleteDevice);
```

---

## 🎯 Resultado Esperado

### Antes
- **Proteção CSRF:** 🟡 PARCIAL (apenas CORS)
- **Risco de CSRF:** 🔴 ALTO
- **Conformidade:** ❌ NÃO CONFORME

### Depois
- **Proteção CSRF:** ✅ COMPLETA (CORS + Tokens + SameSite)
- **Risco de CSRF:** 🟢 BAIXO
- **Conformidade:** ✅ CONFORME

---

## 📚 Referências

- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [Double Submit Cookie Pattern](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#double-submit-cookie)
- [SameSite Cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie/SameSite)
- [CWE-352: Cross-Site Request Forgery](https://cwe.mitre.org/data/definitions/352.html)

---

**Criado por:** Kiro AI Assistant  
**Data:** 09/11/2025  
**Status:** 📋 DOCUMENTADO - Aguardando Implementação  
**Prioridade:** 🔴 ALTA
