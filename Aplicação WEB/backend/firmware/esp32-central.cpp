#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

const char* WIFI_SSID = "Inteli.Iot";
const char* WIFI_PASSWORD = "%(Yk(sxGMtvFEs.3";
const char* MQTT_BROKER = "10.128.0.144";
const int MQTT_PORT = 1883;
const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000";

WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

float tempIda = NAN;
float tempVolta = NAN;
float vazao = NAN;
unsigned long lastTempIdaTs = 0;
unsigned long lastTempVoltaTs = 0;
unsigned long lastVazaoTs = 0;

unsigned long lastPublish = 0;
unsigned long lastHeartbeat = 0;
int sending_interval_sec = 5;
char TOPIC_TELEMETRY[128];
char TOPIC_CONFIG[128];
char TOPIC_STATUS[128];
char TOPIC_OTA[128];

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) { delay(500); }
}

void handleMessage(char* topic, byte* payload, unsigned int length) {
  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) return;
  const char* dev = doc["device_uuid"];
  unsigned long ts = doc["timestamp"] | millis();
  bool hb = doc["heartbeat"] | false;
  // Telemetria recebida de qualquer dispositivo no padrão comgas/prototype/<uuid>/telemetry
  size_t len = strlen(topic);
  if (len >= 10 && strstr(topic, "/telemetry")) {
    if (doc.containsKey("temperature_ida")) { tempIda = doc["temperature_ida"]; lastTempIdaTs = ts; }
    if (doc.containsKey("temperature_volta")) { tempVolta = doc["temperature_volta"]; lastTempVoltaTs = ts; }
    if (doc.containsKey("flow_rate_lpm")) { vazao = doc["flow_rate_lpm"]; lastVazaoTs = ts; }
    return;
  }
  // Config para este dispositivo
  if (strcmp(topic, TOPIC_CONFIG) == 0) {
    StaticJsonDocument<256> ack;
    ack["device_uuid"] = DEVICE_UUID;
    ack["timestamp"] = millis();
    if (err) {
      ack["ok"] = false;
      ack["error"] = "parse_error";
    } else {
      int s = doc["sending_interval_sec"] | sending_interval_sec;
      sending_interval_sec = s;
      ack["ok"] = true;
      ack["sending_interval_sec"] = sending_interval_sec;
    }
    char out[256];
    size_t n = serializeJson(ack, out);
    mqttClient.publish(TOPIC_STATUS, out, n);
  }
}

void connectMQTT() {
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(handleMessage);
  while (!mqttClient.connected()) {
    String cid = String(DEVICE_UUID) + String("_") + String(millis());
    if (mqttClient.connect(cid.c_str())) {
      snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
      snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", DEVICE_UUID);
      snprintf(TOPIC_STATUS, sizeof(TOPIC_STATUS), "comgas/prototype/%s/status", DEVICE_UUID);
      snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", DEVICE_UUID);
  mqttClient.subscribe("comgas/prototype/550e8400-e29b-41d4-a716-446655440000-sensorTempIda/telemetry");
  mqttClient.subscribe("comgas/prototype/550e8400-e29b-41d4-a716-446655440000-sensorTempVolta/telemetry");
  mqttClient.subscribe("comgas/prototype/550e8400-e29b-41d4-a716-446655440000-sensorVazao/telemetry");
      mqttClient.subscribe(TOPIC_CONFIG);
      mqttClient.subscribe(TOPIC_OTA);
      break;
    }
    delay(1000);
  }
}

void publishConsolidated() {
  StaticJsonDocument<512> doc;
  doc["device_uuid"] = DEVICE_UUID;
  doc["timestamp"] = millis();
  doc["temperatura_ida"] = tempIda;
  doc["temperatura_volta"] = tempVolta;
  doc["vazao_lpm"] = vazao;
  char buf[512];
  size_t n = serializeJson(doc, buf);
  mqttClient.publish(TOPIC_TELEMETRY, buf, n);
}

void publishHeartbeat() {
  StaticJsonDocument<128> doc;
  doc["device_uuid"] = DEVICE_UUID;
  doc["timestamp"] = millis();
  doc["heartbeat"] = true;
  char buf[128];
  size_t n = serializeJson(doc, buf);
  mqttClient.publish(TOPIC_STATUS, buf, n);
}

void setup() {
  Serial.begin(115200);
  connectWiFi();
  connectMQTT();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) { offlineFlag = true; }
  if (!mqttClient.connected()) { offlineFlag = true; connectMQTT(); return; }
  offlineFlag = false;
  mqttClient.loop();
  unsigned long now = millis();
  if (now - lastPublish >= (unsigned long)sending_interval_sec * 1000) {
    bool timeout = (now - lastTempIdaTs > TIMEOUT_MS) || (now - lastTempVoltaTs > TIMEOUT_MS) || (now - lastVazaoTs > TIMEOUT_MS);
    bool inconsistency = (!isnan(tempIda) && !isnan(tempVolta) && tempVolta > tempIda);
    if (timeout) {
      StaticJsonDocument<256> st; st["device_uuid"] = DEVICE_UUID; st["timestamp"] = millis(); st["status"] = "error"; st["error"] = "timeout_sensor"; char b[256]; size_t m = serializeJson(st, b); mqttClient.publish(TOPIC_STATUS, b, m);
    } else if (inconsistency) {
      StaticJsonDocument<256> st; st["device_uuid"] = DEVICE_UUID; st["timestamp"] = millis(); st["status"] = "error"; st["error"] = "temp_return_gt_supply"; char b[256]; size_t m = serializeJson(st, b); mqttClient.publish(TOPIC_STATUS, b, m);
    } else {
      publishConsolidated();
      StaticJsonDocument<256> st; st["device_uuid"] = DEVICE_UUID; st["timestamp"] = millis(); st["status"] = "ok"; char b[256]; size_t m = serializeJson(st, b); mqttClient.publish(TOPIC_STATUS, b, m);
    }
    lastPublish = now;
  }
  if (now - lastHeartbeat >= 30000) { publishHeartbeat(); lastHeartbeat = now; }
}

void handleConfig(char* topic, byte* payload, unsigned int length) {
  if (strcmp(topic, "config") != 0) return;
  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  StaticJsonDocument<256> ack;
  ack["device_uuid"] = DEVICE_UUID;
  ack["timestamp"] = millis();
  if (err) {
    ack["ok"] = false;
    ack["error"] = "parse_error";
    char out[256];
    size_t n = serializeJson(ack, out);
    mqttClient.publish("config/ack", out, n);
    return;
  }
  int s = doc["sending_interval_sec"] | sending_interval_sec;
  sending_interval_sec = s;
  ack["ok"] = true;
  ack["sending_interval_sec"] = sending_interval_sec;
  char out[256];
  size_t n = serializeJson(ack, out);
  mqttClient.publish("config/ack", out, n);
}
