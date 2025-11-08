// Bibliotecas necessárias:
#include <OneWire.h> // Biblioteca para comunicar com dispositivos usando o protocolo 1-Wire (os sensores de temperatura são um exemplo que usam essa comunicação)
#include <DallasTemperature.h> // Biblioteca para leitura da temperatura dos sensores de temperatura da família Dallas/Maxim
#include <Wire.h> // Biblioteca para comunicação I2C, usada pelo display LCD
#include <LiquidCrystal_I2C.h> // Biblioteca para simplificar conexão com LCD usando as entradas SDA e SCL

// Definição de Pinos:
const int ONE_WIRE_BUS_PIN_ENTRADA = 16; // GPIO 16 como pino de dados para o sensor de temperatura de entrada
const int ONE_WIRE_BUS_PIN_SAIDA = 18;  // GPIO 18 como pino de dados para o sensor de temperatura de saída
const int FLOW_SENSOR_PIN = 19;  // GPIO 19 para o sensor de vazão de água YF-S201

const int RED_PIN = 13; // GPIO 13 controla o LED vermelho do RGB
const int GREEN_PIN = 12; // GPIO 12 controla o LED vermelho do RGB
const int BLUE_PIN = 14;  // GPIO 14 controla o LED vermelho do RGB

const int BUZZER_PIN = 25; // GPIO 25 gera sinal PWM para o buzzer (sinal PMW é uma simulação de uma "onda sonora")
const int BUTTON_PIN = 26; // GPIO 26 lê o botão MUTE do buzzer
const int BUTTON_DISPLAY_PIN = 27; // GPIO 27 lê o botão de trocar telas do LCD

// Define resolução de 8 bits para o PWM do buzzer, é o controle da intensidade do som
const int BUZZER_RESOLUTION = 8;

// Inicializa um objeto chamado 'lcd' com a funcionalidade LiquidCrystal_I2C da biblioteca com os parâmetros:
// Endereço I2C do display | 16 colunas | 2 linhas
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Cria o objeto 'oneWireEntrada/Saída' para controlar o sensor de entrada/saída conectado no pino ONE_WIRE_BUS_PIN_ENTRADA/SAÍDA
OneWire oneWireEntrada(ONE_WIRE_BUS_PIN_ENTRADA); 
OneWire oneWireSaida(ONE_WIRE_BUS_PIN_SAIDA); 
// Cria 'sensorEntrada/Saída' para ler a temperatura, usando o pino já controlado pelo 'oneWireEntrada/Saída'
DallasTemperature sensorEntrada(&oneWireEntrada); 
DallasTemperature sensorSaida(&oneWireSaida); 

// Enumeração de Estados:
enum DeviceState { // Enum cria um tipo de dado com valores fixos e nomeados para os 3 estados do sistema
  NORMAL,   // Sistema funcionando corretamente (ΔT ≥ 5°C, vazão > 0)
  WARNING,  // Atenção: diferença de temperatura baixa (0 < ΔT < 5°C)
  ERROR     // Erro: temperatura inválida (ΔT ≤ 0) ou sem vazão
};

// Classe de Monitoramento de Status Interface Homem-Máquina (HMI)) que controla LED RGB, buzzer e botão de silenciar com base no estado do sistema
class StatusMonitor {
private: // Variáveis e funções privadas que só podem ser usadas dentro da classe
  DeviceState _currentState; // Armazena o estado atual (NORMAL, WARNING ou ERROR)
  unsigned long _lastBlinkTime; // Marca o tempo da última piscada do LED - para controlar intervalo
  unsigned long _lastBeepTime; // Marca o tempo do último beep do buzzer
  unsigned long _buttonPressStartTime; // Marca quando o botão começou a ser pressionado
  bool _ledState; // Estado atual do LED - true=aceso, false=apagado
  bool _buzzerMuted; // Indica se o buzzer foi silenciado pelo usuário
  bool _buttonWasPressed; // Indica se o botão estava pressionado no ciclo anterior
  bool _beepActive; // Indica se o beep está ativo no momento - usado no modo WARNING
  bool _showingMuteMessage; // Nova variável para controlar exibição da mensagem de mute no LCD

