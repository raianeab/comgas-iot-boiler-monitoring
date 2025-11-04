### Estrutura do Código

O código está organizado em **classes e funções modulares**:

#### 1. **Bibliotecas e Configurações** (linhas 1-30)
- Inclusão de bibliotecas OneWire, DallasTemperature, Wire e LiquidCrystal_I2C
- Definição de todos os pinos GPIO
- Configuração de constantes (intervalos, fatores de calibração)

#### 2. **Enum `DeviceState`** (linhas 31-36)
- Define os 3 estados possíveis: NORMAL, WARNING, ERROR

#### 3. **Classe `StatusMonitor`** (linhas 37-180)
- Gerencia LED RGB, buzzer e botão de silenciamento
- Métodos principais:
  - `begin()`: Inicializa pinos e PWM
  - `setState()`: Muda estado do sistema
  - `checkButtonPress()`: Detecta botão MUTE (3s para silenciar)
  - `updateHMI()`: Atualiza LED e buzzer conforme estado

#### 4. **Classe `DisplayController`** (linhas 181-230)
- Controla troca de telas do LCD
- Implementa debounce de 300ms
- Métodos principais:
  - `checkButton()`: Detecta pressionamento do botão DISPLAY
  - `getCurrentScreen()`: Retorna tela atual (0, 1 ou 2)

#### 5. **Variáveis Globais** (linhas 231-260)
- Contadores, flags e acumuladores usados no loop principal

#### 6. **Função `countPulse()`** (linhas 261-263)
- Interrupção de hardware que conta pulsos do sensor de vazão

#### 7. **Função `setup()`** (linhas 264-300)
- Inicializa Serial, LCD, sensores e interrupções
- Exibe mensagem inicial "Olá, aperte o botão p/ info"
- Aguarda botão DISPLAY para iniciar

#### 8. **Função `loop()`** (linhas 301-450)
- **Leitura de Vazão** (200ms): Calcula L/min, acumula volume
- **Leitura de Temperatura** (2s): Verifica sensores, exibe no Serial
- **Lógica de Estados**: Aplica regras de segurança (ΔT, T_saída)
- **Atualização LCD** (500ms): Exibe dados nas 3 telas
- **Atualização HMI**: Controla LED e buzzer continuamente

---

O código completo com **comentários linha por linha** está em:

**[`../src/firmware/codigo.cpp`](../src/firmware/codigo.cpp)**

*Clique acima para acessar diretamente o código.*