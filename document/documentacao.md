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


A Companhia de Gás de São Paulo (Comgás) é uma das principais empresas brasileiras de energia e a maior distribuidora de gás natural do país, segundo a Associação Brasileira das Empresas Distribuidoras de Gás Canalizado (Abegás). A empresa atende mais de 2,5 milhões de consumidores nos segmentos residencial, comercial, industrial, automotivo (gás natural veicular - GNV), de cogeração e termogeração, garantindo fornecimento seguro e contínuo de gás canalizado [1].

Conta com mais de 14 mil quilômetros de rede, levando gás natural para mais de 1,7 milhão de clientes. Sua área de concessão abriga cerca de 27% do Produto Interno Bruto do País, abrangendo 177 municípios das regiões metropolitanas de São Paulo e Campinas, além da Baixada Santista e do Vale do Paraíba. Em 2012, a empresa apresentou receita líquida de R$ 5 bilhões. O volume de gás distribuído pela companhia nesse ano foi de mais de 5 bilhões de metros cúbicos [1].

Sobre o setor, o gás natural é o combustível que mais tem aumentado sua participação na matriz energética brasileira, em 2010 foi de 10,3%, e a projeção para 2030 é que esta participação chegue a 15,5%. A taxa média de crescimento da participação do energético é de 20% ao ano, segundo dados da Associação Brasileira das Empresas Distribuidoras de Gás Canalizado (Abegás)[2].

Atualmente, a Comgás enfrenta dificuldades no monitoramento de caldeiras de vapor a gás utilizadas em edificações residenciais e comerciais. O sistema atual de telemetria e análise de dados apresenta limitações que impedem a visualização em tempo real e a tomada de decisões preventivas. Essas falhas impactam a eficiência operacional e impedem a identificação antecipada de falhas, o que poderia reduzir custos e otimizar o desempenho energético para os clientes.

## 1.1 Objetivos

O projeto em parceria com a Comgás surge da necessidade de aprimorar essa gestão e o acompanhamento de sistemas que utilizam gás natural. A seguir, estão descritos os objetivos gerais e específicos que orientam essa iniciativa.

### 1.1.1 Objetivo geral
O objetivo geral do projeto é desenvolver uma solução inteligente baseada em IoT para o monitoramento e análise de desempenho de caldeiras a gás, com a finalidade de otimizar o consumo energético, reduzir custos operacionais e aumentar a eficiência dos sistemas de aquecimento em condomínios e instalações comerciais. Essa solução permitirá à Comgás acompanhar indicadores em tempo real, antecipar falhas operacionais e propor estratégias preventivas, fortalecendo seu compromisso com a sustentabilidade, a inovação e a transparência com seus clientes.

### 1.1.2 Objetivo Específico
- Análise de Desempenho e Eficiência: Estabelecer métricas e parâmetros para avaliar o funcionamento das caldeiras, identificando padrões de consumo, desvios e oportunidades de melhoria operacional.
- Apoio à Tomada de Decisão: Desenvolver relatórios e visualizações em dashboards que auxiliem gestores, síndicos e equipes técnicas na interpretação dos dados e na adoção de ações preventivas baseadas em evidências.
- Melhoria da Experiência do Cliente: Proporcionar uma interface intuitiva e acessível que permita a clientes e gestores acompanhar de forma clara os dados de consumo e eficiência, fortalecendo a confiança na marca Comgás.
- Sustentabilidade e Transparência: Contribuir para o uso responsável do gás natural, apoiando os compromissos da Comgás com a eficiência energética e a sustentabilidade ambiental, ao mesmo tempo em que amplia a transparência com os clientes sobre o consumo e desempenho dos equipamentos.
- Centralização e Acompanhamento de Dados: Criar um sistema que integre informações de múltiplas caldeiras, permitindo a visualização e o acompanhamento contínuo de indicadores de desempenho energético e consumo de gás.
- Prevenção de Falhas e Otimização de Custos: Aplicar análises preditivas para detectar anomalias e prevenir falhas nos sistemas de aquecimento, reduzindo gastos com manutenção corretiva e interrupções no serviço.

## 1.2 Proposta da solução

### Descrição da Solução

