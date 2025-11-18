#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <LiquidCrystal_I2C.h>


const char* WIFI_SSID = "Inteli.Iot";
const char* WIFI_PASSWORD = "%(Yk(sxGMtvFEs.3";
const char* MQTT_BROKER = "10.128.0.144";
const int MQTT_PORT = 1883;
const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000";

WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

// LCD I2C (ajuste o endereço se necessário: 0x27 ou 0x3F)
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Pinos de sinalização (LEDs discretos)
const int LED_RED = 26;
const int LED_GREEN = 27;
const int LED_YELLOW = 14;
const int BUZZER_PIN = 25;

// Canal LEDC para buzzer
const int BUZZER_CHANNEL = 1;

// Timeout de sensores e flag offline
const unsigned long TIMEOUT_MS = 10000;
bool offlineFlag = false;
const int BTN_LCD = 32;
const int BTN_MUTE = 33;
int lcdView = 0;
bool muteBuzzer = false;
int lastBtnLCD = HIGH;
int lastBtnMute = HIGH;
unsigned long lastDebounceLCD = 0;
unsigned long lastDebounceMute = 0;
const unsigned long debounceMs = 50;
unsigned long beepUntil = 0;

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
  Serial.println("Conectando WiFi...");
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println();
  Serial.print("WiFi conectado, IP: ");
  Serial.println(WiFi.localIP());
}

void handleMessage(char* topic, byte* payload, unsigned int length) {
  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) { Serial.print("Erro parse JSON em "); Serial.println(topic); return; }
  const char* dev = doc["device_uuid"];
  unsigned long ts = doc["timestamp"] | millis();
  bool hb = doc["heartbeat"] | false;
  // Telemetria recebida de qualquer dispositivo no padrão comgas/prototype/<uuid>/telemetry
  size_t len = strlen(topic);
  if (len >= 10 && strstr(topic, "/telemetry")) {
    if (doc.containsKey("temperature_ida")) { tempIda = doc["temperature_ida"].as<float>(); lastTempIdaTs = ts; }
    if (doc.containsKey("temperature_volta")) { tempVolta = doc["temperature_volta"].as<float>(); lastTempVoltaTs = ts; }
    if (doc.containsKey("flow_rate_lpm")) { vazao = doc["flow_rate_lpm"].as<float>(); lastVazaoTs = ts; }
    else if (doc.containsKey("vazao_lpm")) { vazao = doc["vazao_lpm"].as<float>(); lastVazaoTs = ts; }

    Serial.println("Telemetria recebida de:");
    Serial.println(topic);
    Serial.print("T_ida:"); if (!isnan(tempIda)) Serial.print(tempIda); else Serial.print("--");
    Serial.print(" T_volta:"); if (!isnan(tempVolta)) Serial.print(tempVolta); else Serial.print("--");
    Serial.print(" Vazao:"); if (!isnan(vazao)) Serial.println(vazao); else Serial.println("--");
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
    if (!mqttClient.publish(TOPIC_STATUS, out, n)) { Serial.println("Falha ao publicar ACK de config"); }
    Serial.print("Config recebida, sending_interval_sec="); Serial.println(sending_interval_sec);
  }
  else { Serial.print("Mensagem ignorada de "); Serial.println(topic); }
}

enum DeviceStatus { STATUS_OK, STATUS_TIMEOUT, STATUS_INCONSISTENCY, STATUS_OFFLINE };
DeviceStatus currentStatus = STATUS_OFFLINE;
DeviceStatus lastStatus = STATUS_OFFLINE;

// Protótipos para evitar erros de ordem de definição
void updateIndicators(DeviceStatus st);
void lcdRefresh(DeviceStatus st);

void setLEDs(bool red, bool yellow, bool green) {
  digitalWrite(LED_RED, red ? HIGH : LOW);
  digitalWrite(LED_YELLOW, yellow ? HIGH : LOW);
  digitalWrite(LED_GREEN, green ? HIGH : LOW);
}

void beepStart(unsigned int freq = 2000, unsigned int ms = 150) {
  if (muteBuzzer) return;
  tone(BUZZER_PIN, freq, ms);
  beepUntil = millis() + ms;
}

