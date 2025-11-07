/**
 * ============================================
 * ESP32 - Sistema Completo: Sensores + MQTT
 * ============================================
 * 
 * DESCRIÇÃO:
 * Sistema de monitoramento de aquecedor a gás que combina:
 * - Leitura de sensores de temperatura (DS18B20)
 * - Leitura de sensor de vazão (YF-S201)
 * - Interface HMI (LED RGB, Buzzer, LCD 16x2)
 * - Conectividade WiFi e MQTT
 * - Configuração remota via MQTT
 * - Atualização OTA (Over-The-Air)
 * 
 * FUNCIONALIDADES:
 * - Calcula potência térmica e consumo de gás
 * - Envia telemetria em tempo real
 * - Bloqueia envio em caso de erro crítico
 * - Alertas visuais e sonoros
 * - 3 telas de informação no LCD
 * 
 * AUTOR: Sistema ThermoFlow
 * VERSÃO: 2.0
 * DATA: 2024
 */

// ============================================
// CONFIGURAÇÃO DO BUFFER MQTT
// ============================================
// IMPORTANTE: Esta definição DEVE vir ANTES de incluir PubSubClient.h
// O buffer padrão é 128 bytes, mas mensagens OTA precisam de 512 bytes
#define MQTT_MAX_PACKET_SIZE 512

// ============================================
// BIBLIOTECAS NECESSÁRIAS
// ============================================

// Bibliotecas de Sensores
#include <OneWire.h>           // Protocolo 1-Wire para sensores DS18B20
#include <DallasTemperature.h> // Leitura de temperatura Dallas/Maxim
#include <Wire.h>              // Comunicação I2C para LCD
#include <LiquidCrystal_I2C.h> // Controle de display LCD via I2C

// Bibliotecas de Conectividade
#include <WiFi.h>         // Conexão WiFi do ESP32
#include <PubSubClient.h> // Cliente MQTT para pub/sub
#include <ArduinoJson.h>  // Serialização/deserialização JSON
#include <HTTPClient.h>   // Cliente HTTP para download OTA
#include <Update.h>       // Sistema de atualização de firmware

// ============================================
// CONFIGURAÇÕES WIFI E MQTT
// ============================================
// ⚠️ ALTERE ESTAS CONFIGURAÇÕES ANTES DE FAZER UPLOAD!

const char* WIFI_SSID = "Joao";           // Nome da rede WiFi (2.4GHz apenas)
const char* WIFI_PASSWORD = "fazol123";   // Senha da rede WiFi
const char* MQTT_BROKER = "10.194.102.89"; // IP do broker MQTT (não use "localhost")
const int MQTT_PORT = 1883;                // Porta padrão do MQTT

// UUID único deste dispositivo (usado para criar tópicos MQTT específicos)
// Formato: comgas/prototype/{UUID}/telemetry
const char* DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000";

// ============================================
// DEFINIÇÃO DE PINOS DOS SENSORES E ATUADORES
// ============================================
// ⚠️ Verifique se os pinos correspondem à sua montagem física!

// Sensores de Temperatura (DS18B20 - Protocolo 1-Wire)
const int ONE_WIRE_BUS_PIN_ENTRADA = 16; // GPIO 16: Sensor de temperatura de entrada
const int ONE_WIRE_BUS_PIN_SAIDA = 18;   // GPIO 18: Sensor de temperatura de saída

// Sensor de Vazão (YF-S201 - Pulsos)
const int FLOW_SENSOR_PIN = 19; // GPIO 19: Sensor de vazão de água

// LED RGB Indicador de Status
const int RED_PIN = 13;   // GPIO 13: LED vermelho (estado ERROR)
const int GREEN_PIN = 12; // GPIO 12: LED verde (estado NORMAL)
const int BLUE_PIN = 14;  // GPIO 14: LED azul (usado com verde para amarelo)

