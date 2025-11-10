# Validação vs Sanitização

## 📚 Diferença Conceitual

### **Validação** ✅
**O que faz:** Verifica se os dados estão no formato correto e atendem aos critérios esperados.

**Comportamento:** Se os dados **não** atenderem aos critérios, **rejeita** o dado e retorna um erro.

**Exemplo:**
```typescript
// ❌ ERRO: Email inválido
email: "usuario@email" // Faltando .com

// ✅ ACEITO: Email válido
email: "usuario@email.com"
```

**Quando usar:**
- Verificar formato de email
- Verificar se número está dentro de um range válido
- Verificar se string não está vazia
- Verificar se enum está em uma lista de valores permitidos

---

### **Sanitização** 🧹
**O que faz:** Limpa/normaliza os dados, removendo ou transformando partes indesejadas, mas **mantém** o dado.

**Comportamento:** Se os dados contiverem conteúdo perigoso ou indesejado, **remove/transforma** o conteúdo perigoso, mas **aceita** o dado.

**Exemplo:**
```typescript
// ❌ INPUT PERIGOSO:
input: "<script>alert('XSS')</script>Olá"

// ✅ SANITIZADO (mantém o texto, remove o script):
output: "Olá"

// ❌ INPUT COM ESPAÇOS EXTRAS:
input: "  usuario@email.com  "

// ✅ SANITIZADO (remove espaços):
output: "usuario@email.com"
```

**Quando usar:**
- Remover tags HTML/JavaScript maliciosas (XSS)
- Remover espaços extras
- Normalizar emails (minúsculas, remover caracteres especiais)
- Remover caracteres de controle perigosos
- Limpar strings para evitar SQL Injection (como camada adicional de segurança)

---

## 🔄 Fluxo no Projeto

```
1. Request chega
   ↓
2. 🧹 SANITIZAÇÃO (middleware global)
   → Remove XSS, normaliza dados
   ↓
3. ✅ VALIDAÇÃO (middleware de rota)
   → Verifica formato, tipos, ranges
   ↓
4. Controller processa dados limpos e validados
```

---

## 📦 Bibliotecas Usadas no Projeto

### **Validação** ✅

#### **1. Zod** (`zod`)
**Biblioteca principal para validação de schemas**

**Instalação:**
```bash
npm install zod
```

**Uso no projeto:**
```typescript
// Arquivo: src/utils/validationSchemas.ts
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Email inválido').min(1, 'Email não pode estar vazio'),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
});

// Middleware de validação
export function validateRequest<T>(schema: z.ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = schema.parse(req.body);
      req.body = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: 'Dados inválidos',
          details: error.issues,
        });
      }
    }
  };
}
```

**Vantagens do Zod:**
- ✅ Type-safe (TypeScript)
- ✅ Schemas declarativos
- ✅ Mensagens de erro customizáveis
- ✅ Validação de tipos, formatos, ranges
- ✅ Transformações (coercion) opcionais

**Exemplo de uso:**
```typescript
// Rota protegida por validação
router.post('/login', validateRequest(loginSchema), loginController);
```

---

#### **2. Validator** (`validator`)
**Biblioteca auxiliar para validações específicas**

**Instalação:**
```bash
npm install validator
```

**Uso no projeto:**
```typescript
// Arquivo: src/utils/sanitization.ts
import validator from 'validator';

// Validação de email
export const sanitizeEmail = (email: string): string => {
  const normalized = validator.normalizeEmail(email) || email;
  return validator.isEmail(normalized) ? normalized : email;
};

// Validação de URL
export const sanitizeUrl = (url: string): string => {
  if (validator.isURL(url, { protocols: ['http', 'https'] })) {
    return url;
  }
  return '';
};
```

**Funções úteis do Validator:**
- `validator.isEmail()` - Valida email
- `validator.isURL()` - Valida URL
- `validator.isAlphanumeric()` - Valida alfanumérico
- `validator.isNumeric()` - Valida numérico
- `validator.normalizeEmail()` - Normaliza email

---

### **Sanitização** 🧹

#### **1. XSS** (`xss`)
**Biblioteca principal para prevenir XSS (Cross-Site Scripting)**

**Instalação:**
```bash
npm install xss
```

**Uso no projeto:**
```typescript
// Arquivo: src/utils/sanitization.ts
import xss from 'xss';

export const sanitizeString = (input: string): string => {
  if (typeof input !== 'string') return input;
  
  // Remove tags HTML e scripts
  return xss(input, {
    whiteList: {}, // Não permite nenhuma tag HTML
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
  });
};
```

**O que faz:**
- Remove tags HTML maliciosas: `<script>`, `<img onerror="">`, etc.
- Remove eventos JavaScript: `onclick`, `onerror`, etc.
- Remove conteúdo perigoso mantendo texto seguro

