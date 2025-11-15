/**
 * ESP32 - Teste de Conexão MQTT - VERSÃO BUGADA 1.0
 * 
 * ESTA VERSÃO TEM BUGS PROPOSITAIS PARA TESTAR OTA!
 * 
 * Bugs incluídos:
 * - Intervalo de envio muito rápido (1 segundo)
 * - Dados de telemetria incorretos
 * - Mensagens de debug irritantes
 * - Valores aleatórios muito altos
 * 
 * Use OTA para atualizar para a versão correta!
 */

// IMPORTANTE: Definir MQTT_MAX_PACKET_SIZE ANTES de incluir PubSubClient.h
// O buffer padrão é 128 bytes, mas mensagens OTA precisam de mais espaço
#define MQTT_MAX_PACKET_SIZE 512

#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <Update.h>

// ============================================
// CONFIGURAÇÕES - ALTERE AQUI
// ============================================

const char* WIFI_SSID = "Joao";
const char* WIFI_PASSWORD = "fazol123";
const char* MQTT_BROKER = "10.133.130.89";
const int MQTT_PORT = 1883;

const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000";

// ============================================
// VARIÁVEIS GLOBAIS
// ============================================

WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

char TOPIC_TELEMETRY[100];
char TOPIC_STATUS[100];
char TOPIC_CONFIG[100];
char TOPIC_OTA[100];

unsigned long lastTelemetrySend = 0;
long telemetryInterval = 1000; // 🐛 BUG: Muito rápido! (1 segundo)

int messageCount = 0;
bool otaInProgress = false;

// Debug: contador de loops
unsigned long loopCount = 0;
unsigned long lastLoopLog = 0;

float efficiency = 0.85;
float calorific_value = 10.0;
int reading_interval_sec = 60;
int sending_interval_sec = 1; // 🐛 BUG: Muito rápido!

// ============================================
// FUNÇÕES DE CONEXÃO
// ============================================

void connectWiFi() {
  Serial.println("\n========================================");
  Serial.println("       CONECTANDO AO WIFI");
  Serial.println("========================================");
  Serial.print("SSID: ");
  Serial.println(WIFI_SSID);
  Serial.println("----------------------------------------");
  
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  
  Serial.print("Conectando");
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  Serial.println();
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("========================================");
    Serial.println("    ✓ WIFI CONECTADO COM SUCESSO!");
    Serial.println("========================================");
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());
    Serial.println("========================================\n");
  } else {
    Serial.println("========================================");
    Serial.println("    ✗ ERRO: FALHA NA CONEXÃO WIFI!");
    Serial.println("========================================\n");
  }
}

void connectMQTT() {
  while (!mqttClient.connected()) {
    Serial.println("\n========================================");
    Serial.println("     CONECTANDO AO BROKER MQTT");
    Serial.println("========================================");
    Serial.print("Broker: ");
    Serial.println(MQTT_BROKER);
    Serial.println("----------------------------------------");
    Serial.print("Tentando conectar...");
    
    if (mqttClient.connect(DEVICE_UUID)) {
      Serial.println(" OK!");
      Serial.println("========================================");
      Serial.println("   ✓ MQTT CONECTADO COM SUCESSO!");
      Serial.println("========================================\n");
      
      StaticJsonDocument<100> statusDoc;
      statusDoc["status"] = "online";
      statusDoc["device_uuid"] = DEVICE_UUID;
      statusDoc["timestamp"] = millis();
      
      char statusBuffer[100];
      serializeJson(statusDoc, statusBuffer);
      mqttClient.publish(TOPIC_STATUS, statusBuffer);
      
      if (mqttClient.subscribe(TOPIC_CONFIG)) {
        Serial.print("[MQTT] Inscrito no tópico: ");
        Serial.println(TOPIC_CONFIG);
      }
      
      if (mqttClient.subscribe(TOPIC_OTA)) {
        Serial.print("[MQTT] Inscrito no tópico: ");
        Serial.println(TOPIC_OTA);
      }
      Serial.println();
    } else {
      int state = mqttClient.state();
      Serial.println(" FALHOU!");
      Serial.print("Código de erro: ");
      Serial.println(state);
      Serial.println("Tentando novamente em 5 segundos...\n");
      delay(5000);
    }
  }
}