// Buzzer e Botões
const int BUZZER_PIN = 25;         // GPIO 25: Buzzer piezoelétrico (PWM)
const int BUTTON_PIN = 26;         // GPIO 26: Botão MUTE (silenciar buzzer)
const int BUTTON_DISPLAY_PIN = 27; // GPIO 27: Botão DISPLAY (trocar telas LCD)

// Configuração PWM do Buzzer
const int BUZZER_RESOLUTION = 8; // Resolução de 8 bits (0-255) para controle de volume

// ============================================
// OBJETOS GLOBAIS
// ============================================
// Instâncias de classes que serão usadas em todo o programa

// Conectividade
WiFiClient wifiClient;                    // Cliente WiFi para conexão de rede
PubSubClient mqttClient(wifiClient);      // Cliente MQTT (usa WiFiClient internamente)

// Display LCD
LiquidCrystal_I2C lcd(0x27, 16, 2);       // LCD I2C: endereço 0x27, 16 colunas, 2 linhas

// Sensores de Temperatura (DS18B20)
OneWire oneWireEntrada(ONE_WIRE_BUS_PIN_ENTRADA);  // Barramento 1-Wire para sensor entrada
OneWire oneWireSaida(ONE_WIRE_BUS_PIN_SAIDA);      // Barramento 1-Wire para sensor saída
DallasTemperature sensorEntrada(&oneWireEntrada);  // Objeto para ler temperatura entrada
DallasTemperature sensorSaida(&oneWireSaida);      // Objeto para ler temperatura saída

// Tópicos MQTT (serão preenchidos no setup com o UUID do dispositivo)
char TOPIC_TELEMETRY[100]; // comgas/prototype/{UUID}/telemetry - Envio de dados
char TOPIC_STATUS[100];    // comgas/prototype/{UUID}/status - Status do dispositivo
char TOPIC_CONFIG[100];    // comgas/prototype/{UUID}/config - Receber configurações
char TOPIC_OTA[100];       // comgas/prototype/{UUID}/ota - Comandos de atualização

// ============================================
// ENUMERAÇÃO DE ESTADOS DO SISTEMA
// ============================================
// Define os 3 estados possíveis do sistema de monitoramento

enum DeviceState {
  NORMAL,   // 🟢 Sistema operando normalmente (ΔT ≥ 5°C, T ≤ 55°C, Vazão > 0)
  WARNING,  // 🟡 Atenção necessária (ΔT < 5°C ou 55°C < T ≤ 60°C)
  ERROR     // 🔴 Problema crítico (ΔT ≤ 0 ou T > 60°C ou Vazão = 0)
            //    Telemetria é BLOQUEADA neste estado!
};

// ============================================
// VARIÁVEIS GLOBAIS
// ============================================

// ===== Dados dos Sensores =====
volatile int pulse_count = 0;      // Contador de pulsos do sensor de vazão (volatile = pode mudar em interrupção)
float total_liters = 0;            // Volume total de água que passou (acumulado)
float tempEntrada = 0;             // Temperatura de entrada em °C
float tempSaida = 0;               // Temperatura de saída em °C
bool tempEntradaValida = false;    // Flag: sensor de entrada está conectado e funcionando?
bool tempSaidaValida = false;      // Flag: sensor de saída está conectado e funcionando?
float g_flow_rate_l_min = 0;       // Vazão atual em litros por minuto
float g_potenciaKW = 0;            // Potência térmica calculada em kW
float g_deltaT = 0;                // Diferença de temperatura (saída - entrada) em °C
float g_energiaKWh = 0;            // Energia acumulada em kWh
String g_status = "---";           // Status do sistema em texto (OK, AVISO, ERRO, etc.)

// ===== Controle de Tempo (Timing Não-Bloqueante) =====
unsigned long last_flow_reading = 0;   // Timestamp da última leitura de vazão
unsigned long last_temp_reading = 0;   // Timestamp da última leitura de temperatura
unsigned long last_lcd_update = 0;     // Timestamp da última atualização do LCD
unsigned long lastTelemetrySend = 0;   // Timestamp do último envio de telemetria

