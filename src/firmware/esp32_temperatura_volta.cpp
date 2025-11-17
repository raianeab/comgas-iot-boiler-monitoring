// Código baseado no codigo.cpp que está funcionando
// Apenas sensor de temperatura de saída (GPIO 18)

#include <OneWire.h>
#include <DallasTemperature.h>

// Definição de Pinos (igual ao codigo.cpp)
const int ONE_WIRE_BUS_PIN_SAIDA = 18; // GPIO 18 como pino de dados para o sensor de temperatura de saída
const int BUZZER_PIN = 25; // GPIO 25 gera sinal PWM para o buzzer

// Cria o objeto 'oneWireSaida' para controlar o sensor de saída conectado no pino ONE_WIRE_BUS_PIN_SAIDA
OneWire oneWireSaida(ONE_WIRE_BUS_PIN_SAIDA); 
// Cria 'sensorSaida' para ler a temperatura, usando o pino já controlado pelo 'oneWireSaida'
DallasTemperature sensorSaida(&oneWireSaida); 

// Variáveis
unsigned long last_temp_reading = 0; // Marca tempo da última leitura de temperatura
const long TEMP_INTERVAL = 2000; // Intervalo de 2000ms (2s) para ler temperatura
float tempSaida = 0; // Temperatura de saída em °C
bool tempSaidaValida = false; // Indica se sensor de saída está conectado e funcionando

void setup() {
  Serial.begin(9600); // Inicia comunicação serial a 9600 baud
  delay(1000); // Aguarda 1 segundo para estabilizar

  Serial.println("\n\n=== SENSOR TEMPERATURA SAIDA ===");
  Serial.println("Inicializando...\n");

  pinMode(BUZZER_PIN, OUTPUT); // Configura pino do buzzer como saída
  sensorSaida.begin(); // Inicializa sensor de temperatura de saída

  Serial.println("\n*** SENSOR PRONTO ***\n");
}

void loop() {
  unsigned long current_time = millis(); // Pega tempo atual em ms desde que o ESP32 ligou
  
  // Executa a cada 2 segundos
  if (current_time - last_temp_reading >= TEMP_INTERVAL) {
    sensorSaida.requestTemperatures(); // Solicita leitura do sensor de saída

    tempSaida = sensorSaida.getTempCByIndex(0); // Lê temperatura do primeiro sensor no barramento

    tempSaidaValida = (tempSaida != DEVICE_DISCONNECTED_C); // Verifica se sensor está conectado

    String status = "OK";
    
    // Controle do buzzer baseado na temperatura (igual ao codigo.cpp)
    if (!tempSaidaValida) {
      status = "ERRO";
      digitalWrite(BUZZER_PIN, LOW);
    } else if (tempSaida > 60) { // Temperatura crítica > 60°C
      status = "CRITICO";
      digitalWrite(BUZZER_PIN, HIGH);
    } else if (tempSaida > 55) { // Temperatura alta > 55°C
      status = "ALERTA";
      digitalWrite(BUZZER_PIN, LOW);
    } else {
      status = "OK";
      digitalWrite(BUZZER_PIN, LOW);
    }

    // Exibe dados no Serial Monitor para debug
    Serial.println("--------------------------------------------------");
    Serial.print("T_Saida: ");
    Serial.print(tempSaidaValida ? String(tempSaida, 2) : "ERRO"); // Mostra temperatura ou "ERRO"
    Serial.println(" °C");
    
    // Envia dados no formato do protocolo
    String dados = "TEMP_VOLTA:" + String(tempSaida, 2) + ":" + status;
    Serial.println(dados);
    Serial.println("--------------------------------------------------\n");

    last_temp_reading = current_time; // Atualiza tempo da última leitura
  }
}
