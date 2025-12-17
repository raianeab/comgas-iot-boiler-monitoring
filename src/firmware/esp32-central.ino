#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <LiquidCrystal_I2C.h>

// Configuracoes de rede
const char* WIFI_SSID = "Inteli.Iot";
const char* WIFI_PASSWORD = "%(Yk(sxGMtvFEs.3";
const char* MQTT_BROKER = "10.128.0.144";
const int MQTT_PORT = 8883;  // Porta TLS do Mosquitto

// Credenciais MQTT (autenticacao)
const char* MQTT_USER = "thermoflow";
const char* MQTT_PASS = "ThermoFlow@2024!";

const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000";

// Certificado CA do Mosquitto (substitua pelo seu certificado)
const char* CA_CERT = R"EOF(
-----BEGIN CERTIFICATE-----
MIIDkzCCAnugAwIBAgIUXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX=
-----END CERTIFICATE-----
)EOF";

WiFiClientSecure wifiClientSecure;
PubSubClient mqttClient(wifiClientSecure);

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
const int BTN_MUTE = 33;
int lcdView = 0;
bool muteBuzzer = false;
unsigned long muteBuzzerTimestamp = 0;
const unsigned long MUTE_DURATION_MS = 300000;
int lastBtnMute = HIGH;
unsigned long lastDebounceMute = 0;
const unsigned long debounceMs = 50;
unsigned long beepUntil = 0;
unsigned long lastLcdChange = 0;
const unsigned long LCD_ROTATION_MS = 10000;
unsigned long errorStartTime = 0;

enum DeviceStatus { STATUS_OK, STATUS_TIMEOUT, STATUS_INCONSISTENCY, STATUS_OFFLINE };
DeviceStatus currentStatus = STATUS_OFFLINE;
DeviceStatus lastStatus = STATUS_OFFLINE;
DeviceStatus lastErrorStatus = STATUS_OK;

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
char SENSOR_IDA[128];
char SENSOR_VOLTA[128];
char SENSOR_VAZAO[128];

// Protótipos
void updateIndicators(DeviceStatus st);
void lcdRefresh(DeviceStatus st);

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Conectando WiFi");
  lcd.setCursor(0, 1);
  lcd.print("Aguarde...");
  
  Serial.println("Conectando WiFi...");
  while (WiFi.status() != WL_CONNECTED) { 
    delay(500); 
    Serial.print("."); 
  }
  
  Serial.println();
  Serial.print("WiFi conectado, IP: ");
  Serial.println(WiFi.localIP());
  
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("WiFi Conectado");
  lcd.setCursor(0, 1);
  lcd.print(WiFi.localIP());
  delay(2000);
}

void handleMessage(char* topic, byte* payload, unsigned int length) {
  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) { Serial.print("Erro parse JSON em "); Serial.println(topic); return; }
  
  const char* dev = doc["device_uuid"];
  unsigned long ts = doc["timestamp"] | millis();
  bool hb = doc["heartbeat"] | false;
  
  size_t len = strlen(topic);
  if (len >= 10 && strstr(topic, "/telemetry")) {
    if (doc.containsKey("temperature_ida")) { tempIda = doc["temperature_ida"].as<float>(); lastTempIdaTs = ts; }
    if (doc.containsKey("temperature_volta")) { tempVolta = doc["temperature_volta"].as<float>(); lastTempVoltaTs = ts; }
    if (doc.containsKey("flow_rate_lpm")) { vazao = doc["flow_rate_lpm"].as<float>(); lastVazaoTs = ts; }
    else if (doc.containsKey("vazao_lpm")) { vazao = doc["vazao_lpm"].as<float>(); lastVazaoTs = ts; }

    Serial.println("Telemetria recebida:");
    Serial.println(topic);
    Serial.print("Temp Ida: "); if (!isnan(tempIda)) { Serial.print(tempIda); Serial.print(" C"); } else Serial.print("N/A");
    Serial.print(" | Temp Retorno: "); if (!isnan(tempVolta)) { Serial.print(tempVolta); Serial.print(" C"); } else Serial.print("N/A");
    Serial.print(" | Vazao: "); if (!isnan(vazao)) { Serial.print(vazao); Serial.println(" L/min"); } else Serial.println("N/A");
    return;
  }
  
  if (strcmp(topic, TOPIC_CONFIG) == 0) {
    Serial.println("Mensagem de configuracao recebida");
    
    StaticJsonDocument<256> ack;
    ack["device_uuid"] = DEVICE_UUID;
    ack["timestamp"] = millis();
    
    if (err) {
      ack["ok"] = false;
      ack["error"] = "parse_error";
    } else {
      if (doc.containsKey("sending_interval_sec")) {
        int s = doc["sending_interval_sec"];
        if (s >= 1 && s <= 3600) {
          sending_interval_sec = s;
          ack["sending_interval_sec"] = sending_interval_sec;
        }
      }
      ack["ok"] = true;
    }
    
    char out[256];
    size_t n = serializeJson(ack, out);
    mqttClient.publish(TOPIC_STATUS, out, n);
  }
}