// ===== Intervalos de Execução (em milissegundos) =====
const long FLOW_INTERVAL = 200;
const long TEMP_INTERVAL = 2000;
const long LCD_UPDATE_INTERVAL = 500;
long telemetryInterval = 5000;

// Configurações
const float FLOW_CALIBRATION_FACTOR = 7.5;
float efficiency = 0.85;
float calorific_value = 10.0;
int reading_interval_sec = 60;
int sending_interval_sec = 5;

// Controle
bool otaInProgress = false;
int messageCount = 0;

// ============================================
// CLASSE STATUS MONITOR (HMI)
// ============================================

class StatusMonitor {
private:
  DeviceState _currentState;
  unsigned long _lastBlinkTime;
  unsigned long _lastBeepTime;
  unsigned long _buttonPressStartTime;
  bool _ledState;
  bool _buzzerMuted;
  bool _buttonWasPressed;
  bool _beepActive;
  bool _showingMuteMessage;

  void _setLedColor(int red, int green, int blue) {
    digitalWrite(RED_PIN, red > 0 ? HIGH : LOW);
    digitalWrite(GREEN_PIN, green > 0 ? HIGH : LOW);
    digitalWrite(BLUE_PIN, blue > 0 ? HIGH : LOW);
  }

  void _playTone(int frequency) {
    ledcWriteTone(BUZZER_PIN, frequency);
  }

  void _stopTone() {
    ledcWriteTone(BUZZER_PIN, 0);
  }

public:
  StatusMonitor() {
    _currentState = NORMAL;
    _lastBlinkTime = 0;
    _lastBeepTime = 0;
    _buttonPressStartTime = 0;
    _ledState = false;
    _buzzerMuted = false;
    _buttonWasPressed = false;
    _beepActive = false;
    _showingMuteMessage = false;
  }

  void begin() {
    pinMode(RED_PIN, OUTPUT);
    pinMode(GREEN_PIN, OUTPUT);
    pinMode(BLUE_PIN, OUTPUT);
    pinMode(BUTTON_PIN, INPUT_PULLUP);
    pinMode(BUTTON_DISPLAY_PIN, INPUT_PULLUP);
    
    if (!ledcAttach(BUZZER_PIN, 1000, BUZZER_RESOLUTION)) {
      Serial.println("ERRO: Falha ao configurar PWM no buzzer!");
    }
  }

  void setState(DeviceState newState) {
    if (_currentState == newState) return;
    
    DeviceState oldState = _currentState;
    _currentState = newState;
    _lastBlinkTime = 0;
    _lastBeepTime = 0;
    _ledState = false;
    _beepActive = false;
    
    if (_currentState == ERROR || _currentState == WARNING) {
      _buzzerMuted = false;
    }
    if (_currentState == NORMAL) {
      _stopTone();
      _buzzerMuted = false;
    }
    
    // Notificar mudança de estado via MQTT
    Serial.print(">>> HMI Estado mudou de ");
    if (oldState == NORMAL) Serial.print("NORMAL");
    else if (oldState == WARNING) Serial.print("WARNING");
    else Serial.print("ERROR");
    Serial.print(" para ");
    if (_currentState == NORMAL) Serial.println("NORMAL");
    else if (_currentState == WARNING) Serial.println("WARNING");
    else Serial.println("ERROR");
    
    // Se entrou em ERROR, notificar servidor
    if (_currentState == ERROR && oldState != ERROR) {
      Serial.println("🔴 ENTRANDO EM ESTADO DE ERRO - Telemetria será bloqueada!");
    }
    // Se saiu de ERROR, notificar servidor
    if (oldState == ERROR && _currentState != ERROR) {
      Serial.println("🟢 SAINDO DE ESTADO DE ERRO - Telemetria será retomada!");
    }
  }

  bool isShowingMuteMessage() {
    return _showingMuteMessage;
  }

