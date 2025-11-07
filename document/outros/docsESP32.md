# 📘 Guia do Código ESP32 - Sensores + MQTT

## Visão Geral

Este documento explica as principais partes do código `esp32-sensores-mqtt.cpp` de forma didática.

---

## 🏗️ Estrutura do Código

### 1. Configurações Iniciais (Linhas 1-50)

```cpp
#define MQTT_MAX_PACKET_SIZE 512
```
**O que faz:** Define o tamanho máximo do buffer MQTT para 512 bytes.  
**Por que:** Mensagens OTA precisam de mais espaço que o padrão (128 bytes).  
**Importante:** DEVE vir ANTES de `#include <PubSubClient.h>`

```cpp
const char* WIFI_SSID = "Joao";
const char* WIFI_PASSWORD = "fazol123";
const char* MQTT_BROKER = "10.194.102.89";
```
**O que faz:** Credenciais de WiFi e endereço do broker MQTT.  
**Altere aqui:** Coloque suas próprias credenciais antes de fazer upload.

```cpp
const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000";
```
**O que faz:** Identificador único do dispositivo.  
**Usado para:** Criar tópicos MQTT específicos deste ESP32.

---

### 2. Definição de Pinos (Linhas 40-50)

```cpp
const int ONE_WIRE_BUS_PIN_ENTRADA = 16;  // Sensor temperatura entrada
const int ONE_WIRE_BUS_PIN_SAIDA = 18;    // Sensor temperatura saída
const int FLOW_SENSOR_PIN = 19;           // Sensor de vazão
```
**O que faz:** Define quais GPIOs do ESP32 estão conectados a cada sensor.  
**Importante:** Verifique se os pinos correspondem à sua montagem física.

```cpp
const int RED_PIN = 13;    // LED RGB - Vermelho
const int GREEN_PIN = 12;  // LED RGB - Verde
const int BLUE_PIN = 14;   // LED RGB - Azul
```
**O que faz:** Pinos para controlar LED RGB indicador de status.  
**Estados:** Verde=Normal, Amarelo=Aviso, Vermelho=Erro

---

### 3. Enumeração de Estados (Linhas 70-75)

```cpp
enum DeviceState {
  NORMAL,   // Sistema OK
  WARNING,  // Atenção necessária
  ERROR     // Problema crítico
};
```
**O que faz:** Define os 3 estados possíveis do sistema.  
**Usado para:** Controlar LED, buzzer e bloqueio de telemetria.

---

### 4. Classe StatusMonitor (Linhas 100-250)

#### Propósito
Gerencia a Interface Homem-Máquina (HMI): LED RGB, buzzer e botões.

#### Métodos Principais

**`begin()`**
```cpp
void begin() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(BLUE_PIN, OUTPUT);
  ledcAttach(BUZZER_PIN, 1000, BUZZER_RESOLUTION);
}
```
**O que faz:** Configura os pinos como saída e inicializa PWM do buzzer.  
**Chamado:** Uma vez no `setup()`.

**`setState(DeviceState newState)`**
```cpp
void setState(DeviceState newState) {
  if (_currentState == newState) return;
  _currentState = newState;
  // Notifica mudança de estado
}
```
**O que faz:** Muda o estado do sistema (NORMAL/WARNING/ERROR).  
**Efeito:** Altera cor do LED e comportamento do buzzer.

**`updateHMI()`**
```cpp
void updateHMI() {
  switch (_currentState) {
    case NORMAL:
      _setLedColor(0, 255, 0);  // Verde
      _stopTone();
      break;
    case WARNING:
      // LED amarelo piscante + beep rítmico
      break;
    case ERROR:
      _setLedColor(255, 0, 0);  // Vermelho
      _playTone(500);           // Tom contínuo
      break;
  }
}
```
**O que faz:** Atualiza LED e buzzer conforme o estado atual.  
**Chamado:** Continuamente no `loop()`.