void updateIndicators(DeviceStatus st) {
  switch (st) {
    case STATUS_OK:
      setLEDs(false, false, true);
      break;
    case STATUS_TIMEOUT:
      setLEDs(true, false, false);
      if (lastStatus != STATUS_TIMEOUT) beepStart(1800, 200);
      break;
    case STATUS_INCONSISTENCY:
      setLEDs(false, true, false);
      if (lastStatus != STATUS_INCONSISTENCY) beepStart(2200, 200);
      break;
    case STATUS_OFFLINE:
      setLEDs(false, true, false);
      if (lastStatus != STATUS_OFFLINE) beepStart(1200, 250);
      break;
  }
}

void lcdRefresh(DeviceStatus st) {
  lcd.clear();
  if (lcdView == 0) {
    lcd.setCursor(0, 0);
    lcd.print("Id:");
    if (!isnan(tempIda)) lcd.print(String(tempIda, 1)); else lcd.print("--");
    lcd.print(" V:");
    if (!isnan(tempVolta)) lcd.print(String(tempVolta, 1)); else lcd.print("--");
    lcd.setCursor(0, 1);
    lcd.print("Vz:");
    if (!isnan(vazao)) lcd.print(String(vazao, 1)); else lcd.print("--");
    lcd.print(" ");
    switch (st) {
      case STATUS_OK: lcd.print("OK   "); break;
      case STATUS_TIMEOUT: lcd.print("TIME "); break;
      case STATUS_INCONSISTENCY: lcd.print("INC  "); break;
      case STATUS_OFFLINE: lcd.print("OFF  "); break;
    }
  } else if (lcdView == 1) {
    lcd.setCursor(0, 0);
    lcd.print("Int:");
    lcd.print(String(sending_interval_sec));
    lcd.print("s");
    lcd.setCursor(0, 1);
    if (WiFi.status() == WL_CONNECTED) {
      lcd.print(WiFi.localIP());
    } else {
      lcd.print("No WiFi");
    }
  } else {
    lcd.setCursor(0, 0);
    lcd.print("UUID:");
    lcd.setCursor(5, 0);
    lcd.print(String(DEVICE_UUID).substring(0, 11));
    lcd.setCursor(0, 1);
    lcd.print("Mute:");
    lcd.print(muteBuzzer ? "ON " : "OFF");
  }
}