O projeto é uma plataforma digital centralizada para o monitoramento em tempo real das caldeiras de vapor a gás que compõem a estrutura de distribuição da Comgás atraves de sensores de temperatura(confirmar com o professor/equipe). Seu objetivo é medir continuamente a vazão de água quente e as temperaturas de ida e retorno, a fim de estimar a energia térmica fornecida (em kWh térmicos) e, a partir dessa estimativa, calcular o consumo de gás da caldeira — convertendo a energia térmica em volume de gás, com visualizações adaptadas a diferentes níveis de acesso, incluindo visões detalhadas e alertas avançados.


### Como a plataforma Resolve o Problema

- **Medição:** Sensores de vazão e temperatura conectados a um microcontrolador (por exemplo, ESP32 ou similar) para calcular localmente a energia térmica instantânea (kWh térmicos).

- **Transmissão de dados:** Envio periódico das medições para a nuvem via rede (Wi-Fi ou LoRa, dependendo da infraestrutura disponível).

- **Visualização:** Painel web ou aplicativo simples apresentando os valores de energia térmica e uma estimativa do consumo de gás, com histórico de leituras em formato gráfico e alertas para níveis críticos.


## 1.3 Justificativa

### Defesa da Proposta

O sistema IoT proposto para o monitoramento de caldeiras representa um avanço essencial para a digitalização e eficiência energética no setor de gás. O atual processo de operação carece de visibilidade em tempo real, o que leva a desperdícios, falhas não detectadas e custos elevados. A criação de uma plataforma centralizada, capaz de coletar, analisar e exibir dados de temperatura e vazão, permitirá que a Comgás e seus clientes passem de uma postura reativa para uma **gestão preditiva e inteligente das caldeiras**, otimizando o consumo e prolongando a vida útil dos equipamentos.


### Potenciais e Benefícios

- **Eficiência energética e sustentabilidade**: Redução do consumo de gás natural ao ajustar as caldeiras conforme a demanda real, minimizando desperdícios e emissões de CO₂.  
- **Previsibilidade de consumo**: Com medições contínuas, é possível estimar padrões de gasto e evitar picos inesperados nas faturas.  
- **Gestão remota e em tempo real**: A centralização dos dados na nuvem permite que síndicos, zeladores e a própria Comgás acompanhem o desempenho das caldeiras em qualquer momento.  
- **Redução de custos operacionais**: Menos manutenções emergenciais, maior eficiência térmica e melhor aproveitamento do gás.  
- **Melhoria na experiência do cliente**: Alertas automáticos, histórico de consumo e insights personalizados fortalecem a transparência e a confiança dos condomínios.  
- **Fidelização e modernização do portfólio Comgás**: Oferta de um serviço inovador que agrega valor ao fornecimento de gás, modernizando instalações antigas e reforçando o compromisso com o uso racional de energia.

### Diferenciais da Solução

- **Monitoramento contínuo e automatizado**: Sensores de vazão e temperatura capturam dados em tempo real, integrados a um microcontrolador IoT (como o ESP32).  
- **Análise térmica inteligente**: Conversão da energia térmica (kWh) em estimativas de consumo de gás, com base no poder calorífico e na eficiência dos equipamentos.  
- **Interface acessível e personalizada**: Painel digital com níveis de acesso diferenciados — síndico, zelador e morador —, mostrando consumo, custo estimado e alertas operacionais.  
- **Integração climática**: Possibilidade de correlacionar temperatura ambiente e padrões sazonais com o consumo de gás, antecipando variações.  
- **Base técnica confiável**: Construído com referência em padrões da própria Comgás e utilizando métricas como PCI e PCS do gás natural.  

### Impacto Esperado

A adoção do sistema IoT consolidará a *Comgás como referência em gestão energética inteligente* no setor residencial e comercial. Entre os principais impactos estão:

- *Economia direta para condomínios*: Redução de até 20% nos custos de aquecimento, a partir da operação mais eficiente das caldeiras.  
- *Transparência e confiança*: Clientes mais conscientes do seu consumo e do impacto de suas decisões no custo mensal.  
- *Ação climática e sustentabilidade*: Menor emissão de gases de efeito estufa ao otimizar o uso do gás natural.  
- *Base para novos serviços*: Plataforma escalável que pode evoluir para incluir predição de falhas, integração com painéis solares e novos tipos de consumo energético.