  void checkButtonPress() {
    bool buttonPressed = (digitalRead(BUTTON_PIN) == LOW);
    
    if (buttonPressed && !_buttonWasPressed) {
      _buttonPressStartTime = millis();
      _buttonWasPressed = true;
      _showingMuteMessage = true;
      
      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("Segure por 3s");
      lcd.setCursor(0, 1);
      lcd.print("para silenciar");
    } 
    else if (buttonPressed && _buttonWasPressed) {
      unsigned long pressDuration = millis() - _buttonPressStartTime;
      if (pressDuration >= 3000 && !_buzzerMuted) {
        _buzzerMuted = true;
        _stopTone();
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("Buzzer");
        lcd.setCursor(0, 1);
        lcd.print("Silenciado!");
        delay(1500);
        lcd.clear();
      }
    }
    else if (!buttonPressed && _buttonWasPressed) {
      _buttonWasPressed = false;
      _showingMuteMessage = false;
      lcd.clear();
    }
  }

  DeviceState getState() {
    return _currentState;
  }

  void updateHMI() {
    unsigned long currentTime = millis();
    
    switch (_currentState) {
      case NORMAL:
        _setLedColor(0, 255, 0);
        _stopTone();
        _beepActive = false;
        break;
        
      case WARNING:
        if (currentTime - _lastBlinkTime >= 500) {
          _lastBlinkTime = currentTime;
          _ledState = !_ledState;
          if (_ledState) {
            _setLedColor(255, 255, 0);
          } else {
            _setLedColor(0, 0, 0);
          }
        }
        
        if (!_buzzerMuted) {
          if (!_beepActive && (currentTime - _lastBeepTime >= 2000)) {
            _playTone(700);
            _beepActive = true;
            _lastBeepTime = currentTime;
          } 
          else if (_beepActive && (currentTime - _lastBeepTime >= 150)) {
            _stopTone();
            _beepActive = false;
          }
        } else {
          _stopTone();
          _beepActive = false;
        }
        break;
        
      case ERROR:
        _setLedColor(255, 0, 0);
        if (!_buzzerMuted) {
          _playTone(500);
        } else {
          _stopTone();
        }
        break;
    }
  }
};

// ============================================
// CLASSE DISPLAY CONTROLLER
// ============================================

class DisplayController {
private:
  unsigned long _lastButtonPress;
  bool _lastButtonState;
  int _currentScreen;
  const unsigned long DEBOUNCE_DELAY = 300;

public:
  DisplayController() {
    _lastButtonPress = 0;
    _lastButtonState = HIGH;
    _currentScreen = 0;
  }

  void checkButton() {
    bool buttonState = digitalRead(BUTTON_DISPLAY_PIN);
    unsigned long currentTime = millis();
    
    if (buttonState == LOW && _lastButtonState == HIGH && 
        (currentTime - _lastButtonPress > DEBOUNCE_DELAY)) {
      _currentScreen++;
      if (_currentScreen > 2) _currentScreen = 0;
      _lastButtonPress = currentTime;
      lcd.clear();
    }
    _lastButtonState = buttonState;
  }

  int getCurrentScreen() {
    return _currentScreen;
  }
};

StatusMonitor hmiMonitor;
DisplayController displayControl;

// ============================================
// INTERRUPÇÃO DO SENSOR DE VAZÃO
// ============================================
/**
 * Função de Interrupção (ISR - Interrupt Service Routine)
 * 
 * QUANDO É CHAMADA:
 * - Automaticamente a cada pulso do sensor de vazão YF-S201
 * - Configurada para disparar na borda de subida (RISING)
 * 
 * O QUE FAZ:
 * - Incrementa o contador de pulsos
 * - Execução extremamente rápida (não pode ter delay ou Serial.print)
 * 
 * IRAM_ATTR:
 * - Armazena a função na RAM para execução mais rápida
 * - Necessário para ISRs no ESP32
 * 
 * IMPORTANTE:
 * - Esta função é chamada em paralelo ao loop()
 * - Por isso pulse_count é declarado como 'volatile'
 * - Não perde pulsos mesmo se o loop estiver ocupado
 */