  // Define a cor do LED RGB combinando os 3 LEDs
  void _setLedColor(int red, int green, int blue) {
    digitalWrite(RED_PIN, red > 0 ? HIGH : LOW); // Liga LED vermelho se red > 0
    digitalWrite(GREEN_PIN, green > 0 ? HIGH : LOW); // Liga LED verde se green > 0
    digitalWrite(BLUE_PIN, blue > 0 ? HIGH : LOW); // Liga LED azul se blue > 0
  }

  // Toca um tom no buzzer com a frequência especificada
  void _playTone(int frequency) {
    ledcWriteTone(BUZZER_PIN, frequency); // Gera onda PWM com a frequência desejada
  }

  // Para o som do buzzer
  void _stopTone() {
    ledcWriteTone(BUZZER_PIN, 0); // Frequência 0 = sem som
  }

public: // Funções públicas que podem ser chamadas de fora da classe

  StatusMonitor() {   // Construtor inicializa todas as variáveis quando o objeto é criado
    _currentState = NORMAL; // Começa no estado NORMAL
    _lastBlinkTime = 0; // Reseta contadores de tempo
    _lastBeepTime = 0; // Contador de beep é 0
    _buttonPressStartTime = 0; // Quantas vezes o botão foi pressionado começa em 0
    _ledState = false; // LED começa apagado
    _buzzerMuted = false; // Buzzer não silenciado
    _buttonWasPressed = false; // Botão não pressionado
    _beepActive = false; // Beep inativo
    _showingMuteMessage = false; // Inicializa como falso
  }

  // Configura os pinos e inicializa o PWM do buzzer
  void begin() {
    pinMode(RED_PIN, OUTPUT); // Configura pino do LED vermelho como saída
    pinMode(GREEN_PIN, OUTPUT); // Configura pino do LED verde como saída
    pinMode(BLUE_PIN, OUTPUT); // Configura pino do LED azul como saída
    pinMode(BUTTON_PIN, INPUT_PULLUP); // Configura botão MUTE como entrada com resistor pull-up interno
    pinMode(BUTTON_DISPLAY_PIN, INPUT_PULLUP); // Configura botão DISPLAY como entrada com pull-up
    
    // Configura PWM do buzzer: pino 25, frequência 1000Hz, resolução 8 bits
    if (!ledcAttach(BUZZER_PIN, 1000, BUZZER_RESOLUTION)) {
      Serial.println("ERRO: Falha ao configurar PWM no buzzer!"); // Mostra erro se falhar
    } else {
      Serial.println("Buzzer PWM configurado com sucesso!"); // Confirma sucesso
    }
    
    // Mostra configuração dos pinos no Serial Monitor para debug
    Serial.println("\n=== CONFIGURACAO DE PINOS ===");
    Serial.print("Buzzer no GPIO: ");
    Serial.println(BUZZER_PIN);
    Serial.print("Botao MUTE no GPIO: ");
    Serial.println(BUTTON_PIN);
    Serial.print("Botao DISPLAY no GPIO: ");
    Serial.println(BUTTON_DISPLAY_PIN);
    Serial.println("=============================\n");
    
    // Testa o estado inicial dos botões para verificar se estão conectados corretamente
    Serial.println("TESTE INICIAL DOS BOTOES:");
    Serial.print("GPIO ");
    Serial.print(BUTTON_PIN);
    Serial.print(" (MUTE): ");
    Serial.println(digitalRead(BUTTON_PIN) == HIGH ? "HIGH (normal)" : "LOW (pressionado?)");
    
    Serial.print("GPIO ");
    Serial.print(BUTTON_DISPLAY_PIN);
    Serial.print(" (DISPLAY): ");
    Serial.println(digitalRead(BUTTON_DISPLAY_PIN) == HIGH ? "HIGH (normal)" : "LOW (pressionado?)");
    Serial.println();
  }

