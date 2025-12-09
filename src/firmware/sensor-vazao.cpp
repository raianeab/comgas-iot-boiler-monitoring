#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <esp_task_wdt.h>

// Configuracoes de rede (em producao, mover para arquivo config ou EEPROM)
const char* WIFI_SSID = "Inteli.Iot";
const char* WIFI_PASSWORD = "%(Yk(sxGMtvFEs.3";
const char* MQTT_BROKER = "10.128.0.144";
const int MQTT_PORT = 1883;
const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000-sensorVazao";
const char* BASE_UUID = "550e8400-e29b-41d4-a716-446655440000";

// Constantes de configuracao
const int FLOW_PIN = 16;
const unsigned long WIFI_TIMEOUT_MS = 30000;        // 30 segundos para conectar WiFi
const unsigned long MQTT_TIMEOUT_MS = 30000;        // 30 segundos para conectar MQTT
const unsigned long RECONNECT_DELAY_MS = 5000;      // 5 segundos entre tentativas
const unsigned long WDT_TIMEOUT_SEC = 30;           // Watchdog timeout
const int MAX_RECONNECT_ATTEMPTS = 5;               // Maximo de tentativas antes de reiniciar
const float CALIBRATION_FACTOR_MIN = 1.0;           // Fator de calibracao minimo
const float CALIBRATION_FACTOR_MAX = 100.0;         // Fator de calibracao maximo
const int READING_INTERVAL_MIN = 1;                 // Intervalo minimo de leitura (segundos)
const int READING_INTERVAL_MAX = 3600;              // Intervalo maximo de leitura (segundos)
const int SENDING_INTERVAL_MIN = 1;                 // Intervalo minimo de envio (segundos)
const int SENDING_INTERVAL_MAX = 3600;              // Intervalo maximo de envio (segundos)
const unsigned long DEBOUNCE_TIME_US = 1000;        // Debounce de 1ms para ISR

// Estrutura para encapsular estado do sensor
struct SensorState {
  volatile unsigned long pulseCount;
  volatile unsigned long lastPulseTime;
  unsigned long lastCalc;
  unsigned long lastSend;
  int readingIntervalSec;
  int sendingIntervalSec;
  float calibrationFactor;
  int reconnectAttempts;
  unsigned long lastReconnectAttempt;
};

// Instancias globais necessarias
WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);
SensorState state = {0, 0, 0, 0, 1, 1, 7.5, 0, 0};

char TOPIC_TELEMETRY[128];
char TOPIC_CONFIG[128];
char TOPIC_OTA[128];

/**
 * ISR para contagem de pulsos do sensor de vazao
 * Implementa debounce simples por software para evitar contagem dupla
 */
void IRAM_ATTR pulseISR() {
  unsigned long currentTime = micros();
  
  // Debounce: ignorar pulsos muito proximos (bounce mecanico)
  if (currentTime - state.lastPulseTime > DEBOUNCE_TIME_US) {
    state.pulseCount++;
    state.lastPulseTime = currentTime;
  }
}

/**
 * Handler de mensagens MQTT (lambda inline)
 * Processa configuracoes recebidas do broker com validacao de ranges
 */
void handleConfigMessage(char* topic, byte* payload, unsigned int length) {
  if (strcmp(topic, TOPIC_CONFIG) != 0) return;
  
  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  
  if (err) {
    Serial.print("ERRO: Parse JSON falhou - ");
    Serial.println(err.c_str());
    return;
  }
  
  // Validar e aplicar intervalo de leitura
  if (doc.containsKey("reading_interval_sec")) {
    int r = doc["reading_interval_sec"];
    if (r >= READING_INTERVAL_MIN && r <= READING_INTERVAL_MAX) {
      state.readingIntervalSec = r;
      Serial.print("Intervalo de leitura atualizado: ");
      Serial.print(r);
      Serial.println(" segundos");
    } else {
      Serial.print("AVISO: Intervalo de leitura invalido (");
      Serial.print(r);
      Serial.print("), mantendo ");
      Serial.println(state.readingIntervalSec);
    }
  }
  
  // Validar e aplicar intervalo de envio
  if (doc.containsKey("sending_interval_sec")) {
    int s = doc["sending_interval_sec"];
    if (s >= SENDING_INTERVAL_MIN && s <= SENDING_INTERVAL_MAX) {
      state.sendingIntervalSec = s;
      Serial.print("Intervalo de envio atualizado: ");
      Serial.print(s);
      Serial.println(" segundos");
    } else {
      Serial.print("AVISO: Intervalo de envio invalido (");
      Serial.print(s);
      Serial.print("), mantendo ");
      Serial.println(state.sendingIntervalSec);
    }
  }
  
  // Validar e aplicar fator de calibracao
  if (doc.containsKey("calibration_factor")) {
    float cf = doc["calibration_factor"];
    if (cf >= CALIBRATION_FACTOR_MIN && cf <= CALIBRATION_FACTOR_MAX) {
      state.calibrationFactor = cf;
      Serial.print("Fator de calibracao atualizado: ");
      Serial.println(cf);
    } else {
      Serial.print("AVISO: Fator de calibracao invalido (");
      Serial.print(cf);
      Serial.print("), mantendo ");
      Serial.println(state.calibrationFactor);
    }
  }
}

