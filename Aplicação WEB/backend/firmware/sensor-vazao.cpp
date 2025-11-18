#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

const char* WIFI_SSID = "Inteli.Iot";
const char* WIFI_PASSWORD = "%(Yk(sxGMtvFEs.3";
const char* MQTT_BROKER = "10.128.0.144";
const int MQTT_PORT = 1883;
const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000-sensorVazao";
const char* BASE_UUID = "550e8400-e29b-41d4-a716-446655440000";

WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

const int FLOW_PIN = 19;
volatile unsigned long pulseCount = 0;
unsigned long lastCalc = 0;
unsigned long lastSend = 0;
float calibrationFactor = 7.5;

int reading_interval_sec = 1;
int sending_interval_sec = 1;

void IRAM_ATTR pulseISR() { pulseCount++; }

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.println("Conectando WiFi...");
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println();
  Serial.print("WiFi conectado, IP: "); Serial.println(WiFi.localIP());
}

char TOPIC_TELEMETRY[128];
char TOPIC_CONFIG[128];
char TOPIC_OTA[128];

void connectMQTT() {
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback([](char* topic, byte* payload, unsigned int length) {
    if (strcmp(topic, TOPIC_CONFIG) != 0) return;
    StaticJsonDocument<256> doc;
    DeserializationError err = deserializeJson(doc, payload, length);
    if (err) { Serial.print("Erro parse JSON em "); Serial.println(topic); return; }
    int r = doc["reading_interval_sec"] | reading_interval_sec;
    int s = doc["sending_interval_sec"] | sending_interval_sec;
    reading_interval_sec = r;
    sending_interval_sec = s;
  });
  while (!mqttClient.connected()) {
    String cid = String(DEVICE_UUID) + String("_") + String(millis());
    Serial.print("Conectando MQTT...");
    if (mqttClient.connect(cid.c_str())) { break; }
    else { Serial.print(" falhou, estado="); Serial.println(mqttClient.state()); }
    delay(1000);
  }
  snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
  snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", BASE_UUID);
  snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", BASE_UUID);
  if (!mqttClient.subscribe(TOPIC_CONFIG)) Serial.println("Falha subscribe config");
  if (!mqttClient.subscribe(TOPIC_OTA)) Serial.println("Falha subscribe ota");
  Serial.println("MQTT conectado");
  Serial.println("========================================");
  Serial.println("📡 DESTINO DE ENVIO (MQTT)");
  Serial.print("🔌 Broker: mqtt://"); Serial.print(MQTT_BROKER); Serial.print(":"); Serial.println(MQTT_PORT);
  Serial.print("📍 Telemetry: "); Serial.println(TOPIC_TELEMETRY);
  Serial.print("⚙️  Config:    "); Serial.println(TOPIC_CONFIG);
  Serial.print("⬆️  OTA:       "); Serial.println(TOPIC_OTA);
  Serial.println("========================================");
}

void publishFlow(float lpm) {
  unsigned long timestamp = millis();
  
  // Criar JSON de telemetria
  StaticJsonDocument<256> tel;
  tel["device_uuid"] = DEVICE_UUID;
  tel["timestamp"] = timestamp;
  tel["flow_rate_lpm"] = lpm;
  tel["vazao_lpm"] = lpm;
  
  char tbuf[256];
  size_t tn = serializeJson(tel, tbuf);
  
  // ====== EXIBIR TODAS AS INFORMAÇÕES NO SERIAL ======
  Serial.println("\n========================================");
  Serial.println("📊 DADOS DE VAZÃO ENVIADOS");
  Serial.println("========================================");
  Serial.print("⏰ Timestamp: "); Serial.println(timestamp);
  Serial.print("🆔 Device UUID: "); Serial.println(DEVICE_UUID);
  Serial.print("💧 Vazão (L/min): "); Serial.println(lpm, 2);
  Serial.print("📍 Destino: mqtt://"); Serial.print(MQTT_BROKER); Serial.print(":"); Serial.print(MQTT_PORT); Serial.print("/"); Serial.println(TOPIC_TELEMETRY);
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
  Serial.println("║   SENSOR DE VAZÃO COM DEBUG        ║");
  Serial.println("╚════════════════════════════════════╝");
  
  pinMode(FLOW_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW_PIN), pulseISR, FALLING);
  
  connectWiFi();
  connectMQTT();
  
  Serial.println("\n✅ Sensor de Vazão pronto");
  Serial.println("🔍 Aguardando leituras...\n");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWiFi();
  if (!mqttClient.connected()) connectMQTT();
  mqttClient.loop();
  
  unsigned long now = millis();
  if (now - lastCalc >= (unsigned long)reading_interval_sec * 1000) {
    noInterrupts();
    unsigned long pulses = pulseCount;
    pulseCount = 0;
    interrupts();
    float lpm = (pulses / calibrationFactor);

    // Exibir informações de leitura
    Serial.println("\n🔄 Nova leitura realizada:");
    Serial.print("   Pulsos contados: "); Serial.println(pulses);
    Serial.print("   Fator calibração: "); Serial.println(calibrationFactor);
    Serial.print("   Vazão calculada: "); Serial.print(lpm, 2); Serial.println(" L/min");
    
    if (now - lastSend >= (unsigned long)sending_interval_sec * 1000) { publishFlow(lpm); lastSend = now; } else { Serial.println("   ⏭️  Aguardando intervalo de envio..."); }
    
    lastCalc = now;
  }
}