  // Muda o estado do sistema e reseta variáveis de controle
  void setState(DeviceState newState) {
    if (_currentState == newState) return; // Não faz nada se o estado é o mesmo
    
    _currentState = newState; // Atualiza para o novo estado
    _lastBlinkTime = 0; // Reseta temporizadores para o novo estado começar corretamente
    _lastBeepTime = 0;
    _ledState = false; // Reseta estado do LED
    _beepActive = false; // Desativa beep
    
    // Reativa o buzzer quando muda para estado de alerta
    if (_currentState == ERROR || _currentState == WARNING) {
      _buzzerMuted = false; // Permite o buzzer tocar novamente
    }
    
    // Desliga o buzzer e reseta flag quando volta ao normal
    if (_currentState == NORMAL) { 
      _stopTone(); // Para o som
      _buzzerMuted = false; // Reseta flag de silenciado
    }
    
    // Mostra mudança de estado no Serial Monitor
    Serial.print(">>> HMI Estado: ");
    if (_currentState == NORMAL) Serial.println("NORMAL");
    else if (_currentState == WARNING) Serial.println("ATENCAO");
    else Serial.println("ERRO");
  }

  // função pública para verificar se está mostrando mensagem de mute
  bool isShowingMuteMessage() {
    return _showingMuteMessage;
  }

  // Verifica se o botão MUTE foi pressionado e controla o silenciamento do buzzer
  void checkButtonPress() {
    bool buttonPressed = (digitalRead(BUTTON_PIN) == LOW); // LOW = botão pressionado
    
    // Mostra mudanças de estado do botão no Serial Monitor
    static bool lastDebugState = HIGH; // Variável estática mantém valor entre chamadas
    if (buttonPressed != (lastDebugState == LOW)) {
      Serial.print("[BOTAO MUTE GPIO ");
      Serial.print(BUTTON_PIN);
      Serial.print("] Estado: ");
      Serial.println(buttonPressed ? "PRESSIONADO" : "SOLTO");
      lastDebugState = buttonPressed ? LOW : HIGH;
    }
    
    // Botão acabou de ser pressionado
    if (buttonPressed && !_buttonWasPressed) {
      _buttonPressStartTime = millis(); // Marca o tempo inicial
      _buttonWasPressed = true; // Atualiza flag
      _showingMuteMessage = true; // Ativa flag para mostrar mensagem no LCD
      
      // Mostra mensagem no LCD
      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("Segure por 3s");
      lcd.setCursor(0, 1);
      lcd.print("para silenciar");
      Serial.println(">>> Botao MUTE pressionado - segure por 5 segundos para silenciar");
    } 
    // Botão continua pressionado - verifica há quanto tempo
    else if (buttonPressed && _buttonWasPressed) {
      unsigned long pressDuration = millis() - _buttonPressStartTime; // Calcula duração
      
      // Mostra progresso no Serial Monitor a cada segundo
      static unsigned long lastProgressPrint = 0;
      if (millis() - lastProgressPrint >= 1000) {
        Serial.print("Segurando botao MUTE por ");
        Serial.print(pressDuration / 1000); // Converte ms para segundos
        Serial.println(" segundos...");
        lastProgressPrint = millis();
      }

      // Silencia o buzzer após 3 segundos
      if (pressDuration >= 3000 && !_buzzerMuted) {
        _buzzerMuted = true; // Marca como silenciado
        _stopTone(); // Para o som

        // Mostra confirmação no LCD
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("Buzzer");
        lcd.setCursor(0, 1);
        lcd.print("Silenciado!");
        delay(1500); // Mostra mensagem por 1.5 segundos
        lcd.clear();

        Serial.println("*** BUZZER SILENCIADO! ***");
      }
    }
    // Botão foi solto
    else if (!buttonPressed && _buttonWasPressed) {
      _buttonWasPressed = false; // Reseta flag
      _showingMuteMessage = false; // Desativa flag quando solta o botão
      lcd.clear(); // Limpa LCD para voltar às informações normais
      Serial.println(">>> Botao MUTE solto");
    }
  }

  // Retorna o estado atual do sistema (usado por outras partes do código)
  DeviceState getState() { 
    return _currentState;
  }