void setLEDs(bool red, bool yellow, bool green) {
  digitalWrite(LED_RED, red ? HIGH : LOW);
  digitalWrite(LED_YELLOW, yellow ? HIGH : LOW);
  digitalWrite(LED_GREEN, green ? HIGH : LOW);
}

void beepStart(unsigned int freq = 2000, unsigned int ms = 150) {
  unsigned long now = millis();
  
  if (muteBuzzer && (now - muteBuzzerTimestamp > MUTE_DURATION_MS)) {
    muteBuzzer = false;
  }
  
  if (muteBuzzer) return;
  
  tone(BUZZER_PIN, freq, ms);
  beepUntil = millis() + ms;
}

void updateIndicators(DeviceStatus st) {
  unsigned long now = millis();
  
  if (st != STATUS_OK && lastStatus == STATUS_OK) {
    errorStartTime = now;
    lastErrorStatus = st;
  }
  
  if (st == STATUS_OK && lastStatus != STATUS_OK) {
    if (muteBuzzer) {
      muteBuzzer = false;
      muteBuzzerTimestamp = 0;
    }
    errorStartTime = 0;
  }
  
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
  
  if (muteBuzzer && st != STATUS_OK) {
    unsigned long now = millis();
    unsigned long timeRemaining = MUTE_DURATION_MS - (now - muteBuzzerTimestamp);
    
    if (timeRemaining < 60000) {
      lcd.setCursor(0, 0);
      lcd.print("MUTE: <1min");
      lcd.setCursor(0, 1);
      lcd.print("Buzzer reativa");
      return;
    }
  }
  
  if (lcdView == 0) {
    lcd.setCursor(0, 0);
    lcd.print("I:");
    if (!isnan(tempIda)) lcd.print(String(tempIda, 1));
    else lcd.print("--");
    lcd.print("C R:");
    if (!isnan(tempVolta)) lcd.print(String(tempVolta, 1));
    else lcd.print("--");
    lcd.print("C");
    
    lcd.setCursor(0, 1);
    lcd.print("Vazao:");
    if (!isnan(vazao)) {
      lcd.print(String(vazao, 1));
      lcd.print("L/min");
    } else lcd.print("--");
    
    if (muteBuzzer && st != STATUS_OK) {
      lcd.setCursor(15, 1);
      lcd.print("M");
    }
  } else {
    float lpm = isnan(vazao) ? 0.0f : vazao;
    float deltaT = (isnan(tempIda) || isnan(tempVolta)) ? 0.0f : max(0.0f, tempIda - tempVolta);
    float pkw = (lpm / 60.0f) * 4.186f * deltaT;
    float ekwh = pkw * ((float)sending_interval_sec / 3600.0f);
    
    lcd.setCursor(0, 0);
    lcd.print("Energia:");
    lcd.setCursor(0, 1);
    lcd.print(String(ekwh, 4));
    lcd.print(" kWh");
    
    if (muteBuzzer && st != STATUS_OK) {
      lcd.setCursor(15, 1);
      lcd.print("M");
    }
  }
}

void connectMQTT() {
  // Configurar TLS
  wifiClientSecure.setCACert(CA_CERT);
  // Para desenvolvimento/teste, pode desabilitar verificacao:
  // wifiClientSecure.setInsecure();
  
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(handleMessage);
  
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Conectando MQTT");
  lcd.setCursor(0, 1);
  lcd.print("TLS + Auth...");
  
  while (!mqttClient.connected()) {
    String cid = String(DEVICE_UUID) + String("_") + String(millis());
    Serial.print("Conectando MQTT com TLS e autenticacao...");
    
    // Conexao com usuario e senha
    if (mqttClient.connect(cid.c_str(), MQTT_USER, MQTT_PASS)) {
      snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
      snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", DEVICE_UUID);
      snprintf(TOPIC_STATUS, sizeof(TOPIC_STATUS), "comgas/prototype/%s/status", DEVICE_UUID);
      snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", DEVICE_UUID);
      snprintf(SENSOR_IDA, sizeof(SENSOR_IDA), "%s-sensorTempIda", DEVICE_UUID);
      snprintf(SENSOR_VOLTA, sizeof(SENSOR_VOLTA), "%s-sensorTempVolta", DEVICE_UUID);
      snprintf(SENSOR_VAZAO, sizeof(SENSOR_VAZAO), "%s-sensorVazao", DEVICE_UUID);
      
      mqttClient.subscribe("comgas/prototype/+/telemetry");
      mqttClient.subscribe(TOPIC_CONFIG);
      mqttClient.subscribe(TOPIC_OTA);
      
      Serial.println("MQTT conectado com TLS!");
      Serial.print("Broker: "); Serial.print(MQTT_BROKER); Serial.print(":"); Serial.println(MQTT_PORT);
      Serial.print("Usuario: "); Serial.println(MQTT_USER);
      
      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("MQTT Seguro");
      lcd.setCursor(0, 1);
      lcd.print("Conectado!");
      delay(2000);
      break;
    } else { 
      Serial.print(" falhou, estado="); 
      Serial.println(mqttClient.state()); 
    }
    delay(1000);
  }
}

