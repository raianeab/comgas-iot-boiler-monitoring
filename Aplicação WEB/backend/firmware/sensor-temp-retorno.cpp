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
  if (err) {
    return;
  }
  int r = doc["reading_interval_sec"] | reading_interval_sec;
  int s = doc["sending_interval_sec"] | sending_interval_sec;
  reading_interval_sec = r;
  sending_interval_sec = s;
}

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
  }
}

void connectMQTT() {
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(handleMessage);
  while (!mqttClient.connected()) {
    String cid = String(DEVICE_UUID) + String("_") + String(millis());
    if (mqttClient.connect(cid.c_str())) {
      snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
      snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", BASE_UUID);
      snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", BASE_UUID);
      mqttClient.subscribe(TOPIC_CONFIG);
      mqttClient.subscribe(TOPIC_OTA);
      break;
    }
    delay(1000);
  }
}

void publishReading(float value) {
  StaticJsonDocument<256> doc;
  doc["device_uuid"] = DEVICE_UUID;
  doc["timestamp"] = millis();
  doc["value"] = value;
  doc["heartbeat"] = false;
  char buf[256];
  size_t n = serializeJson(doc, buf);
  // Telemetria padronizada
  StaticJsonDocument<256> tel;
  tel["device_uuid"] = DEVICE_UUID;
  tel["timestamp"] = millis();
  tel["temperature_volta"] = value;
  char tbuf[256];
  size_t tn = serializeJson(tel, tbuf);
  mqttClient.publish(TOPIC_TELEMETRY, tbuf, tn);
}


void setup() {
  Serial.begin(115200);
  connectWiFi();
  connectMQTT();
  sensors.begin();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }
  if (!mqttClient.connected()) {
    connectMQTT();
  }
  mqttClient.loop();
  unsigned long now = millis();
  if (now - lastRead >= (unsigned long)reading_interval_sec * 1000) {
    sensors.requestTemperatures();
    lastRead = now;
  }
  if (now - lastPublish >= (unsigned long)sending_interval_sec * 1000) {
    float t = sensors.getTempCByIndex(0);
    publishReading(t);
    lastPublish = now;
  }
  // Sensor não publica status; centraliza detecção no espCentral
}