void IRAM_ATTR countPulse() {
  pulse_count++; // Incrementa contador (operação atômica)
}

// ============================================
// FUNÇÕES DE CONECTIVIDADE
// ============================================

void connectWiFi() {
  Serial.println("\n=== CONECTANDO AO WIFI ===");
  Serial.print("SSID: ");
  Serial.println(WIFI_SSID);
  
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  Serial.println();
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("✓ WIFI CONECTADO!");
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("✗ ERRO: FALHA NA CONEXÃO WIFI!");
  }
}

void publishOTAStatus(String status, int progress = -1, String error = "") {
  StaticJsonDocument<200> doc;
  doc["status"] = status;
  doc["device_uuid"] = DEVICE_UUID;
  doc["timestamp"] = millis();
  
  if (progress >= 0) doc["progress"] = progress;
  if (error.length() > 0) doc["error"] = error;
  
  char buffer[200];
  serializeJson(doc, buffer);
  mqttClient.publish(TOPIC_STATUS, buffer);
}

void performOTA(String firmwareUrl) {
  Serial.println("\n=== INICIANDO OTA ===");
  Serial.print("URL: ");
  Serial.println(firmwareUrl);
  
  HTTPClient http;
  http.begin(firmwareUrl);
  
  int httpCode = http.GET();
  if (httpCode != 200) {
    Serial.print("Erro HTTP: ");
    Serial.println(httpCode);
    publishOTAStatus("ota_failed", -1, "HTTP error");
    http.end();
    return;
  }
  
  int contentLength = http.getSize();
  Serial.print("Tamanho: ");
  Serial.print(contentLength);
  Serial.println(" bytes");
  
  if (!Update.begin(contentLength)) {
    Serial.println("Erro: Sem espaço!");
    publishOTAStatus("ota_failed", -1, "No space");
    http.end();
    return;
  }
  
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
        Serial.print(progress);
        Serial.println("%");
        publishOTAStatus("ota_downloading", progress);
        lastProgress = progress;
      }
    }
    delay(1);
  }
  
  if (Update.end(true)) {
    if (Update.isFinished()) {
      Serial.println("✓ OTA CONCLUÍDA!");
      publishOTAStatus("ota_success");
      delay(3000);
      ESP.restart();
    }
  } else {
    Serial.println("✗ Erro na instalação");
    publishOTAStatus("ota_failed", -1, Update.errorString());
  }
  http.end();
}

void handleOTACommand(String payload) {
  StaticJsonDocument<300> doc;
  if (deserializeJson(doc, payload)) return;
  
  String action = doc["action"];
  if (action == "start") {
    String firmwareUrl = doc["firmware_url"].as<String>();
    otaInProgress = true;
    performOTA(firmwareUrl);
    otaInProgress = false;
  }
}

void handleConfigUpdate(String payload) {
  StaticJsonDocument<300> doc;
  if (deserializeJson(doc, payload)) return;
  
  bool changed = false;
  
  if (doc.containsKey("efficiency")) {
    efficiency = doc["efficiency"];
    changed = true;
  }
  if (doc.containsKey("calorific_value")) {
    calorific_value = doc["calorific_value"];
    changed = true;
  }
  if (doc.containsKey("sending_interval_sec")) {
    sending_interval_sec = doc["sending_interval_sec"];
    telemetryInterval = sending_interval_sec * 1000;
    changed = true;
  }
  
  if (changed) {
    Serial.println("✓ Configuração atualizada");
    StaticJsonDocument<100> statusDoc;
    statusDoc["status"] = "config_updated";
    statusDoc["device_uuid"] = DEVICE_UUID;
    char statusBuffer[100];
    serializeJson(statusDoc, statusBuffer);
    mqttClient.publish(TOPIC_STATUS, statusBuffer);
  }
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  
  Serial.print("📥 MQTT: ");
  Serial.println(topic);
  
  if (String(topic) == String(TOPIC_CONFIG)) {
    handleConfigUpdate(message);
  } else if (String(topic) == String(TOPIC_OTA)) {
    handleOTACommand(message);
  }
}