  // Atualiza LED RGB e buzzer de acordo com o estado atual (chamado no loop)
  void updateHMI() {
    unsigned long currentTime = millis(); // Pega o tempo atual em milissegundos
    
    switch (_currentState) { // Executa ações diferentes para cada estado
      case NORMAL: // Estado normal: LED verde, buzzer desligado
        _setLedColor(0, 255, 0); // Verde (R=0, G=255, B=0)
        _stopTone(); // Garante que o buzzer está desligado
        _beepActive = false;
        break;
        
      case WARNING: // Estado de atenção: LED amarelo piscando, buzzer beep rítmico
        // Pisca o LED a cada 500ms
        if (currentTime - _lastBlinkTime >= 500) {
          _lastBlinkTime = currentTime; // Atualiza último tempo de piscar
          _ledState = !_ledState; // Inverte estado (aceso <-> apagado)
          if (_ledState) {
            _setLedColor(255, 255, 0); // Amarelo
          } else {
            _setLedColor(0, 0, 0); // Apagado
          }
        }
        
        // Controla beep rítmico (150ms ligado a cada 2 segundos)
        if (!_buzzerMuted) { // Só toca se não foi silenciado
          if (!_beepActive && (currentTime - _lastBeepTime >= 2000)) {
            _playTone(700); // Liga beep em 700Hz
            _beepActive = true;
            _lastBeepTime = currentTime;
          } 
          else if (_beepActive && (currentTime - _lastBeepTime >= 150)) {
            _stopTone(); // Desliga após 150ms
            _beepActive = false;
          }
        } else {
          _stopTone(); // Garante buzzer desligado se foi silenciado
          _beepActive = false;
        }
        break;
        
      case ERROR: // Estado de erro: LED vermelho constante, buzzer contínuo
        _setLedColor(255, 0, 0); // Vermelho
        
        // Buzzer toca continuamente em 500Hz
        if (!_buzzerMuted) {
          _playTone(500); // Tom contínuo
        } else {
          _stopTone(); // Para se foi silenciado
        }
        break;
    }
  }
};

// Classe de Controle de Display:
// Gerencia a troca de telas do LCD através do botão display
class DisplayController {
private: // Variáveis privadas (uso interno da classe)
  unsigned long _lastButtonPress; // Marca o tempo do último pressionamento do botão
  bool _lastButtonState; // Armazena o estado anterior do botão (para detectar mudanças)
  int _currentScreen; // Número da tela atual (0, 1 ou 2)
  const unsigned long DEBOUNCE_DELAY = 300; // Delay de 300ms para evitar leituras múltiplas acidentais

public: // Funções públicas (podem ser chamadas de fora da classe)
  // Construtor: inicializa as variáveis quando o objeto é criado
  DisplayController() {
    _lastButtonPress = 0; // Nenhum pressionamento ainda
    _lastButtonState = HIGH; // Botão começa solto (pull-up)
    _currentScreen = 0; // Começa na tela 0
  }

  // Verifica se o botão foi pressionado e troca de tela (chamado no loop)
  void checkButton() {
    bool buttonState = digitalRead(BUTTON_DISPLAY_PIN); // Lê estado atual do botão
    unsigned long currentTime = millis(); // Tempo atual em ms
    
    // Debug: mostra mudança de estado do botão no Serial Monitor
    if (buttonState != _lastButtonState) {
      Serial.print("[BOTAO DISPLAY GPIO ");
      Serial.print(BUTTON_DISPLAY_PIN);
      Serial.print("] Estado: ");
      Serial.println(buttonState == LOW ? "PRESSIONADO" : "SOLTO");
    }
    
    // Detecta transição HIGH→LOW (momento que o botão é pressionado)
    // Só aceita se passou tempo suficiente desde último pressionamento (debounce)
    if (buttonState == LOW && _lastButtonState == HIGH && 
        (currentTime - _lastButtonPress > DEBOUNCE_DELAY)) {
      
      _currentScreen++; // Avança para próxima tela
      if (_currentScreen > 2) _currentScreen = 0; // Volta para tela 0 após tela 2
      
      _lastButtonPress = currentTime; // Atualiza tempo do último pressionamento
      
      Serial.print("*** DISPLAY ALTERADO PARA TELA ");
      Serial.print(_currentScreen);
      Serial.println(" ***");
      
      lcd.clear(); // Limpa o LCD para evitar caracteres sobrepostos
    }
    
    _lastButtonState = buttonState; // Atualiza estado anterior para próxima verificação
  }