// ============================================
// CALLBACK MQTT
// ============================================

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  Serial.println("\n========================================");
  Serial.println("📥 CALLBACK MQTT CHAMADO!");
  Serial.println("========================================");
  Serial.print("Tópico: ");
  Serial.println(topic);
  Serial.print("Tamanho: ");
  Serial.print(length);
  Serial.println(" bytes");
  Serial.println("----------------------------------------");
  
  String message = "";
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  
  Serial.println("Payload:");
  Serial.println(message);
  Serial.println("----------------------------------------");
  
  if (String(topic) == String(TOPIC_CONFIG)) {
    Serial.println("Tipo: CONFIG");
    handleConfigUpdate(message);
  } else if (String(topic) == String(TOPIC_OTA)) {
    Serial.println("Tipo: OTA");
    handleOTACommand(message);
  } else {
    Serial.println("⚠️  Tópico desconhecido!");
  }
  
  Serial.println("========================================\n");
}

void handleConfigUpdate(String payload) {
  Serial.println("⚙️  PROCESSANDO CONFIGURAÇÃO REMOTA...");
  
  StaticJsonDocument<300> doc;
  DeserializationError error = deserializeJson(doc, payload);
  
  if (error) {
    Serial.print("❌ Erro ao parsear JSON: ");
    Serial.println(error.c_str());
    return;
  }
  
  bool configChanged = false;
  
  if (doc.containsKey("efficiency")) {
    efficiency = doc["efficiency"];
    Serial.print("  ✓ Eficiência: ");
    Serial.println(efficiency, 2);
    configChanged = true;
  }
  
  if (doc.containsKey("calorific_value")) {
    calorific_value = doc["calorific_value"];
    Serial.print("  ✓ Valor Calorífico: ");
    Serial.println(calorific_value, 1);
    configChanged = true;
  }
  
  if (doc.containsKey("reading_interval_sec")) {
    reading_interval_sec = doc["reading_interval_sec"];
    Serial.print("  ✓ Intervalo de Leitura: ");
    Serial.println(reading_interval_sec);
    configChanged = true;
  }
  
  if (doc.containsKey("sending_interval_sec")) {
    sending_interval_sec = doc["sending_interval_sec"];
    telemetryInterval = sending_interval_sec * 1000;
    Serial.print("  ✓ Intervalo de Envio: ");
    Serial.println(sending_interval_sec);
    configChanged = true;
  }
  
  if (configChanged) {
    Serial.println("\n✅ CONFIGURAÇÃO APLICADA!");
    
    StaticJsonDocument<100> statusDoc;
    statusDoc["status"] = "config_updated";
    statusDoc["device_uuid"] = DEVICE_UUID;
    statusDoc["timestamp"] = millis();
    
    char statusBuffer[100];
    serializeJson(statusDoc, statusBuffer);
    mqttClient.publish(TOPIC_STATUS, statusBuffer);
  }
}

// ============================================
// OTA
// ============================================

void publishOTAStatus(String status, int progress = -1, String error = "") {
  StaticJsonDocument<200> doc;
  doc["status"] = status;
  doc["device_uuid"] = DEVICE_UUID;
  doc["timestamp"] = millis();
  
  if (progress >= 0) {
    doc["progress"] = progress;
  }
  
  if (error.length() > 0) {
    doc["error"] = error;
  }
  
  char buffer[200];
  serializeJson(doc, buffer);
  mqttClient.publish(TOPIC_STATUS, buffer);
}