void connectMQTT() {
  while (!mqttClient.connected()) {
    Serial.print("Conectando MQTT...");
    if (mqttClient.connect(DEVICE_UUID)) {
      Serial.println(" OK!");
      
      StaticJsonDocument<100> statusDoc;
      statusDoc["status"] = "online";
      statusDoc["device_uuid"] = DEVICE_UUID;
      char statusBuffer[100];
      serializeJson(statusDoc, statusBuffer);
      mqttClient.publish(TOPIC_STATUS, statusBuffer);
      
      mqttClient.subscribe(TOPIC_CONFIG);
      mqttClient.subscribe(TOPIC_OTA);
    } else {
      Serial.println(" FALHOU!");
      delay(5000);
    }
  }
}

// ============================================
// NOTIFICAÇÃO DE ERRO CRÍTICO
// ============================================

void sendCriticalErrorNotification() {
  if (!mqttClient.connected()) return;
  
  StaticJsonDocument<200> doc;
  doc["status"] = "critical_error";
  doc["device_uuid"] = DEVICE_UUID;
  doc["timestamp"] = millis();
  doc["error_type"] = g_status;
  doc["temperature_ida"] = tempSaida;
  doc["temperature_retorno"] = tempEntrada;
  doc["delta_t"] = g_deltaT;
  doc["flow_rate_lpm"] = g_flow_rate_l_min;
  
  char buffer[200];
  serializeJson(doc, buffer);
  mqttClient.publish(TOPIC_STATUS, buffer);
  
  Serial.println("🚨 Notificação de erro crítico enviada ao servidor!");
}

// ============================================
// ENVIO DE TELEMETRIA REAL
// ============================================

void sendRealTelemetry() {
  if (otaInProgress || !mqttClient.connected()) return;
  
  // 🔴 BLOQUEIO: Não enviar telemetria se estiver em estado de ERRO (LED vermelho)
  if (hmiMonitor.getState() == ERROR) {
    static unsigned long lastErrorNotification = 0;
    unsigned long currentTime = millis();
    
    // Enviar notificação de erro a cada 30 segundos
    if (currentTime - lastErrorNotification >= 30000) {
      sendCriticalErrorNotification();
      lastErrorNotification = currentTime;
    }
    
    Serial.println("========================================");
    Serial.println("🔴 TELEMETRIA BLOQUEADA!");
    Serial.println("========================================");
    Serial.println("⚠️  Sistema em estado de ERRO");
    Serial.println("⚠️  Aguardando estabilização...");
    Serial.print("Status atual: ");
    Serial.println(g_status);
    Serial.println("----------------------------------------");
    Serial.println("Condições para voltar a enviar:");
    Serial.println("  • ΔT > 0°C");
    Serial.println("  • Temperatura ≤ 60°C");
    Serial.println("  • Vazão > 0 L/min");
    Serial.println("========================================\n");
    return;
  }
  
  messageCount++;
  
  // Calcular gás consumido baseado na energia
  float gas_m3 = g_energiaKWh / (calorific_value * efficiency);
  
  // Criar JSON com dados reais dos sensores
  StaticJsonDocument<300> doc;
  doc["temperature_ida"] = round(tempSaida * 100) / 100.0;
  doc["temperature_retorno"] = round(tempEntrada * 100) / 100.0;
  doc["flow_rate_lpm"] = round(g_flow_rate_l_min * 100) / 100.0;
  doc["calculated_kwh"] = round(g_energiaKWh * 10000) / 10000.0;
  doc["gas_m3"] = round(gas_m3 * 1000000) / 1000000.0;
  doc["power_kw"] = round(g_potenciaKW * 1000) / 1000.0;
  doc["delta_t"] = round(g_deltaT * 100) / 100.0;
  doc["status"] = g_status;
  
  char jsonBuffer[300];
  serializeJson(doc, jsonBuffer);
  
  if (mqttClient.publish(TOPIC_TELEMETRY, jsonBuffer)) {
    Serial.println("========================================");
    Serial.print("📤 TELEMETRIA #");
    Serial.print(messageCount);
    Serial.println(" ENVIADA");
    Serial.println("----------------------------------------");
    Serial.print("T_saida: ");
    Serial.print(tempSaida, 2);
    Serial.println(" °C");
    Serial.print("T_entrada: ");
    Serial.print(tempEntrada, 2);
    Serial.println(" °C");
    Serial.print("ΔT: ");
    Serial.print(g_deltaT, 2);
    Serial.println(" °C");
    Serial.print("Vazão: ");
    Serial.print(g_flow_rate_l_min, 2);
    Serial.println(" L/min");
    Serial.print("Potência: ");
    Serial.print(g_potenciaKW, 3);
    Serial.println(" kW");
    Serial.print("Energia: ");
    Serial.print(g_energiaKWh, 4);
    Serial.println(" kWh");
    Serial.print("Gás: ");
    Serial.print(gas_m3, 6);
    Serial.println(" m³");
    Serial.print("Status: ");
    Serial.println(g_status);
    Serial.println("========================================\n");
  }
}