  // Retorna o número da tela atual (usado para saber o que exibir no LCD)
  int getCurrentScreen() {
    return _currentScreen;
  }
};

// Cria os objetos das classes que serão usados em todo o programa
StatusMonitor hmiMonitor; // Objeto para controlar LED RGB e buzzer
DisplayController displayControl; // Objeto para controlar troca de telas do LCD

// Variáveis acessíveis por todas as funções do programa
volatile int pulse_count = 0; // Conta pulsos do sensor de vazão 
float total_liters = 0; // Acumula volume total de água que passou
unsigned long last_flow_reading = 0; // Marca tempo da última leitura de vazão
unsigned long last_temp_reading = 0; // Marca tempo da última leitura de temperatura
unsigned long last_lcd_update = 0; // Marca tempo da última atualização do LCD

const long FLOW_INTERVAL = 200; // Intervalo de 200ms para ler vazão
const long TEMP_INTERVAL = 2000; // Intervalo de 2000ms (2s) para ler temperatura
const long LCD_UPDATE_INTERVAL = 500; // Intervalo de 500ms para atualizar LCD

const float FLOW_CALIBRATION_FACTOR = 7.5; // Fator de calibração do sensor YF-S201

float tempEntrada = 0; // Temperatura de entrada em °C
float tempSaida = 0; // Temperatura de saída em °C
bool tempEntradaValida = false; // Indica se sensor de entrada está conectado e funcionando
bool tempSaidaValida = false; // Indica se sensor de saída está conectado e funcionando
float g_flow_rate_l_min = 0; // Vazão atual em litros por minuto
float g_potenciaKW = 0; // Potência térmica calculada em kW
String g_status = "---"; // Status do sistema em texto (OK, AVISO, ERRO)
float g_deltaT = 0; // Diferença de temperatura (saída - entrada)
float g_energiaKWh = 0; // Energia acumulada em kWh

// Função chamada automaticamente toda vez que o sensor de vazão gera um pulso
void IRAM_ATTR countPulse() {
  pulse_count++; // Incrementa contador de pulsos
}

// Função executada UMA VEZ quando o ESP32 liga ou é resetado
void setup() {
  Serial.begin(115200); // Inicia comunicação serial a 115200 baud
  delay(1000); // Aguarda 1 segundo para estabilizar

  Serial.println("\n\n=== SISTEMA DE MONITORAMENTO ===");
  Serial.println("Inicializando...\n");

  Wire.begin(); // Inicia comunicação I2C para o LCD
  lcd.init(); // Inicializa o display LCD
  lcd.backlight(); // Liga a luz de fundo do LCD
  lcd.clear(); // Limpa qualquer texto anterior

  lcd.setCursor(0, 0);
  lcd.print("Ola, aperte o");
  lcd.setCursor(0, 1);
  lcd.print("botao p/ info");

  sensorEntrada.begin(); // Inicializa sensor de temperatura de entrada
  sensorSaida.begin(); // Inicializa sensor de temperatura de saída

  pinMode(FLOW_SENSOR_PIN, INPUT_PULLUP); // Configura pino do sensor de vazão como entrada com pull-up
  attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), countPulse, RISING); // Configura interrupção para contar pulsos na borda de subida

  hmiMonitor.begin(); // Inicializa LED RGB, buzzer e botões

  Serial.println("\n*** SISTEMA PRONTO ***");
  Serial.println("Pressione os botoes para testar:");
  Serial.println("- GPIO 26 (MUTE): Segure 5s para silenciar buzzer");
  Serial.println("- GPIO 27 (DISPLAY): Pressione para trocar telas\n");

  // Aguarda usuário pressionar botão display para continuar
  bool buttonPressed = false;
  while (!buttonPressed) {
    if (digitalRead(BUTTON_DISPLAY_PIN) == LOW) {
      buttonPressed = true;
      delay(300); // Debounce
    }
    delay(50);
  }
  
  lcd.clear();
  lcd.print("Iniciando...");
  delay(1500);
  lcd.clear();
}