void connectMQTT() {
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(handleMessage);
  while (!mqttClient.connected()) {
    String cid = String(DEVICE_UUID) + String("_") + String(millis());
    Serial.print("Conectando MQTT...");
    if (mqttClient.connect(cid.c_str())) {
      snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
      snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", DEVICE_UUID);
      snprintf(TOPIC_STATUS, sizeof(TOPIC_STATUS), "comgas/prototype/%s/status", DEVICE_UUID);
      snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", DEVICE_UUID);
      if (!mqttClient.subscribe("comgas/prototype/+/telemetry")) Serial.println("Falha subscribe wildcard telemetry");
      if (!mqttClient.subscribe(TOPIC_CONFIG)) Serial.println("Falha subscribe config");
      if (!mqttClient.subscribe(TOPIC_OTA)) Serial.println("Falha subscribe ota");
      Serial.println("MQTT conectado");
      Serial.print("Topico telemetry: "); Serial.println(TOPIC_TELEMETRY);
      Serial.print("Topico status: "); Serial.println(TOPIC_STATUS);
      Serial.print("Topico config: "); Serial.println(TOPIC_CONFIG);
      Serial.print("Topico ota: "); Serial.println(TOPIC_OTA);
      break;
    }
    else { Serial.print(" falhou, estado="); Serial.println(mqttClient.state()); }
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
  if (!mqttClient.publish(TOPIC_TELEMETRY, buf, n)) { Serial.println("Falha ao publicar telemetria consolidada"); }
  Serial.print("Telemetria consolidada enviada | T_ida:"); Serial.print(tempIda); Serial.print(" T_volta:"); Serial.print(tempVolta); Serial.print(" Vazao:"); Serial.println(vazao);
}

void publishHeartbeat() {
  StaticJsonDocument<128> doc;
  doc["device_uuid"] = DEVICE_UUID;
  doc["timestamp"] = millis();
  doc["heartbeat"] = true;
  char buf[128];
  size_t n = serializeJson(doc, buf);
  if (!mqttClient.publish(TOPIC_STATUS, buf, n)) { Serial.println("Falha ao publicar heartbeat"); }
  Serial.println("Heartbeat enviado");
}

void setup() {
  Serial.begin(115200);
  // Inicialização de LCD e IOs
  lcd.init();
  lcd.backlight();
  lcd.clear();
  lcd.setCursor(0, 0); lcd.print("ThermoFlow");
  lcd.setCursor(0, 1); lcd.print("Inicializando...");

  pinMode(LED_RED, OUTPUT);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_YELLOW, OUTPUT);
  setLEDs(false, false, false);

  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  pinMode(BTN_LCD, INPUT_PULLUP);
  pinMode(BTN_MUTE, INPUT_PULLUP);

  connectWiFi();
  connectMQTT();
  Serial.println("Central pronta");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) { offlineFlag = true; }
  if (!mqttClient.connected()) { offlineFlag = true; connectMQTT(); return; }
  offlineFlag = false;
  mqttClient.loop();
  unsigned long now = millis();
  if (now - lastPublish >= (unsigned long)sending_interval_sec * 1000) {
    bool timeoutTempIda = lastTempIdaTs > 0 && (now - lastTempIdaTs > TIMEOUT_MS);
    bool timeoutTempVolta = lastTempVoltaTs > 0 && (now - lastTempVoltaTs > TIMEOUT_MS);
    bool timeoutVazao = lastVazaoTs > 0 && (now - lastVazaoTs > TIMEOUT_MS);
    bool timeout = timeoutTempIda || timeoutTempVolta || timeoutVazao;
    bool inconsistency = (!isnan(tempIda) && !isnan(tempVolta) && tempVolta > tempIda);
    if (timeout) {
      currentStatus = STATUS_TIMEOUT;
      StaticJsonDocument<256> st; st["device_uuid"] = DEVICE_UUID; st["timestamp"] = millis(); st["status"] = "error"; st["error"] = "timeout_sensor"; char b[256]; size_t m = serializeJson(st, b); mqttClient.publish(TOPIC_STATUS, b, m);
      Serial.println("Status ERROR: timeout de sensores");
    } else if (inconsistency) {
      currentStatus = STATUS_INCONSISTENCY;
      StaticJsonDocument<256> st; st["device_uuid"] = DEVICE_UUID; st["timestamp"] = millis(); st["status"] = "error"; st["error"] = "temp_return_gt_supply"; char b[256]; size_t m = serializeJson(st, b); mqttClient.publish(TOPIC_STATUS, b, m);
      Serial.println("Status ERROR: retorno > ida");
    } else {
      currentStatus = STATUS_OK;
      publishConsolidated();
      StaticJsonDocument<256> st; st["device_uuid"] = DEVICE_UUID; st["timestamp"] = millis(); st["status"] = "ok"; char b[256]; size_t m = serializeJson(st, b); mqttClient.publish(TOPIC_STATUS, b, m);
      Serial.println("Status OK");
    }
    lastPublish = now;
  }
  if (now - lastHeartbeat >= 30000) { publishHeartbeat(); lastHeartbeat = now; }

  if (offlineFlag) currentStatus = STATUS_OFFLINE;
  updateIndicators(currentStatus);
  if (millis() >= beepUntil && beepUntil != 0) {
    noTone(BUZZER_PIN);
    digitalWrite(BUZZER_PIN, LOW);
    beepUntil = 0;
  }
  if (currentStatus != lastStatus) { lcdRefresh(currentStatus); lastStatus = currentStatus; }
  int curLCD = digitalRead(BTN_LCD);
  int curMute = digitalRead(BTN_MUTE);
  if (lastBtnLCD == HIGH && curLCD == LOW && (now - lastDebounceLCD) > debounceMs) { lcdView = (lcdView + 1) % 3; lcdRefresh(currentStatus); lastDebounceLCD = now; }
  if (lastBtnMute == HIGH && curMute == LOW && (now - lastDebounceMute) > debounceMs) { 
    muteBuzzer = !muteBuzzer; 
    if (muteBuzzer) { 
      noTone(BUZZER_PIN);
      digitalWrite(BUZZER_PIN, LOW);
      beepUntil = 0; 
    } 
    lcdRefresh(currentStatus); 
    lastDebounceMute = now; 
  }
  lastBtnLCD = curLCD;
  lastBtnMute = curMute;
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