void performOTA(String firmwareUrl) {
  Serial.println("\n🔄 INICIANDO ATUALIZAÇÃO OTA");
  Serial.print("URL: ");
  Serial.println(firmwareUrl);
  
  HTTPClient http;
  http.begin(firmwareUrl);
  
  int httpCode = http.GET();
  
  if (httpCode != 200) {
    Serial.print("❌ Erro HTTP: ");
    Serial.println(httpCode);
    publishOTAStatus("ota_failed", -1, "HTTP error");
    http.end();
    return;
  }
  
  int contentLength = http.getSize();
  Serial.print("📦 Tamanho: ");
  Serial.print(contentLength);
  Serial.println(" bytes");
  
  if (!Update.begin(contentLength)) {
    Serial.println("❌ Sem espaço!");
    publishOTAStatus("ota_failed", -1, "No space");
    http.end();
    return;
  }
  
  Serial.println("⬇️  BAIXANDO...");
  publishOTAStatus("ota_downloading", 0);
  
  WiFiClient* stream = http.getStreamPtr();
  size_t written = 0;
  uint8_t buff[128];
  int lastProgress = 0;
  
  while (http.connected() && (written < contentLength)) {
    size_t available = stream->available();
    
    if (available) {
      int c = stream->readBytes(buff, min(available, sizeof(buff)));
      Update.write(buff, c);
      written += c;
      
      int progress = (written * 100) / contentLength;
      
      if (progress >= lastProgress + 10) {
        Serial.print("  ");
        Serial.print(progress);
        Serial.println("%");
        publishOTAStatus("ota_downloading", progress);
        lastProgress = progress;
      }
    }
    delay(1);
  }
  
  Serial.println("  100%");
  publishOTAStatus("ota_downloading", 100);
  
  if (written != contentLength) {
    Serial.println("❌ Download incompleto!");
    publishOTAStatus("ota_failed", -1, "Incomplete");
    Update.abort();
    http.end();
    return;
  }
  
  Serial.println("💾 INSTALANDO...");
  publishOTAStatus("ota_installing");
  
  if (Update.end(true)) {
    if (Update.isFinished()) {
      Serial.println("✅ OTA CONCLUÍDO!");
      Serial.println("🔄 Reiniciando...");
      
      publishOTAStatus("ota_success");
      delay(3000);
      
      ESP.restart();
    }
  } else {
    Serial.println("❌ Erro na instalação!");
    publishOTAStatus("ota_failed", -1, "Install error");
  }
  
  http.end();
}

void handleOTACommand(String payload) {
  Serial.println("🔄 COMANDO OTA RECEBIDO");
  
  StaticJsonDocument<300> doc;
  DeserializationError error = deserializeJson(doc, payload);
  
  if (error) {
    Serial.println("❌ Erro ao parsear JSON");
    return;
  }
  
  String action = doc["action"];
  
  if (action == "start") {
    if (!doc.containsKey("firmware_url")) {
      Serial.println("❌ URL não fornecida!");
      return;
    }
    
    String firmwareUrl = doc["firmware_url"].as<String>();
    String version = doc.containsKey("version") ? doc["version"].as<String>() : "unknown";
    
    Serial.print("  Versão: ");
    Serial.println(version);
    
    otaInProgress = true;
    performOTA(firmwareUrl);
    otaInProgress = false;
  }
}

// ============================================
// TELEMETRIA BUGADA
// ============================================

