#include <WiFi.h>
#include <PubSubClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ArduinoJson.h>
#include <esp_task_wdt.h>

// Configuracoes de rede (em producao, mover para arquivo config ou EEPROM)
const char* WIFI_SSID = "Inteli.Iot";
const char* WIFI_PASSWORD = "%(Yk(sxGMtvFEs.3";
const char* MQTT_BROKER = "10.128.0.144";
const int MQTT_PORT = 1883;
const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000-sensorTempVolta";
const char* BASE_UUID = "550e8400-e29b-41d4-a716-446655440000";

// Constantes de configuracao
const int ONE_WIRE_PIN = 18;
const unsigned long WIFI_TIMEOUT_MS = 30000;        // 30 segundos para conectar WiFi
const unsigned long MQTT_TIMEOUT_MS = 30000;        // 30 segundos para conectar MQTT
const unsigned long RECONNECT_DELAY_MS = 5000;      // 5 segundos entre tentativas
const unsigned long WDT_TIMEOUT_SEC = 30;           // Watchdog timeout
const int MAX_RECONNECT_ATTEMPTS = 5;               // Maximo de tentativas antes de reiniciar
const float TEMP_MIN_VALID = -55.0;                 // Temperatura minima valida DS18B20
const float TEMP_MAX_VALID = 125.0;                 // Temperatura maxima valida DS18B20
const float TEMP_ERROR_VALUE = -127.0;              // Valor de erro do sensor
const int READING_INTERVAL_MIN = 1;                 // Intervalo minimo de leitura (segundos)
const int READING_INTERVAL_MAX = 3600;              // Intervalo maximo de leitura (segundos)
const int SENDING_INTERVAL_MIN = 1;                 // Intervalo minimo de envio (segundos)
const int SENDING_INTERVAL_MAX = 3600;              // Intervalo maximo de envio (segundos)

// Estrutura para encapsular estado do sensor
struct SensorState {
  unsigned long lastPublish;
  unsigned long lastRead;
  int readingIntervalSec;
  int sendingIntervalSec;
  int reconnectAttempts;
  unsigned long lastReconnectAttempt;
};

// Instancias globais necessarias
WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);
OneWire oneWire(ONE_WIRE_PIN);
DallasTemperature sensors(&oneWire);
SensorState state = {0, 0, 2, 2, 0, 0};

char TOPIC_TELEMETRY[128];
char TOPIC_CONFIG[128];
char TOPIC_OTA[128];

/**
 * Handler de mensagens MQTT
 * Processa configuracoes recebidas do broker com validacao de ranges
 */
void handleMessage(char* topic, byte* payload, unsigned int length) {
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
  
  // Aguardar conexao com timeout
  while (WiFi.status() != WL_CONNECTED && 
         millis() - startAttempt < WIFI_TIMEOUT_MS) {
    delay(500);
    Serial.print(".");
    esp_task_wdt_reset(); // Reset watchdog durante conexao
  }
  
  Serial.println();
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("WiFi conectado - IP: "); 
    Serial.println(WiFi.localIP());
    state.reconnectAttempts = 0; // Reset contador de tentativas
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
  mqttClient.setCallback(handleMessage);
  
  unsigned long startAttempt = millis();
  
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
    
    state.reconnectAttempts = 0; // Reset contador
    return true;
  } else {
    Serial.print("ERRO: Falha MQTT - Estado: "); 
    Serial.println(mqttClient.state());
    return false;
  }
}

void publishReading(float value) {
  unsigned long timestamp = millis();
  
  // Telemetria padronizada
  StaticJsonDocument<256> tel;
  tel["device_uuid"] = DEVICE_UUID;
  tel["timestamp"] = timestamp;
  tel["temperature_volta"] = value;
  
  char tbuf[256];
  size_t tn = serializeJson(tel, tbuf);
  
  // Exibir informações de telemetria
  Serial.println("\n========================================");
  Serial.println("TELEMETRIA - TEMPERATURA RETORNO");
  Serial.println("========================================");
  Serial.print("Timestamp: "); Serial.println(timestamp);
  Serial.print("Device UUID: "); Serial.println(DEVICE_UUID);
  Serial.print("Temperatura Retorno: "); Serial.print(value, 2); Serial.println(" C");
  Serial.print("Topico MQTT: "); Serial.println(TOPIC_TELEMETRY);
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
  Serial.println("   SENSOR TEMPERATURA RETORNO - INICIALIZACAO");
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
  
  // Inicializar sensor de temperatura
  sensors.begin();
  int deviceCount = sensors.getDeviceCount();
  Serial.print("Sensores DS18B20 detectados: "); 
  Serial.println(deviceCount);
  
  if (deviceCount == 0) {
    Serial.println("AVISO: Nenhum sensor DS18B20 detectado");
  }
  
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
    // Implementar backoff: so tentar reconectar apos intervalo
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
    return; // Nao processar resto do loop sem WiFi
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
    return; // Nao processar resto do loop sem MQTT
  }
  
  mqttClient.loop();
  
  // Realizar leitura do sensor no intervalo configurado
  if (now - state.lastRead >= (unsigned long)state.readingIntervalSec * 1000) {
    sensors.requestTemperatures();
    state.lastRead = now;
  }
  
  // Publicar leitura no intervalo configurado
  if (now - state.lastPublish >= (unsigned long)state.sendingIntervalSec * 1000) {
    float t = sensors.getTempCByIndex(0);
    
    // Validar leitura do sensor
    if (t == DEVICE_DISCONNECTED_C || t <= TEMP_ERROR_VALUE) {
      Serial.println("ERRO: Sensor desconectado ou falha na leitura");
    } else if (t < TEMP_MIN_VALID || t > TEMP_MAX_VALID) {
      Serial.print("ERRO: Temperatura fora da faixa valida (");
      Serial.print(TEMP_MIN_VALID);
      Serial.print("C a ");
      Serial.print(TEMP_MAX_VALID);
      Serial.println("C)");
    } else {
      // Leitura valida - enviar telemetria
      publishReading(t);
    }
    
    state.lastPublish = now;
  }
}