/**
 * Conecta ao WiFi com timeout e limite de tentativas
 * Retorna true se conectado, false se falhou
 */
bool connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  
  Serial.println("Conectando WiFi...");
  unsigned long startAttempt = millis();
  
  while (WiFi.status() != WL_CONNECTED && 
         millis() - startAttempt < WIFI_TIMEOUT_MS) {
    delay(500);
    Serial.print(".");
    esp_task_wdt_reset();
  }
  
  Serial.println();
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("WiFi conectado - IP: ");
    Serial.println(WiFi.localIP());
    state.reconnectAttempts = 0;
    return true;
  } else {
    Serial.println("ERRO: Timeout ao conectar WiFi");
    return false;
  }
}

/**
 * Conecta ao broker MQTT com timeout e backoff exponencial
 * Retorna true se conectado, false se falhou
 */
bool connectMQTT() {
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(handleConfigMessage);
  
  // Gerar client ID sem usar String (evita fragmentacao de heap)
  char clientId[64];
  snprintf(clientId, sizeof(clientId), "%s_%lu", DEVICE_UUID, millis());
  
  Serial.print("Conectando MQTT (tentativa ");
  Serial.print(state.reconnectAttempts + 1);
  Serial.println(")...");
  
  if (mqttClient.connect(clientId)) {
    // Construir topicos MQTT
    int len = snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY),
                       "comgas/prototype/%s/telemetry", DEVICE_UUID);
    if (len >= sizeof(TOPIC_TELEMETRY)) {
      Serial.println("ERRO: Buffer TOPIC_TELEMETRY muito pequeno");
    }
    
    snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG),
             "comgas/prototype/%s/config", BASE_UUID);
    snprintf(TOPIC_OTA, sizeof(TOPIC_OTA),
             "comgas/prototype/%s/ota", BASE_UUID);
    
    // Subscrever topicos
    if (!mqttClient.subscribe(TOPIC_CONFIG)) {
      Serial.println("AVISO: Falha ao subscrever topico config");
    }
    if (!mqttClient.subscribe(TOPIC_OTA)) {
      Serial.println("AVISO: Falha ao subscrever topico OTA");
    }
    
    Serial.println("MQTT conectado com sucesso");
    Serial.print("Topico telemetry: "); Serial.println(TOPIC_TELEMETRY);
    Serial.print("Topico config: "); Serial.println(TOPIC_CONFIG);
    
    state.reconnectAttempts = 0;
    return true;
  } else {
    Serial.print("ERRO: Falha MQTT - Estado: ");
    Serial.println(mqttClient.state());
    return false;
  }
}

