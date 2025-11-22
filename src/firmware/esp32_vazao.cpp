#include <Arduino.h>

// Configuração do sensor de vazão
#define FLOW_SENSOR_PIN 19
#define PULSOS_POR_LITRO 450.0

volatile unsigned long pulseCount = 0;
unsigned long volumeTotal = 0;
unsigned long lastTime = 0;

void IRAM_ATTR pulseCounter() {
  pulseCount++;
}

void setup() {
  Serial.begin(9600);
  
  pinMode(FLOW_SENSOR_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), pulseCounter, FALLING);
  
  lastTime = millis();
  delay(1000);
}

void loop() {
  unsigned long currentTime = millis();
  unsigned long elapsedTime = currentTime - lastTime;
  
  if (elapsedTime >= 1000) {
    // Desabilita interrupção para leitura segura
    detachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN));
    
    // Calcula vazão em L/min
    float flowRate = (pulseCount / PULSOS_POR_LITRO) * (60000.0 / elapsedTime);
    
    // Calcula volume em mL
    float volumeMl = (pulseCount / PULSOS_POR_LITRO) * 1000.0;
    volumeTotal += volumeMl;
    
    // Define status
    String status = "OK";
    if (flowRate < 0.5) {
      status = "BAIXO";
    } else if (flowRate > 10.0) {
      status = "ALTO";
    }
    
    // Envia dados pelo Serial (UART)
    String dados = "VAZAO:" + String(flowRate, 2) + ":" + String(volumeTotal) + ":" + status;
    Serial.println(dados);
    
    // Reset para próxima medição
    pulseCount = 0;
    lastTime = currentTime;
    
    // Reabilita interrupção
    attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), pulseCounter, FALLING);
  }
  
  delay(100);
}
