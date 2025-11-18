#include <WiFi.h>
#include <PubSubClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ArduinoJson.h>

const char* WIFI_SSID = "Inteli.Iot";
const char* WIFI_PASSWORD = "%(Yk(sxGMtvFEs.3";
const char* MQTT_BROKER = "10.128.0.144";
const int MQTT_PORT = 1883;
const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000-sensorTempVolta";
const char* BASE_UUID = "550e8400-e29b-41d4-a716-446655440000";

WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

const int ONE_WIRE_PIN = 18;
OneWire oneWire(ONE_WIRE_PIN);
DallasTemperature sensors(&oneWire);

unsigned long lastPublish = 0;
unsigned long lastRead = 0;
int reading_interval_sec = 2;
int sending_interval_sec = 2;
char TOPIC_TELEMETRY[128];
char TOPIC_CONFIG[128];
char TOPIC_OTA[128];

void handleMessage(char* topic, byte* payload, unsigned int length) {
  if (strcmp(topic, TOPIC_CONFIG) != 0) return;
  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) { Serial.print("Erro parse JSON em "); Serial.println(topic); return; }
  int r = doc["reading_interval_sec"] | reading_interval_sec;
  int s = doc["sending_interval_sec"] | sending_interval_sec;
  reading_interval_sec = r;
  sending_interval_sec = s;
  Serial.print("Config recebida | leitura:"); Serial.print(reading_interval_sec); Serial.print("s envio:"); Serial.println(sending_interval_sec);
}

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.println("Conectando WiFi...");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("WiFi conectado, IP: "); Serial.println(WiFi.localIP());
}

void connectMQTT() {
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(handleMessage);
  while (!mqttClient.connected()) {
    String cid = String(DEVICE_UUID) + String("_") + String(millis());
    Serial.print("Conectando MQTT...");
    if (mqttClient.connect(cid.c_str())) {
      snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
      snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", BASE_UUID);
      snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", BASE_UUID);
      if (!mqttClient.subscribe(TOPIC_CONFIG)) Serial.println("Falha subscribe config");
      if (!mqttClient.subscribe(TOPIC_OTA)) Serial.println("Falha subscribe ota");
      Serial.println("MQTT conectado");
      Serial.print("Topico telemetry: "); Serial.println(TOPIC_TELEMETRY);
      Serial.print("Topico config: "); Serial.println(TOPIC_CONFIG);
      Serial.print("Topico ota: "); Serial.println(TOPIC_OTA);
      break;
    }
    else { Serial.print(" falhou, estado="); Serial.println(mqttClient.state()); }
    delay(1000);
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
  
  // ====== EXIBIR TODAS AS INFORMAÇÕES NO SERIAL ======
  Serial.println("\n========================================");
  Serial.println("🌡️  DADOS DE TEMPERATURA VOLTA ENVIADOS");
  Serial.println("========================================");
  Serial.print("⏰ Timestamp: "); Serial.println(timestamp);
  Serial.print("🆔 Device UUID: "); Serial.println(DEVICE_UUID);
  Serial.print("🌡️  Temperatura Volta (°C): "); Serial.println(value, 2);
  Serial.print("📍 Tópico MQTT: "); Serial.println(TOPIC_TELEMETRY);
  Serial.println("----------------------------------------");
  Serial.println("📤 Payload JSON enviado:");
  Serial.println(tbuf);
  Serial.println("----------------------------------------");
  Serial.print("📦 Tamanho do payload: "); Serial.print(tn); Serial.println(" bytes");
  
  // Publicar no MQTT
  bool success = mqttClient.publish(TOPIC_TELEMETRY, tbuf, tn);
  
  if (success) {
    Serial.println("✅ Publicação MQTT: SUCESSO");
  } else {
    Serial.println("❌ Publicação MQTT: FALHOU");
  }
  Serial.println("========================================\n");
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  Serial.println("\n\n");
  Serial.println("╔════════════════════════════════════╗");
  Serial.println("║  SENSOR TEMPERATURA VOLTA DEBUG    ║");
  Serial.println("╚════════════════════════════════════╝");
  
  connectWiFi();
  connectMQTT();
  sensors.begin();
  
  // Verificar quantidade de sensores detectados
  int deviceCount = sensors.getDeviceCount();
  Serial.print("\n🔍 Sensores DS18B20 detectados: "); Serial.println(deviceCount);
  
  Serial.println("\n✅ Sensor de Temperatura Volta pronto");
  Serial.println("🔍 Aguardando leituras...\n");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("⚠️  WiFi desconectado, reconectando...");
    connectWiFi();
  }
  if (!mqttClient.connected()) {
    Serial.println("⚠️  MQTT desconectado, reconectando...");
    connectMQTT();
  }
  mqttClient.loop();
  
  unsigned long now = millis();
  
  // Realizar leitura do sensor
  if (now - lastRead >= (unsigned long)reading_interval_sec * 1000) {
    Serial.println("\n🔄 Solicitando nova leitura de temperatura...");
    sensors.requestTemperatures();
    lastRead = now;
    Serial.println("   ✓ Requisição enviada ao sensor DS18B20");
  }
  
  // Publicar leitura
  if (now - lastPublish >= (unsigned long)sending_interval_sec * 1000) {
    float t = sensors.getTempCByIndex(0);
    
    Serial.println("\n📊 Processando leitura:");
    Serial.print("   Temperatura lida: "); Serial.print(t, 2); Serial.println(" °C");
    
    // Verificar se a leitura é válida
    if (t == DEVICE_DISCONNECTED_C) {
      Serial.println("   ⚠️  ERRO: Sensor desconectado ou falha na leitura!");
    } else if (t < -55.0 || t > 125.0) {
      Serial.println("   ⚠️  AVISO: Temperatura fora da faixa esperada!");
    } else {
      Serial.println("   ✓ Leitura válida");
    }
    
    publishReading(t);
    lastPublish = now;
  }
}