**`checkButtonPress()`**
```cpp
void checkButtonPress() {
  bool buttonPressed = (digitalRead(BUTTON_PIN) == LOW);
  if (pressDuration >= 3000 && !_buzzerMuted) {
    _buzzerMuted = true;  // Silencia buzzer
  }
}
```
**O que faz:** Verifica se botão MUTE foi pressionado por 3 segundos.  
**Efeito:** Silencia o buzzer (LED continua funcionando).

---

### 5. Classe DisplayController (Linhas 280-320)

#### Propósito
Gerencia a troca de telas do LCD 16x2.

```cpp
void checkButton() {
  if (buttonState == LOW && _lastButtonState == HIGH) {
    _currentScreen++;
    if (_currentScreen > 2) _currentScreen = 0;
  }
}
```
**O que faz:** Detecta pressionamento do botão e avança para próxima tela.  
**Telas:** 0=Vazão/Potência, 1=Temperaturas, 2=Delta T/Energia

---

### 6. Funções de Conectividade (Linhas 340-450)

#### `connectWiFi()`
```cpp
void connectWiFi() {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    attempts++;
  }
}
```
**O que faz:** Conecta o ESP32 à rede WiFi.  
**Timeout:** 15 segundos (30 tentativas × 500ms).

#### `connectMQTT()`
```cpp
void connectMQTT() {
  if (mqttClient.connect(DEVICE_UUID)) {
    mqttClient.subscribe(TOPIC_CONFIG);
    mqttClient.subscribe(TOPIC_OTA);
  }
}
```
**O que faz:** Conecta ao broker MQTT e inscreve nos tópicos de config e OTA.  
**Tópicos:** `comgas/prototype/{UUID}/config` e `.../ota`

#### `mqttCallback()`
```cpp
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  if (String(topic) == String(TOPIC_CONFIG)) {
    handleConfigUpdate(message);
  } else if (String(topic) == String(TOPIC_OTA)) {
    handleOTACommand(message);
  }
}
```
**O que faz:** Função chamada automaticamente quando chega mensagem MQTT.  
**Processa:** Configurações remotas e comandos de atualização OTA.

---

### 7. Configuração Remota (Linhas 480-520)

```cpp
void handleConfigUpdate(String payload) {
  StaticJsonDocument<300> doc;
  deserializeJson(doc, payload);
  
  if (doc.containsKey("efficiency")) {
    efficiency = doc["efficiency"];
  }
  if (doc.containsKey("sending_interval_sec")) {
    sending_interval_sec = doc["sending_interval_sec"];
    telemetryInterval = sending_interval_sec * 1000;
  }
}
```
**O que faz:** Recebe configurações do servidor e aplica no ESP32.  
**Parâmetros:** Eficiência, valor calorífico, intervalos de leitura/envio.  
**Efeito:** Altera comportamento do sistema em tempo real.

---

### 8. Atualização OTA (Linhas 450-480)

```cpp
void performOTA(String firmwareUrl) {
  HTTPClient http;
  http.begin(firmwareUrl);
  int httpCode = http.GET();
  
  Update.begin(contentLength);
  // Download e instalação do firmware
  
  if (Update.end(true)) {
    ESP.restart();  // Reinicia com novo firmware
  }
}
```
**O que faz:** Baixa e instala novo firmware remotamente.  
**Processo:** Download → Instalação → Reinicialização automática.  
**Segurança:** Apenas admin e engenheiro podem acionar.

---

### 9. Leitura de Sensores (Linhas 650-750)

#### Vazão (a cada 200ms)
```cpp
if (current_time - last_flow_reading >= FLOW_INTERVAL) {
  noInterrupts();
  int current_pulses = pulse_count;
  pulse_count = 0;
  interrupts();
  
  float frequency = (float)current_pulses / (FLOW_INTERVAL / 1000.0);
  g_flow_rate_l_min = frequency / FLOW_CALIBRATION_FACTOR;
}
```
**O que faz:** Conta pulsos do sensor de vazão e converte para L/min.  
**Interrupção:** Desabilita temporariamente para leitura segura.  
**Fator:** 7.5 pulsos/litro (calibração do sensor YF-S201).