void sendFakeTelemetry() {
  if (otaInProgress) {
    return;
  }
  
  if (!mqttClient.connected()) {
    connectMQTT();
    return;
  }
  
  messageCount++;
  
  // 🐛 BUG: Valores muito altos e aleatórios!
  float temp_ida = 150.0 + random(-100, 200) / 10.0;        // 🐛 Temperatura absurda!
  float temp_retorno = temp_ida - (50.0 + random(-30, 30) / 10.0); // 🐛 Delta T muito alto!
  float flow_rate = 50.0 + random(-20, 30) / 10.0;          // 🐛 Vazão muito alta!
  float calculated_kwh = 0.05 + random(0, 100) / 1000.0;    // 🐛 Energia muito alta!
  float gas_m3 = calculated_kwh / (calorific_value * efficiency);
  
  StaticJsonDocument<300> doc;
  doc["temperature_ida"] = round(temp_ida * 100) / 100.0;
  doc["temperature_retorno"] = round(temp_retorno * 100) / 100.0;
  doc["flow_rate_lpm"] = round(flow_rate * 100) / 100.0;
  doc["calculated_kwh"] = round(calculated_kwh * 10000) / 10000.0;
  doc["gas_m3"] = round(gas_m3 * 1000000) / 1000000.0;
  
  char jsonBuffer[300];
  serializeJson(doc, jsonBuffer);
  
  if (mqttClient.publish(TOPIC_TELEMETRY, jsonBuffer)) {
    // 🐛 BUG: Mensagens irritantes demais!
    Serial.println("========================================");
    Serial.print("📤📤📤 MENSAGEM #");
    Serial.print(messageCount);
    Serial.println(" ENVIADA 📤📤📤");
    Serial.println("========================================");
    Serial.println("🐛🐛🐛 VERSÃO BUGADA 1.0 🐛🐛🐛");
    Serial.println("⚠️  DADOS INCORRETOS! USE OTA! ⚠️");
    Serial.print("  T_ida: ");
    Serial.print(temp_ida, 2);
    Serial.println(" °C (MUITO ALTO!)");
    Serial.print("  T_retorno: ");
    Serial.print(temp_retorno, 2);
    Serial.println(" °C");
    Serial.print("  Vazão: ");
    Serial.print(flow_rate, 2);
    Serial.println(" L/min (MUITO ALTO!)");
    Serial.println("========================================\n");
  }
}

// ============================================
// SETUP E LOOP
// ============================================

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  Serial.println("\n\n");
  Serial.println("========================================");
  Serial.println("🐛🐛🐛 VERSÃO BUGADA 1.0 🐛🐛🐛");
  Serial.println("========================================");
  Serial.println("⚠️  ESTA VERSÃO TEM BUGS PROPOSITAIS!");
  Serial.println("⚠️  USE OTA PARA ATUALIZAR!");
  Serial.println("========================================\n");
  
  snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
  snprintf(TOPIC_STATUS, sizeof(TOPIC_STATUS), "comgas/prototype/%s/status", DEVICE_UUID);
  snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", DEVICE_UUID);
  snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", DEVICE_UUID);
  
  connectWiFi();
  
  if (WiFi.status() == WL_CONNECTED) {
    mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
    mqttClient.setCallback(mqttCallback);
    connectMQTT();
    
    Serial.println("========================================");
    Serial.println("🐛 SISTEMA BUGADO PRONTO!");
    Serial.println("========================================");
    Serial.println("Enviando dados INCORRETOS a cada 1 segundo!");
    Serial.println("Use OTA para corrigir!");
    Serial.println("========================================\n");
  }
}

void loop() {
  unsigned long currentTime = millis();
  loopCount++;
  
  // Log de debug a cada 10 segundos
  if (currentTime - lastLoopLog >= 10000) {
    Serial.println("\n[DEBUG] Status do sistema:");
    Serial.print("  Loops executados: ");
    Serial.println(loopCount);
    Serial.print("  WiFi conectado: ");
    Serial.println(WiFi.status() == WL_CONNECTED ? "SIM" : "NÃO");
    Serial.print("  MQTT conectado: ");
    Serial.println(mqttClient.connected() ? "SIM" : "NÃO");
    Serial.print("  Mensagens enviadas: ");
    Serial.println(messageCount);
    Serial.println();
    lastLoopLog = currentTime;
  }
  
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }
  
  if (WiFi.status() == WL_CONNECTED && !mqttClient.connected()) {
    connectMQTT();
  }
  
  if (mqttClient.connected()) {
    mqttClient.loop(); // IMPORTANTE: Processa mensagens MQTT recebidas
  }
  
  // 🐛 BUG: Envia muito rápido!
  if (currentTime - lastTelemetrySend >= telemetryInterval) {
    if (WiFi.status() == WL_CONNECTED && mqttClient.connected()) {
      sendFakeTelemetry();
      lastTelemetrySend = currentTime;
    }
  }
  
  delay(100);
}
