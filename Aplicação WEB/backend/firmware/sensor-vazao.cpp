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
float calibrationFactor = 7.5;

int reading_interval_sec = 1;
int sending_interval_sec = 1;

void IRAM_ATTR pulseISR() { pulseCount++; }

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) { delay(500); }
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
    if (err) {
      return;
    }
    int r = doc["reading_interval_sec"] | reading_interval_sec;
    int s = doc["sending_interval_sec"] | sending_interval_sec;
    reading_interval_sec = r;
    sending_interval_sec = s;
  });
  while (!mqttClient.connected()) {
    String cid = String(DEVICE_UUID) + String("_") + String(millis());
    if (mqttClient.connect(cid.c_str())) { break; }
    delay(1000);
  }
  snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
  snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", BASE_UUID);
  snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", BASE_UUID);
  mqttClient.subscribe(TOPIC_CONFIG);
  mqttClient.subscribe(TOPIC_OTA);
}

void publishFlow(float lpm) {
  StaticJsonDocument<256> doc;
  doc["device_uuid"] = DEVICE_UUID;
  doc["timestamp"] = millis();
  doc["value"] = lpm;
  doc["heartbeat"] = false;
  char buf[256];
  size_t n = serializeJson(doc, buf);
  // telemetria padronizada
  StaticJsonDocument<256> tel;
  tel["device_uuid"] = DEVICE_UUID;
  tel["timestamp"] = millis();
  tel["flow_rate_lpm"] = lpm;
  tel["vazao_lpm"] = lpm;
  char tbuf[256];
  size_t tn = serializeJson(tel, tbuf);
  mqttClient.publish(TOPIC_TELEMETRY, tbuf, tn);
}


void setup() {
  Serial.begin(115200);
  pinMode(FLOW_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW_PIN), pulseISR, FALLING);
  connectWiFi();
  connectMQTT();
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
    if (now % ((unsigned long)sending_interval_sec * 1000) < 50) publishFlow(lpm);
    lastCalc = now;
  }
  // Sensor não publica status; centraliza detecção no espCentral
}
