// Código baseado no codigo.cpp que está funcionando
// Apenas sensor de temperatura de entrada (GPIO 16)

#include <OneWire.h>
#include <DallasTemperature.h>

// Definição de Pinos (igual ao codigo.cpp)
const int ONE_WIRE_BUS_PIN_ENTRADA = 16; // GPIO 16 como pino de dados para o sensor de temperatura de entrada

// Cria o objeto 'oneWireEntrada' para controlar o sensor de entrada conectado no pino ONE_WIRE_BUS_PIN_ENTRADA
OneWire oneWireEntrada(ONE_WIRE_BUS_PIN_ENTRADA); 
// Cria 'sensorEntrada' para ler a temperatura, usando o pino já controlado pelo 'oneWireEntrada'
DallasTemperature sensorEntrada(&oneWireEntrada); 

// Variáveis
unsigned long last_temp_reading = 0; // Marca tempo da última leitura de temperatura
const long TEMP_INTERVAL = 2000; // Intervalo de 2000ms (2s) para ler temperatura
float tempEntrada = 0; // Temperatura de entrada em °C
bool tempEntradaValida = false; // Indica se sensor de entrada está conectado e funcionando

void setup() {
  Serial.begin(9600); // Inicia comunicação serial a 9600 baud
  delay(1000); // Aguarda 1 segundo para estabilizar

  Serial.println("\n\n=== SENSOR TEMPERATURA ENTRADA ===");
  Serial.println("Inicializando...\n");

  sensorEntrada.begin(); // Inicializa sensor de temperatura de entrada

  Serial.println("\n*** SENSOR PRONTO ***\n");
}

void loop() {
  unsigned long current_time = millis(); // Pega tempo atual em ms desde que o ESP32 ligou
  
  // Executa a cada 2 segundos
  if (current_time - last_temp_reading >= TEMP_INTERVAL) {
    sensorEntrada.requestTemperatures(); // Solicita leitura do sensor de entrada

    tempEntrada = sensorEntrada.getTempCByIndex(0); // Lê temperatura do primeiro sensor no barramento

    tempEntradaValida = (tempEntrada != DEVICE_DISCONNECTED_C); // Verifica se sensor está conectado

    // Exibe dados no Serial Monitor para debug
    Serial.println("--------------------------------------------------");
    Serial.print("T_Entrada: ");
    Serial.print(tempEntradaValida ? String(tempEntrada, 2) : "ERRO"); // Mostra temperatura ou "ERRO"
    Serial.println(" °C");

    String status = tempEntradaValida ? "OK" : "ERRO";
    
    // Envia dados no formato do protocolo
    String dados = "TEMP_IDA:" + String(tempEntrada, 2) + ":" + status;
    Serial.println(dados);
    Serial.println("--------------------------------------------------\n");

    last_temp_reading = current_time; // Atualiza tempo da última leitura
  }
}   