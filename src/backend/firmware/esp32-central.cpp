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

  // Enum de status do dispositivo (declarado antes de ser usado)
  enum DeviceStatus { STATUS_OK, STATUS_TIMEOUT, STATUS_INCONSISTENCY, STATUS_OFFLINE };

  // Timeout de sensores e flag offline
  const unsigned long TIMEOUT_MS = 10000;
  bool offlineFlag = false;
  const int BTN_MUTE = 33;
  int lcdView = 0;
  bool muteBuzzer = false;
  unsigned long muteBuzzerTimestamp = 0;                    // Quando o buzzer foi silenciado
  const unsigned long MUTE_DURATION_MS = 300000;            // 5 minutos de silenciamento
  int lastBtnMute = HIGH;
  unsigned long lastDebounceMute = 0;
  const unsigned long debounceMs = 50;
  unsigned long beepUntil = 0;
  unsigned long lastLcdChange = 0;
  const unsigned long LCD_ROTATION_MS = 10000;              // 10 segundos
  unsigned long errorStartTime = 0;                         // Quando o erro comecou
  DeviceStatus lastErrorStatus = STATUS_OK;                 // Ultimo status de erro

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

  void connectWiFi() {
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    
    // Exibir mensagem no LCD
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
    
    // Exibir sucesso no LCD
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("WiFi Conectado");
    lcd.setCursor(0, 1);
    lcd.print(WiFi.localIP());
    delay(2000); // Mostrar por 2 segundos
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

      Serial.println("Telemetria recebida:");
      Serial.println(topic);
      Serial.print("Temp Ida: "); if (!isnan(tempIda)) { Serial.print(tempIda); Serial.print(" C"); } else Serial.print("N/A");
      Serial.print(" | Temp Retorno: "); if (!isnan(tempVolta)) { Serial.print(tempVolta); Serial.print(" C"); } else Serial.print("N/A");
      Serial.print(" | Vazao: "); if (!isnan(vazao)) { Serial.print(vazao); Serial.println(" L/min"); } else Serial.println("N/A");
      return;
    }
    // Config para este dispositivo
    if (strcmp(topic, TOPIC_CONFIG) == 0) {
      Serial.println("Mensagem de configuracao recebida");
      
      StaticJsonDocument<256> ack;
      ack["device_uuid"] = DEVICE_UUID;
      ack["timestamp"] = millis();
      
      if (err) {
        ack["ok"] = false;
        ack["error"] = "parse_error";
        Serial.println("ERRO: Falha ao parsear JSON de configuracao");
      } else {
        // Processar intervalo de envio com validacao
        if (doc.containsKey("sending_interval_sec")) {
          int s = doc["sending_interval_sec"];
          if (s >= 1 && s <= 3600) {
            sending_interval_sec = s;
            ack["sending_interval_sec"] = sending_interval_sec;
            Serial.print("Intervalo de envio atualizado: ");
            Serial.print(sending_interval_sec);
            Serial.println(" segundos");
          } else {
            Serial.print("AVISO: Intervalo de envio invalido (");
            Serial.print(s);
            Serial.print("), mantendo ");
            Serial.println(sending_interval_sec);
          }
        }
        
        // Nota: ESP32 central nao tem reading_interval_sec proprio
        // Ele apenas consolida dados recebidos dos sensores
        // Se reading_interval_sec for enviado, sera ignorado
        if (doc.containsKey("reading_interval_sec")) {
          Serial.println("AVISO: reading_interval_sec ignorado (ESP32 central nao le sensores diretamente)");
        }
        
        ack["ok"] = true;
      }
      
      char out[256];
      size_t n = serializeJson(ack, out);
      if (!mqttClient.publish(TOPIC_STATUS, out, n)) { 
        Serial.println("ERRO: Falha ao publicar ACK de config"); 
      } else {
        Serial.println("ACK de configuracao enviado");
      }
    }
    else { 
      Serial.print("Mensagem ignorada de topico: "); 
      Serial.println(topic); 
    }
  }

  // Variáveis de status (enum já declarado acima)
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

  /**
   * Inicia beep do buzzer com verificacao de mute temporario
   * Se o buzzer foi silenciado mas o erro persiste por muito tempo,
   * o buzzer volta a apitar para alertar o usuario
   */
  void beepStart(unsigned int freq = 2000, unsigned int ms = 150) {
    unsigned long now = millis();
    
    // Verificar se o mute expirou (erro persistiu por muito tempo)
    if (muteBuzzer && (now - muteBuzzerTimestamp > MUTE_DURATION_MS)) {
      Serial.println("AVISO: Mute expirado - Erro persiste ha mais de 5 minutos");
      Serial.println("Buzzer reativado automaticamente");
      muteBuzzer = false;  // Reativar buzzer
    }
    
    if (muteBuzzer) return;
    
    tone(BUZZER_PIN, freq, ms);
    beepUntil = millis() + ms;
  }

  void updateIndicators(DeviceStatus st) {
    unsigned long now = millis();
    
    // Rastrear quando um erro comeca
    if (st != STATUS_OK && lastStatus == STATUS_OK) {
      errorStartTime = now;
      lastErrorStatus = st;
      Serial.println("ALERTA: Erro detectado - Iniciando contagem de tempo");
    }
    
    // Se o erro foi resolvido, resetar mute
    if (st == STATUS_OK && lastStatus != STATUS_OK) {
      if (muteBuzzer) {
        Serial.println("INFO: Erro resolvido - Resetando mute do buzzer");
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
    
    // Mostrar indicador de mute se buzzer estiver silenciado
    if (muteBuzzer && st != STATUS_OK) {
      unsigned long now = millis();
      unsigned long timeRemaining = MUTE_DURATION_MS - (now - muteBuzzerTimestamp);
      
      // Se faltam menos de 1 minuto, mostrar aviso
      if (timeRemaining < 60000) {
        lcd.setCursor(0, 0);
        lcd.print("MUTE: <1min");
        lcd.setCursor(0, 1);
        lcd.print("Buzzer reativa");
        return;
      }
    }
    
    if (lcdView == 0) {
      // Tela 1: Temp Ida, Temp Ret e Vazão
      lcd.setCursor(0, 0);
      lcd.print("I:");
      if (!isnan(tempIda)) {
        lcd.print(String(tempIda, 1));
      } else {
        lcd.print("--");
      }
      lcd.print("C R:");
      if (!isnan(tempVolta)) {
        lcd.print(String(tempVolta, 1));
      } else {
        lcd.print("--");
      }
      lcd.print("C");
      
      lcd.setCursor(0, 1);
      lcd.print("Vazao:");
      if (!isnan(vazao)) {
        lcd.print(String(vazao, 1));
        lcd.print("L/min");
      } else {
        lcd.print("--");
      }
      
      // Indicador de mute no canto direito se ativo
      if (muteBuzzer && st != STATUS_OK) {
        lcd.setCursor(15, 1);
        lcd.print("M");
      }
    } else {
      // Tela 2: Apenas Energia em kWh
      float lpm = isnan(vazao) ? 0.0f : vazao;
      float deltaT = (isnan(tempIda) || isnan(tempVolta)) ? 0.0f : max(0.0f, tempIda - tempVolta);
      float pkw = (lpm / 60.0f) * 4.186f * deltaT;
      float ekwh = pkw * ((float)sending_interval_sec / 3600.0f);
      
      lcd.setCursor(0, 0);
      lcd.print("Energia:");
      
      lcd.setCursor(0, 1);
      lcd.print(String(ekwh, 4));
      lcd.print(" kWh");
      
      // Indicador de mute no canto direito se ativo
      if (muteBuzzer && st != STATUS_OK) {
        lcd.setCursor(15, 1);
        lcd.print("M");
      }
    }
  }

  void connectMQTT() {
    mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
    mqttClient.setCallback(handleMessage);
    
    // Exibir mensagem no LCD
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Conectando MQTT");
    lcd.setCursor(0, 1);
    lcd.print("Broker...");
    
    while (!mqttClient.connected()) {
      String cid = String(DEVICE_UUID) + String("_") + String(millis());
      Serial.print("Conectando MQTT...");
      if (mqttClient.connect(cid.c_str())) {
        snprintf(TOPIC_TELEMETRY, sizeof(TOPIC_TELEMETRY), "comgas/prototype/%s/telemetry", DEVICE_UUID);
        snprintf(TOPIC_CONFIG, sizeof(TOPIC_CONFIG), "comgas/prototype/%s/config", DEVICE_UUID);
        snprintf(TOPIC_STATUS, sizeof(TOPIC_STATUS), "comgas/prototype/%s/status", DEVICE_UUID);
        snprintf(TOPIC_OTA, sizeof(TOPIC_OTA), "comgas/prototype/%s/ota", DEVICE_UUID);
        snprintf(SENSOR_IDA, sizeof(SENSOR_IDA), "%s-sensorTempIda", DEVICE_UUID);
        snprintf(SENSOR_VOLTA, sizeof(SENSOR_VOLTA), "%s-sensorTempVolta", DEVICE_UUID);
        snprintf(SENSOR_VAZAO, sizeof(SENSOR_VAZAO), "%s-sensorVazao", DEVICE_UUID);
        if (!mqttClient.subscribe("comgas/prototype/+/telemetry")) Serial.println("Falha subscribe wildcard telemetry");
        if (!mqttClient.subscribe(TOPIC_CONFIG)) Serial.println("Falha subscribe config");
        if (!mqttClient.subscribe(TOPIC_OTA)) Serial.println("Falha subscribe ota");
        
        Serial.println("MQTT conectado");
        Serial.print("Topico telemetry: "); Serial.println(TOPIC_TELEMETRY);
        Serial.print("Topico status: "); Serial.println(TOPIC_STATUS);
        Serial.print("Topico config: "); Serial.println(TOPIC_CONFIG);
        Serial.print("Topico ota: "); Serial.println(TOPIC_OTA);
        
        // Exibir sucesso no LCD
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("Conectado ao");
        lcd.setCursor(0, 1);
        lcd.print("Broker MQTT");
        delay(2000); // Mostrar por 2 segundos
        
        break;
      }
      else { 
        Serial.print(" falhou, estado="); 
        Serial.println(mqttClient.state()); 
      }
      delay(1000);
    }
  }

  void publishConsolidated() {
    // Calcular energia térmica (kWh)
    float lpm = isnan(vazao) ? 0.0f : vazao;
    float deltaT = (isnan(tempIda) || isnan(tempVolta)) ? 0.0f : max(0.0f, tempIda - tempVolta);
    float pkw = (lpm / 60.0f) * 4.186f * deltaT;
    float ekwh = pkw * ((float)sending_interval_sec / 3600.0f);
    
    // Payload simplificado - Backend calcula o gás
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
      Serial.println("Falha ao publicar telemetria consolidada"); 
    } else {
      Serial.println("Telemetria consolidada enviada:");
      Serial.print("  Temp Ida: "); Serial.print(tempIda); Serial.println(" C");
      Serial.print("  Temp Retorno: "); Serial.print(tempVolta); Serial.println(" C");
      Serial.print("  Vazao: "); Serial.print(vazao); Serial.println(" L/min");
      Serial.print("  Energia: "); Serial.print(ekwh, 4); Serial.println(" kWh");
    }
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
    Serial.println("\n\n========================================");
    Serial.println("   ESP32 CENTRAL - INICIALIZACAO");
    Serial.println("========================================");
    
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
    pinMode(BTN_MUTE, INPUT_PULLUP);

    connectWiFi();
    connectMQTT();
    Serial.println("\nStatus: CENTRAL PRONTA");
    Serial.println("Modo: OPERACIONAL\n");
  }

  void loop() {
    if (WiFi.status() != WL_CONNECTED) { offlineFlag = true; }
    if (!mqttClient.connected()) { offlineFlag = true; connectMQTT(); return; }
    offlineFlag = false;
    mqttClient.loop();
    unsigned long now = millis();
    if (now - lastPublish >= (unsigned long)sending_interval_sec * 1000) {
      // Verifica se os dados são válidos (não NAN)
      bool hasValidTempIda = !isnan(tempIda);
      bool hasValidTempVolta = !isnan(tempVolta);
      bool hasValidVazao = !isnan(vazao);
      
      // Verifica timeout: se já recebeu dados antes mas parou de receber
      bool timeoutTempIda = lastTempIdaTs > 0 && (now - lastTempIdaTs > TIMEOUT_MS);
      bool timeoutTempVolta = lastTempVoltaTs > 0 && (now - lastTempVoltaTs > TIMEOUT_MS);
      bool timeoutVazao = lastVazaoTs > 0 && (now - lastVazaoTs > TIMEOUT_MS);
      
      // Verifica se nunca recebeu dados (após tempo de inicialização)
      bool neverReceivedData = (lastTempIdaTs == 0 || lastTempVoltaTs == 0 || lastVazaoTs == 0) && (now > 30000);
      
      bool timeout = timeoutTempIda || timeoutTempVolta || timeoutVazao || neverReceivedData;
      bool inconsistency = (hasValidTempIda && hasValidTempVolta && tempVolta > tempIda);
      bool missingData = !hasValidTempIda || !hasValidTempVolta || !hasValidVazao;
      
      if (timeout || missingData) {
        currentStatus = STATUS_TIMEOUT;
        
        // Resetar valores para NAN quando houver timeout
        // Isso evita que valores antigos sejam mantidos na memoria
        if (timeoutTempIda) {
          Serial.println("AVISO: Resetando temperatura ida (timeout)");
          tempIda = NAN;
        }
        if (timeoutTempVolta) {
          Serial.println("AVISO: Resetando temperatura retorno (timeout)");
          tempVolta = NAN;
        }
        if (timeoutVazao) {
          Serial.println("AVISO: Resetando vazao (timeout)");
          vazao = NAN;
        }
        
        // Envia apenas mensagem de erro, SEM enviar telemetria com zeros
        StaticJsonDocument<256> st; 
        st["device_uuid"] = DEVICE_UUID; 
        st["timestamp"] = millis(); 
        st["error"] = neverReceivedData ? "no_sensor_data" : "timeout_sensor";
        if (timeoutTempIda || !hasValidTempIda) st["sensor_id"] = SENSOR_IDA; 
        else if (timeoutTempVolta || !hasValidTempVolta) st["sensor_id"] = SENSOR_VOLTA; 
        else if (timeoutVazao || !hasValidVazao) st["sensor_id"] = SENSOR_VAZAO;
        char b[256]; 
        size_t m = serializeJson(st, b); 
        mqttClient.publish(TOPIC_STATUS, b, m);
        Serial.print("ERRO: ");
        Serial.print(neverReceivedData ? "Sem dados dos sensores" : "Timeout de sensores");
        Serial.println(" - Telemetria NAO enviada");
      } else if (inconsistency) {
        currentStatus = STATUS_INCONSISTENCY;
        // Envia apenas mensagem de erro, SEM enviar telemetria
        StaticJsonDocument<256> st; 
        st["device_uuid"] = DEVICE_UUID; 
        st["timestamp"] = millis(); 
        st["error"] = "temp_return_gt_supply"; 
        st["sensor_id"] = SENSOR_VOLTA; 
        char b[256]; 
        size_t m = serializeJson(st, b); 
        mqttClient.publish(TOPIC_STATUS, b, m);
        Serial.println("ERRO: Temperatura retorno maior que ida - Telemetria NAO enviada");
      } else {
        currentStatus = STATUS_OK;
        // Só envia telemetria quando está OK e tem dados válidos
        publishConsolidated();
        Serial.println("STATUS: OK - Telemetria enviada com sucesso");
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
    
    // Rotação automática do LCD a cada 10 segundos (2 telas)
    if (now - lastLcdChange >= LCD_ROTATION_MS) {
      lcdView = (lcdView + 1) % 2;
      lcdRefresh(currentStatus);
      lastLcdChange = now;
    }
    
    // Atualizar LCD se status mudou
    if (currentStatus != lastStatus) { 
      lcdRefresh(currentStatus); 
      lastStatus = currentStatus; 
    }
    
    // Botão de mute do buzzer com timeout
    int curMute = digitalRead(BTN_MUTE);
    if (lastBtnMute == HIGH && curMute == LOW && (now - lastDebounceMute) > debounceMs) { 
      muteBuzzer = !muteBuzzer; 
      
      if (muteBuzzer) {
        // Silenciar buzzer e registrar timestamp
        noTone(BUZZER_PIN);
        digitalWrite(BUZZER_PIN, LOW);
        beepUntil = 0;
        muteBuzzerTimestamp = now;
        
        Serial.println("INFO: Buzzer silenciado pelo usuario");
        Serial.print("Buzzer sera reativado automaticamente em ");
        Serial.print(MUTE_DURATION_MS / 60000);
        Serial.println(" minutos se o erro persistir");
      } else {
        // Reativar buzzer manualmente
        muteBuzzerTimestamp = 0;
        Serial.println("INFO: Buzzer reativado pelo usuario");
      }
      
      lcdRefresh(currentStatus); 
      lastDebounceMute = now; 
    }
    lastBtnMute = curMute;
  }