// ============================================
// SETUP
// ============================================

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  Serial.println("\n\n========================================");
  Serial.println("  ESP32 - SENSORES + MQTT");
  Serial.println("========================================\n");
  
  // Montar tópicos MQTT
  snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
  snprintf(TOPIC_STATUS, sizeof(TOPIC_STATUS), "comgas/prototype/%s/status", DEVICE_UUID);
  snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", DEVICE_UUID);
  snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", DEVICE_UUID);
  
  // Inicializar LCD
  Wire.begin();
  lcd.init();
  lcd.backlight();
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Inicializando");
  lcd.setCursor(0, 1);
  lcd.print("Sistema...");
  
  // Inicializar sensores de temperatura
  sensorEntrada.begin();
  sensorSaida.begin();
  
  // Inicializar sensor de vazão
  pinMode(FLOW_SENSOR_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), countPulse, RISING);
  
  // Inicializar HMI (LED RGB e Buzzer)
  hmiMonitor.begin();
  
  // Conectar WiFi
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Conectando WiFi");
  connectWiFi();
  
  // Configurar MQTT
  if (WiFi.status() == WL_CONNECTED) {
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Conectando MQTT");
    mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
    mqttClient.setCallback(mqttCallback);
    connectMQTT();
  }
  
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Sistema Pronto!");
  delay(2000);
  lcd.clear();
  
  Serial.println("*** SISTEMA PRONTO ***\n");
}

// ============================================
// LOOP PRINCIPAL
// ============================================

