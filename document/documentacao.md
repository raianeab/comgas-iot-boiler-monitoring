# Documentação IoTDoc - Módulo 4 - Inteli

**_Os trechos em itálico servem apenas como guia para o preenchimento da seção. Por esse motivo, não devem fazer parte da documentação final_**

## Nome do Grupo

#### Nomes dos integrantes do grupo

<img src="../assets/inteli.png">

## Sumário

[1. Introdução](#c1)

[2. Metodologia](#c2)

[3. Desenvolvimento e Resultados](#c3)

[4. Conclusões e Recomendações](#c4)

[5. Referências](#c5)

<br>


# <a name="c1"></a>1. Introdução (sprint 1)

_Apresente de forma sucinta o parceiro de negócio, seu porte, local, área de atuação e posicionamento no mercado. Maiores detalhes deverão ser descritos na seção 4. Descreva resumidamente o problema a ser resolvido (sem ainda mencionar a solução)._

## 1.1 Objetivos

_Descreva os objetivos gerais e específicos do seu parceiro de negócios, sem entrar em méritos técnicos ou especificações de tecnologia. Aqui importa o objetivo em si, não os meios para se chegar até lá._

## 1.2 Proposta da solução

_Descreva resumidamente sua proposta de solução (em alto nível) e como essa solução pretende resolver o problema, atendendo os objetivos listados na seção anterior._

## 1.3 Justificativa

_Faça uma breve defesa de sua proposta de solução, escreva sobre seus potenciais, seus benefícios e como ela se diferencia._

# <a name="c2"></a>2. Metodologia (sprint 3)

_Descreva as etapas da metodologia RM-ODP que foram utilizadas para o desenvolvimento, citando o referencial teórico. Você deve apenas enunciar os métodos, sem dizer ainda como ele foi aplicado e quais resultados obtidos._

# <a name="c3"></a>3. Desenvolvimento e Resultados 

## 3.1. Domínio de Fundamentos de Negócio

_Link para os templates de negócios: https://drive.google.com/drive/folders/1lTqisJ_gxxtc5J5aXM8ula2kQ4MsII_M?usp=sharing_

### 3.1.1. Contexto da Indústria (sprint 1)	

_O aluno deve fornecer informações sobre a concorrência (mínimo 3 competidores - 1 parágrafo; modelo de negócio - 1 parágrafo, e tendências - 1 parágrafo). Considere o setor do parceiro. Por exemplo, se o parceiro for a Rede Gazeta, o setor de Televisão.<br>
<br>
A análise de 5 forças deve ser feita considerando também o parceiro, o aluno deve preencher o template disponibilizado. No link a seguir há indicações de como avaliar as 5 forças: https://rockcontent.com/br/blog/5-forcas-de-porter/_

### 3.1.2. Análise SWOT (sprint 1)	

_A entrega deve ser realizada no formato de quadrante (template), semelhante ao template disponibilizado. Em forças e fraquezas considerar aspectos internos e em oportunidades e ameaças, aspectos externos. Essa análise deve ser feita com relação ao parceiro, por exemplo a Rede Gazeta._   

### 3.1.3. Descrição da Solução a ser Desenvolvida (sprint 1)	

#### 3.1.3.1 Qual é o problema a ser resolvido

#### 3.1.3.2 Qual a solução proposta (visão de negócios)

#### 3.1.3.3 Como a solução proposta deverá ser utilizada

#### 3.1.3.4 Quais os benefícios trazidos pela solução proposta

#### 3.1.3.5 Qual será o critério de sucesso e qual medida será utilizada para o avaliar
	
### 3.1.4. Value Proposition Canvas (sprint 1)	

_O Canvas da proposta de valor deve ser feito considerando a solução que vocês estão desenvolvendo. Usar o template disponível no drive da turma._     

### 3.1.5. Matriz de Riscos (sprint 1)	

_A Matriz de Risco deve ser desenhada considerando o projeto que os alunos estão criando. Deve ser entregue no template disponível no drive da turma. Os alunos devem enumerar os riscos, distribuí-los na matriz e justificar suas decisões._     

### 3.1.6. Política de Privacidade de acordo com a LGPD (sprint 1)	

_A Política de privacidade para o projeto de acordo com a LGPD deve ser escrita considerando o projeto que os alunos estão criando. Os pontos a seguir precisam ser apresentados. O aluno pode utilizar  o Gerador de Política de Privacidade (https://www.nuvemshop.com.br/ferramentas/gerador-politica-de-privacidade), criado pela Nuvemshop e, de acordo com a empresa, já adaptado a LGPD para ter uma prévia e ajustar de acordo com o seu projeto._

#### 3.1.6.1 Informações gerais sobre a empresa / organização

#### 3.1.6.2 Informações sobre o tratamento de dados

#### 3.1.6.3 Quais são os dados coletados

#### 3.1.6.4 Onde os dados são coletados 

#### 3.1.6.5 Para quais finalidades os dados serão utilizadas

#### 3.1.6.6 Onde os dados ficam armazenados 

#### 3.1.6.7 Qual o período de armazenamento dos dados (retenção)

#### 3.1.6.8 Uso de cookies e/ou tecnologias semelhantes

#### 3.1.6.9 Com quem esses dados são compartilhados (parceiros, fornecedores, subcontratados)

#### 3.1.6.10 Informações sobre medidas de segurança adotadas pela empresa

#### 3.1.6.11 Orientações sobre como a empresa/organização atende aos direitos dos usuários

#### 3.1.6.12 Informações sobre como o titular de dados pode solicitar e exercer os seus direitos

#### 3.1.6.13 Informações de contato do Data Protection Officer (DPO) ou encarregado de proteção de dados da organização


### 3.1.7. Bill of Material (BOM) (sprint 1)

 A tabela a seguir detalha os componentes de hardware necessários para a construção do protótipo físico do MVP, refletindo a arquitetura validada na simulação Wokwi ("Bancada Virtual").

| Item | Qtd | Ref. Designator (Ex.) | Descrição / Part Number | Fabricante (Ex.) | Custo Unit. (Est.) | Custo Total (Est.) |
|------|-----|-----------------------|-------------------------|------------------|--------------------|--------------------|
| 1    | 1   | U1                    | ESP32 DevKitC V4 WROOM-32E | Espressif        | R$ 45,00           | R$ 45,00           |
| 2    | 1   | SENS1                 | Sensor de Vazão de Água YF-S201 (1/2") | Seeed Studio/Gen | R$ 30,00           | R$ 30,00           |
| 3    | 2   | SENS2, SENS3          | Sensor de Temperatura DS18B20 (à prova d'água) | Maxim/Gen | R$ 15,00           | R$ 30,00           |
| 4    | 1   | DISP1                 | Display LCD 16x2 | Adafruit/Gen | R$ 30,00          | R$ 60,00           |
| 5    | 1   | LED1                  | LED RGB 5mm (Cátodo Comum) | Genérico | R$ 2,00            | R$ 2,00            |
| 6    | 1   | BZ1                   | Buzzer Ativo 5V         | Genérico | R$ 3,00            | R$ 3,00            |
| 7    | 1   | SW1                   | Push Button (Botão Táctil) 6x6mm | Genérico | R$ 0,50            | R$ 0,50            |
| 8    | 3   | R1, R2, R3            | Resistor 220 Ohm (1/4W) | Genérico | R$ 0,10            | R$ 0,30            |
| 9    | 1   | R4                    | Resistor 4.7 kOhm (1/4W) | Genérico | R$ 0,10            | R$ 0,10            |
| 10   | 1   | RELAY1                | Módulo Relé 1 Canal 5V  | Genérico | R$ 10,00           | R$ 10,00           |
| 11   | 1   | PUMP1                 | Mini Bomba D'água Submersível 5V/12V | Genérico | R$ 25,00           | R$ 25,00           |
| 12   | 1   | BB1                   | Protoboard 830 pontos   | Genérico | R$ 20,00           | R$ 20,00           |
| 13   | 1   | JMP1                  | Kit Jumpers Macho-Macho/Macho-Fêmea | Genérico | R$ 15,00           | R$ 15,00           |
| 14   | 1   | PWR1                  | Fonte 5V ou 12V (depende da bomba) | Genérico | R$ 20,00           | R$ 20,00           |
| 15   | 2   | TUBE1, TUBE2          | Mangueira Cristal (ex: 1/2", 1 metro) | Genérico | R$ 5,00            | R$ 10,00           |
| **TOTAL ESTIMADO** |     |                       |                         |          |                    | **R$ 270,90**      |


**Observação Importante**: Os itens 11 (Bomba d'água) e 15 (Mangueiras), são utilizados exclusivamente para montar a bancada de testes que simula o fluxo de água. Eles não fazem parte do sistema eletrônico de monitoramento que constitui o protótipo do MVP.



## 3.2. Domínio de Fundamentos de Experiência de Usuário 

### 3.2.1. Personas (sprint 1)	

_Coloque aqui suas Personas:_
- _Representação fictícia do público-alvo._
- _Baseada em dados reais e pesquisas._
- _Humaniza o público, facilitando decisões centradas no usuário._
- _Trabalhar na criação de pelo menos uma Persona_

### 3.2.2. Jornada do Usuário e Storyboard (sprint 2)	

_Coloque aqui seu Mapa de Jornada do Usuário:_
- _Ferramenta visual da sequência de interações do usuário._
- _Retrata sentimentos, obstáculos e satisfação ao longo de um processo._
- _Identifica oportunidades de melhoria na experiência._
- _Fazer pelo menos um mapa de jornada do usuário_

_Coloque aqui seu Storyboard:_
- _Ilustração sequencial da interação do usuário com a solução._
- _Enfatiza fluxo, interações e narrativa visual._
- _Destaca pontos de atrito ou oportunidades na experiência._
- _Criar ao menos um storyboard._

## 3.3. Solução Técnica	

_Nesta seção, detalhe a especificação da solução, de acordo com o disposto nas subseções._

### 3.3.1. Requisitos Funcionais (sprint 1)	

_Descreva quais são os requisitos funcionais e sua relação com as demandas e problemas de negócios (visão de funcionalidades). Evolua estes requisitos conforme o desenvolvimento do projeto._

_Atente-se as regras de negócios. Caso necessário, as aponte nos cenários dos requisitos funcionais._

| **RF#** | **Descrição** | **Regra de negócio** | 
|----------|----------|----------|
|RF01|Ex. O dispositivo deve permitir acionamento por botão liga e desliga|Ex. A solução deve funcionar apenas durante seu uso por operadores|
|RF02|Preencha aqui seus requisitos|Preencha aqui as regras de negócio relacionadas|

### 3.3.2. Requisitos Não Funcionais (sprint 2)	

_Descreva quais são os requisitos não funcionais e sua relação com aspectos de qualidade seguindo a norma ISO25010 (visão de aspectos de qualidade). Evolua estes requisitos conforme o desenvolvimento do projeto._

| **RNF#** | **Descrição** | **Aspecto de qualidade** | 
|----------|----------|----------|
|RNF01|Ex. O painel dashboard deve estar disponível 99% do tempo|Ex. Disponibilidade|
|RNF02|Preencha aqui seus requisitos|Preencha aqui o aspecto de qualidade|

### 3.3.3. Arquitetura da Solução (sprint 3)

_Vídeo de explicação sobre a arquitetura da solução: (coloque aqui o link do vídeo)_

_Descreva a arquitetura técnica da solução de forma detalhada (visão de arquitetura).

Justifique como a arquitetura suporta os requisitos funcionais e não funcionais.

O diagrama de arquitetura deve:_
- _Mostrar microcontroladores, incluindo descrições de sua função no sistema (por exemplo: "Irá processar o sinal dos sensores a cada X minutos")_
- _Mostrar sensores, incluindo descrição de função e especificações técnicas do tipo de informação que será coletada_
- _Mostrar apresentadores de informação (displays), incluindo descrição de que tipo de informação será apresentada (por exemplo, "Mostrar temperatura dos sensores")_
- _Mostrar atuadores, caso existam na solução, incluindo descrições do que irão acionar (por exemplo, "Ligar motor de irrigação durante x minutos")_
- _Mostrar o broker MQTT e o dashboard que é a interface do usuário_
- _Mostrar ligações entre os elementos (com fio ou sem fio) – incluindo conexões com sensores e atuadores, conexão com WiFi, entre outros_


### 3.3.4. Arquitetura do Protótipo(sprint 4)	

_Vídeo de explicação sobre a arquitetura do protótipo físico: (coloque aqui o link do vídeo)_

_Descreva as tecnologias utilizadas de forma detalhada (visão de tecnologia).

Descreva a arquitetura usando um diagrama de blocos similar à visão anterior, porém especificando as tecnologias utilizadas. O diagrama de arquitetura deve:_
- _Mostrar microcontroladores, incluindo descrições de sua função no sistema (por exemplo: "Irá processar o sinal dos sensores a cada X minutos")_
- _Mostrar sensores, incluindo descrição de função e especificações técnicas do tipo de informação que será coletada_
- _Mostrar apresentadores de informação (displays), incluindo descrição de que tipo de informação será apresentada (por exemplo, "Mostrar temperatura dos sensores")_
- _Mostrar atuadores, caso existam na solução, incluindo descrições do que irão acionar (por exemplo, "Ligar motor de irrigação durante x minutos")_
- _Mostrar o broker MQTT e o dashboard que é a interface do usuário_
- _Mostrar ligações entre os elementos (com fio ou sem fio) – incluindo conexões com sensores e atuadores, conexão com WiFi, entre outros._
_Faça uma tabela dos possíveis componentes utilizados. Todos os componentes devem estar presentes na arquitetura._

| **Componente** | **Descrição** | **Tipo** | 
|----------|----------|----------|
|E.g. ESP32 WROOM 32 Devkit|E.g. Trata-se de um microcontrolador amplamente usado na indústria e em projetos educacionais, que possui interfaces mais amigáveis para conexão de componentes diversos...|E.g. Microcontrolador|
|E.g. sensor XPTO|E.g. Este sensor mede o sinal de XYZ em unidades q/s, e possui tolerância de abcd...|E.g. Sensor|

### 3.3.5. Arquitetura Refinada da Solução (sprint 5)	

_Descreva a revisão da arquitetura técnica da solução de forma detalhada (visão de arquitetura). <br>

Justifique como a arquitetura suporta os requisitos funcionais e não funcionais. <br>

A revisão deverá incluir comentários sobre cada ponto levantado, mostrando como os ajustes foram realizados, além da descrição da arquitetura revisada._


## 3.4. Resultados	

_Nesta seção, detalhe os resultados obtidos com a implementação, de acordo com o disposto nas subseções._

### 3.4.1. Protótipo Inicial do Projeto usando o Simulador Wokwi (sprint 1)

**Link para o Protótipo no Wokwi:** [https://wokwi.com/projects/445460269805454337]
**Para o desenvolvimento do protótito online,foi criada uam conta no gmail para o membros do grupo conseguirem trabalhar em conjunto**:
#### Arquitetura do Protótipo de Simulação ("Bancada Virtual")
O desenvolvimento do protótipo de simulação ocorreu inteiramente na plataforma Wokwi, acessível através do link https://wokwi.com/projects/445534909201200129. Para facilitar o trabalho colaborativo entre os membros do grupo, foi criada uma conta compartilhada no Gmail (grupo4modulo4inteli@gmail.com), permitindo que todos pudessem contribuir simultaneamente no desenvolvimento do projeto.

Este protótipo avançado no Wokwi simula o núcleo funcional do dispositivo de monitoramento, demonstrando a leitura de sensores, o cálculo de energia e a interface homem-máquina (HMI) planejada. Ele representa uma "Bancada de Teste Virtual da Caldeira".

**Simulação de Sensores:** Utiliza três potenciômetros conectados às entradas analógicas do ESP32 (D34, D35, D32) para simular as leituras dos sensores de Vazão (0-100 L/min), Temperatura de Ida (20-90°C) e Temperatura de Retorno (20-90°C).
Este protótipo representa uma evolução significativa na concepção do dispositivo de monitoramento, funcionando como uma "Bancada de Teste Virtual da Caldeira". A arquitetura foi cuidadosamente planejada para simular o núcleo funcional do sistema, demonstrando não apenas a capacidade de leitura dos sensores, mas também o processamento de dados e a interface completa de interação com o usuário. A simulação utiliza três potenciômetros conectados às entradas analógicas do ESP32, especificamente nos pinos D34, D35 e D32, representando os sensores reais de Vazão (com faixa de 0 a 100 litros por minuto), Temperatura de Ida e Temperatura de Retorno (ambas operando entre 20°C e 90°C).

**Cálculo Central:** O firmware do ESP32 lê os valores analógicos, mapeia-os para unidades de engenharia e calcula a potência térmica instantânea (kW) com base na fórmula:
O coração do sistema reside no firmware desenvolvido para o ESP32, que executa uma sequência precisa de operações. Primeiramente, o microcontrolador realiza a leitura contínua dos valores analógicos provenientes dos potenciômetros. Esses valores brutos são então convertidos em unidades de engenharia significativas, permitindo que o sistema trabalhe com grandezas reais. O cálculo mais importante do sistema é a determinação da potência térmica instantânea, expressa em quilowatts, obtida através da aplicação da fórmula que relaciona a vazão em litros por segundo, a diferença de temperatura (DeltaT) entre as linhas de ida e retorno, multiplicada pela constante de calor específico da água (4.184). Este cálculo fornece uma medida precisa da energia térmica sendo transferida pela caldeira em tempo real.

```
Potência = Vazão(L/s) × DeltaT(°C) × 4.184
```

**Display de Dados:** Um display TFT ILI9341 (conectado via SPI nos pinos D15, D2, D4, D23, D18) exibe em tempo real os valores lidos e calculados (Vazão, T_Ida, T_Retorno, Potência kW).

**Interface Homem-Máquina (HMI):**
Para a visualização das informações processadas, o protótipo incorpora um display TFT ILI9341, conectado ao ESP32 através da interface SPI utilizando os pinos D15, D2, D4, D23 e D18. Este display apresenta continuamente todos os parâmetros relevantes: a vazão atual do sistema, as temperaturas de ida e retorno, e a potência térmica calculada. A interface foi projetada para oferecer uma leitura clara e imediata dos dados operacionais da caldeira.

Um LED RGB (Cátodo Comum nos pinos D12, D13, D14) indica o estado operacional:

- **Verde Sólido:** Operação Normal (DeltaT >= 5°C)
- **Amarelo Piscante:** Atenção (0 < DeltaT < 5°C), indica baixa eficiência
- **Vermelho Sólido:** Erro Crítico (DeltaT <= 0), indica leitura inválida dos sensores
A interface homem-máquina foi desenvolvida com especial atenção à usabilidade e à comunicação eficaz do estado operacional do sistema. Um LED RGB de cátodo comum, controlado através dos pinos D12, D13 e D14, serve como indicador visual primário do status operacional. Quando o sistema opera em condições normais, caracterizadas por uma diferença de temperatura igual ou superior a 5°C, o LED permanece aceso em verde sólido, transmitindo confiança de que tudo funciona adequadamente. Caso a eficiência comece a degradar, evidenciada por um DeltaT entre 0°C e 5°C, o LED passa a piscar em amarelo, sinalizando que a situação requer atenção, embora não seja crítica. Em situações de erro crítico, onde o DeltaT é menor ou igual a zero, indicando possível falha nos sensores ou operação anômala, o LED acende em vermelho sólido.

Um Buzzer (no pino D27) fornece alertas sonoros:
Complementando a sinalização visual, um buzzer conectado ao pino D27 fornece alertas sonoros diferenciados. Durante o estado de atenção, o buzzer emite beeps curtos em intervalos de dois segundos, suficientes para chamar a atenção do operador sem se tornar excessivamente perturbador. No estado de erro crítico, o dispositivo emite um tom contínuo, enfatizando a gravidade da situação e demandando ação imediata. Reconhecendo que situações de alarme podem se estender por períodos prolongados ou ocorrer em contextos onde o som não é desejável, foi incorporado um botão de ação conectado ao pino D25 com resistor pull-up interno. Este botão permite ao usuário silenciar o alarme sonoro tanto no estado de atenção quanto no de erro, mantendo apenas a indicação visual.

- **Beep curto a cada 2s:** No estado de Atenção (se não silenciado)
- **Tom contínuo:** No estado de Erro Crítico (se não silenciado)
Toda a lógica de transição entre estados e controle da interface homem-máquina foi elegantemente encapsulada em uma classe denominada StatusMonitor. Esta classe gerencia as transições entre os três estados operacionais (NORMAL, WARNING e ERROR), controla o comportamento do LED RGB e do buzzer conforme o estado atual, e mantém o registro do estado de silenciamento do alarme. Esta abordagem orientada a objetos não apenas torna o código mais organizado e manutenível, mas também facilita futuras expansões e modificações do sistema.

Um Botão de Ação (Pushbutton no pino D25, com pull-up interno) permite ao usuário silenciar o alarme sonoro nos estados de Atenção ou Erro.
A figura apresentada ilustra toda a configuração da simulação na plataforma Wokwi, mostrando claramente o ESP32 como elemento central, rodeado pelos componentes periféricos: os três potenciômetros simulando as entradas dos sensores, o display TFT exibindo os dados em tempo real, o LED RGB indicando o status operacional, o buzzer pronto para emitir alertas sonoros, e o botão permitindo a interação do usuário com o sistema. Esta "Bancada Virtual" demonstra efetivamente todos os conceitos e funcionalidades que serão implementados no dispositivo físico final.

**Gerenciamento de Estado:** Uma classe `StatusMonitor` encapsula a lógica de transição entre os estados (NORMAL, WARNING, ERROR) e o controle da HMI (LED e Buzzer), incluindo o estado "silenciado".

### 3.4.2. Protótipo Físico do Projeto (offline) (sprint 2)	

_Aqui você deve registrar diversas situações de teste, indicando exemplos de leitura (entrada) e escrita (saída) apresentadas pelo seu sistema físico. Estes registros serão utilizados para testar seus componentes, portanto, descreva várias situações, incluindo não apenas casos de sucesso, mas também de possíveis falhas nas leituras de entradas e saídas. <br>
Siga as nomenclaturas e convenções já utilizadas anteriormente, e não se esqueça dos alinhamentos de negócios e experiência do usuário para pensar em situações representativas. Inclua figuras do protótipo físico e descrições dos testes realizados para ilustrar o funcionamento do protótipo. A tabela a seguir serve como exemplo._

**#** | **Descrição** | **Pré-condição** | **Procedimento de teste** | **Pós-condição/Resultado esperado** | **Observações** (opcional)
|----------|----------|----------|----------|----------|----------|
|01|ex. Verificação de conexão de rede bem-sucedida. | ex. O dispositivo está desligado.| ex. Ligue o dispositivo, aguarde alguns segundos e verifique se ele estabelece uma conexão bem-sucedida com a rede Wi-Fi. | ex. O LED verde indicador de conexão acende de forma contínua, sinalizando uma conexão bem-sucedida à rede. |

### 3.4.3. Protótipo do Projeto com MQTT e I2C (sprint 3)	

_Aqui você deve registrar diversas situações de uso de seu sistema como um todo, indicando exemplos de ação do usuário e resposta do sistema, apontando como o ambiente deverá estar configurado para receber a ação e produzir a resposta. Estes registros serão utilizados para testar seu sistema, portanto, descreva várias situações, incluindo não apenas casos de sucesso, mas também de falha nos comportamentos do sistema. <br>
Siga as nomenclaturas e convenções já utilizadas anteriormente, e não se esqueça dos alinhamentos de negócios e experiência do usuário para pensar em situações representativas. Inclua figuras do protótipo físico e dashboards, além de descrições dos testes realizados para ilustrar o funcionamento do protótipo. A tabela a seguir serve como exemplo._

**#** | **Configuração do ambiente** | **Ação do usuário** | **Resposta esperada do sistema** 
|----------|----------|----------|----------|
|01|ex. precisa de um computador conectado na interface, dois ou mais dispositivos que simulem o posicionamento de um item X no espaço físico etc. | ex. usuário logado busca a localização do item X, que está ativo e operando normalmente | ex. interface do sistema acessa os dados da última localização registrada do item X e apresenta, constando local e horário de última atualização | 

### 3.4.4. Protótipo Físico do Projeto (online) (sprint 4)	

_Aqui você deve registrar diversas situações de uso de seu sistema como um todo, indicando exemplos de ação do usuário e resposta do sistema, apontando como o ambiente deverá estar configurado para receber a ação e produzir a resposta. Estes registros serão utilizados para testar seu sistema, portanto, descreva várias situações, incluindo não apenas casos de sucesso, mas também de falha nos comportamentos do sistema. <br>
**Desta vez, utilize diagramas de sequência UML para descrever os fluxos de teste do sistema.** <br>
Siga as nomenclaturas e convenções já utilizadas anteriormente, e não se esqueça dos alinhamentos de negócios e experiência do usuário para pensar em situações representativas. Inclua figuras do protótipo físico e dashboards, além de descrições dos testes realizados para ilustrar o funcionamento do protótipo._

### 3.4.5. Protótipo Final do Projeto (sprint 5)	

_Registre as situações de uso do sistema revisadas utilizando a modelagem UML para descrever os fluxos de teste. <br>
Também inclua figuras da versão final do protótipo físico e dashboards, além de descrições dos testes realizados para ilustrar o funcionamento do protótipo._

## <a name="c4"></a>4. Conclusões e Recomendações

_Escreva, de forma resumida, sobre os principais resultados do seu projeto e faça recomendações formais ao seu parceiro de projeto em relação ao uso dessa solução. Você pode aproveitar este espaço para comentar sobre possíveis materiais extras._

## <a name="c5"></a>5. Referências

_Incluir as principais referências de seu projeto, para que seu parceiro possa consultar caso ele se interessar em aprofundar. Um exemplo de referência de livro e de site: <br>
LUCK, Heloisa. Liderança em gestão escolar. 4. ed. Petrópolis: Vozes, 2010. <br>
SOBRENOME, Nome. Título do livro: subtítulo do livro. Edição. Cidade de publicação: Nome da editora, Ano de publicação. <br>
Disponível em: https://adalove.inteli.edu.br/feed. Acesso em: 1 out. 2023 <br>
Disponível em: LINK DO SITE. Acesso em: Dia Mês Ano_