**Exemplo:**
```typescript
input: "<script>alert('XSS')</script>Olá Mundo"
output: "Olá Mundo"

input: "<img src=x onerror=alert('XSS')>"
output: ""
```

---

#### **2. Validator** (`validator`)
**Usado também para sanitização (normalização)**

**Uso no projeto:**
```typescript
// Normalização de email
export const sanitizeEmail = (email: string): string => {
  const normalized = validator.normalizeEmail(email) || email;
  // Converte para minúsculas, remove caracteres especiais
  return validator.isEmail(normalized) ? normalized : email;
};
```

**Funções de sanitização:**
- `validator.normalizeEmail()` - Normaliza email (minúsculas, remove pontos)
- `validator.escape()` - Escapa caracteres HTML
- `validator.trim()` - Remove espaços extras

---

## 🛡️ Implementação no Projeto

### **1. Middleware de Sanitização (Global)**
```typescript
// Arquivo: src/middleware/sanitizationMiddleware.ts
import { sanitizeObject } from '../utils/sanitization';

export const sanitizeInputs = (req: Request, res: Response, next: NextFunction) => {
  // Sanitiza body, query e params
  if (req.body) req.body = sanitizeObject(req.body);
  if (req.query) req.query = sanitizeObject(req.query);
  if (req.params) req.params = sanitizeObject(req.params);
  next();
};
```

**Aplicado globalmente:**
```typescript
// Arquivo: src/server.ts
app.use(sanitizeInputs); // 🧹 Sanitização primeiro
```

---

### **2. Middleware de Validação (Por Rota)**
```typescript
// Arquivo: src/routes/authRoutes.ts
import { validateRequest, loginSchema } from '../utils/validationSchemas';

router.post('/login', 
  validateRequest(loginSchema), // ✅ Validação por rota
  loginController
);
```

---

## 📊 Comparação Rápida

| Aspecto | Validação | Sanitização |
|---------|-----------|-------------|
| **Biblioteca Principal** | Zod | XSS |
| **Biblioteca Auxiliar** | Validator | Validator |
| **Comportamento** | Rejeita se inválido | Limpa e mantém |
| **Quando aplicar** | Por rota (específico) | Global (todos os inputs) |
| **Retorna erro?** | Sim (400 Bad Request) | Não (modifica o dado) |
| **Foco** | Formato, tipos, ranges | Segurança (XSS, SQL Injection) |

---

## 🎯 Exemplo Prático Completo

### **Cenário: Login de Usuário**

```typescript
// 1. 🧹 SANITIZAÇÃO (middleware global)
// Input do usuário:
{
  email: "  USUARIO@EMAIL.COM  ",
  password: "<script>alert('XSS')</script>senha123"
}

// Após sanitização:
{
  email: "usuario@email.com", // Normalizado (minúsculas, sem espaços)
  password: "senha123" // Script removido
}

// 2. ✅ VALIDAÇÃO (middleware de rota)
// Schema Zod:
const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Senha muito curta'),
});

// Se válido: continua para controller
// Se inválido: retorna 400 com detalhes do erro

// 3. Controller processa dados limpos e validados
```

---

## 🔒 Segurança

### **Por que usar ambas?**

1. **Sanitização** protege contra:
   - XSS (Cross-Site Scripting)
   - Caracteres de controle perigosos
   - Scripts maliciosos em strings

2. **Validação** protege contra:
   - Dados em formato incorreto
   - Valores fora do range esperado
   - Tipos incorretos

3. **Prepared Statements** (já implementado) protege contra:
   - SQL Injection
   - Command Injection

---

## 📝 Resumo

### **Validação (Zod + Validator)**
- ✅ Verifica formato, tipos, ranges
- ✅ Rejeita dados inválidos
- ✅ Retorna erro 400 com detalhes
- ✅ Aplicada por rota (específica)

### **Sanitização (XSS + Validator)**
- 🧹 Remove conteúdo perigoso
- 🧹 Normaliza dados
- 🧹 Mantém dados (não rejeita)
- 🧹 Aplicada globalmente (todos os inputs)

---

## 🚀 Boas Práticas

1. **Sempre sanitize primeiro** (middleware global)
2. **Valide depois** (middleware de rota)
3. **Use Prepared Statements** para queries SQL
4. **Combine múltiplas camadas** de segurança
5. **Log erros de validação** para debug
6. **Retorne mensagens claras** para o usuário

---

## 📚 Referências

- [Zod Documentation](https://zod.dev/)
- [XSS Library](https://github.com/leizongmin/js-xss)
- [Validator.js](https://github.com/validatorjs/validator.js)
- [OWASP - Input Validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
- [OWASP - XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)