// Função executada em loop após o setup terminar
void loop() {
  unsigned long current_time = millis(); // Pega tempo atual em ms desde que o ESP32 ligou
  
  hmiMonitor.checkButtonPress(); // Verifica botão MUTE
  displayControl.checkButton(); // Verifica botão DISPLAY
  
  // Executa a cada 200ms
  if (current_time - last_flow_reading >= FLOW_INTERVAL) {
    noInterrupts(); // Desativa interrupções temporariamente para evitar erro na leitura
    int current_pulses = pulse_count; // Copia valor atual de pulsos
    pulse_count = 0; // Reseta contador para próxima leitura
    interrupts(); // Reativa interrupções

    float frequency = (float)current_pulses / (FLOW_INTERVAL / 1000.0); // Calcula frequência em pulsos/segundo
    g_flow_rate_l_min = frequency / FLOW_CALIBRATION_FACTOR; // Converte para litros/minuto
    float flow_volume_l = g_flow_rate_l_min * (FLOW_INTERVAL / 60000.0); // Calcula volume neste intervalo
    total_liters += flow_volume_l; // Acumula volume total

    // Calcula potência térmica e define estado do sistema
    if (tempEntradaValida && tempSaidaValida && g_flow_rate_l_min > 0) {
      g_deltaT = tempSaida - tempEntrada; // Diferença de temperatura
      float vazaoLPS = g_flow_rate_l_min / 60.0; // Converte para litros/segundo

      // Nova lógica de estados considerando temperatura de saída
      if (tempSaida > 60) { // Temperatura crítica > 60°C - prioridade máxima
        g_potenciaKW = (vazaoLPS * g_deltaT * 4184.0) / 1000.0; // Calcula potência mesmo em urgência
        g_status = "URGENCIA"; // Status de urgência
        hmiMonitor.setState(ERROR); // LED vermelho constante, buzzer contínuo
      }
      else if (tempSaida > 55) { // Temperatura alta > 55°C - segunda prioridade
        g_potenciaKW = (vazaoLPS * g_deltaT * 4184.0) / 1000.0; // Calcula potência
        g_status = "ATENCAO T"; // Status de atenção por temperatura
        hmiMonitor.setState(WARNING); // LED amarelo piscando, buzzer rítmico
      }
      else if (g_deltaT <= 0) { // Temperatura inválida (saída menor ou igual à entrada)
        g_potenciaKW = 0.0; // Potência zerada em caso de erro
        g_status = "ERRO"; // Status de erro
        hmiMonitor.setState(ERROR); // LED vermelho constante, buzzer contínuo
      } 
      else {
        g_potenciaKW = (vazaoLPS * g_deltaT * 4184.0) / 1000.0; // Fórmula: P = vazão × ΔT × calor específico água
        
        if (g_deltaT < 5.0) { // Diferença de temperatura baixa
          g_status = "AVISO DT"; // Status de aviso por delta T baixo
          hmiMonitor.setState(WARNING); // LED amarelo piscando, buzzer rítmico
        } else { // Funcionamento normal
          g_status = "OK"; // Sistema operando normalmente
          hmiMonitor.setState(NORMAL); // LED verde constante, buzzer desligado
        }
      }

      float horas = FLOW_INTERVAL / 3600000.0; // Converte intervalo para horas
      g_energiaKWh += g_potenciaKW * horas; // Acumula energia: E = P × t
      
    } else if (g_flow_rate_l_min <= 0) { // Sem vazão de água
      g_potenciaKW = 0.0; // Potência zerada
      g_deltaT = 0.0; // Delta T zerado
      g_status = "SEM VAZAO"; // Status indicando falta de vazão
      hmiMonitor.setState(ERROR); // LED vermelho, buzzer contínuo
    } else { // Erro nos sensores de temperatura
      g_potenciaKW = 0.0; // Potência zerada
      g_deltaT = 0.0; // Delta T zerado
      g_status = "ERR TEMP"; // Status indicando erro de temperatura
      hmiMonitor.setState(ERROR); // LED vermelho, buzzer contínuo
    }
    last_flow_reading = current_time; // Atualiza tempo da última leitura
  }
  
  // Executa a cada 2 segundos
  if (current_time - last_temp_reading >= TEMP_INTERVAL) {
    sensorEntrada.requestTemperatures(); // Solicita leitura do sensor de entrada
    sensorSaida.requestTemperatures(); // Solicita leitura do sensor de saída

    tempEntrada = sensorEntrada.getTempCByIndex(0); // Lê temperatura do primeiro sensor no barramento
    tempSaida = sensorSaida.getTempCByIndex(0); // Lê temperatura do primeiro sensor no barramento

    tempEntradaValida = (tempEntrada != DEVICE_DISCONNECTED_C); // Verifica se sensor está conectado
    tempSaidaValida = (tempSaida != DEVICE_DISCONNECTED_C); // -127°C indica sensor desconectado

    // Exibe dados no Serial Monitor para debug
    Serial.println("--------------------------------------------------");
    Serial.print("T_Entrada: ");
    Serial.print(tempEntradaValida ? String(tempEntrada, 2) : "ERRO"); // Mostra temperatura ou "ERRO"
    Serial.print(" °C | T_Saida: ");
    Serial.print(tempSaidaValida ? String(tempSaida, 2) : "ERRO");
    Serial.println(" °C");

    Serial.print("ΔT: ");
    Serial.print(g_deltaT, 2); // Mostra diferença de temperatura com 2 casas decimais
    Serial.print(" °C | Vazão: ");
    Serial.print(g_flow_rate_l_min, 2);
    Serial.print(" L/min | Potência: ");
    Serial.print(g_potenciaKW, 3);
    Serial.print(" kW | Energia: ");
    Serial.print(g_energiaKWh, 4);
    Serial.println(" kWh");

    Serial.print("Status: ");
    Serial.println(g_status);
    Serial.println("--------------------------------------------------\n");

    last_temp_reading = current_time; // Atualiza tempo da última leitura
  }

  // Executa a cada 500ms - Atualização do LCD
  // Só atualiza se não estiver mostrando mensagem de mute do buzzer
  if (current_time - last_lcd_update >= LCD_UPDATE_INTERVAL && !hmiMonitor.isShowingMuteMessage()) {
    int screen_state = displayControl.getCurrentScreen(); // Pega número da tela atual
    
    String linha0 = "", linha1 = ""; // Strings para as 2 linhas do LCD
    switch (screen_state) { // Define o que mostrar em cada tela
      case 0: // Tela 0: Vazão e Potência
        linha0 = "Vaz:" + String(g_flow_rate_l_min, 1) + "L/m";
        linha1 = "Pot:" + String(g_potenciaKW, 1) + "kW [" + g_status + "]";
        break;
      case 1: // Tela 1: Temperaturas
        linha0 = "Saida:" + String(tempSaida, 1) + "C";
        linha1 = "Entra:" + String(tempEntrada, 1) + "C";
        break;
      case 2: // Tela 2: Delta T e Energia acumulada
        linha0 = "DeltaT:" + String(g_deltaT, 1) + "C";
        linha1 = "Energ:" + String(g_energiaKWh, 3) + "kWh";
        break;
    }
    
    lcd.setCursor(0, 0); // Posiciona cursor na primeira linha
    lcd.print(linha0); // Escreve linha 0
    for(int i = linha0.length(); i < 16; i++) lcd.print(" "); // Preenche espaços vazios para limpar caracteres antigos
    
    lcd.setCursor(0, 1); // Posiciona cursor na segunda linha
    lcd.print(linha1); // Escreve linha 1
    for(int i = linha1.length(); i < 16; i++) lcd.print(" "); // Preenche espaços vazios

    last_lcd_update = current_time; // Atualiza tempo da última atualização
  }

  // Atualização do HMI (RGB + Buzzer):
  hmiMonitor.updateHMI(); // Atualiza LED e buzzer de acordo com o estado atual (chamado continuamente)
}