/**
 * ESP32 - Teste de Conexão MQTT
 * 
 * Código simplificado para testar conexão com broker MQTT
 * Envia dados fictícios de telemetria a cada 5 segundos
 * 
 * INSTRUÇÕES:
 * 1. Altere WIFI_SSID e WIFI_PASSWORD
 * 2. Altere MQTT_BROKER para o IP do seu PC (ex: "192.168.1.100")
 * 3. Certifique-se que o broker Mosquitto está rodando: mosquitto -v
 * 4. Faça upload para o ESP32
 * 5. Abra o Serial Monitor (115200 baud)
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

const char* WIFI_SSID = "Joao";           // Nome da sua rede WiFi
const char* WIFI_PASSWORD = "fazol123";     // Senha da sua rede WiFi
const char* MQTT_BROKER = "10.133.130.89";         // IP do seu PC (NÃO use "localhost")
const int MQTT_PORT = 1883;                        // Porta do broker MQTT

// UUID único do dispositivo (mesmo do simulador)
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
long telemetryInterval = 5000; // 5 segundos (pode ser alterado remotamente)

int messageCount = 0;
bool otaInProgress = false; // Flag para indicar OTA em andamento

// Debug: contador de loops
unsigned long loopCount = 0;
unsigned long lastLoopLog = 0;

// Parâmetros de configuração (podem ser alterados remotamente)
float efficiency = 0.85;              // Eficiência do sistema (0-1)
float calorific_value = 10.0;         // Valor calorífico do gás (kWh/m³)
int reading_interval_sec = 60;        // Intervalo de leitura (segundos)
int sending_interval_sec = 5;         // Intervalo de envio (segundos)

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
    Serial.print("Gateway: ");
    Serial.println(WiFi.gatewayIP());
    Serial.print("Sinal (RSSI): ");
    Serial.print(WiFi.RSSI());
    Serial.println(" dBm");
    Serial.println("========================================\n");
  } else {
    Serial.println("========================================");
    Serial.println("    ✗ ERRO: FALHA NA CONEXÃO WIFI!");
    Serial.println("========================================");
    Serial.println("Verifique SSID e senha!");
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
    Serial.print("Porta: ");
    Serial.println(MQTT_PORT);
    Serial.print("UUID: ");
    Serial.println(DEVICE_UUID);
    Serial.println("----------------------------------------");
    Serial.print("Tentando conectar...");
    
    if (mqttClient.connect(DEVICE_UUID)) {
      Serial.println(" OK!");
      Serial.println("========================================");
      Serial.println("   ✓ MQTT CONECTADO COM SUCESSO!");
      Serial.println("========================================\n");
      
      // Publicar status online
      StaticJsonDocument<100> statusDoc;
      statusDoc["status"] = "online";
      statusDoc["device_uuid"] = DEVICE_UUID;
      statusDoc["timestamp"] = millis();
      
      char statusBuffer[100];
      serializeJson(statusDoc, statusBuffer);
      mqttClient.publish(TOPIC_STATUS, statusBuffer);
      
      Serial.println("[MQTT] Status 'online' publicado");
      
      // Inscrever nos tópicos de configuração e OTA
      if (mqttClient.subscribe(TOPIC_CONFIG)) {
        Serial.print("[MQTT] Inscrito no tópico: ");
        Serial.println(TOPIC_CONFIG);
      } else {
        Serial.println("[MQTT] ERRO ao inscrever no tópico de config");
      }
      
      if (mqttClient.subscribe(TOPIC_OTA)) {
        Serial.print("[MQTT] Inscrito no tópico: ");
        Serial.println(TOPIC_OTA);
      } else {
        Serial.println("[MQTT] ERRO ao inscrever no tópico de OTA");
      }
      Serial.println();
    } else {
      int state = mqttClient.state();
      Serial.println(" FALHOU!");
      Serial.println("========================================");
      Serial.println("    ✗ ERRO NA CONEXÃO MQTT!");
      Serial.println("========================================");
      Serial.print("Código de erro: ");
      Serial.println(state);
      
      if (state == -2) {
        Serial.println("\nMQTT_CONNECT_FAILED (-2)");
        Serial.println("VERIFIQUE:");
        Serial.println("  1. Broker está rodando? (mosquitto -v)");
        Serial.println("  2. IP do broker está correto?");
        Serial.print("     Atual: ");
        Serial.println(MQTT_BROKER);
        Serial.println("  3. ESP32 e PC na mesma rede WiFi?");
        Serial.println("  4. Firewall bloqueando porta 1883?");
      }
      
      Serial.println("========================================");
      Serial.println("Tentando novamente em 5 segundos...\n");
      delay(5000);
    }
  }
}

// ============================================
// CALLBACK MQTT - RECEBER MENSAGENS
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
  Serial.print("Buffer MQTT: ");
  Serial.print(MQTT_MAX_PACKET_SIZE);
  Serial.println(" bytes");
  Serial.println("----------------------------------------");
  
  // Converter payload para string
  String message = "";
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  
  Serial.println("Payload:");
  Serial.println(message);
  Serial.println("----------------------------------------");
  
  // Verificar tipo de mensagem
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
  
  // Parse JSON
  StaticJsonDocument<300> doc;
  DeserializationError error = deserializeJson(doc, payload);
  
  if (error) {
    Serial.print("❌ Erro ao parsear JSON: ");
    Serial.println(error.c_str());
    return;
  }
  
  bool configChanged = false;
  
  // Atualizar eficiência
  if (doc.containsKey("efficiency")) {
    float newEfficiency = doc["efficiency"];
    if (newEfficiency > 0 && newEfficiency <= 1.0) {
      efficiency = newEfficiency;
      Serial.print("  ✓ Eficiência: ");
      Serial.println(efficiency, 2);
      configChanged = true;
    } else {
      Serial.println("  ✗ Eficiência inválida (deve ser 0-1)");
    }
  }
  
  // Atualizar valor calorífico
  if (doc.containsKey("calorific_value")) {
    float newCalorific = doc["calorific_value"];
    if (newCalorific > 0) {
      calorific_value = newCalorific;
      Serial.print("  ✓ Valor Calorífico: ");
      Serial.print(calorific_value, 1);
      Serial.println(" kWh/m³");
      configChanged = true;
    } else {
      Serial.println("  ✗ Valor calorífico inválido");
    }
  }
  
  // Atualizar intervalo de leitura
  if (doc.containsKey("reading_interval_sec")) {
    int newReading = doc["reading_interval_sec"];
    if (newReading > 0) {
      reading_interval_sec = newReading;
      Serial.print("  ✓ Intervalo de Leitura: ");
      Serial.print(reading_interval_sec);
      Serial.println(" segundos");
      configChanged = true;
    } else {
      Serial.println("  ✗ Intervalo de leitura inválido");
    }
  }
  
  // Atualizar intervalo de envio
  if (doc.containsKey("sending_interval_sec")) {
    int newSending = doc["sending_interval_sec"];
    if (newSending > 0) {
      sending_interval_sec = newSending;
      telemetryInterval = newSending * 1000; // Converter para ms
      Serial.print("  ✓ Intervalo de Envio: ");
      Serial.print(sending_interval_sec);
      Serial.println(" segundos");
      configChanged = true;
    } else {
      Serial.println("  ✗ Intervalo de envio inválido");
    }
  }
  
  if (configChanged) {
    Serial.println("\n✅ CONFIGURAÇÃO APLICADA COM SUCESSO!");
    
    // Publicar confirmação
    StaticJsonDocument<100> statusDoc;
    statusDoc["status"] = "config_updated";
    statusDoc["device_uuid"] = DEVICE_UUID;
    statusDoc["timestamp"] = millis();
    
    char statusBuffer[100];
    serializeJson(statusDoc, statusBuffer);
    mqttClient.publish(TOPIC_STATUS, statusBuffer);
    
    Serial.println("📤 Confirmação enviada ao broker");
  } else {
    Serial.println("\n⚠️  Nenhuma configuração válida recebida");
  }
}

// ============================================
// ATUALIZAÇÃO OTA (OVER-THE-AIR)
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
  Serial.println("\n========================================");
  Serial.println("🔄 INICIANDO ATUALIZAÇÃO OTA");
  Serial.println("========================================");
  Serial.print("URL do Firmware: ");
  Serial.println(firmwareUrl);
  Serial.println("----------------------------------------");
  
  HTTPClient http;
  http.begin(firmwareUrl);
  
  Serial.println("📡 Conectando ao servidor...");
  int httpCode = http.GET();
  
  if (httpCode != 200) {
    Serial.print("❌ Erro HTTP: ");
    Serial.println(httpCode);
    publishOTAStatus("ota_failed", -1, "HTTP error " + String(httpCode));
    http.end();
    return;
  }
  
  int contentLength = http.getSize();
  Serial.print("📦 Tamanho do firmware: ");
  Serial.print(contentLength);
  Serial.println(" bytes");
  
  if (contentLength <= 0) {
    Serial.println("❌ Tamanho inválido!");
    publishOTAStatus("ota_failed", -1, "Invalid content length");
    http.end();
    return;
  }
  
  bool canBegin = Update.begin(contentLength);
  
  if (!canBegin) {
    Serial.println("❌ Não há espaço suficiente para OTA!");
    publishOTAStatus("ota_failed", -1, "Not enough space");
    http.end();
    return;
  }
  
  Serial.println("----------------------------------------");
  Serial.println("⬇️  BAIXANDO FIRMWARE...");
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
      
      // Calcular progresso
      int progress = (written * 100) / contentLength;
      
      // Atualizar a cada 10%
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
    Serial.print("❌ Erro: Baixado ");
    Serial.print(written);
    Serial.print(" de ");
    Serial.print(contentLength);
    Serial.println(" bytes");
    publishOTAStatus("ota_failed", -1, "Download incomplete");
    Update.abort();
    http.end();
    return;
  }
  
  Serial.println("✅ Download completo!");
  Serial.println("----------------------------------------");
  Serial.println("💾 INSTALANDO FIRMWARE...");
  publishOTAStatus("ota_installing");
  
  if (Update.end(true)) {
    if (Update.isFinished()) {
      Serial.println("========================================");
      Serial.println("✅ ATUALIZAÇÃO OTA CONCLUÍDA!");
      Serial.println("========================================");
      Serial.println("🔄 Reiniciando em 3 segundos...");
      Serial.println("========================================\n");
      
      publishOTAStatus("ota_success");
      delay(3000);
      
      ESP.restart();
    } else {
      Serial.println("❌ Atualização não finalizada!");
      publishOTAStatus("ota_failed", -1, "Update not finished");
    }
  } else {
    Serial.print("❌ Erro na instalação: ");
    Serial.println(Update.errorString());
    publishOTAStatus("ota_failed", -1, Update.errorString());
  }
  
  http.end();
}

void handleOTACommand(String payload) {
  Serial.println("🔄 PROCESSANDO COMANDO OTA...");
  
  // Parse JSON
  StaticJsonDocument<300> doc;
  DeserializationError error = deserializeJson(doc, payload);
  
  if (error) {
    Serial.print("❌ Erro ao parsear JSON: ");
    Serial.println(error.c_str());
    return;
  }
  
  String action = doc["action"];
  
  if (action == "start") {
    if (!doc.containsKey("firmware_url")) {
      Serial.println("❌ URL do firmware não fornecida!");
      publishOTAStatus("ota_failed", -1, "Missing firmware_url");
      return;
    }
    
    String firmwareUrl = doc["firmware_url"].as<String>();
    String version = doc.containsKey("version") ? doc["version"].as<String>() : "unknown";
    
    Serial.print("  Versão: ");
    Serial.println(version);
    Serial.print("  URL: ");
    Serial.println(firmwareUrl);
    
    // Marcar OTA em andamento
    otaInProgress = true;
    
    // Executar OTA
    performOTA(firmwareUrl);
    
    // Se chegou aqui, OTA falhou (sucesso reinicia o ESP)
    otaInProgress = false;
  } else {
    Serial.print("❌ Ação desconhecida: ");
    Serial.println(action);
  }
}

// ============================================
// GERAÇÃO DE DADOS FICTÍCIOS
// ============================================

void sendFakeTelemetry() {
  // Não enviar telemetria durante OTA
  if (otaInProgress) {
    return;
  }
  
  if (!mqttClient.connected()) {
    connectMQTT();
    return;
  }
  
  messageCount++;
  
  // Gerar dados fictícios realistas
  float temp_ida = 70.0 + random(-50, 100) / 10.0;        // 65-75°C
  float temp_retorno = temp_ida - (12.0 + random(-30, 30) / 10.0); // Delta T ~12°C
  float flow_rate = 10.0 + random(-20, 30) / 10.0;        // 8-13 L/min
  float calculated_kwh = 0.0015 + random(0, 10) / 10000.0; // ~0.0015 kWh
  float gas_m3 = calculated_kwh / (calorific_value * efficiency); // Usar valores configuráveis
  
  // Criar JSON
  StaticJsonDocument<300> doc;
  doc["temperature_ida"] = round(temp_ida * 100) / 100.0;
  doc["temperature_retorno"] = round(temp_retorno * 100) / 100.0;
  doc["flow_rate_lpm"] = round(flow_rate * 100) / 100.0;
  doc["calculated_kwh"] = round(calculated_kwh * 10000) / 10000.0;
  doc["gas_m3"] = round(gas_m3 * 1000000) / 1000000.0;
  
  // Serializar
  char jsonBuffer[300];
  serializeJson(doc, jsonBuffer);
  
  // Publicar
  if (mqttClient.publish(TOPIC_TELEMETRY, jsonBuffer)) {
    Serial.println("========================================");
    Serial.print("📤 MENSAGEM #");
    Serial.print(messageCount);
    Serial.println(" ENVIADA");
    Serial.println("========================================");
    Serial.print("Tópico: ");
    Serial.println(TOPIC_TELEMETRY);
    Serial.println("----------------------------------------");
    Serial.println("Dados:");
    Serial.print("  T_ida: ");
    Serial.print(temp_ida, 2);
    Serial.println(" °C");
    Serial.print("  T_retorno: ");
    Serial.print(temp_retorno, 2);
    Serial.println(" °C");
    Serial.print("  Vazão: ");
    Serial.print(flow_rate, 2);
    Serial.println(" L/min");
    Serial.print("  Energia: ");
    Serial.print(calculated_kwh, 4);
    Serial.println(" kWh");
    Serial.print("  Gás: ");
    Serial.print(gas_m3, 6);
    Serial.println(" m³");
    Serial.println("========================================\n");
  } else {
    Serial.println("❌ ERRO ao enviar telemetria!");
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
  Serial.println("   ESP32 - TESTE DE CONEXÃO MQTT");
  Serial.println("========================================");
  Serial.println("Versão: 1.0");
  Serial.println("Dispositivo: ESP32");
  Serial.println("========================================\n");
  
  // Montar tópicos MQTT
  snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
  snprintf(TOPIC_STATUS, sizeof(TOPIC_STATUS), "comgas/prototype/%s/status", DEVICE_UUID);
  snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", DEVICE_UUID);
  snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", DEVICE_UUID);
  
  Serial.println("TÓPICOS MQTT:");
  Serial.print("  Telemetria: ");
  Serial.println(TOPIC_TELEMETRY);
  Serial.print("  Status: ");
  Serial.println(TOPIC_STATUS);
  Serial.print("  Config: ");
  Serial.println(TOPIC_CONFIG);
  Serial.print("  OTA: ");
  Serial.println(TOPIC_OTA);
  Serial.println();
  
  Serial.println("CONFIGURAÇÃO INICIAL:");
  Serial.print("  Eficiência: ");
  Serial.println(efficiency, 2);
  Serial.print("  Valor Calorífico: ");
  Serial.print(calorific_value, 1);
  Serial.println(" kWh/m³");
  Serial.print("  Intervalo de Leitura: ");
  Serial.print(reading_interval_sec);
  Serial.println(" segundos");
  Serial.print("  Intervalo de Envio: ");
  Serial.print(sending_interval_sec);
  Serial.println(" segundos");
  Serial.println();
  
  // Conectar WiFi
  connectWiFi();
  
  // Configurar MQTT
  if (WiFi.status() == WL_CONNECTED) {
    mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
    mqttClient.setCallback(mqttCallback); // Configurar callback para receber mensagens
    connectMQTT();
    
    Serial.println("========================================");
    Serial.println("      SISTEMA PRONTO!");
    Serial.println("========================================");
    Serial.println("Enviando telemetria a cada 5 segundos...");
    Serial.println("========================================\n");
  } else {
    Serial.println("❌ WiFi não conectado. Reinicie o ESP32.");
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
    Serial.print("  Aguardando mensagens MQTT...");
    Serial.println();
    lastLoopLog = currentTime;
  }
  
  // Verificar conexão WiFi
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("\n⚠️  WiFi desconectado! Tentando reconectar...");
    connectWiFi();
  }
  
  // Verificar conexão MQTT
  if (WiFi.status() == WL_CONNECTED && !mqttClient.connected()) {
    Serial.println("\n⚠️  MQTT desconectado! Tentando reconectar...");
    connectMQTT();
  }
  
  // Manter conexão MQTT ativa - PROCESSA MENSAGENS RECEBIDAS
  if (mqttClient.connected()) {
    mqttClient.loop(); // IMPORTANTE: Chama o callback quando há mensagens
  }
  
  // Enviar telemetria conforme intervalo configurado
  if (currentTime - lastTelemetrySend >= telemetryInterval) {
    if (WiFi.status() == WL_CONNECTED && mqttClient.connected()) {
      sendFakeTelemetry();
      lastTelemetrySend = currentTime;
    }
  }
  
  delay(100); // Pequeno delay para não sobrecarregar
}