#### Temperatura (a cada 2s)
```cpp
if (current_time - last_temp_reading >= TEMP_INTERVAL) {
  sensorEntrada.requestTemperatures();
  sensorSaida.requestTemperatures();
  
  tempEntrada = sensorEntrada.getTempCByIndex(0);
  tempSaida = sensorSaida.getTempCByIndex(0);
  
  tempEntradaValida = (tempEntrada != DEVICE_DISCONNECTED_C);
}
```
**O que faz:** Lê temperaturas dos sensores DS18B20.  
**Validação:** Verifica se sensor está conectado (-127°C = desconectado).

---

### 10. Cálculos de Potência e Energia (Linhas 700-740)

```cpp
if (tempEntradaValida && tempSaidaValida && g_flow_rate_l_min > 0) {
  g_deltaT = tempSaida - tempEntrada;
  float vazaoLPS = g_flow_rate_l_min / 60.0;
  
  // Fórmula: P = vazão × ΔT × calor específico água
  g_potenciaKW = (vazaoLPS * g_deltaT * 4184.0) / 1000.0;
  
  float horas = FLOW_INTERVAL / 3600000.0;
  g_energiaKWh += g_potenciaKW * horas;
}
```
**O que faz:** Calcula potência térmica e energia acumulada.  
**Fórmula:** P (kW) = Vazão (L/s) × ΔT (°C) × 4.184 (kJ/L·°C)  
**Energia:** Acumula ao longo do tempo (E = P × t).

---

### 11. Lógica de Estados (Linhas 710-740)

```cpp
if (tempSaida > 60) {
  g_status = "URGENCIA";
  hmiMonitor.setState(ERROR);
}
else if (tempSaida > 55) {
  g_status = "ATENCAO T";
  hmiMonitor.setState(WARNING);
}
else if (g_deltaT <= 0) {
  g_status = "ERRO";
  hmiMonitor.setState(ERROR);
}
else if (g_deltaT < 5.0) {
  g_status = "AVISO DT";
  hmiMonitor.setState(WARNING);
}
else {
  g_status = "OK";
  hmiMonitor.setState(NORMAL);
}
```
**O que faz:** Determina estado do sistema baseado nas leituras.  
**Prioridade:** Temperatura > Delta T > Vazão.  
**Efeito:** Muda LED, buzzer e bloqueia telemetria se ERROR.

---

### 12. Bloqueio de Telemetria (Linhas 540-580)

```cpp
void sendRealTelemetry() {
  // 🔴 BLOQUEIO: Não enviar se estiver em ERROR
  if (hmiMonitor.getState() == ERROR) {
    // Enviar notificação de erro a cada 30s
    if (currentTime - lastErrorNotification >= 30000) {
      sendCriticalErrorNotification();
    }
    Serial.println("🔴 TELEMETRIA BLOQUEADA!");
    return;  // Não envia dados
  }
  
  // Criar JSON e enviar via MQTT
  StaticJsonDocument<300> doc;
  doc["temperature_ida"] = tempSaida;
  doc["temperature_retorno"] = tempEntrada;
  // ...
  mqttClient.publish(TOPIC_TELEMETRY, jsonBuffer);
}
```
**O que faz:** Bloqueia envio de telemetria quando há erro crítico.  
**Motivo:** Evitar dados inválidos no servidor.  
**Notificação:** Envia alerta de erro a cada 30 segundos.

---

### 13. Atualização do LCD (Linhas 780-820)