void publishConsolidated() {
  float lpm = isnan(vazao) ? 0.0f : vazao;
  float deltaT = (isnan(tempIda) || isnan(tempVolta)) ? 0.0f : max(0.0f, tempIda - tempVolta);
  float pkw = (lpm / 60.0f) * 4.186f * deltaT;
  float ekwh = pkw * ((float)sending_interval_sec / 3600.0f);
  
  StaticJsonDocument<256> doc;
  doc["device_uuid"] = DEVICE_UUID;
  doc["timestamp"] = millis();
  doc["temperature_ida"] = tempIda;
  doc["temperature_retorno"] = tempVolta;
  doc["flow_rate_lpm"] = vazao;
  doc["calculated_kwh"] = ekwh;
  
  char buf[256];
  size_t n = serializeJson(doc, buf);
  if (!mqttClient.publish(TOPIC_TELEMETRY, buf, n)) { 
    Serial.println("Falha ao publicar telemetria"); 
  } else {
    Serial.println("Telemetria enviada (TLS)");
  }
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
  Serial.println("\n========================================");
  Serial.println("   ESP32 CENTRAL - TLS + AUTH");
  Serial.println("========================================");
  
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
  pinMode(BTN_MUTE, INPUT_PULLUP);

  connectWiFi();
  connectMQTT();
  Serial.println("\nStatus: CENTRAL PRONTA (SEGURA)");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) { offlineFlag = true; }
  if (!mqttClient.connected()) { offlineFlag = true; connectMQTT(); return; }
  offlineFlag = false;
  mqttClient.loop();
  
  unsigned long now = millis();
  
  if (now - lastPublish >= (unsigned long)sending_interval_sec * 1000) {
    bool hasValidTempIda = !isnan(tempIda);
    bool hasValidTempVolta = !isnan(tempVolta);
    bool hasValidVazao = !isnan(vazao);
    
    bool timeoutTempIda = lastTempIdaTs > 0 && (now - lastTempIdaTs > TIMEOUT_MS);
    bool timeoutTempVolta = lastTempVoltaTs > 0 && (now - lastTempVoltaTs > TIMEOUT_MS);
    bool timeoutVazao = lastVazaoTs > 0 && (now - lastVazaoTs > TIMEOUT_MS);
    bool neverReceivedData = (lastTempIdaTs == 0 || lastTempVoltaTs == 0 || lastVazaoTs == 0) && (now > 30000);
    
    bool timeout = timeoutTempIda || timeoutTempVolta || timeoutVazao || neverReceivedData;
    bool inconsistency = (hasValidTempIda && hasValidTempVolta && tempVolta > tempIda);
    bool missingData = !hasValidTempIda || !hasValidTempVolta || !hasValidVazao;
    
    if (timeout || missingData) {
      currentStatus = STATUS_TIMEOUT;
      if (timeoutTempIda) tempIda = NAN;
      if (timeoutTempVolta) tempVolta = NAN;
      if (timeoutVazao) vazao = NAN;
      
      StaticJsonDocument<256> st; 
      st["device_uuid"] = DEVICE_UUID; 
      st["timestamp"] = millis(); 
      st["error"] = neverReceivedData ? "no_sensor_data" : "timeout_sensor";
      char b[256]; 
      size_t m = serializeJson(st, b); 
      mqttClient.publish(TOPIC_STATUS, b, m);
    } else if (inconsistency) {
      currentStatus = STATUS_INCONSISTENCY;
      StaticJsonDocument<256> st; 
      st["device_uuid"] = DEVICE_UUID; 
      st["timestamp"] = millis(); 
      st["error"] = "temp_return_gt_supply"; 
      char b[256]; 
      size_t m = serializeJson(st, b); 
      mqttClient.publish(TOPIC_STATUS, b, m);
    } else {
      currentStatus = STATUS_OK;
      publishConsolidated();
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
  
  if (now - lastLcdChange >= LCD_ROTATION_MS) {
    lcdView = (lcdView + 1) % 2;
    lcdRefresh(currentStatus);
    lastLcdChange = now;
  }
  
  if (currentStatus != lastStatus) { 
    lcdRefresh(currentStatus); 
    lastStatus = currentStatus; 
  }
  
  int curMute = digitalRead(BTN_MUTE);
  if (lastBtnMute == HIGH && curMute == LOW && (now - lastDebounceMute) > debounceMs) { 
    muteBuzzer = !muteBuzzer; 
    if (muteBuzzer) {
      noTone(BUZZER_PIN);
      digitalWrite(BUZZER_PIN, LOW);
      beepUntil = 0;
      muteBuzzerTimestamp = now;
    } else {
      muteBuzzerTimestamp = 0;
    }
    lcdRefresh(currentStatus); 
    lastDebounceMute = now; 
  }
  lastBtnMute = curMute;
}