void loop() {
  unsigned long current_time = millis();
  
  // Verificar botões
  hmiMonitor.checkButtonPress();
  displayControl.checkButton();
  
  // Verificar conexões
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }
  if (WiFi.status() == WL_CONNECTED && !mqttClient.connected()) {
    connectMQTT();
  }
  if (mqttClient.connected()) {
    mqttClient.loop();
  }
  
  // Leitura de vazão (200ms)
  if (current_time - last_flow_reading >= FLOW_INTERVAL) {
    noInterrupts();
    int current_pulses = pulse_count;
    pulse_count = 0;
    interrupts();

    float frequency = (float)current_pulses / (FLOW_INTERVAL / 1000.0);
    g_flow_rate_l_min = frequency / FLOW_CALIBRATION_FACTOR;
    float flow_volume_l = g_flow_rate_l_min * (FLOW_INTERVAL / 60000.0);
    total_liters += flow_volume_l;

    // Calcular potência e estado
    if (tempEntradaValida && tempSaidaValida && g_flow_rate_l_min > 0) {
      g_deltaT = tempSaida - tempEntrada;
      float vazaoLPS = g_flow_rate_l_min / 60.0;

      if (tempSaida > 60) {
        g_potenciaKW = (vazaoLPS * g_deltaT * 4184.0) / 1000.0;
        g_status = "URGENCIA";
        hmiMonitor.setState(ERROR);
      }
      else if (tempSaida > 55) {
        g_potenciaKW = (vazaoLPS * g_deltaT * 4184.0) / 1000.0;
        g_status = "ATENCAO T";
        hmiMonitor.setState(WARNING);
      }
      else if (g_deltaT <= 0) {
        g_potenciaKW = 0.0;
        g_status = "ERRO";
        hmiMonitor.setState(ERROR);
      } 
      else {
        g_potenciaKW = (vazaoLPS * g_deltaT * 4184.0) / 1000.0;
        if (g_deltaT < 5.0) {
          g_status = "AVISO DT";
          hmiMonitor.setState(WARNING);
        } else {
          g_status = "OK";
          hmiMonitor.setState(NORMAL);
        }
      }

      float horas = FLOW_INTERVAL / 3600000.0;
      g_energiaKWh += g_potenciaKW * horas;
      
    } else if (g_flow_rate_l_min <= 0) {
      g_potenciaKW = 0.0;
      g_deltaT = 0.0;
      g_status = "SEM VAZAO";
      hmiMonitor.setState(ERROR);
    } else {
      g_potenciaKW = 0.0;
      g_deltaT = 0.0;
      g_status = "ERR TEMP";
      hmiMonitor.setState(ERROR);
    }
    last_flow_reading = current_time;
  }
  
  // Leitura de temperatura (2s)
  if (current_time - last_temp_reading >= TEMP_INTERVAL) {
    sensorEntrada.requestTemperatures();
    sensorSaida.requestTemperatures();

    tempEntrada = sensorEntrada.getTempCByIndex(0);
    tempSaida = sensorSaida.getTempCByIndex(0);

    tempEntradaValida = (tempEntrada != DEVICE_DISCONNECTED_C);
    tempSaidaValida = (tempSaida != DEVICE_DISCONNECTED_C);

    last_temp_reading = current_time;
  }

  // Atualização do LCD (500ms)
  if (current_time - last_lcd_update >= LCD_UPDATE_INTERVAL && !hmiMonitor.isShowingMuteMessage()) {
    int screen_state = displayControl.getCurrentScreen();
    
    String linha0 = "", linha1 = "";
    switch (screen_state) {
      case 0:
        linha0 = "Vaz:" + String(g_flow_rate_l_min, 1) + "L/m";
        linha1 = "Pot:" + String(g_potenciaKW, 1) + "kW [" + g_status + "]";
        break;
      case 1:
        linha0 = "Saida:" + String(tempSaida, 1) + "C";
        linha1 = "Entra:" + String(tempEntrada, 1) + "C";
        break;
      case 2:
        linha0 = "DeltaT:" + String(g_deltaT, 1) + "C";
        linha1 = "Energ:" + String(g_energiaKWh, 3) + "kWh";
        break;
    }
    
    lcd.setCursor(0, 0);
    lcd.print(linha0);
    for(int i = linha0.length(); i < 16; i++) lcd.print(" ");
    
    lcd.setCursor(0, 1);
    lcd.print(linha1);
    for(int i = linha1.length(); i < 16; i++) lcd.print(" ");

    last_lcd_update = current_time;
  }

  // Envio de telemetria via MQTT
  if (current_time - lastTelemetrySend >= telemetryInterval) {
    if (WiFi.status() == WL_CONNECTED && mqttClient.connected()) {
      sendRealTelemetry();
      lastTelemetrySend = current_time;
    }
  }

  // Atualizar HMI (LED RGB + Buzzer)
  hmiMonitor.updateHMI();
  
  delay(10);
}
