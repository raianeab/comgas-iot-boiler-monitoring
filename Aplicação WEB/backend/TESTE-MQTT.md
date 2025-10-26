# 🧪 Teste Completo do Sistema MQTT

Este guia mostra como testar o fluxo completo: MQTT → Backend → Banco de Dados → Frontend

## 📋 Pré-requisitos

1. ✅ Mosquitto instalado e rodando
2. ✅ Backend rodando (`npm run dev`)
3. ✅ Frontend rodando
4. ✅ Banco de dados configurado (Supabase)

## 🔄 Passo a Passo

### 1. Limpar Banco de Dados

Execute no Supabase SQL Editor:

```bash
# Arquivo: clean-database.sql
```

Isso vai deletar:
- Todas as leituras de sensores
- Todas as configurações de dispositivos
- Todos os dispositivos

### 2. Criar Dispositivo de Teste

Execute no Supabase SQL Editor:

```bash
# Arquivo: setup-test-device.sql
```

Isso vai criar:
- 1 dispositivo com UUID: `550e8400-e29b-41d4-a716-446655440000`
- Configuração do dispositivo

### 3. Verificar Backend

Certifique-se de que o backend está rodando:

```bash
cd "aplicação WEB/backend"
npm run dev
```

Você deve ver:
```
Servidor rodando na porta 3000
Conectado ao banco de dados PostgreSQL
Conectado ao broker MQTT: mqtt://localhost:1883
Assinado no tópico: comgas/prototype/+/telemetry
```

### 4. Iniciar Mosquitto (se não estiver rodando)

**Windows:**
```bash
# Instalar (se necessário)
# Baixe de: https://mosquitto.org/download/

# Executar
mosquitto -v
```

**Linux/Mac:**
```bash
# Instalar
sudo apt-get install mosquitto mosquitto-clients

# Executar
mosquitto -v
```

### 5. Executar Script de Teste

Em um novo terminal:

```bash
cd "aplicação WEB/backend"
node mqtt-test-sender.js
```

O script vai:
- Conectar ao broker MQTT
- Enviar dados fictícios a cada 5 segundos
- Mostrar os dados enviados no console

**Saída esperada:**
```
🚀 Iniciando teste de envio MQTT...

📡 Broker: mqtt://localhost:1883
📍 Tópico: comgas/prototype/550e8400-e29b-41d4-a716-446655440000/telemetry
⏱️  Intervalo: 5000ms (5s)

✅ Conectado ao broker MQTT!

📊 Enviando dados fictícios...

📤 Mensagem 1 enviada:
   Temp Ida: 75.23°C
   Temp Retorno: 65.45°C
   Vazão: 12.34 L/min
   Energia: 2.56 kWh

📤 Mensagem 2 enviada:
   Temp Ida: 78.91°C
   Temp Retorno: 67.12°C
   Vazão: 13.45 L/min
   Energia: 2.89 kWh
...
```

### 6. Verificar Backend

No terminal do backend, você deve ver:

```
Mensagem recebida do dispositivo 550e8400-e29b-41d4-a716-446655440000
👤 Usuário encontrado: 550e8400-e29b-41d4-a716-446655440000
Telemetria salva com sucesso para dispositivo 550e8400-e29b-41d4-a716-446655440000
Telemetria processada com sucesso para 550e8400-e29b-41d4-a716-446655440000
```

### 7. Verificar Banco de Dados

Execute no Supabase SQL Editor:

```sql
-- Ver últimas 10 leituras
SELECT 
  time,
  temperature_ida,
  temperature_retorno,
  flow_rate_lpm,
  calculated_kwh
FROM sensor_readings
ORDER BY time DESC
LIMIT 10;
```

Você deve ver as leituras sendo inseridas!

### 8. Verificar Frontend

1. Abra o frontend: `http://localhost:5173`
2. Faça login
3. Vá para o **Dashboard**
4. Você deve ver:
   - ✅ Métricas atualizando (kWh, m³)
   - ✅ Gráfico com dados reais
   - ✅ Status do sistema

5. Vá para **Histórico**
   - ✅ Gráficos com dados reais
   - ✅ Estatísticas calculadas

6. Vá para **Alertas**
   - ✅ Alertas gerados automaticamente

**O frontend atualiza automaticamente a cada 10 segundos!**

### 9. Parar o Teste

Para parar o envio de dados:

```bash
# No terminal do mqtt-test-sender.js
Ctrl+C
```

Saída:
```
⏹️  Parando envio de dados...
📊 Total de mensagens enviadas: 24
```

## 🔍 Troubleshooting

### Erro: "ECONNREFUSED" no MQTT

**Problema:** Mosquitto não está rodando

**Solução:**
```bash
# Iniciar Mosquitto
mosquitto -v
```

### Backend não recebe mensagens

**Problema:** Backend não está inscrito no tópico correto

**Solução:**
1. Verifique os logs do backend
2. Deve aparecer: "Assinado no tópico: comgas/prototype/+/telemetry"
3. Reinicie o backend se necessário

### Dados não aparecem no banco

**Problema:** Dispositivo não existe no banco

**Solução:**
```bash
# Execute setup-test-device.sql novamente
```

### Frontend não atualiza

**Problema:** Frontend não está buscando dados

**Solução:**
1. Abra DevTools (F12)
2. Vá na aba Network
3. Procure por requisições para `/api/devices/data`
4. Verifique se está retornando dados

## 📊 Monitoramento em Tempo Real

### Terminal 1: Backend
```bash
cd "aplicação WEB/backend"
npm run dev
```

### Terminal 2: MQTT Sender
```bash
cd "aplicação WEB/backend"
node mqtt-test-sender.js
```

### Terminal 3: Mosquitto (opcional)
```bash
mosquitto_sub -h localhost -t "comgas/prototype/+/telemetry" -v
```

### Browser: Frontend
```
http://localhost:5173
```

## ✅ Checklist de Sucesso

- [ ] Mosquitto rodando
- [ ] Backend rodando e conectado ao MQTT
- [ ] Dispositivo criado no banco
- [ ] Script MQTT enviando dados
- [ ] Backend recebendo e salvando dados
- [ ] Dados aparecendo no banco
- [ ] Frontend mostrando dados reais
- [ ] Dashboard atualizando automaticamente
- [ ] Gráficos com dados reais
- [ ] Alertas sendo gerados

## 🎉 Resultado Esperado

Após seguir todos os passos:

1. ✅ Dados fictícios sendo enviados via MQTT a cada 5s
2. ✅ Backend recebendo e salvando no banco
3. ✅ Frontend mostrando dados reais
4. ✅ Gráficos atualizando automaticamente
5. ✅ Sistema completo funcionando end-to-end!

## 📝 Comandos Úteis

```bash
# Ver mensagens MQTT em tempo real
mosquitto_sub -h localhost -t "comgas/prototype/#" -v

# Enviar mensagem manual
mosquitto_pub -h localhost -t "comgas/prototype/550e8400-e29b-41d4-a716-446655440000/telemetry" -m '{"temperature_ida":75.5,"temperature_retorno":65.2,"flow_rate_lpm":12.5,"calculated_kwh":2.34}'

# Verificar se Mosquitto está rodando
ps aux | grep mosquitto

# Verificar porta MQTT
netstat -an | grep 1883
```