# <a name="c2"></a>2. Metodologia (sprint 3)

_Descreva as etapas da metodologia RM-ODP que foram utilizadas para o desenvolvimento, citando o referencial teórico. Você deve apenas enunciar os métodos, sem dizer ainda como ele foi aplicado e quais resultados obtidos._

# <a name="c3"></a>3. Desenvolvimento e Resultados 

## 3.1. Domínio de Fundamentos de Negócio


### 3.1.1. Contexto da Indústria (sprint 1)

#### Concorrência

A Comgás é a maior distribuidora de gás natural canalizado do Brasil, operando sob concessão que abrange cerca de 180 municípios no estado de São Paulo, com uma rede de mais de 17 mil km de gasodutos e aproximadamente 2,6 milhões de clientes (ARSESP, 2025; Comgás, 2024). Inserida nesse território, a empresa detém cerca de 95% do *market share* nos segmentos residencial e comercial, funcionando como um monopólio natural regulado (ARSESP, 2025).

Em âmbito nacional, outras distribuidoras regionais como Naturgy, Sulgás e Gasmig atuam em diferentes estados, enfrentando desafios regulatórios e tecnológicos similares, o que reforça a complexidade e dinamismo do setor brasileiro (FGV Energia, 2025; EPE, 2025).

Essas transformações têm sido impulsionadas principalmente pelo Novo Mercado de Gás, o qual ampliou significativamente o número de comercializadores e transportadores a partir de 2021, gerando maior competição e diversificação no mercado (ANP, 2025).

Importante destacar que, paralelamente a esse cenário, a energia elétrica, especialmente oriunda de fontes renováveis como solar e eólica, desponta como uma concorrente cada vez mais forte do gás natural. Essa fonte renovável não apenas cresce em capacidade instalada, mas também se torna mais competitiva em termos de custo e sustentabilidade ambiental. A eletricidade renovável tem sido adotada como alternativa para aquecimento, processos industriais e usos residenciais, representando uma ameaça real e contínua à demanda pelo gás natural (G1, 2025).

Essa pressão é ampliada pelo custo do gás natural no Brasil, que é em média R$ 43 por milhão de BTUs superior ao custo vigente nos Estados Unidos, estimulando a busca por opções energéticas mais econômicas e sustentáveis (G1, 2025). Por isso, a Comgás precisa intensificar seus esforços de inovação, eficiência operacional e diversificação da matriz energética, investindo também em gases renováveis para manter sua relevância no mercado (Eixos, 2025; MME, 2025).

#### Modelo de Negócio

O modelo de negócio da Comgás assenta-se na operação de uma vasta rede de distribuição, com fornecimento médio diário em torno de 11,6 milhões m³ de gás natural (Relatório Comgás, 2024). A diversificação do portfólio de fornecedores, agora composto por empresas independentes e importadores além da Petrobras, resulta da abertura e regulação do Novo Mercado de Gás (ANP, 2025).

Financeiramente, a empresa demonstrou saúde robusta ao reportar, em 2024, lucro líquido de R$ 1,79 bilhão (alta de 27%), receita líquida de R$ 15,4 bilhões e Ebitda de R$ 3,7 bilhões (Estadão, 2025; MZIQ, 2025). A estrutura de capital da companhia, com alavancagem controlada em 2,2 vezes dívidas brutas sobre EBITDA, garante capacidade para investimentos cripticamente planejados (MZIQ, 2025).

Adicionalmente, a previsão regulatória indica que a totalidade da rede urbana será equipada com medidores inteligentes até 2026, o que deverá resultar em ganhos importantes de eficiência e qualidade no serviço prestado (ARSESP, 2025).

#### Tendências

O setor brasileiro de distribuição de gás natural encontra-se em plena expansão e modernização, orientado pelas políticas públicas do Plano Nacional Integrado das Infraestruturas de Gás Natural e Biometano e pelo programa Gás para Todos (EPE, 2025; MME, 2025). Em agosto de 2025, a produção nacional alcançou 188,9 milhões de m³/dia, crescendo 18,2% em relação ao ano anterior, com o pré-sal respondendo por 78% dessa produção (ANP, 2025).