```cpp
switch (screen_state) {
  case 0:  // Tela 0: Vazão e Potência
    linha0 = "Vaz:" + String(g_flow_rate_l_min, 1) + "L/m";
    linha1 = "Pot:" + String(g_potenciaKW, 1) + "kW [" + g_status + "]";
    break;
  case 1:  // Tela 1: Temperaturas
    linha0 = "Saida:" + String(tempSaida, 1) + "C";
    linha1 = "Entra:" + String(tempEntrada, 1) + "C";
    break;
  case 2:  // Tela 2: Delta T e Energia
    linha0 = "DeltaT:" + String(g_deltaT, 1) + "C";
    linha1 = "Energ:" + String(g_energiaKWh, 3) + "kWh";
    break;
}
```
**O que faz:** Atualiza display LCD com informações conforme tela selecionada.  
**Frequência:** A cada 500ms.  
**Botão:** Pressione GPIO 27 para trocar de tela.

---

### 14. Loop Principal (Linhas 850-900)

```cpp
void loop() {
  // 1. Verificar botões
  hmiMonitor.checkButtonPress();
  displayControl.checkButton();
  
  // 2. Verificar conexões
  if (WiFi.status() != WL_CONNECTED) connectWiFi();
  if (!mqttClient.connected()) connectMQTT();
  mqttClient.loop();  // Processa mensagens MQTT
  
  // 3. Ler sensores (intervalos específicos)
  if (tempo >= FLOW_INTERVAL) { /* ler vazão */ }
  if (tempo >= TEMP_INTERVAL) { /* ler temperatura */ }
  
  // 4. Atualizar LCD
  if (tempo >= LCD_UPDATE_INTERVAL) { /* atualizar display */ }
  
  // 5. Enviar telemetria
  if (tempo >= telemetryInterval) { sendRealTelemetry(); }
  
  // 6. Atualizar HMI
  hmiMonitor.updateHMI();
}
```
**O que faz:** Executa continuamente todas as tarefas do sistema.  
**Ordem:** Botões → Conexões → Sensores → Display → Telemetria → HMI.  
**Não-bloqueante:** Usa `millis()` para timing, não `delay()`.

---

## 🔑 Conceitos Importantes

### Interrupções
```cpp
void IRAM_ATTR countPulse() {
  pulse_count++;
}
attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), countPulse, RISING);
```
**O que é:** Função chamada automaticamente quando sensor gera pulso.  
**Vantagem:** Não perde pulsos mesmo se o loop estiver ocupado.  
**IRAM_ATTR:** Armazena função na RAM para execução rápida.

### Timing Não-Bloqueante
```cpp
unsigned long current_time = millis();
if (current_time - last_reading >= INTERVAL) {
  // Executar tarefa
  last_reading = current_time;
}
```
**O que é:** Verifica tempo sem parar o programa.  
**Vantagem:** Múltiplas tarefas em paralelo.  
**Evita:** `delay()` que bloqueia tudo.

### JSON para MQTT
```cpp
StaticJsonDocument<300> doc;
doc["temperature"] = 70.5;
doc["flow_rate"] = 10.2;
char buffer[300];
serializeJson(doc, buffer);
mqttClient.publish(topic, buffer);
```
**O que é:** Formato estruturado para enviar dados.  
**Vantagem:** Fácil de parsear no servidor.  
**Tamanho:** 300 bytes suficiente para telemetria.

---

## 📊 Fluxo de Dados

```
Sensores → ESP32 → Cálculos → Estados → HMI
                ↓
              MQTT → Servidor → Banco de Dados → Frontend
                ↑
           Configurações/OTA
```

---

## 🎯 Resumo das Responsabilidades

| Componente | Responsabilidade |
|------------|------------------|
| **StatusMonitor** | LED RGB, Buzzer, Botão MUTE |
| **DisplayController** | LCD 16x2, Botão DISPLAY |
| **Sensores** | Leitura de temperatura e vazão |
| **Cálculos** | Potência, energia, consumo de gás |
| **Estados** | Determinar NORMAL/WARNING/ERROR |
| **MQTT** | Enviar telemetria, receber config/OTA |
| **Loop** | Orquestrar todas as tarefas |

---


Este guia cobre os principais conceitos do código. Para detalhes específicos, consulte os comentários no próprio arquivo `.cpp`! 📝
