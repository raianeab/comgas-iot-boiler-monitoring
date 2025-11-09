# 🔐 Análise de Vulnerabilidades de Criptografia

## Vulnerabilidades Críticas Encontradas

### 1. ⚠️ **JWT Algorithm Confusion Attack** (CRÍTICO)
**Localização:** `src/middleware/authMiddleware.ts:40`
**Severidade:** CRÍTICA

**Problema:**
```typescript
const decoded = jwt.verify(token, JWT_SECRET) as {...};
```
O `jwt.verify()` não especifica o algoritmo explicitamente, permitindo que um atacante:
- Crie tokens com algoritmo `none` (sem assinatura)
- Tente outros algoritmos (RS256, ES256) se tiver acesso à chave pública
- Realize ataques de "algorithm confusion"

**Impacto:** Um atacante pode criar tokens JWT válidos e se autenticar como qualquer usuário.

**Solução:**
```typescript
const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as {...};
```

---

### 2. ⚠️ **JWT sem Algoritmo Explícito na Geração** (MÉDIA)
**Localização:** `src/services/authService.ts:136`
**Severidade:** MÉDIA

**Problema:**
```typescript
return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
```
Não especifica o algoritmo explicitamente (embora o padrão seja HS256).

**Solução:**
```typescript
return jwt.sign(payload, JWT_SECRET, { 
  algorithm: 'HS256',
  expiresIn: '24h' 
});
```

---

### 3. ⚠️ **Validação Inconsistente de JWT_SECRET** (MÉDIA)
**Localização:** `src/middleware/authMiddleware.ts:8-12`
**Severidade:** MÉDIA

**Problema:**
O `authMiddleware.ts` só verifica se `JWT_SECRET` existe, mas não valida o tamanho mínimo (32 caracteres) como no `authService.ts`. Se um JWT_SECRET fraco for configurado, o middleware não o detectará.

**Solução:** Adicionar validação de tamanho mínimo no middleware.

---

### 4. ⚠️ **Reutilização de ENCRYPTION_KEY para Múltiplos Propósitos** (MÉDIA)
**Localização:** `src/utils/encryption.ts:132-139`
**Severidade:** MÉDIA

**Problema:**
```typescript
export function hmac(data: string, secret?: string): string {
  const key = secret || validateEncryptionKey(); // ❌ Usa ENCRYPTION_KEY como padrão
  return crypto.createHmac('sha256', key).update(data).digest('hex');
}
```
A função `hmac` usa `ENCRYPTION_KEY` como padrão, violando o princípio de separação de chaves. Diferentes propósitos criptográficos devem usar chaves diferentes.

**Impacto:** Se a `ENCRYPTION_KEY` for comprometida, todos os HMACs também serão comprometidos.

**Solução:** Usar uma chave separada para HMAC ou exigir que o `secret` seja sempre fornecido explicitamente.

---

### 5. ⚠️ **CryptoJS Importado mas Não Usado** (BAIXA)
**Localização:** `src/utils/encryption.ts:8`
**Severidade:** BAIXA

**Problema:**
```typescript
import CryptoJS from 'crypto-js'; // ❌ Não é usado
```
CryptoJS é uma biblioteca JavaScript pura que não é tão segura quanto `crypto` do Node.js. Se não está sendo usado, deve ser removido para evitar confusão.

**Solução:** Remover a importação se não for usada.

---

### 6. ⚠️ **Falta de Validação de Senhas Comuns/Fracas** (MÉDIA)
**Localização:** `src/utils/encryption.ts:237-295`
**Severidade:** MÉDIA

**Problema:**
A função `validatePasswordStrength` valida apenas requisitos técnicos (tamanho, caracteres), mas não verifica se a senha está em listas de senhas comuns/fracas como:
- "Password123!"
- "Senha123!"
- "Admin123!"
- etc.

**Impacto:** Usuários podem usar senhas tecnicamente válidas mas facilmente adivinháveis.