Porém, a pressão competitiva gerada pela eletricidade renovável e a contínua necessidade de sustentabilidade impõem desafios que demandam inovação e adaptação (G1, 2025). A adoção de soluções digitais, como sistemas de monitoramento remoto e análise de dados avançada, tornam-se indispensáveis para elevar o desempenho operacional e melhorar a experiência do consumidor (Megawhat Energy, 2025; ARSESP, 2025).

Considerando esse contexto de mercado dinâmico, é fundamental examinar as pressões competitivas na indústria por meio da análise estruturada das Cinco Forças de Porter, que esclarece os desafios e oportunidades para a Comgás no atual cenário brasileiro.


<div style="text-align: center;">
  <p style="font-size: smaller; margin-bottom: 5px;">Figura x</p>
  <img src="../assets/5-forcas-porter.png" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: grupo x</em></p>
</div>


**Rivalidade entre concorrentes existentes (Baixa)**:

A Comgás domina o mercado de São Paulo com cerca de 95% de market share no segmento residencial e comercial na área de concessão (ARSESP, 2025). A rivalidade direta é praticamente inexistente, já que as demais empresas atuam em outras regiões do Brasil, como a Naturgy no Rio de Janeiro e a Sulgás no Rio Grande do Sul.

**Ameaça de novos entrantes (Baixa)**:

As barreiras de entrada são extremamente altas, com investimentos estimados em bilhões de reais, demandando infraestrutura de gasodutos, licenças governamentais de longo prazo e forte economia de escala (EPE, 2025). Esses custos tornam inviável a entrada de novos competidores na área da Comgás.

**Ameaça de produtos substitutos (Alta)**:

Fontes alternativas como eletricidade renovável, GLP e biomassa exercem pressão sobre a demanda por gás natural. O custo do gás no Brasil é cerca de R$ 43 por milhão de BTUs mais alto que nos EUA, o que intensifica o risco de substituição por outras fontes (G1, 2025).

**Poder de barganha dos compradores (Baixa)**:

Consumidores residenciais, comerciais e industriais têm baixo poder de barganha devido à regulação do mercado e à dependência da infraestrutura da Comgás. Pequenos consumidores são cativos, e os grandes têm pouca flexibilidade para migrações totais por causa de contratos e requisitos técnicos (ARSESP, 2025).

**Poder de barganha dos fornecedores (Alto)**:

O suprimento de gás é concentrado em poucos grandes players — principalmente Petrobras, Shell e importadores independentes — que detêm mais de 85% do fornecimento nacional (ANP, 2025). Essa concentração dá a eles alto poder de negociação, influenciando preços, contratos e os custos operacionais da Comgás.

#### Conclusão

A indústria de distribuição de gás natural no Brasil, liderada regionalmente pela Comgás em São Paulo, demonstra um equilíbrio entre uma estrutura de monopólio natural e as pressões competitivas trazidas pelo aumento da competição no mercado e pelas fontes energéticas substitutas.

O domínio da Comgás, suportado por barreiras expressivas, precisão regulatória e forte base financeira, passa por desafios provocados pela expansão da eletricidade renovável e das demandas por descarbonização. Ainda assim, o setor oferece oportunidades de crescimento e inovação por meio das novas políticas públicas, digitalização e inserção de gases renováveis.

Deste modo, a capacidade da Comgás de se adaptar às forças competitivas, gerar eficiência e investir em tecnologia será essencial para sua sustentabilidade e liderança futura, oferecendo segurança energética e contribuindo para a competitividade industrial do país.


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

