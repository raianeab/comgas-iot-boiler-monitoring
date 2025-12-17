#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ArduinoJson.h>
#include <esp_task_wdt.h>

// Configuracoes de rede
const char* WIFI_SSID = "Inteli.Iot";
const char* WIFI_PASSWORD = "%(Yk(sxGMtvFEs.3";
const char* MQTT_BROKER = "10.128.0.144";
const int MQTT_PORT = 8883;  // Porta TLS

// Credenciais MQTT
const char* MQTT_USER = "thermoflow";
const char* MQTT_PASS = "ThermoFlow@2024!";

const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000-sensorTempIda";
const char* BASE_UUID = "550e8400-e29b-41d4-a716-446655440000";

// Certificado CA do Mosquitto
const char* CA_CERT = R"EOF(
-----BEGIN CERTIFICATE-----
MIIDkzCCAnugAwIBAgIUXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX=
-----END CERTIFICATE-----
)EOF";

// Constantes
const int ONE_WIRE_PIN = 18;
const unsigned long WIFI_TIMEOUT_MS = 30000;
const unsigned long RECONNECT_DELAY_MS = 5000;
const unsigned long WDT_TIMEOUT_SEC = 30;
const int MAX_RECONNECT_ATTEMPTS = 5;
const float TEMP_MIN_VALID = -55.0;
const float TEMP_MAX_VALID = 125.0;
const float TEMP_ERROR_VALUE = -127.0;

struct SensorState {
  unsigned long lastPublish;
  unsigned long lastRead;
  int readingIntervalSec;
  int sendingIntervalSec;
  int reconnectAttempts;
  unsigned long lastReconnectAttempt;
};

WiFiClientSecure wifiClientSecure;
PubSubClient mqttClient(wifiClientSecure);
OneWire oneWire(ONE_WIRE_PIN);
DallasTemperature sensors(&oneWire);
SensorState state = {0, 0, 2, 2, 0, 0};

char TOPIC_TELEMETRY[128];
char TOPIC_CONFIG[128];
char TOPIC_OTA[128];

void handleMessage(char* topic, byte* payload, unsigned int length) {
  if (strcmp(topic, TOPIC_CONFIG) != 0) return;
  
  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) { Serial.println("ERRO: Parse JSON falhou"); return; }
  
  if (doc.containsKey("reading_interval_sec")) {
    int r = doc["reading_interval_sec"];
    if (r >= 1 && r <= 3600) state.readingIntervalSec = r;
  }
  if (doc.containsKey("sending_interval_sec")) {
    int s = doc["sending_interval_sec"];
    if (s >= 1 && s <= 3600) state.sendingIntervalSec = s;
  }
}

bool connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.println("Conectando WiFi...");
  unsigned long startAttempt = millis();
  
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < WIFI_TIMEOUT_MS) {
    delay(500);
    Serial.print(".");
    esp_task_wdt_reset();
  }
  Serial.println();
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("WiFi conectado - IP: "); Serial.println(WiFi.localIP());
    state.reconnectAttempts = 0;
    return true;
  }
  Serial.println("ERRO: Timeout WiFi");
  return false;
}

bool connectMQTT() {
  // Configurar TLS
  wifiClientSecure.setCACert(CA_CERT);
  // Para teste sem verificacao: wifiClientSecure.setInsecure();
  
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(handleMessage);
  
  char clientId[64];
  snprintf(clientId, sizeof(clientId), "%s_%lu", DEVICE_UUID, millis());
  
  Serial.println("Conectando MQTT com TLS + Auth...");
  
  if (mqttClient.connect(clientId, MQTT_USER, MQTT_PASS)) {
    snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
    snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", BASE_UUID);
    snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", BASE_UUID);
    
    mqttClient.subscribe(TOPIC_CONFIG);
    mqttClient.subscribe(TOPIC_OTA);
    
    Serial.println("MQTT conectado com TLS!");
    Serial.print("Usuario: "); Serial.println(MQTT_USER);
    state.reconnectAttempts = 0;
    return true;
  }
  Serial.print("ERRO MQTT - Estado: "); Serial.println(mqttClient.state());
  return false;
}

void publishReading(float value) {
  StaticJsonDocument<256> tel;
  tel["device_uuid"] = DEVICE_UUID;
  tel["timestamp"] = millis();
  tel["temperature_ida"] = value;
  
  char tbuf[256];
  size_t tn = serializeJson(tel, tbuf);
  
  Serial.println("========================================");
  Serial.println("TELEMETRIA - TEMP IDA (TLS)");
  Serial.print("Temperatura: "); Serial.print(value, 2); Serial.println(" C");
  
  if (mqttClient.publish(TOPIC_TELEMETRY, tbuf, tn)) {
    Serial.println("Status: ENVIADO COM SUCESSO");
  } else {
    Serial.println("Status: FALHA");
  }
  Serial.println("========================================");
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n========================================");
  Serial.println("   SENSOR TEMP IDA - TLS + AUTH");
  Serial.println("========================================");
  
  esp_task_wdt_config_t wdt_config = { .timeout_ms = WDT_TIMEOUT_SEC * 1000, .idle_core_mask = 0, .trigger_panic = true };
  esp_task_wdt_init(&wdt_config);
  esp_task_wdt_add(NULL);
  
  sensors.begin();
  
  while (!connectWiFi()) {
    state.reconnectAttempts++;
    if (state.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) { delay(10000); ESP.restart(); }
    delay(RECONNECT_DELAY_MS);
    esp_task_wdt_reset();
  }
  
  state.reconnectAttempts = 0;
  while (!connectMQTT()) {
    state.reconnectAttempts++;
    if (state.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) { delay(10000); ESP.restart(); }
    delay(RECONNECT_DELAY_MS);
    esp_task_wdt_reset();
  }
  
  Serial.println("Status: SENSOR PRONTO (SEGURO)");
}

void loop() {
  esp_task_wdt_reset();
  unsigned long now = millis();
  
  if (WiFi.status() != WL_CONNECTED) {
    if (now - state.lastReconnectAttempt >= RECONNECT_DELAY_MS) {
      state.lastReconnectAttempt = now;
      if (!connectWiFi()) {
        state.reconnectAttempts++;
        if (state.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) { ESP.restart(); }
      }
    }
    return;
  }
  
  if (!mqttClient.connected()) {
    if (now - state.lastReconnectAttempt >= RECONNECT_DELAY_MS) {
      state.lastReconnectAttempt = now;
      if (!connectMQTT()) {
        state.reconnectAttempts++;
        if (state.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) { ESP.restart(); }
      }
    }
    return;
  }
  
  mqttClient.loop();
  
  if (now - state.lastRead >= (unsigned long)state.readingIntervalSec * 1000) {
    sensors.requestTemperatures();
    state.lastRead = now;
  }
  
  if (now - state.lastPublish >= (unsigned long)state.sendingIntervalSec * 1000) {
    float t = sensors.getTempCByIndex(0);
    if (t != DEVICE_DISCONNECTED_C && t > TEMP_ERROR_VALUE && t >= TEMP_MIN_VALID && t <= TEMP_MAX_VALID) {
      publishReading(t);
    }
    state.lastPublish = now;
  }
}