**Solução:** Adicionar verificação contra listas de senhas comuns (usando bibliotecas como `zxcvbn` ou listas próprias).

---

### 7. ⚠️ **Timing Attack no Login** (BAIXA)
**Localização:** `src/services/authService.ts:146-154`
**Severidade:** BAIXA

**Problema:**
```typescript
const user = await findUserByEmail(email);
if (!user) {
  throw new AuthenticationError('Credenciais inválidas');
}
// ...
const isPasswordValid = await bcrypt.compare(password, user.password_hash);
```
Embora `bcrypt.compare` seja timing-safe, a busca do usuário primeiro pode vazar informação sobre a existência do email através de timing (queries de banco têm latências diferentes).

**Impacto:** Um atacante pode descobrir quais emails estão cadastrados no sistema.

**Solução:** Sempre executar `bcrypt.compare` mesmo se o usuário não existir (usando um hash dummy).

---

### 8. ⚠️ **Falta de Tratamento de Erro Robusto em decryptFromStorage** (BAIXA)
**Localização:** `src/utils/encryption.ts:205-210`
**Severidade:** BAIXA

**Problema:**
```typescript
export function decryptFromStorage(encryptedData: string): any {
  const decrypted = decrypt(encryptedData);
  const payload = JSON.parse(decrypted); // ❌ Pode falhar silenciosamente
  return payload.data;
}
```
Se `JSON.parse` falhar, pode vazar informação sobre a estrutura dos dados ou causar erros não tratados.

**Solução:** Adicionar tratamento de erro específico e validação de estrutura.

---

### 9. ⚠️ **Falta de Validação de IV no decrypt** (BAIXA)
**Localização:** `src/utils/encryption.ts:78-108`
**Severidade:** BAIXA

**Problema:**
Não há validação explícita do tamanho do IV antes de usar. Embora o formato seja validado (3 partes separadas por `:`), não há verificação de que o IV tenha exatamente 16 bytes.

**Solução:** Adicionar validação explícita do tamanho do IV.

---

### 10. ⚠️ **JWT_SECRET Type Casting Inseguro** (BAIXA)
**Localização:** `src/services/authService.ts:14`
**Severidade:** BAIXA

**Problema:**
```typescript
const JWT_SECRET = process.env.JWT_SECRET as string;
```
O uso de `as string` pode mascarar problemas se `JWT_SECRET` for `undefined` em tempo de execução (embora haja validação logo depois).

**Solução:** Remover o `as string` e usar verificação de tipo adequada.

---

## Resumo de Severidades

| # | Vulnerabilidade | Severidade | Prioridade |
|---|----------------|------------|------------|
| 1 | JWT Algorithm Confusion | 🔴 CRÍTICA | ALTA |
| 2 | JWT sem algoritmo explícito | 🟡 MÉDIA | MÉDIA |
| 3 | Validação inconsistente JWT_SECRET | 🟡 MÉDIA | MÉDIA |
| 4 | Reutilização de ENCRYPTION_KEY | 🟡 MÉDIA | MÉDIA |
| 5 | CryptoJS não usado | 🟢 BAIXA | BAIXA |
| 6 | Falta validação senhas comuns | 🟡 MÉDIA | MÉDIA |
| 7 | Timing attack no login | 🟢 BAIXA | BAIXA |
| 8 | Erro em decryptFromStorage | 🟢 BAIXA | BAIXA |
| 9 | Falta validação IV | 🟢 BAIXA | BAIXA |
| 10 | Type casting inseguro | 🟢 BAIXA | BAIXA |

## Próximos Passos

1. ✅ Corrigir vulnerabilidade crítica #1 (JWT Algorithm Confusion)
2. ✅ Corrigir vulnerabilidades médias (#2, #3, #4, #6)
3. ✅ Corrigir vulnerabilidades baixas (#5, #7, #8, #9, #10)
4. ✅ Adicionar testes de segurança
5. ✅ Documentar mudanças