_A Política de privacidade para o projeto de acordo com a LGPD deve ser escrita considerando o projeto que os alunos estão criando. Os pontos a seguir precisam ser apresentados. O aluno pode utilizar o Gerador de Política de Privacidade (https://www.nuvemshop.com.br/ferramentas/gerador-politica-de-privacidade), criado pela Nuvemshop e, de acordo com a empresa, já adaptado a LGPD para ter uma prévia e ajustar de acordo com o seu projeto._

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
_BOM (Bill of Material) pode ser definido como uma lista completa de materiais, que detalha todos os itens necessários para construir, fabricar ou reparar um produto. Deve-se preencher o template fornecido.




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

O desenvolvimento do protótipo de simulação ocorreu inteiramente na plataforma **Wokwi**, acessível através do link:  
[https://wokwi.com/projects/445534909201200129](https://wokwi.com/projects/445534909201200129)

Para facilitar o trabalho colaborativo entre os membros do grupo, foi criada uma conta compartilhada no Gmail (**grupo4modulo4inteli@gmail.com**), permitindo que todos pudessem contribuir simultaneamente no desenvolvimento do projeto.

---

Visão Geral do Protótipo

Este protótipo representa uma evolução significativa na concepção do dispositivo de monitoramento, funcionando como uma **“Bancada de Teste Virtual da Caldeira”**.  

A arquitetura foi cuidadosamente planejada para simular o núcleo funcional do sistema, demonstrando não apenas a capacidade de leitura dos sensores, mas também o processamento de dados e a interface completa de interação com o usuário.

A simulação utiliza **três potenciômetros** conectados às entradas analógicas do **ESP32** (pinos **D34**, **D35** e **D32**), representando os sensores reais de:

- Vazão (0 a 100 litros por minuto)  
- Temperatura de Ida (20°C a 90°C)  
- Temperatura de Retorno (20°C a 90°C)

---

Firmware e Processamento

O coração do sistema reside no **firmware desenvolvido para o ESP32**, que executa uma sequência precisa de operações.  

Primeiramente, o microcontrolador realiza a **leitura contínua dos valores analógicos** provenientes dos potenciômetros. Esses valores brutos são então convertidos em **unidades de engenharia significativas**, permitindo que o sistema trabalhe com grandezas reais.

O cálculo mais importante do sistema é a **determinação da potência térmica instantânea** (em quilowatts), obtida pela fórmula que relaciona:

> Vazão (L/s) × ΔT (diferença entre temperaturas de ida e retorno) × 4.184  

Este cálculo fornece uma medida precisa da energia térmica sendo transferida pela caldeira em tempo real.

---

Interface de Visualização

Para a visualização das informações processadas, o protótipo incorpora um **display TFT ILI9341**, conectado ao ESP32 via interface **SPI** (pinos **D15**, **D2**, **D4**, **D23** e **D18**).

O display apresenta continuamente todos os parâmetros relevantes:
- Vazão atual do sistema  
- Temperaturas de ida e retorno  
- Potência térmica calculada  

A interface foi projetada para oferecer **leitura clara e imediata** dos dados operacionais da caldeira.

---

Interface Homem-Máquina (IHM)

A IHM foi desenvolvida com especial atenção à **usabilidade** e à **comunicação eficaz do estado operacional** do sistema.

Indicadores Visuais – LED RGB

Um **LED RGB de cátodo comum**, controlado pelos pinos **D12**, **D13** e **D14**, serve como indicador visual primário do status operacional:

- **Verde sólido:** operação normal (ΔT ≥ 5°C)  
- **Amarelo piscante:** estado de atenção (0°C < ΔT < 5°C)  
- **Vermelho sólido:** erro crítico (ΔT ≤ 0°C)

Alertas Sonoros – Buzzer

Um **buzzer** conectado ao pino **D27** fornece alertas sonoros diferenciados:

- **Atenção:** beeps curtos a cada 2 segundos  
- **Erro crítico:** tom contínuo  

Controle do Alarme – Botão

Um **botão de ação** (pino **D25**, com resistor pull-up interno) permite ao usuário **silenciar o alarme sonoro** em qualquer estado, mantendo apenas a sinalização visual.

---

Estrutura de Software

Toda a lógica de transição entre estados e controle da IHM foi encapsulada em uma classe denominada **StatusMonitor**.  

Essa classe:
- Gerencia os três estados operacionais (**NORMAL**, **WARNING**, **ERROR**)  
- Controla o comportamento do LED RGB e do buzzer  
- Mantém o registro do estado de silenciamento do alarme  

Essa abordagem orientada a objetos torna o código **organizado, manutenível e expansível**.

---

Ilustração da Simulação

A figura apresentada ilustra toda a configuração da simulação na plataforma Wokwi, mostrando o **ESP32 como elemento central**, rodeado pelos componentes periféricos:

- Três potenciômetros (entradas dos sensores)  
- Display TFT (dados em tempo real)  
- LED RGB (status operacional)  
- Buzzer (alertas sonoros)  
- Botão (interação do usuário)

Esta **“Bancada Virtual”** demonstra efetivamente todos os conceitos e funcionalidades que serão implementados no dispositivo físico final.

<div align="center">
  <sub>Figura X - Protótipo Wokwi - Bancada Virtual</sub>
  <br>
  <img src="../assets/prototipo-wokwi.png" alt="Protótipo Wokwi - Bancada Virtual">
  <br>
  <sup>Fonte: Grupo X</sup>
</div>


#### Casos de Teste e Registros de Simulação

A tabela a seguir detalha os testes realizados para validar a lógica do protótipo e a HMI em diferentes cenários operacionais.

| **#** | **Bloco**                    | **Componente de entrada**                                 | **Leitura da entrada**                                 | **Componente de saída**                   | **Leitura da saída**                                                                 | **Descrição**                                                                                                                            |
| ----- | ---------------------------- | --------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 01    | Inicialização                | (Nenhum, apenas energização)                              | Sistema é energizado                                   | 1. Display TFT<br>2. LED RGB              | 1. Exibe "Inicializando..."<br>2. Verde Sólido (após init)                           | Teste de Sucesso (Boot): Confirma que o ESP32 iniciou, o display foi detectado e a HMI entrou no estado Normal padrão.                   |
| 02    | Operação Normal              | Potenciômetros (D34, D35, D32)                            | Ajustados para Vazao > 0 e T_Ida > T_Retorno + 5°C     | 1. Display TFT<br>2. LED RGB<br>3. Buzzer | 1. Exibe valores e Potencia > 0<br>2. Verde Sólido<br>3. Silencioso                  | Teste de Sucesso (Normal): Simula operação padrão. O sistema calcula a potência e indica status normal.                                  |
| 03    | Atenção (Baixo dT)           | Potenciômetros (D34, D35, D32)                            | Ajustados para Vazao > 0 e 0 < T_Ida - T_Retorno < 5°C | 1. Display TFT<br>2. LED RGB<br>3. Buzzer | 1. Exibe valores e Potencia baixa<br>2. Amarelo Piscante (0.5s)<br>3. Beep a cada 2s | Teste de Sucesso (Warning): Simula baixa eficiência. O sistema calcula a potência e ativa os alertas visual e sonoro de Atenção.         |
| 04    | Silenciar Atenção            | 1. Pots em Atenção (Teste 03)<br>2. Botão Silenciar (D25) | 2. Pressionado (LOW)                                   | 1. Buzzer<br>2. LED RGB                   | 1. Silencia<br>2. Continua Amarelo Piscante                                          | Teste de Sucesso (Interação): Usuário pressiona o botão durante o estado de Atenção. O alarme sonoro para, mas o alerta visual persiste. |
| 05    | Erro (dT <= 0)               | Potenciômetros (D34, D35, D32)                            | Ajustados para T_Retorno >= T_Ida                      | 1. Display TFT<br>2. LED RGB<br>3. Buzzer | 1. Exibe valores e Potencia = 0.0<br>2. Vermelho Sólido<br>3. Tom Contínuo           | Teste de Falha (Sucesso na Detecção): Simula leitura inválida. O sistema zera a potência e ativa os alertas visual e sonoro de Erro.     |
|06|Erro (Vazão <= 0)|Potenciômetro Vazão (D34)|Ajustado para Zero (Vazao = 0)|1. Display TFT 2. LED RGB 3. Buzzer|1. Exibe Vazao: 0.0 e Potencia = 0.0 2. Vermelho Sólido 3. Tom Contínuo|Teste de Falha (Sucesso na Detecção - Vazão): Simula ausência de fluxo. Sistema entra em Erro e ativa alertas visual e sonoro.|
| 07    | Silenciar Erro               | 1. Pots em Erro (Teste 05)<br>2. Botão Silenciar (D25)    | 2. Pressionado (LOW)                                   | 1. Buzzer<br>2. LED RGB                   | 1. Silencia<br>2. Continua Vermelho Sólido                                           | Teste de Sucesso (Interação): Usuário pressiona o botão durante o estado de Erro. O alarme sonoro para, mas o alerta visual persiste.    |
| 08    | Recuperação (Erro -> Normal) | 1. Pots em Erro<br>2. Pots ajustados para Normal          | 2. T_Ida > T_Retorno + 5°C                             | 1. LED RGB<br>2. Buzzer                   | 1. Muda para Verde Sólido<br>2. Silencia (e reseta flag buzzerMuted)                 | Teste de Sucesso (Recuperação): A condição de erro é corrigida. O sistema retorna ao estado Normal e reseta a lógica de silêncio.        |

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

AGÊNCIA NACIONAL DO PETRÓLEO, GÁS NATURAL E BIOCOMBUSTÍVEIS (ANP). Agenda Regulatória 2025: Novo Mercado de Gás. Brasília: ANP, 2025.
Disponível em: https://www.gov.br/anp/pt-br/acesso-a-informacao/acoes-e-programas/agenda-regulatoria. Acesso em: 22 out. 2025.

AGÊNCIA REGULADORA DE SÃO PAULO (ARSESP). Comgás - 2024/2025. São Paulo: ARSESP, 2025.
Disponível em: https://www.arsesp.sp.gov.br/Documentosgerais/IMCG-2025-Comgas.pdf. Acesso em: 22 out. 2025.

COMGÁS. Relatório de Sustentabilidade 2024. São Paulo: Comgás, 2024.
Disponível em: https://www.comgas.com.br/media/ic2igszk/relatorio-de-sustentabilidade-2024.pdf. Acesso em: 22 out. 2025.

COMGÁS. Resultados Financeiros e Dados Operacionais 2024/2025. São Paulo: Comgás, 2025.
Disponível em: https://api.mziq.com/mzfilemanager/v2/d/14abe1c8-5911-4e94-a991-82f500120a89/fd821d24-bbfc-8d9b-7521-2f20004cd294?origin=1. Acesso em: 22 out. 2025.

EMPRESA DE PESQUISA ENERGÉTICA (EPE). Plano Nacional Integrado das Infraestruturas de Gás Natural e Biometano – PNIIGB. Brasília: EPE, 2025.
Disponível em: https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/plano-nacional-integrado-das-infraestruturas-de-gas-natural-e-biometano-pniigb. Acesso em: 22 out. 2025.

FUNDACÃO GETÚLIO VARGAS ENERGIA (FGV Energia). Informe de Óleo & Gás – Fevereiro/2025 e Maio/2025. Rio de Janeiro: FGV Energia, 2025.
Disponível em: https://fgvenergia.fgv.br/publicacao/informe-de-oleo-gas-fevereiro2025. Acesso em: 22 out. 2025.

G1. Gás Natural: custo no Brasil é R$ 43 por MM BTU mais alto que nos EUA e gera pressão por fontes alternativas. 2025.
Disponível em: https://g1.globo.com/economia/noticia/2025/08/26/brasil-tem-mais-empresas-de-gas-natural-mas-infraestrutura-e-regulacao-inibem-queda-de-preco.ghtml. Acesso em: 22 out. 2025.

MEGAWHAT ENERGY. Distribuição de energia no Brasil deve ser digitalizada em até dez anos. São Paulo: Megawhat, 2025.
Disponível em: https://megawhat.energy/economia-e-politica/distribuicao-de-energia-no-brasil-deve-ser-digitalizada-em-ate-dez-anos/. Acesso em: 22 out. 2025.

MINISTÉRIO DE MINAS E ENERGIA (MME). Programa Gás para Todos e estratégias para expansão do gás natural. Brasília: MME, 2025.
Disponível em: https://www.gov.br/mme/pt-br/assuntos/noticias/gas-para-todos-vai-estimular-crescimento-da-demanda-por-glp-em-2025-projeta-estudo-da-epe. Acesso em: 22 out. 2025.

PORTAL DA EPE. Balanço Energético Nacional 2025. Brasília: EPE, 2025.
Disponível em: https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/balanco-energetico-nacional-2025. Acesso em: 22 out. 2025.