void publishFlow(float lpm) {
  unsigned long timestamp = millis();
  
  // Criar JSON de telemetria
  StaticJsonDocument<256> tel;
  tel["device_uuid"] = DEVICE_UUID;
  tel["timestamp"] = timestamp;
  tel["flow_rate_lpm"] = lpm;
  
  
  char tbuf[256];
  size_t tn = serializeJson(tel, tbuf);
  
  // Exibir informações de telemetria
  Serial.println("\n========================================");
  Serial.println("TELEMETRIA - VAZAO");
  Serial.println("========================================");
  Serial.print("Timestamp: "); Serial.println(timestamp);
  Serial.print("Device UUID: "); Serial.println(DEVICE_UUID);
  Serial.print("Vazao: "); Serial.print(lpm, 2); Serial.println(" L/min");
  Serial.print("Destino: mqtt://"); Serial.print(MQTT_BROKER); Serial.print(":"); Serial.print(MQTT_PORT); Serial.print("/"); Serial.println(TOPIC_TELEMETRY);
  Serial.println("----------------------------------------");
  Serial.println("Payload JSON:");
  Serial.println(tbuf);
  Serial.println("----------------------------------------");
  Serial.print("Tamanho: "); Serial.print(tn); Serial.println(" bytes");
  
  // Publicar no MQTT
  bool success = mqttClient.publish(TOPIC_TELEMETRY, tbuf, tn);
  
  if (success) {
    Serial.println("Status: PUBLICACAO BEM-SUCEDIDA");
  } else {
    Serial.println("Status: FALHA NA PUBLICACAO");
  }
  Serial.println("========================================\n");
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  Serial.println("\n\n========================================");
  Serial.println("   SENSOR DE VAZAO - INICIALIZACAO");
  Serial.println("========================================");
  
  // Configurar e iniciar watchdog timer (30 segundos)
  Serial.println("Configurando watchdog timer...");
  esp_task_wdt_config_t wdt_config = {
    .timeout_ms = WDT_TIMEOUT_SEC * 1000,
    .idle_core_mask = 0,
    .trigger_panic = true
  };
  esp_task_wdt_init(&wdt_config);
  esp_task_wdt_add(NULL);
  Serial.print("Watchdog configurado: "); 
  Serial.print(WDT_TIMEOUT_SEC); 
  Serial.println(" segundos");
  
  // Configurar pino e interrupcao para sensor de vazao
  pinMode(FLOW_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW_PIN), pulseISR, FALLING);
  Serial.print("Interrupcao configurada no pino "); 
  Serial.println(FLOW_PIN);
  
  // Conectar WiFi com retry
  while (!connectWiFi()) {
    state.reconnectAttempts++;
    if (state.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      Serial.println("ERRO CRITICO: Falha ao conectar WiFi apos multiplas tentativas");
      Serial.println("Reiniciando em 10 segundos...");
      delay(10000);
      ESP.restart();
    }
    Serial.print("Aguardando "); 
    Serial.print(RECONNECT_DELAY_MS / 1000); 
    Serial.println(" segundos antes de tentar novamente...");
    delay(RECONNECT_DELAY_MS);
    esp_task_wdt_reset();
  }
  
  // Conectar MQTT com retry
  state.reconnectAttempts = 0;
  while (!connectMQTT()) {
    state.reconnectAttempts++;
    if (state.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      Serial.println("ERRO CRITICO: Falha ao conectar MQTT apos multiplas tentativas");
      Serial.println("Reiniciando em 10 segundos...");
      delay(10000);
      ESP.restart();
    }
    Serial.print("Aguardando "); 
    Serial.print(RECONNECT_DELAY_MS / 1000); 
    Serial.println(" segundos antes de tentar novamente...");
    delay(RECONNECT_DELAY_MS);
    esp_task_wdt_reset();
  }
  
  Serial.println("\nStatus: SENSOR PRONTO");
  Serial.println("Modo: OPERACIONAL\n");
}

void loop() {
  // Reset watchdog a cada iteracao do loop
  esp_task_wdt_reset();
  
  unsigned long now = millis();
  
  // Verificar conexao WiFi com backoff exponencial
  if (WiFi.status() != WL_CONNECTED) {
    if (now - state.lastReconnectAttempt >= RECONNECT_DELAY_MS) {
      Serial.println("AVISO: WiFi desconectado - Tentando reconectar...");
      state.lastReconnectAttempt = now;
      
      if (!connectWiFi()) {
        state.reconnectAttempts++;
        if (state.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
          Serial.println("ERRO: Multiplas falhas de WiFi - Reiniciando...");
          delay(1000);
          ESP.restart();
        }
      }
    }
    return;
  }
  
  // Verificar conexao MQTT com backoff exponencial
  if (!mqttClient.connected()) {
    if (now - state.lastReconnectAttempt >= RECONNECT_DELAY_MS) {
      Serial.println("AVISO: MQTT desconectado - Tentando reconectar...");
      state.lastReconnectAttempt = now;
      
      if (!connectMQTT()) {
        state.reconnectAttempts++;
        if (state.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
          Serial.println("ERRO: Multiplas falhas de MQTT - Reiniciando...");
          delay(1000);
          ESP.restart();
        }
      }
    }
    return;
  }
  
  mqttClient.loop();
  
  // Calcular vazao no intervalo configurado
  if (now - state.lastCalc >= (unsigned long)state.readingIntervalSec * 1000) {
    // Ler e resetar contador de pulsos atomicamente
    noInterrupts();
    unsigned long pulses = state.pulseCount;
    state.pulseCount = 0;
    interrupts();
    
    // Calcular vazao em L/min
    float lpm = (pulses / state.calibrationFactor);
    
    // Enviar telemetria se atingiu intervalo de envio
    if (now - state.lastSend >= (unsigned long)state.sendingIntervalSec * 1000) {
      publishFlow(lpm);
      state.lastSend = now;
    }
    
    state.lastCalc = now;
  }
}
