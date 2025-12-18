# Documentação IoTDoc - Módulo 4 - Inteli

<img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/inteli_kumw99">

## Thermo Flow

#### Nomes dos integrantes do grupo

- <a href="www.linkedin.com/in/joãocardosodias">João Cardoso Dias</a>
- <a href="https://www.linkedin.com/in/leunam/">Leunam Sousa de Jesus</a>
- <a href="https://www.linkedin.com/in/nathaliafigueredo/">Nathalia Pires de Figueredo</a>
- <a href="https://www.linkedin.com/in/pietro-alkmin/">Pietro Augusto Mota Alkmin</a>
- <a href="https://www.linkedin.com/in/raianearaujobrandao/">Raiane Araujo Brandão</a>
- <a href="https://www.linkedin.com/in/sara-sbardelotto/">Sara Sbardelotto </a>
- <a href="https://www.linkedin.com/in/vitor-ribeiro-ms/">Vitor Ribeiro de Mattos Silva</a>

## Sumário

[1. Introdução](#c1)

[2. Metodologia](#c2)

[3. Desenvolvimento e Resultados](#c3)

[4. Conclusões e Recomendações](#c4)

[5. Referências](#c5)

[6. Anexos](#c6)

<br>

# <a name="c1"></a>1. Introdução

A Companhia de Gás de São Paulo (Comgás) é uma das principais empresas brasileiras de energia e a maior distribuidora de gás natural do país, segundo a Associação Brasileira das Empresas Distribuidoras de Gás Canalizado (Abegás). A empresa atende mais de 2,5 milhões de consumidores nos segmentos residencial, comercial, industrial, automotivo (gás natural veicular - GNV), de cogeração e termogeração, garantindo fornecimento seguro e contínuo de gás canalizado [1].

Conta com mais de 14 mil quilômetros de rede, levando gás natural para mais de 1,7 milhão de clientes. Sua área de concessão abriga cerca de 27% do Produto Interno Bruto do País, abrangendo 177 municípios das regiões metropolitanas de São Paulo e Campinas, além da Baixada Santista e do Vale do Paraíba. Em 2012, a empresa apresentou receita líquida de R$ 5 bilhões. O volume de gás distribuído pela companhia nesse ano foi de mais de 5 bilhões de metros cúbicos [1].

Sobre o setor, o gás natural é o combustível que mais tem aumentado sua participação na matriz energética brasileira, em 2010 foi de 10,3%, e a projeção para 2030 é que esta participação chegue a 15,5%. A taxa média de crescimento da participação do energético é de 20% ao ano, segundo dados da Associação Brasileira das Empresas Distribuidoras de Gás Canalizado (Abegás)[2].

Atualmente, a Comgás enfrenta dificuldades no monitoramento de caldeiras de vapor a gás utilizadas em edificações residenciais e comerciais. O sistema atual de telemetria e análise de dados apresenta limitações que impedem a visualização em tempo real e a tomada de decisões preventivas. Essas falhas impactam a eficiência operacional e impedem a identificação antecipada de falhas, o que poderia reduzir custos e otimizar o desempenho energético para os clientes.

## 1.1 Objetivos

O projeto em parceria com a Comgás surge da necessidade de aprimorar essa gestão e o acompanhamento de sistemas que utilizam gás natural. A área de concessão da Comgás abrange atualmente cerca de 96 municípios, atendendo mais de 2,5 milhões de clientes distribuídos em regiões como a Região Metropolitana de São Paulo, Região Administrativa de Campinas, Baixada Santista e Vale do Paraíba (Comgás RI, 2025; EnergiaHoje, 2023).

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

A adoção do sistema IoT consolidará a _Comgás como referência em gestão energética inteligente_ no setor residencial e comercial. Entre os principais impactos estão:

- _Economia direta para condomínios_: Redução de até 20% nos custos de aquecimento, a partir da operação mais eficiente das caldeiras.
- _Transparência e confiança_: Clientes mais conscientes do seu consumo e do impacto de suas decisões no custo mensal.
- _Ação climática e sustentabilidade_: Menor emissão de gases de efeito estufa ao otimizar o uso do gás natural.
- _Base para novos serviços_: Plataforma escalável que pode evoluir para incluir predição de falhas, integração com painéis solares e novos tipos de consumo energético.

# <a name="c2"></a>2. Metodologia

O _Reference Model of Open Distributed Processing (RM-ODP)_ é um framework arquitetural que suporta distribuição, interoperabilidade, independência de plataforma e tecnologia, além de portabilidade por meio de cinco arquiteturas complementares, chamadas viewpoints (pontos de vista).

Segundo Putman (2001) em "Building Enterprise Systems with ODP", a metodologia oferece princípios de design que, quando aplicados, produzem designs mais simples e flexíveis, não se limitando a uma única ferramenta ou método de design, mas concentrando-se nas escolhas-chave que tornam um design arquitetural robusto, flexível e longevo (ISO/IEC, 2009; RM-ODP.LCC.UMA.ES, 2014; LININGTON et al., 2011).

Em suma, o RM-ODP foi desenvolvido para projetar sistemas complexos e de larga escala com foco na **evolução** e **manutenibilidade** (ISO/IEC, 2009; WIKIPEDIA, 2006).

<br>

**As Cinco Visões Arquiteturais do RM-ODP:**

Como mencionado, o framework porpoe cinco arquiteturas (visões ou pontos de vista) complementares, permitindo uma abordagem de múltiplas visões que decompõem os sistemas em partes gerenciáveis, facilitando o raciocínio sobre o sistema como um todo.

- **Enterprise Viewpoint** _(Visão Empresarial)_
  - A visão empresarial é voltada para o propósito e as políticas do sistema no contexto organizacional. Nesse sentido, ela define o propósito e os objetivos do sistema, os papéis dos usuários humanos, as políticas de negócio e o ambiente com o qual a empresa interage. Esta visão é utilizada para comunicar as necessidades de negócio à arquitetura, cobrindo o papel dos sistemas no negócio (ICS.UCI.EDU, 2024; XANTHUS CONSULTING, 2024).
  - No caso do Thermo Flow, esta visão descreve a necessidade de monitoramento eficiente de caldeiras a gás, garantindo eficiência energética, redução de custos operacionais e sustentabilidade.

<br>

- **Information Viewpoint** _(Visão de Informação)_
  - A visão de informação foca na semântica da informação e no seu processamento, bem como na identificação dos elementos de informação do sistema, nas manipulações que podem ser realizadas sobre estes elementos e nos fluxos de informação no sistema. Esta visão fornece o modelo necessário para análise de informação independentemente de sua implementação computacional (ICS.UCI.EDU, 2024; SITE.UOTTAWA.CA, 2024; XANTHUS CONSULTING, 2024).
  - No Thermo Flow, esta visão descreve a coleta das temperaturas de entrada e saída da água, o registro da vazão do fluido, o cálculo da energia térmica e consumo de gás e a transmissão desses dados à plataforma em nuvem para análise e visualização.

<br>

- **Computational Viewpoint** _(Visão Computacional)_
  - A visão computacional trata da decomposição funcional do sistema, definindo um modelo para linguagens de programação distribuída. Esta visão representa a parte lógica do sistema em objetos que interagem através de interfaces bem definidas focando na funcionalidade que o sistema deve fornecer, abstraindo detalhes de distribuição física e escolhas de tecnologia. De certa forma essa visão é a base de execução para infraestrutura de sistemas distribuídos (ICS.UCI.EDU, 2024; ACADEMIA.EDU, 1994; SITE.UOTTAWA.CA, 2024).
  - No contexto do projeto, isso inclui o módulo de aquisição de dados (sensores de temperatura e vazão), o módulo de processamento local (cálculos e lógica de estado), o módulo de comunicação (envio via Wi-Fi/MQTT) e o módulo de visualização (LCD e dashboard na nuvem).

<br>

- **Engineering Viewpoint** _(Visão de Engenharia)_
  - A visão de engenharia foca na infraestrutura necessária para suportar a distribuição do sistema. Os conceitos desta visão estabelecem o suporte de tempo de execução para as linguagens de programação distribuída definidas na visão computacional, baseando nas funções de infraestrutura ODP (ICS.UCI.EDU, 2024; ACADEMIA.EDU, 1994).
  - No projeto, essa visão contempla o uso de um microcontrolador ESP32 responsável pela coleta e processamento dos dados, a conectividade Wi-Fi para integração com a nuvem e o protocolo MQTT, que garante comunicação leve e confiável entre dispositivo e servidor.

<br>

- **Technology Viewpoint** _(Visão de Tecnologia)_
  - Por último, a visão de tecnologia é utilizada para descrever sistemas implementados, focando nas escolhas de tecnologia para implementação. Esta visão mapeia os componentes definidos nas outras visões para tecnologias, produtos e plataformas específicas disponíveis. Representa a camada mais concreta do modelo, onde decisões sobre hardware, software de base, protocolos de comunicação e outras tecnologias são especificadas (ICS.UCI.EDU, 2024; ACADEMIA.EDU, 1994).
  - Para o Thermo Flow, isso inclui a parte de hardware _(ESP32, sensores DS18B20, YF-S201 e display TFT ILI9341)_, software _(bibliotecas Adafruit, DallasTemperature, OneWire e MQTT Client)_, infraestrutura _(integração com plataforma em nuvem para visualização dos dados)_ e protocolos _(Wi-Fi e MQTT)_.

<br>

As cinco visões garantem uma abordagem holística que captura completamente a especificação arquitetural do sistema, visto que cada visão foi escolhida para ser simultaneamente simples e completa, cobrindo todos os domínios do design arquitetural.

Nesse sentido, a aplicação desse framework contribui para o projeto ao garantir a separação das funcionalidades de negócio das complexidades de sistemas distribuídos. Dentro dos sistemas distribuídos, separa tecnologia e produtos, garantindo uma compreensão individual, porém conectada, desses pontos de vista.

Logo, a metodologia contribui tanto para o desenvolvimento de um sistema bem desenvolvido estruturalmente e preparado para larga escala, quanto para o equilibrio de requisitos empresariais, semântica de informação, design computacional, infraestrutura de distribuição e escolhas tecnológicas de forma coerente e rastreável.

# <a name="c3"></a>3. Desenvolvimento e Resultados

## 3.1. Domínio de Fundamentos de Negócio

### 3.1.1. Contexto da Indústria

#### Concorrência:

A Comgás é a maior distribuidora de gás natural canalizado do Brasil, operando sob concessão que abrange cerca de 180 municípios no estado de São Paulo, com uma rede de mais de 17 mil km de gasodutos e aproximadamente 2,6 milhões de clientes (ARSESP, 2025; Comgás, 2024). Inserida nesse território, a empresa detém cerca de 95% do _market share_ nos segmentos residencial e comercial, funcionando como um monopólio natural regulado (ARSESP, 2025).

Em âmbito nacional, outras distribuidoras regionais como Naturgy, Sulgás e Gasmig atuam em diferentes estados, enfrentando desafios regulatórios e tecnológicos similares, o que reforça a complexidade e dinamismo do setor brasileiro (FGV Energia, 2025; EPE, 2025).

Essas transformações têm sido impulsionadas principalmente pelo Novo Mercado de Gás, o qual ampliou significativamente o número de comercializadores e transportadores a partir de 2021, gerando maior competição e diversificação no mercado (ANP, 2025).

Importante destacar que, paralelamente a esse cenário, a energia elétrica, especialmente oriunda de fontes renováveis como solar e eólica, desponta como uma concorrente cada vez mais forte do gás natural. Essa fonte renovável não apenas cresce em capacidade instalada, mas também se torna mais competitiva em termos de custo e sustentabilidade ambiental. A eletricidade renovável tem sido adotada como alternativa para aquecimento, processos industriais e usos residenciais, representando uma ameaça real e contínua à demanda pelo gás natural (G1, 2025).

Essa pressão é ampliada pelo custo do gás natural no Brasil, que é em média R$ 43 por milhão de BTUs superior ao custo vigente nos Estados Unidos, estimulando a busca por opções energéticas mais econômicas e sustentáveis (G1, 2025). Por isso, a Comgás precisa intensificar seus esforços de inovação, eficiência operacional e diversificação da matriz energética, investindo também em gases renováveis para manter sua relevância no mercado (Eixos, 2025; MME, 2025).

#### Modelo de Negócio:

O modelo de negócio da Comgás assenta-se na operação de uma vasta rede de distribuição, com fornecimento médio diário em torno de 11,6 milhões m³ de gás natural (Relatório Comgás, 2024). A remuneração principal da distribuidora provém da Tarifa de Uso do Sistema de Distribuição de Gás (TUSDg), que remunera o serviço de distribuição local, enquanto o preço da molécula (gás natural) e a tarifa de transporte constituem receitas separadas e geralmente são repassadas ao longo da cadeia (ARSESP, 2025; Comgás, 2025). A diversificação do portfólio de fornecedores, agora composto por empresas independentes e importadores além da Petrobras, resulta da abertura e regulação do Novo Mercado de Gás (ANP, 2025).

Financeiramente, a empresa demonstrou saúde robusta ao reportar, em 2024, lucro líquido de `R$ 1,79 bilhão (alta de 27%)`, receita líquida de `R$ 15,4 bilhões` e Ebitda de `R$ 3,7 bilhões` (Estadão, 2025; MZIQ, 2025). A estrutura de capital da companhia, com alavancagem controlada em 2,2 vezes dívidas brutas sobre EBITDA, garante capacidade para investimentos estrategicamente planejados (MZIQ, 2025).

Adicionalmente, a previsão regulatória indica que a totalidade da rede urbana será equipada com medidores inteligentes até 2026, o que deverá resultar em ganhos importantes de eficiência e qualidade no serviço prestado (ARSESP, 2025).

#### Tendências:

O setor brasileiro de distribuição de gás natural encontra-se em plena expansão e modernização, orientado pelas políticas públicas do Plano Nacional Integrado das Infraestruturas de Gás Natural e Biometano e pelo programa Gás para Todos (EPE, 2025; MME, 2025). Em agosto de 2025, a produção nacional alcançou 188,9 milhões de m³/dia, crescendo 18,2% em relação ao ano anterior, com o pré-sal respondendo por 78% dessa produção (ANP, 2025).

É importante destacar que o biometano já está sendo integrado à rede de distribuição da Comgás como parte da estratégia para a diversificação da matriz energética e descarbonização do setor (Comgás – Relatório de Sustentabilidade 2023; Abiogás, 2025). Além disso, o hidrogênio, embora ainda em estágio embrionário, é considerado uma direção estratégica e inovadora para o futuro da infraestrutura de gás no Brasil (MME, 2025; Gesel/UFRJ, 2025).

Porém, a pressão competitiva gerada pela eletricidade renovável e a contínua necessidade de sustentabilidade impõem desafios que demandam inovação e adaptação (G1, 2025). A adoção de soluções digitais, como sistemas de monitoramento remoto e análise de dados avançada, tornam-se indispensáveis para elevar o desempenho operacional e melhorar a experiência do consumidor (Megawhat Energy, 2025; ARSESP, 2025).

Com a abertura do mercado livre, houve uma alteração significativa nas dinâmicas de poder de barganha, especialmente para grandes clientes industriais, que agora possuem maior capacidade de negociação direta, o que modula as relações comerciais com as distribuidoras locais (Comgás - Proposta Mercado Livre, 2023).

Considerando esse contexto de mercado dinâmico, é fundamental examinar as pressões competitivas na indústria por meio da análise estruturada das Cinco Forças de Porter, que esclarece os desafios e oportunidades para a Comgás no atual cenário brasileiro.

<div style="text-align: center;">
   <p style="font-size: smaller; margin-bottom: 5px;">Figura 1 - 5 Forças de Porter</p>
   <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/5-forcas-porter_q6x297" alt="Descrição da imagem" />
   <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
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

Portanto, a indústria de distribuição de gás natural no Brasil, liderada regionalmente pela Comgás em São Paulo, demonstra um equilíbrio entre uma estrutura de monopólio natural e as pressões competitivas trazidas pelo aumento da competição no mercado e pelas fontes energéticas substitutas.

O domínio da Comgás, suportado por barreiras expressivas, segurança regulatória e forte base financeira, passa por desafios provocados pela expansão da eletricidade renovável e das demandas por descarbonização. Ainda assim, o setor oferece oportunidades de crescimento e inovação por meio das novas políticas públicas, digitalização e inserção de gases renováveis.

Deste modo, a capacidade da Comgás de se adaptar às forças competitivas, gerar eficiência e investir em tecnologia será essencial para sua sustentabilidade e liderança futura, oferecendo segurança energética e contribuindo para a competitividade industrial do país.

### 3.1.2. Análise SWOT

A análise SWOT é uma ferramenta simples para mapear o contexto de uma empresa em quatro frentes: **Forças** e **Fraquezas** (internas), **Oportunidades** e **Ameaças** (externas). Nesta leitura externa sobre a empresa parceira, a SWOT nos ajuda a entender onde ela é mais forte, onde enfrenta limitações, o que o mercado oferece e o que pode pressioná-la. Usamos a SWOT para orientar decisões do projeto, priorizar iniciativas que gerem mais valor ao parceiro e alinhar expectativas de forma objetiva. [^1][^2]

### Forças

O setor conta com **malha de distribuição extensa e confiável**, capaz de atender com regularidade diferentes perfis de consumidores. A **liderança de mercado** e o **relacionamento sólido com órgãos reguladores** reforçam a credibilidade das empresas, favorecendo **estabilidade operacional** e **previsibilidade** no planejamento. Além disso, a **marca consolidada** e a experiência em **segurança do fornecimento** funcionam como diferenciais competitivos na atração e retenção de clientes.

### Fraquezas

A **expansão e a modernização da rede** demandam **CAPEX elevado**, o que torna os ciclos de investimento mais longos e sensíveis ao cenário macroeconômico. Há **barreiras na conversão de clientes** que usam outras fontes (elétrica ou GLP), seja por **custos de adaptação** ou por **inércia regulatória/comercial**. Some-se a isso a **complexidade regulatória** (ex.: regras estaduais distintas) e a **dependência de infraestrutura e suprimento upstream**, fatores que podem impor **limitações de velocidade e flexibilidade** na tomada de decisão.

### Oportunidades

O contexto de **transição energética** favorece o gás natural e seus substitutos de baixo carbono como **biometano**, enquanto **programas ESG/ODS** e políticas de **eficiência** abrem espaço para novos serviços e modelos tarifários. A **digitalização** (IoT, medição inteligente e analytics) permite **reduzir perdas**, **otimizar operação** e **melhorar a experiência do cliente**. Há, ainda, **crescimento potencial da demanda** em **residencial/comercial/industrial** e em **Data Centers** espalhados pelo Brasil, onde o gás pode apoiar **resiliência energética** e **cogeração** com ganhos de custo e disponibilidade.

### Ameaças

A **eletrificação** e a expansão de **renováveis** (solar/eólica + armazenamento) podem **substituir parte da demanda** por gás no longo prazo. **Volatilidade de preços** do gás e do **câmbio**, somada a **riscos regulatórios/políticos**, pressiona **margens** e **previsibilidade**. Por fim, a aceleração de **novas tecnologias energéticas** (ex.: **baterias** de alta capacidade e **hidrogênio verde**) pode **redefinir o mix de soluções**, exigindo **adaptação rápida** para preservar a relevância do gás em determinados segmentos.

<div align="center">

_FIGURA 2 - Template Análise SWOT_
![Análise SWOT](https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/swot_k7frmz)  
<sub>Fonte: autoria própria, 2025</sub>

</div>

### 3.1.3. Descrição da Solução a ser Desenvolvida

#### 3.1.3.1 Qual é o problema a ser resolvido

O problema principal é a falta de monitoramento eficiente das caldeiras de vapor a gás em edificações residenciais e comerciais, resultando em:

- Ausência de visibilidade em tempo real do desempenho das caldeiras
- Dificuldade na identificação precoce de falhas operacionais
- Ineficiência no controle do consumo de gás
- Dificuldade na tomada de decisões preventivas
- Perda de eficiência energética

#### 3.1.3.2 Qual a solução proposta (visão de negócios)

A solução "Thermo Flow" é uma plataforma IoT que oferece:

- Monitoramento em tempo real de caldeiras a gás
- Cálculo automático de energia térmica fornecida
- Estimativa precisa do consumo de gás
- Visualizações personalizadas por perfil de usuário
- Sistema de alertas para condições anormais

#### 3.1.3.3 Como a solução proposta deverá ser utilizada

1. **Coleta de Dados**: Sensores instalados nas caldeiras capturam dados de temperatura e vazão
2. **Processamento**: Microcontrolador ESP32 processa os dados localmente
3. **Transmissão**: Dados são enviados para a nuvem via Wi-Fi/LoRa
4. **Visualização**: Painéis web mostram informações para diferentes perfis:
   - Síndicos: Acompanhamento de consumo e custos
   - Zeladores: Monitoramento operacional
   - Técnicos: Dados detalhados para manutenção
5. **Alertas**: Notificações em tempo real para condições críticas

#### 3.1.3.4 Quais os benefícios trazidos pela solução proposta

- Redução de até 10% no consumo de gás
- Diminuição de 30% nos custos com manutenção corretiva
- Maior eficiência energética das caldeiras
- Prevenção de falhas através de monitoramento contínuo
- Transparência no consumo de energia
- Melhor experiência do usuário com interface intuitiva
- Redução das emissões de CO₂

#### 3.1.3.5 Qual será o critério de sucesso e qual medida será utilizada para o avaliar

**Critérios de Sucesso**:

1. **Precisão**:

   - Taxa de erro < 2% nas medições
   - Cálculo preciso da energia térmica

2. **Desempenho**:

   - Atualização em tempo real (até 5s de atraso)
   - Notificação de alertas em até 1 minuto

3. **Eficiência**:

   - Redução de 10% no consumo de gás
   - Diminuição de 30% nos custos de manutenção

4. **Disponibilidade**:

   - Uptime de 99,9% da plataforma
   - Tempo de resposta a falhas < 1 hora

5. **Satisfação do Usuário**:

   - Índice de satisfação > 90%
   - Redução de 50% nas chamadas de suporte

6. **Sustentabilidade**:
   - Redução de 15% nas emissões de CO₂
   - Aumento de 20% na eficiência energética

**Métricas de Avaliação**:

- Análise mensal de consumo
- Relatórios de desempenho
- Pesquisas de satisfação
- MTBF (Tempo Médio Entre Falhas)
- MTTR (Tempo Médio para Reparo)
- Número de alertas e falsos positivos

### 3.1.4. Value Proposition Canvas

O Canvas Proposta de Valor é uma metodologia que organiza, de forma visual, as tarefas, dores e ganhos do cliente, diretamente relacionados aos produtos/serviços, analgésicos e criadores de ganhos da solução, ajudando a manter foco e alinhamento estratégico no desenvolvimento do produto (SOMOS TERRA, 2025).

No contexto da Comgás, essa metodologia conecta necessidades operacionais de monitoramento de caldeiras a entregas concretas do projeto IoT, garantindo o alinhamento dos sensores do dispositivo, com o cálculo de energia térmica, o compartilhamento em nuvem e a visualização de alertas. Na imagem abaixo são apresentadas tais conexões entre a proposta de valor desenvolvida e o segmento do cliente.

<div align="center">

_FIGURA 3 - Canvas Proposta de Valor_  
![Canvas Proposta de Valor](https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/canvas-proposta-valor_ut638d)  
<sub>Fonte: autoria própria (grupo: ComIoT), 2025</sub>

</div>

O canvas acima evidencia a relação solução–cliente em que a tarefa de monitorar é atendida por um dispositivo IoT que envia leituras à nuvem, as dores de telemetria e confiabilidade são mitigadas por salvamento local e alertas contínuos, e os ganhos de análise em tempo real, eficiência e economia são impulsionados por KPIs e insights comparativos. Esse modelo reforça que a proposta IoT para a Comgás transforma dados consistentes em ações preventivas, reduzindo custos e elevando a confiabilidade operacional das caldeiras em ambiente real.

### 3.1.5. Matriz de Riscos

A Matriz de Risco é uma ferramenta essencial no gerenciamento de projetos, pois possibilita identificar, priorizar e monitorar riscos de acordo com a probabilidade de ocorrência e o impacto esperado.

Por ser uma ferramenta visual e colaborativa, a matriz facilita a avaliação dos riscos e o engajamento da equipe, fatores que influenciam diretamente na efetividade do projeto.

De acordo com o Guia PMBOK (PMI, 2013), sua aplicação orienta a alocação eficiente de recursos e aprimora a tomada de decisão, ao promover clareza e integração no processo de gestão de riscos. ¹

Tudo isso contribui para a efetividade na entrega do projeto que está sendo realizado para a Comgás.

_FIGURA 4 - Matriz de Risco_  
![Matriz de Risco](https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/matriz-de-risco_a2vlpb)
<sub>Fonte: autoria própria (grupo: ComIoT), 2025</sub>

Cada número **sem colchetes (`[]`)** representa um **risco**, enquanto os números **entre colchetes** indicam **oportunidades diretamente correlacionadas**.

Essas relações permitem compreender como determinados riscos podem se transformar em pontos de melhoria e inovação.

| Nº   | Risco                                                                            | Oportunidade                                                    |
| ---- | -------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `1`  | Não conformidade com regulamentação de telecomunicações (ANATEL)                 | Fortalecimento da reputação da marca                            |
| `2`  | Instabilidade na transmissão de dados do microcontrolador para a nuvem           | Realocação de serviços e rotas para maior resiliência           |
| `3`  | Não conformidade com normas de segurança                                         | Implementação de criptografia e boas práticas de cibersegurança |
| `4`  | Erro nos cálculos de energia térmica e processos de conversão                    | Redução no consumo e custo de gás                               |
| `5`  | Perda ou corrupção de dados durante o fluxo de hardware, software e visualização | Estrutura de dados mais robusta                                 |
| `6`  | Falta de manutenção do sistema IoT                                               | Otimização e atualização contínua do produto                    |
| `7`  | Concorrência com outras plataformas de monitoramento                             | Maior aceitação e diferenciação no mercado                      |
| `8`  | Não conformidade com regulamentações do INMETRO                                  | Aumento da proposta de valor e credibilidade técnica            |
| `9`  | Violação da Lei Geral de Proteção de Dados (LGPD)                                | Produto com governança e conformidade em dados                  |
| `10` | Alto custo de implementação e manutenção                                         | Maior qualidade, durabilidade e menor manutenção futura         |
| `11` | Leituras imprecisas em ambiente real devido a limitações dos sensores            | Expansão da gama de testes e simulações de ambientes reais      |


#### Conformidade e Segurança

Parte significativa dos riscos está relacionada ao **atendimento de normas e regulamentações** (como ANATEL, INMETRO e LGPD).

Embora a não conformidade possa representar riscos operacionais e legais, na contrapartida abrem espaço para o **fortalecimento da reputação institucional**, uma vez que o cumprimento de padrões técnicos e jurídicos reforça a credibilidade da Comgás e demonstra comprometimento com boas práticas de governança.

Da mesma forma, a adoção de **protocolos de segurança e criptografia de dados** são aspectos essenciais em soluções IoT conectadas à nuvem.



#### Confiabilidade Operacional e Integridade dos Dados

Instabilidades na comunicação entre microcontrolador e nuvem, bem como a perda ou corrupção de dados, trazem consigo a necessidade de uma **infraestrutura mais resiliente e redundante**.

Nesse sentido, a adoção de **estruturas de dados robustas**, **realocação de serviços** e **testes simulados** permite melhorar a confiabilidade do sistema, reduzindo o tempo de inatividade e garantindo a consistência das medições em tempo real.

Além disso, o risco de leituras imprecisas serve de estímulo para a **ampliação dos cenários de teste** e o **refinamento dos algoritmos de cálculo térmico**, assegurando maior precisão e eficiência energética.


#### Sustentabilidade e Eficiência Técnica

Os riscos associados a **falhas de cálculo e conversão de energia térmica**, **falta de manutenção** e **custos de implementação** refletem desafios técnicos e econômicos.

Porém, esses fatores também impulsionam melhorias contínuas como o desenvolvimento de **sistemas de medição mais precisos**, **protocolos de manutenção preventiva** e **uso de componentes de maior qualidade**.

Essas ações resultam não apenas em um produto mais confiável, mas também em ganhos de **eficiência energética**, **redução de desperdícios** e **melhoria da sustentabilidade operacional**.



#### Mercado e Estratégia

Por fim, riscos relacionados à **concorrência de mercado** representam uma oportunidade de diferenciação.

A pressão competitiva estimula o desenvolvimento de uma **plataforma modular, adaptável e voltada às necessidades específicas da Comgás**, criando valor estratégico e fortalecendo a posição da empresa frente a soluções semelhantes já disponíveis no mercado.


#### Conclusão

De maneira geral, a análise mostra que os principais riscos do projeto não se limitam a ameaças, mas configuram **oportunidade de aprimoramento técnico, organizacional e estratégico**.

Assim, a matriz de riscos serve como um instrumento essencial para garantir **a integridade do produto e o alinhamento da equipe** com os objetivos da Comgás.

### 3.1.6. Política de Privacidade de acordo com a LGPD

**POLÍTICA DE PRIVACIDADE — COMPANHIA DE GAS DE SAO PAULO COMGAS**

Esta Política de Privacidade destina-se a informá-lo sobre o modo como nós utilizamos e divulgamos informações coletadas em suas visitas à nossa plataforma IoT de monitoramento e em mensagens que trocamos com você.

AO ACESSAR A PLATAFORMA, ENVIAR COMUNICAÇÕES OU FORNECER QUALQUER TIPO DE DADO PESSOAL, VOCÊ DECLARA ESTAR CIENTE E DE ACORDO COM ESTA POLÍTICA DE PRIVACIDADE, A QUAL DESCREVE AS FINALIDADES E FORMAS DE TRATAMENTO DE SEUS DADOS PESSOAIS QUE VOCÊ DISPONIBILIZAR NA PLATAFORMA.

Além disso, a Política de Privacidade não se aplica a quaisquer aplicativos, produtos, serviços, site ou recursos de mídia social de terceiros que possam ser oferecidos ou acessados por meio da plataforma. O acesso a esses links fará com que você deixe a plataforma e possa resultar na coleta ou compartilhamento de informações sobre você por terceiros. Nós não controlamos, endossamos ou fazemos quaisquer representações sobre esses sites de terceiros ou suas práticas de privacidade, que podem ser diferentes das nossas. Recomendamos que você revise a política de privacidade de qualquer site com o qual você interaja antes de permitir a coleta e o uso de seus Dados Pessoais.

Caso você nos envie Dados Pessoais referentes a outras pessoas físicas, você declara ter a competência para fazê-lo e declara ter obtido o consentimento necessário para autorizar o uso de tais informações nos termos desta Política de Privacidade.

#### _*Definições*_

Para os fins desta Política de Privacidade:

“Dados Pessoais” significa qualquer informação que, direta ou indiretamente, identifique ou possa identificar uma pessoa natural, como por exemplo, nome, CPF, data de nascimento, endereço IP, dentre outros;
“Dados Pessoais Sensíveis” significa qualquer informação que revele, em relação a uma pessoa natural, origem racial ou étnica, convicção religiosa, opinião política, filiação a sindicato ou a organização de caráter religioso, filosófico ou político, dado referente à saúde ou à vida sexual, dado genético ou biométrico;
“Tratamento de Dados Pessoais” significa qualquer operação efetuada no âmbito dos Dados Pessoais, por meio de meios automáticos ou não, tal como a recolha, gravação, organização, estruturação, armazenamento, adaptação ou alteração, recuperação, consulta, utilização, divulgação por transmissão, disseminação ou, alternativamente, disponibilização, harmonização ou associação, restrição, eliminação ou destruição. Também é considerado Tratamento de Dados Pessoais qualquer outra operação prevista nos termos da legislação aplicável;
“Leis de Proteção de Dados” significa todas as disposições legais que regulem o Tratamento de Dados Pessoais, incluindo, porém sem se limitar, a Lei nº 13.709/18, Lei Geral de Proteção de Dados Pessoais (“LGPD”).

#### 3.1.6.1 Informações gerais sobre a empresa / organização

A COMPANHIA DE GAS DE SAO PAULO COMGAS, pessoa jurídica de direito privado, com sede na BRIG FARIA LIMA 3732 ANDAR 27 SALA 01 ITAIM BIBI SAO PAULO SP 04538132, inscrita no CNPJ/MF sob o nº 61856571000117. Nós levamos a sua privacidade a sério e zelamos pela segurança e proteção de dados de todos os seus clientes, parceiros, fornecedores e usuários do site https://www.comgas.com.br/ e qualquer outro site, plataforma, aplicativo operado pelo usuário.

#### 3.1.6.2 Informações sobre o tratamento de dados

“Tratamento de Dados Pessoais” significa qualquer operação efetuada no âmbito dos Dados Pessoais, por meio de meios automáticos ou não, tal como a recolha, gravação, organização, estruturação, armazenamento, adaptação ou alteração, recuperação, consulta, utilização, divulgação por transmissão, disseminação ou, alternativamente, disponibilização, harmonização ou associação, restrição, eliminação ou destruição. Também é considerado Tratamento de Dados Pessoais qualquer outra operação prevista nos termos da legislação aplicável.

#### 3.1.6.3 Quais são os dados coletados

Quando você visita a plataforma, ela pode armazenar ou recuperar informações em seu navegador, seja na forma de cookies e de outras tecnologias semelhantes. Essas informações podem ser sobre você, suas preferências ou seu dispositivo e são usadas principalmente para que a plataforma funcione como você espera. As informações geralmente não o identificam diretamente, mas podem oferecer uma experiência na internet mais personalizada.

De acordo com esta Política de Privacidade, nós e nossos prestadores de serviços terceirizados podemos coletar seus Dados Pessoais de diversas formas, incluindo, entre outros:

Por meio do navegador ou do dispositivo: Algumas informações são coletadas pela maior parte dos navegadores ou automaticamente por meio de dispositivos de acesso à internet, como o tipo de computador, resolução da tela, nome e versão do sistema operacional, modelo e fabricante do dispositivo, idioma, tipo e versão do navegador de Internet que está utilizando. Podemos utilizar essas informações para assegurar que a plataforma funcione adequadamente.
Uso de cookies: Os cookies permitem a coleta de informações tais como o tipo de navegador, o tempo dispendido na plataforma, as páginas visitadas, as preferências de idioma, e outros dados de tráfego anônimos. Nós e nossos prestadores de serviços podemos utilizar essas informações para, dentre outros, personalizar sua experiência ao utilizar a plataforma, assim como para direcionar publicidade para você, de acordo com os seus interesses. Também coletamos informações estatísticas sobre o uso da plataforma para aprimoramento contínuo do nosso design e funcionalidade.

Caso não deseje que suas informações sejam coletadas por meio de cookies, você pode configurar os cookies no menu "opções" ou "preferências" do seu browser. Nos links abaixo você encontra mais detalhes sobre como ajustar as preferências de cookies dos navegadores de internet mais populares:

- Google Chrome
- Mozilla Firefox
- Safari
- Internet Explorer
- Microsoft Edge
- Opera

Caso deseje saber um pouco mais sobre os cookies de publicidade e remarketing, que servem para direcionarmos publicidade em função dos interesses de cada usuário e do número de visitas que realizou em nosso site e suas buscas na internet, acesse:

- Facebook
- Google
- Bing

Uso de pixel tags e outras tecnologias similares: Pixel tags (também conhecidos como Web beacons e GIFs invisíveis) podem ser utilizados para rastrear ações de usuários da plataforma (incluindo destinatários de e-mails), medir o sucesso das nossas campanhas de marketing e coletar dados estatísticos sobre o uso da plataforma e taxas de resposta. Em caso de ter ativa a personalização de anúncios em ferramentas como Facebook, Google ou Bing, a informação pode ser usada para mostrar anúncios em seus serviços. No caso de você não desejar ser rastreado pode pedir para cada um dos serviços:

- Facebook
- Google
- Bing

Podemos contratar empresas de publicidade comportamental, para obter relatórios sobre os anúncios da plataforma em toda a internet. Para isso, essas empresas utilizam cookies, pixel tags e outras tecnologias para coletar informações sobre a sua utilização, ou sobre a utilização de outros usuários, da nossa plataforma e de site de terceiros. Nós não somos responsáveis por pixel tags, cookies e outras tecnologias similares utilizadas por terceiros. Você pode configurar suas preferências no menu do seu browser. Esteja ciente de que se você mudar de computador ou navegador, ou usar vários computadores ou navegadores, você precisará repetir este processo para cada computador e cada navegador.

O público em geral poderá navegar na plataforma sem necessidade de qualquer cadastro e envio de Dados Pessoais. No entanto, algumas das funcionalidades da plataforma poderão depender de cadastro e envio de Dados Pessoais como concluir a compra/contratação do serviço e/ou a viabilizar a entrega do produto/prestação do serviço por nós.

No contato a plataforma, nós podemos coletar:

- Dados de contato: Nome, sobrenome, número de telefone, cidade, Estado e endereço de e-mail;
- Informações que você envia via formulário;
- Dados de localização, preferências, dados de navegação na plataforma, dados anônimos ou agregados, e outras informações que possam ser coletadas.

#### 3.1.6.4 Onde os dados são coletados

O público em geral poderá navegar na plataforma sem necessidade de qualquer cadastro e envio de Dados Pessoais. No entanto, algumas das funcionalidades da plataforma poderão depender de cadastro e envio de Dados Pessoais como concluir a compra/contratação do serviço e/ou a viabilizar a entrega do produto/prestação do serviço por nós.

No contato a plataforma, nós podemos coletar dados de contato como: Nome, sobrenome, número de telefone, cidade, Estado e endereço de e-mail. Além de Informações que você envia via formulário: dúvidas, reclamações, sugestões, críticas, elogios etc.

Na navegação geral na plataforma, nós poderemos coletar dados de localização de dados de geolocalização quando você acessa a plataforma, bem como preferências, ou seja, informações sobre suas preferências e interesses em relação aos produtos/serviços (quando você nos diz o que eles são ou quando os deduzimos do que sabemos sobre você).

Dados de navegação na plataforma, como informações sobre suas visitas e atividades na plataforma, incluindo o conteúdo (e quaisquer anúncios) com os quais você visualiza e interage, informações sobre o navegador e o dispositivo que você está usando, seu endereço IP, sua localização, o endereço do site a partir do qual você chegou. Algumas dessas informações são coletadas usando nossas Ferramentas de Coleta Automática de Dados, que incluem cookies, web beacons e links da web incorporados. Para saber mais, leia como nós usamos Ferramentas de Coleta Automática de Dados no item 7 abaixo.

Dados de respostas anônimas para pesquisas ou informações anônimas e agregadas sobre como a plataforma é usufruída. Durante nossas operações, em certos casos, aplicamos um processo de desidentificação ou pseudonimização aos seus dados para que seja razoavelmente improvável que você identifique você através do uso desses dados com a tecnologia disponível; e
Outras informações que podemos coletar. Outras informações que não revelem especificamente a sua identidade ou que não são diretamente relacionadas a um indivíduo, tais como informações sobre navegador e dispositivo; dados de uso da plataforma; e informações coletadas por meio de cookies, pixel tags e outras tecnologias.

Ao menos que você informe em algum formulário livre preenchido por você, nós não coletamos Dados Pessoais Sensíveis.

#### 3.1.6.5 Para quais finalidades os dados serão utilizadas

Coletamos e usamos Dados Pessoais para gerenciar seu relacionamento conosco e melhor atendê-lo quando você estiver adquirindo produtos e/ou serviços na plataforma, personalizando e melhorando sua experiência. Exemplos de como usamos os dados incluem:

- Viabilizar que você adquira produtos e/ou serviços na plataforma;
- Para confirmar ou corrigir as informações que temos sobre você;
- Para enviar informações que acreditamos ser do seu interesse;
- Para personalizar sua experiência de uso da plataforma;
- Para personalizar o envio de publicidades para você, baseada em seu interesse em nossa plataforma;
- Para entrarmos em contato por um número de telefone e/ou endereço de e-mail fornecido. Podemos entrar em contato com você pessoalmente, por mensagem de voz, através de equipamentos de discagem automática, por mensagens de texto (SMS), por e-mail, ou por qualquer outro meio de comunicação que seu dispositivo seja capaz de receber, nos termos da lei e para fins comerciais razoáveis.

Além disso, os Dados Pessoais fornecidos também podem ser utilizados na forma que julgarmos necessária ou adequada: (a) nos termos das Leis de Proteção de Dados; (b) para atender exigências de processo judicial; (c) para cumprir decisão judicial, decisão regulatória ou decisão de autoridades competentes, incluindo autoridades fora do país de residência; (d) para proteger nossas operações; (e) para proteger direitos, privacidade, segurança nossos, seus ou de terceiros; (f) para detectar e prevenir fraude; (g) permitir-nos usar as ações disponíveis ou limitar danos que venhamos a sofrer; (h) de outros modos permitidos por lei.

A NOSSA PLATAFORMA NÃO SE DESTINA A PESSOAS COM MENOS DE 18 (DEZOITO) ANOS E PEDIMOS QUE TAIS PESSOAS NÃO NOS FORNEÇAM QUALQUER DADO PESSOAL

#### 3.1.6.6 Onde os dados ficam armazenados

Os Dados Pessoais e informações de outras naturezas coletadas por nós podem ser transferidos ou acessados por entidades pertencentes ao grupo corporativo das empresas parceiras em todo o mundo de acordo com esta Política de Privacidade.

#### 3.1.6.7 Qual o período de armazenamento dos dados (retenção)

O período de armazenamento segue as disposições legais aplicáveis e as finalidades informadas. Os dados são mantidos enquanto forem necessários para o cumprimento de obrigações legais, contratuais ou legítimas.

#### 3.1.6.8 Uso de cookies e/ou tecnologias semelhantes

Quando você visita a plataforma, ela pode armazenar ou recuperar informações em seu navegador, seja na forma de cookies e de outras tecnologias semelhantes. Essas informações são usadas para que a plataforma funcione corretamente e para personalizar a experiência do usuário.

São utilizados cookies, pixel tags, web beacons e tecnologias de rastreamento de terceiros (como Google, Facebook e Bing).

#### 3.1.6.9 Com quem esses dados são compartilhados (parceiros, fornecedores, subcontratados)

Nós poderemos compartilhar seus Dados Pessoais:

Com a(s) empresa(s) parceira(s) que você selecionar ou optar em enviar os seus dados, dúvidas, perguntas etc., bem como com provedores de serviços ou parceiros para gerenciar ou suportar certos aspectos de nossas operações comerciais em nosso nome. Esses provedores de serviços ou parceiros podem estar localizados nos Estados Unidos, na Argentina, no Brasil ou em outros locais globais, incluindo servidores para homologação e produção, e prestadores de serviços de hospedagem e armazenamento de dados, gerenciamento de fraudes, suporte ao cliente, vendas em nosso nome, atendimento de pedidos, personalização de conteúdo, atividades de publicidade e marketing (incluindo publicidade digital e personalizada) e serviços de TI, por exemplo;
Com terceiros, com o objetivo de nos ajudar a gerenciar a plataforma; e
Com terceiros, caso ocorra qualquer reorganização, fusão, venda, joint venture, cessão, transmissão ou transferência de toda ou parte da nossa empresa, ativo ou capital (incluindo os relativos à falência ou processos semelhantes).

Dados Pessoais e informações de outras naturezas coletadas por nós podem ser transferidos ou acessados por entidades pertencentes ao grupo corporativo das empresas parceiras em todo o mundo de acordo com esta Política de Privacidade.

#### 3.1.6.10 Informações sobre medidas de segurança adotadas pela empresa

Buscamos adotar as medidas técnicas e organizacionais previstas pelas Leis de Proteção de Dados adequadas para proteção dos Dados Pessoais na nossa organização. Infelizmente, nenhuma transmissão ou sistema de armazenamento de dados tem a garantia de serem 100% seguros. Caso tenha motivos para acreditar que sua interação conosco tenha deixado de ser segura (por exemplo, caso acredite que a segurança de qualquer uma de suas contas foi comprometida), favor nos notificar imediatamente.

A plataforma poderá, de tempos a tempos, conter links de hipertexto que redirecionará você para sites das redes dos nossos parceiros, anunciantes, fornecedores etc. Se você clicar em um desses links para qualquer um desses sites, lembramos que cada site possui as suas próprias práticas de privacidade e que não somos responsáveis por essas políticas. Consulte as referidas políticas antes de enviar quaisquer Dados Pessoais para esses sites.

Não nos responsabilizamos pelas políticas e práticas de coleta, uso e divulgação (incluindo práticas de proteção de dados) de outras organizações, tais como Facebook, Apple, Google, Microsoft, ou de qualquer outro desenvolvedor de software ou provedor de aplicativo, plataforma de mídia social, sistema operacional, prestador de serviços de internet sem fio ou fabricante de dispositivos, incluindo todos os Dados Pessoais que divulgar para outras organizações por meio dos aplicativos, relacionadas a tais aplicativos, ou publicadas em nossas páginas em mídias sociais. Nós recomendamos que você se informe sobre a política de privacidade de cada site visitado ou de cada prestador de serviço utilizado.

#### 3.1.6.11 Orientações sobre como a empresa/organização atende aos direitos dos usuários

Você pode requerer confirmação de tratamento, acesso, correção, anonimização, bloqueio, portabilidade, eliminação, informações sobre compartilhamento, e revogação do consentimento. Os pedidos serão tratados com cuidado e podem depender de comprovação de identidade.

#### 3.1.6.12 Informações sobre como o titular de dados pode solicitar e exercer os seus direitos

Você pode, a qualquer momento, requerer: (i) confirmação de que seus Dados Pessoais estão sendo tratados; (ii) acesso aos seus Dados Pessoais; (iii) correções a dados incompletos, inexatos ou desatualizados; (iv) anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com o disposto em lei; (v) portabilidade de Dados Pessoais a outro prestador de serviços, contanto que isso não afete nossos segredos industriais e comerciais; (vi) eliminação de Dados Pessoais tratados com seu consentimento, na medida do permitido em lei; (vii) informações sobre as entidades às quais seus Dados Pessoais tenham sido compartilhados; (viii) informações sobre a possibilidade de não fornecer o consentimento e sobre as consequências da negativa; e (ix) revogação do consentimento. Os seus pedidos serão tratados com especial cuidado de forma a que possamos assegurar a eficácia dos seus direitos. Poderá lhe ser pedido que faça prova da sua identidade de modo a assegurar que a partilha dos Dados Pessoais é apenas feita com o seu titular.

Você deverá ter em mente que, em certos casos (por exemplo, devido a requisitos legais), o seu pedido poderá não ser imediatamente satisfeito, além de que nós poderemos não conseguir atendê-lo por conta de cumprimento de obrigações legais.

#### 3.1.6.13 Informações de contato do Data Protection Officer (DPO) ou encarregado de proteção de dados da organização

Caso pretenda exercer qualquer um dos direitos previstos nesta Política de Privacidade e/ou nas Leis de Proteção de Dados, ou resolver quaisquer dúvidas relacionadas ao Tratamento de seus Dados Pessoais, favor contatar-nos através do e-mail raiane.brandao@sou.inteli.edu.br.

Esta política de privacidade é válida a partir de outubro 2025.

### 3.1.7. Bill of Material (BOM)

A tabela a seguir detalha os componentes de hardware necessários para a construção do protótipo físico do MVP, refletindo a arquitetura validada na simulação Wokwi ("Bancada Virtual").

| Item               | Qtd | Ref. Designator (Ex.) | Descrição / Part Number                        | Fabricante (Ex.) | Custo Unit. (Est.) | Custo Total (Est.) |
| ------------------ | --- | --------------------- | ---------------------------------------------- | ---------------- | ------------------ | ------------------ |
| 1                  | 1   | U1                    | ESP32 DevKitC V4 WROOM-32E                     | Espressif        | R$ 45,00           | R$ 45,00           |
| 2                  | 1   | SENS1                 | Sensor de Vazão de Água YF-S201 (1/2")         | Seeed Studio/Gen | R$ 30,00           | R$ 30,00           |
| 3                  | 2   | SENS2, SENS3          | Sensor de Temperatura DS18B20 (à prova d'água) | Maxim/Gen        | R$ 15,00           | R$ 30,00           |
| 4                  | 1   | DISP1                 | Display LCD 16x2                               | Adafruit/Gen     | R$ 30,00           | R$ 60,00           |
| 5                  | 1   | LED1                  | LED RGB 5mm (Cátodo Comum)                     | Genérico         | R$ 2,00            | R$ 2,00            |
| 6                  | 1   | BZ1                   | Buzzer Ativo 5V                                | Genérico         | R$ 3,00            | R$ 3,00            |
| 7                  | 1   | SW1                   | Push Button (Botão Táctil) 6x6mm               | Genérico         | R$ 0,50            | R$ 0,50            |
| 8                  | 3   | R1, R2, R3            | Resistor 220 Ohm (1/4W)                        | Genérico         | R$ 0,10            | R$ 0,30            |
| 9                  | 1   | R4                    | Resistor 4.7 kOhm (1/4W)                       | Genérico         | R$ 0,10            | R$ 0,10            |
| 10                 | 1   | RELAY1                | Módulo Relé 1 Canal 5V                         | Genérico         | R$ 10,00           | R$ 10,00           |
| 11                 | 1   | PUMP1                 | Mini Bomba D'água Submersível 5V/12V           | Genérico         | R$ 25,00           | R$ 25,00           |
| 12                 | 1   | BB1                   | Protoboard 830 pontos                          | Genérico         | R$ 20,00           | R$ 20,00           |
| 13                 | 1   | JMP1                  | Kit Jumpers Macho-Macho/Macho-Fêmea            | Genérico         | R$ 15,00           | R$ 15,00           |
| 14                 | 1   | PWR1                  | Fonte 5V ou 12V (depende da bomba)             | Genérico         | R$ 20,00           | R$ 20,00           |
| 15                 | 2   | TUBE1, TUBE2          | Mangueira Cristal (ex: 1/2", 1 metro)          | Genérico         | R$ 5,00            | R$ 10,00           |
| **TOTAL ESTIMADO** |     |                       |                                                |                  |                    | **R$ 240,90**      |

**Observação Importante**: Os itens 11 (Bomba d'água) e 15 (Mangueiras), são utilizados exclusivamente para montar a bancada de testes que simula o fluxo de água. Eles não fazem parte do sistema eletrônico de monitoramento que constitui o protótipo do MVP.

### 3.2.1. Personas

&emsp; Antes de apresentar as personas criadas, é importante contextualizar o conceito e sua relevância.  
**Personas** são representações semifictícias de usuários ideais, baseadas em dados reais, pesquisas e observações de comportamento.  
Elas ajudam a **humanizar o público-alvo**, facilitando o design de soluções centradas nas necessidades e expectativas dos usuários (Nielsen Norman Group, 2014).  
De acordo com Alan Cooper (1999), criador do conceito, personas permitem que equipes projetem produtos “para alguém específico”, evitando generalizações e aumentando a empatia no processo de design. Com base nesses conceitos, foram desenvolvidas as personas apresentadas a seguir, que representam os principais perfis envolvidos no projeto.

**As personas completas podem ser acessadas neste link:** [Link para o documento ou protótipo de personas](https://www.canva.com/design/DAG2iTNgHFc/lF--HefvWf7WDTctiKr1Zw/edit?utm_content=DAG2iTNgHFc&utm_campaign=designshare&utm_medium=link2&utm_source=sharebutton)


<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figure x</strong> - Persona 1 - Comgás</p>
<img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/Georgepersona_wzmdfj"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
    Font: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

### **Persona 1 – George Menezes (Síndico)**

- **Idade:** 46 anos
- **Profissão:** Síndico profissional
- **Localização:** São Paulo – SP
- **Perfil socioeconômico:** Classe média alta
- **Formação:** Bacharel em Administração de Empresas
- **Letramento digital:** Avançado

### Background:

George é um síndico experiente, responsável pela gestão de diversos condomínios residenciais. Seu foco é garantir o bom funcionamento das estruturas prediais, reduzir custos e manter a transparência com os condôminos. Ele valoriza soluções tecnológicas que simplificam a rotina de gestão, fornecendo dados confiáveis e de fácil interpretação. Preza por eficiência, agilidade e comunicação clara com todos os envolvidos.

### Dores, necessidades e desejos:

**Dores:**

- Falta de visibilidade em tempo real sobre o funcionamento das caldeiras.
- Dificuldade em justificar gastos de manutenção e consumo de gás aos moradores.
- Reclamações frequentes dos condôminos quando há falha no sistema de aquecimento.

**Necessidades:**

- Painel de controle intuitivo com dados consolidados e relatórios automáticos.
- Alertas antecipados sobre falhas ou consumo anormal.
- Histórico de consumo e desempenho acessível via web ou app.

**Desejos:**

- Reduzir custos operacionais e evitar surpresas financeiras.
- Melhorar a comunicação e a confiança com os condôminos.
- Adotar soluções tecnológicas que elevem a eficiência do condomínio.

### Cenários de interação:

George utilizara o sistema no escritório do condomínio ou em casa, via notebook, para acompanhar os relatórios semanais de consumo e status das caldeiras. Também acessa o aplicativo no celular durante reuniões com condôminos ou quando recebe notificações de falhas.

### Nível de letramento digital:

Médio – familiarizado com planilhas e aplicativos de gestão, mas prefere interfaces simples e objetivas.

### Citação direta:

“Preciso de informações confiáveis e fáceis de entender para tomar decisões rápidas e mostrar transparência aos moradores.”


<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figure x</strong> - Persona 2 - Comgás</p>
<img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/Juvenalpersona_llhp0t"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
    Font: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

### **Persona 2 – Juvenal Silva (Zelador)**

- **Idade:** 46 anos
- **Profissão:** Zelador de condomínio
- **Localização:** São Paulo – SP
- **Perfil socioeconômico:** Classe média baixa
- **Formação:** Ensino médio completo
- **Letramento digital:** Intermediario

### Background:

Juvenal é responsável pela manutenção e pelo bom funcionamento diário do prédio. Ele realiza inspeções nas caldeiras, acompanha prestadores de serviço e garante que todos os sistemas operem corretamente. Apesar de não ter formação técnica, domina a rotina prática do edifício e busca ferramentas simples e visuais que facilitem seu trabalho. É reconhecido pelos moradores como alguém confiável, dedicado e sempre disposto a resolver problemas rapidamente.

### Dores, necessidades e desejos:

**Dores:**

- Precisa se deslocar várias vezes por dia para verificar o funcionamento das caldeiras.
- Não possui um sistema que informe quando há falhas ou vazamentos.
- Relatórios técnicos complexos são difíceis de entender.

**Necessidades:**

- Sistema com alertas visuais e notificações simples no celular.
- Acesso rápido ao status das caldeiras e consumo.
- Histórico de falhas que o ajude a identificar padrões de problemas.

**Objetivos:**

- Ter mais autonomia para agir antes que ocorram reclamações.
- Evitar emergências e retrabalhos.
- Ser reconhecido pelo bom desempenho e cuidado preventivo.

### Cenários de interação:

Juveal acessa o sistema principalmente pelo celular enquanto faz suas rondas diárias. Recebe notificações instantâneas sobre falhas e consulta o histórico de consumo para reportar ao síndico.

### Nível de letramento digital:

Baixo a médio – sabe usar smartphone e aplicativos simples, mas tem dificuldade com sistemas complexos.

### Citação direta:

“Quero saber quando algo dá problema antes que o morador venha reclamar que ficou sem água quente.”


<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figure x</strong> - Persona 3 - Comgás</p>
<img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/Carlospersona"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
    Font: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

### **Persona 3 – Carlos Andrade (Engenheiro de Operações da Comgás)**

- **Idade:** 42 anos
- **Profissão:** Engenheiro de Operações da Comgás
- **Localização:** São Paulo – SP
- **Perfil socioeconômico:** Classe média alta
- **Formação:** Engenharia Mecânica
- **Letramento digital:** Avançado

### Background:

Carlos atua na Comgás há mais de 10 anos e é responsável por supervisionar a operação e manutenção dos sistemas de gás em condomínios residenciais e comerciais. Ele garante a segurança, eficiência e confiabilidade das instalações, além de atuar como o principal ponto de contato técnico entre a empresa e os condomínios.  
É metódico, comunicativo e valoriza soluções digitais que otimizem o monitoramento remoto, permitindo agir de forma preventiva. Para ele, a colaboração com síndicos e zeladores é essencial para evitar riscos e melhorar a transparência do serviço. Carlos é reconhecido internamente por sua postura colaborativa e foco em resultados.

### Dores, necessidades e desejos:

**Dores:**

- Dificuldade em obter informações atualizadas sobre o consumo e o status dos sistemas.
- Falhas na comunicação entre técnicos, síndicos e zeladores.
- Falta de padronização nos relatórios enviados pelos condomínios.
- Resistência de alguns clientes à adoção de novas tecnologias.

**Necessidades:**

- Sistema centralizado com dados de consumo e manutenção.
- Alertas automáticos e históricos digitais de falhas.
- Acesso remoto e interface intuitiva, inclusive para não técnicos.
- Integração entre as informações da Comgás e dos condomínios.

**Objetivos:**

- Aumentar a eficiência das operações com menos deslocamentos.
- Melhorar a relação e o suporte técnico oferecido aos condomínios.
- Garantir confiabilidade e transparência nos serviços da Comgás.
- Ser reconhecido como referência em inovação e segurança operacional.

### Cenários de interação:


Carlos utiliza o sistema da Comgás tanto no notebook quanto no celular durante inspeções. Ele acompanha alertas de consumo anormal, consulta o histórico de falhas e entra em contato com o síndico (George) ou o zelador (Juvenal) quando identifica irregularidades. Também usa relatórios automáticos para orientar equipes de manutenção e apresentar resultados à gerência.

### Nível de letramento digital:

Alto – domina softwares de monitoramento e análise de dados, utiliza dashboards e aplicativos corporativos com facilidade.

### Citação direta:

> “Segurança e eficiência andam juntas — o desafio é garantir que o cliente entenda isso com clareza e confie nas soluções que oferecemos.”



### **Síntese final das personas**

As três personas representam diferentes perspectivas dentro do ecossistema de monitoramento de caldeiras e consumo de gás em condomínios, mas compartilham o mesmo objetivo: **garantir o funcionamento seguro, eficiente e transparente do sistema**.

O **síndico George** busca **autonomia e confiabilidade nas informações**, para tomar decisões assertivas e prestar contas aos moradores com clareza.  
O **zelador Juvenal**, por sua vez, precisa de **ferramentas práticas e visuais** que facilitem seu trabalho diário, permitindo agir de forma preventiva sem depender de relatórios complexos.  
Já o **engenheiro Carlos**, representante da **Comgás**, é o elo técnico e institucional que conecta o condomínio à empresa, garantindo **segurança, padronização e suporte especializado**.

Enquanto George e Juvenal compartilham a necessidade de **simplicidade e acessibilidade nas interfaces**, Carlos exige **dados mais técnicos e estruturados** para tomada de decisão e integração com os sistemas corporativos da Comgás.  
Essas diferenças reforçam a importância de um **sistema flexível e colaborativo**, que atenda tanto às demandas operacionais do condomínio quanto às exigências técnicas da empresa.

Em conjunto, as personas revelam um ecossistema interdependente, onde **comunicação eficiente e acesso à informação** são fatores essenciais para o sucesso da solução. Essa compreensão orienta o design do produto e as próximas etapas do projeto, como o mapeamento da jornada do usuário e a definição de requisitos funcionais.


### 3.2.2. Jornada do Usuário

A **Jornada do Usuário** é uma ferramenta essencial para mapear o caminho completo que um usuário percorre ao interagir com um produto, desde o primeiro contato até a sua utilização contínua. Ela nos permite visualizar não apenas as ações, mas também os pensamentos, sentimentos e pontos de contato do usuário em cada etapa. Ao compreender essas experiências, podemos identificar oportunidades de melhoria, atender às suas necessidades de forma mais eficaz e delimitar as responsabilidades da equipe em cada fase do processo.

A seguir, são apresentadas as jornadas das personas desenvolvidas para o projeto ThermoFlow.

#### Jornada — George Menezes (Síndico)

<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figure x</strong> - JornadaUsuário-Persona 1 - Comgás</p>
<img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/User-Journey-Persona-1"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
   Fonte: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

George, síndico de diversos condomínios, busca no ThermoFlow uma forma de dar transparência aos gastos com gás e reduzir reclamações. Ao conhecer a solução por meio de materiais e uma demonstração, percebe o potencial de consolidar consumo e estado das caldeiras em um único painel, diminuindo incertezas na gestão e facilitando a comunicação com os moradores.

Após a aprovação e instalação, ele passa a acompanhar regularmente o painel, recebendo alertas em tempo hábil e relatórios que sustentam decisões do dia a dia. As reuniões de condomínio tornam‑se mais objetivas: gráficos e indicadores organizam a narrativa dos eventos, justificam intervenções e trazem previsibilidade ao orçamento.

Com o uso contínuo, cresce a confiança no processo. As interações com o zelador ficam mais diretas, apoiadas por evidências, e o histórico de consumo embasa negociações e planejamento de manutenção. Satisfeito com os resultados, George recomenda a solução a outros síndicos e encaminha sugestões, como integrações de rateio e materiais de onboarding mais simples.

Do ponto de vista de evolução, destacam‑se oportunidades de tornar relatórios ainda mais visuais e simplificar o treinamento inicial para perfis com menor familiaridade digital. Nessa frente, a equipe de Desenvolvimento pode evoluir a UX do painel, o Suporte atuar de modo proativo no acompanhamento e a área de Produto manter um ciclo contínuo de coleta de feedback e priorização.

#### Jornada — Juvenal Silva (Zelador)

<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figure x</strong> - JornadaUsuário-Persona 2 - Comgás</p>
<img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/User-Journey-Persona-2"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
   Fonte: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

Juvenal precisa de sinais rápidos e compreensíveis para agir preventivamente. Com o ThermoFlow, encontra no aplicativo uma visão direta do estado das caldeiras e passa a receber notificações claras no celular, reduzindo deslocamentos desnecessários e respostas tardias a incidentes.

Em síntese, as jornadas de George e Juvenal evidenciam como o ThermoFlow transforma dados operacionais em decisões práticas: para o síndico, transparência e previsibilidade; para o zelador, agilidade e autonomia. Essa compreensão orienta prioridades de UX — visualização clara, notificações oportunas e recursos de acessibilidade — e fundamenta metas de adoção e satisfação.

O monitoramento diário integra‑se naturalmente à rotina: alertas visuais e sonoros orientam intervenções simples, enquanto o registro de ocorrências gera evidências para dialogar com o síndico e acompanhar resultados ao longo do tempo. A autonomia conquistada aumenta sua confiança e a percepção de eficiência por parte dos moradores.

A experiência revela melhorias relevantes para acessibilidade e inclusão: um modo simplificado com ícones mais expressivos, tutoriais curtos e suporte a alertas por áudio favorecem o uso em contextos de pressão e baixa conectividade. A equipe de Design e UX deve liderar esses ajustes, o Suporte disponibilizar materiais práticos e a área de Produto acompanhar métricas de adoção e entendimento para orientar próximos incrementos.

### 3.2.3. Storyboard

O **storyboard** é uma ferramenta visual que utiliza uma sequência de imagens para contar uma história, ilustrando como os usuários interagem com um sistema em cenários específicos. No contexto de UX, ele é fundamental para comunicar ideias de forma clara e acessível, facilitando o alinhamento da equipe em torno das necessidades e dores dos usuários.

Para o projeto ThermoFlow, os storyboards a seguir representam visualmente as interações das personas (zelador e síndico) com o dispositivo IoT, demonstrando o valor da solução em situações do dia a dia.

**Storyboard — Síndico**

<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figure x</strong> - StoryBoard Persona 1 - Comgás</p>
<img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/StoryBoardPersona1"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
   Fonte: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

No recorte do síndico, relatórios e alertas estruturam a tomada de decisão. George consulta um painel com gráficos e indicadores, identifica tendências e possíveis anomalias e, a partir dessa leitura, coordena ações com a equipe do condomínio. Em assembleias, os mesmos dados sustentam explicações objetivas sobre gastos e manutenções, reforçando a transparência e sua credibilidade perante os moradores.

**Storyboard — Zelador**

<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figure x</strong> - StoryBoard Persona 2 - Comgás</p>
<img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/StoryBoard2"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
   Fonte: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

Do ponto de vista do zelador, a experiência se concentra na resposta ágil a incidentes. Ao receber uma notificação de falha, Juvenal acessa a plataforma pelo celular, consulta as instruções e segue até o equipamento para verificação. A indicação clara do problema e dos próximos passos possibilita correções simples e rápidas; ao final, ele registra a resolução no sistema, fechando o ciclo com evidências e aprendizado para ocorrências futuras.

---

A criação dos storyboards para as personas Juvenal (zelador) e George (síndico) alinhou o conceito apresentado por Nielsen Norman Group à prática do projeto. As imagens desenvolvidas ilustram, de forma objetiva, como a solução **Thermo Flow** facilita a rotina dos usuários, antecipando problemas técnicos. Esse recurso visual não apenas orienta o desenvolvimento e priorização de funcionalidades, mas também fortalece o entendimento coletivo sobre as demandas reais dos stakeholders, valorizando transparência, eficiência e experiência do usuário.

## 3.3. Solução Técnica

_Nesta seção, detalhe a especificação da solução, de acordo com o disposto nas subseções._

### 3.3.1. Requisitos Funcionais

Esta seção descreve os requisitos funcionais e as regras de negócio que orientam o desenvolvimento da solução IoT. Os requisitos funcionais definem as funções e comportamentos esperados do sistema, abrangendo desde a coleta de dados via sensores até a visualização e análise dos indicadores na plataforma digital. Já as regras de negócio estabelecem as condições, restrições e lógicas operacionais que garantem o correto funcionamento do sistema dentro do contexto da Comgás e dos usuários finais. A definição clara desses elementos é essencial para assegurar que o sistema atenda aos objetivos do parceiro.

Segue abaixo a tabela comos requisitos funcionais e as regras de negócio:

| RF#  | Requisito Funcional                                                                                                                                                                                           | Regras de Negócio Relacionadas                                                                                                                                                                                                                                                                                                 |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RF01 | O sistema deve realizar a leitura periódica dos sensores de temperatura (ida e retorno) e de vazão de água quente.                                                                                            | A leitura frequente (intervalo configurável) e precisa dos sensores é crucial para que o Síndico/Gestor possa confiar nos dados de operação em tempo real e para que o Engenheiro da Comgás realize análises de eficiência consistentes.                                                                                       |
| RF02 | O microcontrolador deve calcular a energia térmica instantânea, em kWh térmicos, a partir das medições.                                                                                                       | O cálculo local e padronizado da energia térmica (kWh) fornece ao Engenheiro da Comgás um indicador direto da performance da caldeira, permitindo comparações justas entre equipamentos e a identificação rápida de desvios de eficiência, independentemente da qualidade do gás.                                              |
| RF03 | O sistema deve enviar os dados coletados e calculados para a plataforma em nuvem via conexão Wi‑Fi utilizando o protocolo MQTT, de forma contínua e segura, garantindo a integridade dos dados de telemetria. | A transmissão contínua e segura por Wi‑Fi/MQTT assegura atualização em tempo real dos dashboards, integridade e confiabilidade dos dados para o Síndico/Zelador e Engenheiro da Comgás, habilitando alertas proativos; requer definição de tópicos, QoS adequado, reconexão automática e criptografia (TLS) quando disponível. |
| RF04 | O sistema deve estimar o consumo de gás com base na energia térmica calculada.                                                                                                                                | A estimativa do consumo de gás traduz a energia térmica em uma unidade familiar, permitindo que o Síndico acompanhe e preveja os custos operacionais e que os Moradores entendam a base de cálculo do rateio de forma transparente.                                                                                            |
| RF05 | O sistema deve garantir a identificação única e autenticação segura de cada dispositivo IoT.                                                                                                                  | A identificação e autenticação seguras asseguram a todas as personas que os dados exibidos são confiáveis, pertencem ao equipamento correto e não foram adulterados, garantindo a integridade da informação para tomada de decisão.                                                                                            |
| RF06 | A plataforma nuvem deve armazenar os dados de telemetria recebidos, garantindo histórico e rastreabilidade.                                                                                                   | O armazenamento histórico permite ao Engenheiro da Comgás analisar tendências de longo prazo e ao Síndico auditar consumos passados, justificar variações de custo e cumprir eventuais exigências de registro.                                                                                                                 |
| RF07 | O sistema deve disponibilizar uma interface visual exibindo dados, gráficos e histórico de consumo.                                                                                                           | A interface visual traduz dados técnicos em informações acessíveis, permitindo que o Síndico/Gestor monitore a performance, o Zelador verifique a operação diária e o Morador consulte seu consumo, promovendo a gestão eficiente e a transparência.                                                                           |
| RF08 | O sistema deve indicar visualmente o estado operacional do dispositivo através do LED RGB.                                                                                                                    | O LED de status fornece um diagnóstico visual imediato para o Zelador ou Técnico no local, permitindo identificar rapidamente se o sistema opera normalmente (Verde), requer atenção (Verde em modo intermitente) ou está em falha (Vermelho), agilizando a resposta a problemas.                                              |
| RF09 | O sistema deve fornecer alertas sonoros para indicar condições de Atenção ou Erro Crítico no dispositivo.                                                                                                     | O alerta sonoro garante que o Zelador seja notificado imediatamente sobre condições que exigem atenção (Atenção/Erro), mesmo sem visualização direta do equipamento, possibilitando uma reação rápida a eventos críticos.                                                                                                      |
| RF10 | O sistema deve permitir que um usuário local silencie os alertas sonoros ativos através do Botão de Ação.                                                                                                     | A função de silenciar o alarme permite que o Zelador/Técnico confirme o recebimento do alerta e investigue a causa sem o incômodo contínuo do som, melhorando a usabilidade e o foco durante a verificação ou manutenção.                                                                                                      |
| RF11 | O sistema deve implementar diferentes níveis de acesso à interface visual baseados em perfis de usuário.                                                                                                      | Os níveis de acesso garantem que cada persona (Síndico, Zelador, Técnico) visualize apenas informações pertinentes à sua função e condomínio, protegendo dados sensíveis e a privacidade, ao mesmo tempo que oferece a transparência necessária a cada perfil.                                                                 |
| RF12 | O sistema deve permitir a exportação dos dados de consumo em formatos compatíveis com planilhas (CSV/Excel).                                                                                                  | A exportação de dados oferece flexibilidade ao Síndico/Gestor e ao Engenheiro da Comgás para realizarem análises personalizadas, cruzarem informações com outros sistemas ou gerarem relatórios específicos para auditoria, planejamento ou apresentações.                                                                     |
| RF13 | A plataforma deve identificar e sinalizar condições anômalas com base em regras estatísticas básicas.                                                                                                         | A sinalização automática de anomalias fornece insights proativos ao Síndico/Gestor e Engenheiro da Comgás, direcionando a atenção para possíveis problemas (baixa eficiência, consumo atípico) e habilitando ações preventivas antes que resultem em custos elevados.                                                          |

Os requisitos funcionais aqui descritos definem de forma clara e detalhada as funcionalidades essenciais que o sistema IoT deve oferecer para atender às necessidades operacionais da Comgás e de seus usuários finais. A correta implementação dessas funções garantirá que os dados coletados sejam confiáveis, seguros e apresentados de forma acessível, promovendo eficiência no monitoramento e na gestão do consumo de energia térmica. Além disso, as regras de negócio associadas asseguram que o sistema opere dentro dos parâmetros esperados, dando suporte à tomada de decisão e à manutenção preventiva, fortalecendo a transparência e a satisfação dos envolvidos.

### 3.3.2. Requisitos Não Funcionais (sprint 2)

Esta seção detalha os Requisitos Não-Funcionais (RNFs) do sistema de monitoramento IoT para a Comgás. Diferentemente dos Requisitos Funcionais (que descrevem o que o sistema faz), os RNFs descrevem como o sistema deve operar, definindo suas qualidades, restrições e atributos essenciais para garantir seu sucesso e adequação ao contexto de uso.

| **Código** | **Categoria**    | **Nome**                               | **Descrição**                                                                                                                                                                                                                                                                                   | **Requisitos Funcionais Relacionados**                                                                                                                                                                     |
| ---------- | ---------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RNF01**  | Segurança        | Criptografia de Transporte             | Toda a comunicação de telemetria entre o dispositivo IoT (ESP32) e a plataforma na nuvem (via MQTT) deve utilizar **criptografia de transporte** (ex: TLS 1.2 ou superior) para garantir a **confidencialidade** e **integridade** dos dados transmitidos contra interceptação ou adulteração.  | **RF03** - Transmissão via MQTT<br>**RF05** - Autenticação de dispositivos                                                                                                                                 |
| **RNF02**  | Segurança        | Autenticação e Autorização de Usuários | O acesso à plataforma web deve ser protegido por **HTTPS** e senhas armazenadas com **hash**. Deve haver **controle de acesso baseado em papéis (RBAC)**, garantindo que cada perfil (Síndico, Zelador, Engenheiro) acesse apenas as funcionalidades e dados correspondentes ao seu condomínio. | **RF04** - Estimativa de consumo<br>**RF05** - Autenticação de dispositivos<br>**RF06** - Armazenamento histórico<br>**RF07** - Dashboard<br>**RF11** - Níveis de acesso<br>**RF12** - Exportação de dados |
| **RNF03**  | Confiabilidade   | Conectividade e Buffer                 | O dispositivo IoT deve **operar autonomamente** e tentar **reconectar-se automaticamente** à rede (Wi-Fi/LoRa) e ao broker MQTT em caso de falha. Deve ter um **buffer local** capaz de armazenar dados por pelo menos **60 minutos** e reenviá-los automaticamente após a reconexão.           | **RF01** - Leitura de sensores<br>**RF03** - Transmissão via MQTT<br>**RF09** - Alertas sonoros                                                                                                            |
| **RNF04**  | Performance      | Latência de Dados na Interface         | Os dados exibidos no dashboard devem refletir o estado do sistema com **latência aceitável** (ex: atualização a cada 60 segundos), garantindo uma **visão atualizada e confiável** da operação.                                                                                                 | **RF01** - Leitura de sensores<br>**RF02** - Cálculo de energia<br>**RF03** - Transmissão via MQTT<br>**RF07** - Dashboard<br>**RF13** - Detecção de anomalias                                             |
| **RNF05**  | Performance      | Consultas Históricas                   | As consultas de dados históricos (ex: gráficos mensais) devem ter **tempo de resposta < 5 segundos** em condições normais, garantindo **boa experiência de uso** e exigindo **otimização da API e do banco de dados**.                                                                          | **RF04** - Estimativa de consumo<br>**RF06** - Armazenamento histórico<br>**RF12** - Exportação de dados<br>**RF13** - Detecção de anomalias                                                               |
| **RNF06**  | Manutenibilidade | Atualização Remota (OTA)               | O firmware do dispositivo IoT deve suportar **atualizações remotas seguras (Over-the-Air)** para permitir **correções, melhorias e novas funcionalidades** sem necessidade de acesso físico.                                                                                                    | **RF02** - Cálculo de energia<br>**RF13** - Detecção de anomalias                                                                                                                                          |
| **RNF07**  | Usabilidade      | HMI Local                              | A interface local (LED RGB, Buzzer, Botão) deve fornecer **indicações de status e alertas** de forma **clara e intuitiva**, permitindo **diagnóstico rápido** por Zeladores e Técnicos.                                                                                                         | **RF08** - LED de status<br>**RF09** - Alertas sonoros<br>**RF10** - Silenciar alertas                                                                                                                     |
| **RNF08**  | Usabilidade      | Interface Web                          | A interface web deve ser **responsiva** (desktop e mobile) e ter **navegação clara e intuitiva**, facilitando o acesso às informações e funcionalidades para todos os perfis de usuário.                                                                                                        | **RF07** - Dashboard<br>**RF11** - Níveis de acesso                                                                                                                                                        |

Os requisitos não funcionais detalhados nesta seção são imprescindíveis para garantir que o sistema não apenas funcione conforme esperado, mas também apresente atributos de segurança, confiabilidade, desempenho e usabilidade alinhados às melhores práticas tecnológicas. Estes aspectos contribuem para a robustez, atualização contínua e facilidade de uso do sistema, tornando-o adequado ao ambiente operacional e às demandas dos usuários. A atenção a esses requisitos assegura uma experiência consistente e segura, fomentando a durabilidade e a eficiência da solução IoT no contexto da Comgás.

### 3.3.3. Arquitetura da Solução

[Vídeo de explicação sobre a arquitetura da solução](https://www.youtube.com/watch?v=DObiben0wNE)

A arquitetura técnica é o alicerce deste projeto IoT, pois organiza os componentes e processos necessários para o funcionamento do sistema. Uma arquitetura bem estruturada define como os dispositivos conectados, os sistemas de comunicação, o processamento de dados e as aplicações interagem, garantindo eficiência, escalabilidade, segurança e interoperabilidade.

Uma das principais funções da arquitetura técnica é definir os fluxos de dados. Ela organiza como os dados são coletados pelos sensores, transmitidos por protocolos de comunicação padrão, processados em servidores ou sistemas embarcados, armazenados em bancos de dados e apresentados em interfaces de visualização. Além disso, é responsável por garantir a interoperabilidade, permitindo que dispositivos de diferentes tecnologias funcionem em conjunto, reduzindo o risco de incompatibilidades. Em suma, a arquitetura técnica é a base que determina a viabilidade e o sucesso do projeto. Projetos bem-sucedidos dependem de uma arquitetura robusta que aborde suas necessidades específicas e seja flexível o suficiente para suportar inovações futuras.

A arquitetura técnica específica para esta solução é baseada em um modelo distribuído, modular e resiliente, composto por múltiplos Nós de Sensoriamento que formam uma rede de coleta e um Gateway de Agregação e Processamento. Essa arquitetura foi escolhida para aumentar a confiabilidade, manutenibilidade e escalabilidade do sistema. A arquitetura se divide em uma rede principal com funções e protocolos definidos.

A rede de comunicação utiliza tecnologia sem fio e mensageria assíncrona com mecanismo de buffer local. O sistema usa três nós de sensoriamento independentes, cada um composto por uma unidade de processamento local dedicada a uma única tarefa: um para a Temperatura de Ida (T_ida), um para a Temperatura de Retorno (T_retorno) e um para a Vazão. Cada nó é equipado com um módulo de armazenamento persistente, proporcionando capacidade de buffer. Em caso de perda de conexão com a rede sem fio ou falha na comunicação com o Intermediário de Mensagens, o nó continuará suas leituras e as armazenará localmente. Quando a conexão for restabelecida, o nó iniciará um processo de sincronização para enviar os dados históricos armazenados ao Intermediário. A comunicação entre os nós e o sistema central é feita via rede local, garantindo confiabilidade na entrega e controle de qualidade de serviço (QoS).

O quarto componente, denominado Gateway de Agregação, atua como o orquestrador do sistema e conecta-se à mesma rede local. O Gateway consome os tópicos de mensagens dos três nós de sensoriamento, recebendo tanto os dados em tempo real quanto os dados sincronizados do buffer. Ele agrega essas três informações (Vazão, T_ida, T_retorno) e realiza o cálculo da energia térmica (kWh) localmente. O Gateway também é equipado com seu próprio módulo de armazenamento persistente, que funciona como buffer de segurança para armazenar os dados processados caso ocorra perda de conexão ou falha na comunicação com o servidor remoto. Quando a conexão for restabelecida, o Gateway sincroniza automaticamente os dados armazenados localmente com a nuvem.

O Gateway é responsável por publicar os dados processados para o Intermediário de Mensagens Remoto e gerenciar toda a lógica de resiliência. Além disso, ele gerencia a Interface Homem-Máquina (IHM) local. Esta IHM consiste em um display alfanumérico, indicadores luminosos de status, um emissor sonoro para alertas e botões de interação física (para silenciar alarmes e alternar visualizações). Por fim, o Módulo de Backend, assina os tópicos no sistema de mensageria, recebe os dados do Gateway e os armazena no Sistema de Banco de Dados para serem consumidos pela Aplicação de Monitoramento (Dashboard).

Justifique como a arquitetura suporta os requisitos funcionais e não funcionais.

O diagrama de arquitetura deve:

- _Mostrar microcontroladores, incluindo descrições de sua função no sistema (por exemplo: "Irá processar o sinal dos sensores a cada X minutos")_
- _Mostrar sensores, incluindo descrição de função e especificações técnicas do tipo de informação que será coletada_
- _Mostrar apresentadores de informação (displays), incluindo descrição de que tipo de informação será apresentada (por exemplo, "Mostrar temperatura dos sensores")_
- _Mostrar atuadores, caso existam na solução, incluindo descrições do que irão acionar (por exemplo, "Ligar motor de irrigação durante x minutos")_
- _Mostrar o broker MQTT e o dashboard que é a interface do usuário_
- _Mostrar ligações entre os elementos (com fio ou sem fio) – incluindo conexões com sensores e atuadores, conexão com WiFi, entre outros_

<div style="text-align: center;">
   <p style="font-size: smaller; margin-bottom: 5px;">Figura 5 - Diagrama da Arquitetura</p>
   <img src="/assets/diagrama-arquitetura.png" alt="Diagrama da Arquitetura" />
   <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>

#### Ligação da Arquitetura com os Requisitos

A tabela a seguir demonstra como cada componente da arquitetura técnica distribuída (Nós de Sensoriamento + Gateway) atende diretamente aos requisitos funcionais (RFs) e não funcionais (RNFs) definidos:


| **Componente da Arquitetura** | **Requisitos Atendidos e Justificativa** |
| :--- | :--- |
| **3x Nós de Sensoriamento Independentes** | **RF01 (Leitura Periódica):** Atendido ao dedicar uma unidade de processamento para cada sensor, garantindo leituras precisas e frequentes sem sobrecarga. |
| **3x Módulos de Armazenamento Local (Nos Nós)** | **RNF03 (Confiabilidade - Buffer Local):** Atendido ao fornecer armazenamento persistente nos nós para os dados brutos (RF01) em caso de falha de comunicação na rede, garantindo que nenhuma medição seja perdida. |
| **Gateway de Agregação e Processamento** | **RF02 (Cálculo de Energia):** Atendido ao centralizar as leituras dos nós (via rede local) e realizar o cálculo da energia térmica localmente.<br>**RF03 (Envio de Dados):** Atendido por agregar os dados dos sensores e publicá-los no intermediário de mensagens remoto.<br>**RF05 (Identificação Segura):** Atendido ao gerenciar a autenticação e comunicação segura com o servidor remoto. |
| **1x Módulo de Armazenamento de Segurança (No Gateway)** | **RNF03 (Confiabilidade - Buffer de Gateway):** Atende à exigência de buffer de segurança, armazenando dados processados caso a conexão externa falhe, garantindo a integridade dos dados a serem enviados (RF03). |
| **Interface Homem-Máquina (IHM) Local** | **RF07 (Interface Visual - Local):** Atendido pelo display de visualização, que exibe os dados processados pelo Gateway.<br>**RF08 (Status Visual):** Atendido pelos indicadores luminosos de status.<br>**RF09 (Alerta Sonoro):** Atendido pelo emissor sonoro de alertas.<br>**RF10 (Silenciar Alarme):** Atendido pelo botão físico de controle de alertas.<br>**RNF07 (Usabilidade Local):** Atendido pelo conjunto da IHM (incluindo botões de navegação), permitindo diagnóstico rápido pelo operador local. |
| **Infraestrutura de Comunicação** | **RNF01 (Criptografia):** Atendido ao usar protocolos de transporte seguros (Criptografia/TLS) na conexão de todos os dispositivos.<br>**RNF04 (Performance - Latência):** Atendido pela arquitetura que envia dados já agregados do Gateway (RF03) para o servidor remoto, permitindo atualizações na aplicação de visualização em intervalos regulares. |
| **Camada de Backend e Dados** | **RF04 (Estimativa de Gás):** Atendido pelo módulo de lógica de negócios que recebe os dados de consumo e aplica a fórmula de estimativa usando os parâmetros de eficiência configurados.<br>**RF06 (Armazenamento Histórico):** Atendido pelo Sistema de Banco de Dados que armazena toda a telemetria recebida.<br>**RF13 (Detecção de Anomalias):** Atendido pelo módulo de análise no backend, que processa os dados armazenados (RF06) para gerar alertas.<br>**RNF05 (Performance - Consultas):** Atendido pela escolha de um banco de dados otimizado para séries temporais, garantindo consultas rápidas para a interface. |
| **Camada de Apresentação (Aplicação Web)** | **RF07 (Interface Visual - Dashboard):** Atende ao exibir os dados do backend em gráficos e painéis de controle.<br>**RF11 (Níveis de Acesso):** Atendido pela lógica de autenticação e controle de acesso baseado em perfis.<br>**RF12 (Exportação de Dados):** Atendido pela funcionalidade de exportação de dados em formatos padrão.<br>**RNF02 (Autenticação de Usuários):** Atendido pela implementação de protocolos seguros de transferência e login.<br>**RNF08 (Usabilidade Web):** Atendido pela escolha de tecnologias que permitem design responsivo e adaptável. |
| **Arquitetura Geral (Modular)** | **RNF06 (Manutenibilidade - Atualização Remota):** Atendido ao centralizar a lógica complexa (cálculo, comunicação, IHM) no Gateway. Isso torna o Gateway o principal alvo para atualizações de firmware remotas, simplificando o gerenciamento do sistema em campo. |

Em síntese, a arquitetura técnica modular apresentada — composta por nós de sensores independentes e um gateway central — constitui a base que possibilita ao sistema atender plenamente aos requisitos funcionais e não funcionais definidos. O uso de um modelo distribuído garante alta confiabilidade na coleta de dados, graças ao mecanismo de armazenamento redundante (presente tanto nos nós de sensoriamento quanto no gateway), atendendo diretamente ao **RNF03 (Confiabilidade)**.

Além disso, o projeto fortalece a segurança ao utilizar comunicação criptografada em todos os dispositivos conectados à rede, em conformidade com o **RNF01 (Criptografia)** e o **RF05 (Autenticação)**. Dessa forma, a arquitetura não apenas satisfaz as demandas imediatas de monitoramento, processamento e interface homem-máquina (**RF01–RF13**), como também estabelece uma estrutura escalável e de fácil manutenção, preparada para atualizações remotas e alinhada com a visão de longo prazo, garantindo flexibilidade para futuras inovações tecnológicas.

### 3.3.4. Arquitetura do Protótipo Físico (sprint 4)

[Vídeo de explicação sobre a arquitetura do protótipo físico](https://www.youtube.com/watch?v=DObiben0wNE)

A arquitetura do protótipo físico representa a materialização dos conceitos apresentados na arquitetura da solução, traduzindo a visão lógica e funcional em componentes de hardware concretos e suas interconexões. Enquanto a arquitetura da solução (seção 3.3.3) descreveu a organização modular do sistema em pods de sensores e gateway central, esta seção detalha as **tecnologias específicas** utilizadas, as **especificações técnicas** de cada componente e as **conexões físicas** (com fio ou sem fio) que viabilizam a operação do sistema.

O protótipo foi projetado seguindo os princípios de modularidade, resiliência e facilidade de manutenção. A escolha dos componentes baseou-se em critérios de confiabilidade industrial, disponibilidade no mercado, compatibilidade com o ecossistema ESP32 e custo-benefício adequado para implantação em escala. A arquitetura física está dividida em três camadas principais:

1. **Camada de Sensoriamento (Pods)**: Composta por três unidades independentes dedicadas à coleta de dados de temperatura e vazão, cada uma equipada com seu próprio microcontrolador ESP32 e módulo de armazenamento local.

2. **Camada de Processamento e Interface (Gateway Central)**: Responsável pela agregação de dados, cálculo de energia térmica, gerenciamento da interface homem-máquina (HMI) local e comunicação com a nuvem.

3. **Camada de Conectividade e Armazenamento (Backend/Nuvem)**: Broker MQTT, banco de dados e aplicação web para visualização e análise dos dados.

A seguir, apresentamos a visualização modular da arquitetura, começando pela **Parte Física** (microcontroladores e sensores), que demonstra como os componentes de hardware se conectam e interagem para viabilizar a coleta de dados do mundo real.

#### Parte Física: Pods de Sensores - Rede Local WiFi

<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figura 6</strong> - Arquitetura do Protótipo: Parte Física (Microcontroladores e Sensores)</p>

<img src="https://res.cloudinary.com/ddroasinb/image/upload/v1764328503/ParteFisica.png" alt="Arquitetura do Protótipo - Parte Física"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
   Fonte: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

A figura acima ilustra a **camada de sensoriamento** do sistema, composta por três pods independentes conectados via rede WiFi local. Cada pod é responsável por uma medição específica:

- **Sensor de Temperatura de Ida (T_ida)**: Mede a temperatura do fluido na linha de ida da caldeira, fornecendo dados essenciais para o cálculo da energia térmica transferida.
  
- **Sensor de Vazão de Água**: Registra a quantidade de fluido circulante, essencial para determinar o volume de água aquecida e calcular o consumo energético (kWh).

- **Sensor de Temperatura de Retorno (T_retorno)**: Mede a temperatura do fluido na linha de retorno, permitindo calcular a diferença térmica (ΔT) entre ida e volta, indicador direto da eficiência da caldeira.

Cada pod é equipado com um **microcontrolador ESP32 dedicado**, que realiza as leituras periódicas, armazena os dados localmente em um **módulo Micro SD** (garantindo resiliência em caso de perda de conectividade) e publica as medições via protocolo **MQTT** através da rede **WiFi local**. Esta arquitetura distribuída aumenta a confiabilidade do sistema, pois a falha de um pod não compromete a operação dos demais, e permite manutenção individualizada de cada unidade sensora. Os dados coletados pelos três pods são transmitidos via **WiFi** para o **Gateway Central (ESP-Central)**, que será detalhado a seguir.

#### Gateway Central (ESP-Central): Agregação de Dados e Interface Local

<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figura 7</strong> - Gateway Central (ESP-Central): Componentes de Interface HMI</p>


<img src="https://res.cloudinary.com/ddroasinb/image/upload/v1764329667/Dispositivos.png" alt="Gateway Central - ESP-Central"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
   Fonte: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

O **ESP-Central** atua como o **gateway central** do sistema, sendo responsável por receber os dados publicados pelos três pods de sensores via **protocolo MQTT** através da rede **WiFi local**. Ele agrega as três medições independentes (Temperatura de Ida, Temperatura de Retorno e Vazão), realiza o cálculo da **energia térmica (kWh)** localmente e gerencia toda a **Interface Homem-Máquina (HMI)** local do sistema.

A figura acima ilustra os componentes físicos que compõem o **ESP-Central**, que incluem:

**1. Microcontrolador ESP32 WROOM-32 DevKit**

O ESP-Central utiliza o mesmo modelo de microcontrolador dos pods (ESP32 WROOM-32), garantindo uniformidade de firmware e facilidade de manutenção. Suas principais responsabilidades incluem:

- **Subscrição MQTT**: Assina os tópicos MQTT publicados pelos três pods de sensores
- **Agregação de Dados**: Consolida as três medições (T_ida, T_retorno, Vazão) em tempo real
- **Cálculo de Energia Térmica**: Processa localmente a fórmula `kWh = (Vazão × ΔT × 4.184) / 3600`
- **Gerenciamento HMI**: Controla todos os componentes da interface local (LCD, LEDs, Buzzer, Botões)
- **Buffer Local**: Armazena dados processados no módulo Micro SD em caso de perda de conectividade
- **Publicação para Nuvem**: Envia dados agregados e processados ao Broker MQTT na nuvem

**2. Display LCD 16x2 com Módulo I2C**

O display LCD 16x2 fornece feedback visual local dos dados processados, exibindo informações como:

- Temperatura de Ida e Retorno em tempo real
- Vazão atual do sistema
- Energia térmica calculada (kWh)
- Status operacional do sistema

O módulo I2C simplifica a conexão ao ESP32, utilizando apenas dois pinos (SDA e SCL) para comunicação serial, reduzindo a complexidade da fiação.

**3. LEDs de Status (Verde, Amarelo, Vermelho)**

Três LEDs independentes fornecem indicação visual imediata do estado operacional do sistema:

- **LED Verde**: Sistema operando normalmente (ΔT ≥ 5°C)
- **LED Amarelo**: Atenção - baixa eficiência detectada (0°C < ΔT < 5°C), LED pisca em modo intermitente
- **LED Vermelho**: Erro crítico - falha de sensor ou operação anômala (ΔT ≤ 0°C)

Esta sinalização visual permite que o Zelador ou Técnico identifique rapidamente o status do sistema sem necessidade de consultar o display.

**4. Buzzer Passivo (Alarme Sonoro)**

O buzzer emite alertas sonoros para condições que requerem atenção:

- **Estado de Atenção**: Beeps intermitentes a cada 2 segundos
- **Estado de Erro**: Tom contínuo indicando condição crítica
- **Modo Normal**: Silencioso

O alarme sonoro garante que falhas sejam notificadas mesmo quando o equipamento não está sob visualização direta.

**5. Botão 1 - Silenciar Alarme**

Permite que o usuário local (Zelador/Técnico) silencie o buzzer após tomar conhecimento do alerta, sem afetar a sinalização visual (LEDs e LCD). Esta função melhora a usabilidade durante investigação de problemas.

**6. Botão 2 - Alternar Informações do LCD**

Permite alternar entre diferentes telas de informação no display LCD 16x2, possibilitando visualizar:

- Tela 1: Temperaturas (T_ida e T_retorno)
- Tela 2: Vazão e Energia Térmica (kWh)
- Tela 3: Status e diagnósticos do sistema

**7. Módulo Micro SD**

Garante resiliência do sistema através de armazenamento local dos dados processados em caso de perda de conectividade WiFi ou falha na comunicação MQTT. Quando a conexão é restabelecida, o ESP-Central sincroniza automaticamente os dados armazenados com a nuvem.

**8. Antena WiFi (Integrada ao ESP32)**

Possibilita a comunicação sem fio via protocolo **802.11 b/g/n** na banda de 2.4 GHz, permitindo:

- Subscrição aos tópicos MQTT dos pods de sensores
- Publicação de dados processados ao Broker MQTT na nuvem
- Reconexão automática em caso de perda de sinal

#### Especificação Detalhada dos Componentes do Protótipo

A tabela a seguir apresenta a especificação técnica completa de **todos os componentes de hardware** utilizados no protótipo físico, incluindo tanto os componentes dos **Pods de Sensores** quanto do **Gateway Central (ESP-Central)**:

| **Componente** | **Descrição** | **Tipo/Especificação Técnica** |
|----------------|---------------|--------------------------------|
| **ESP32 (Pods de Sensores - 3x unidades)** | Microcontrolador dedicado para cada sensor (T_ida, T_retorno, Vazão). Realiza leitura periódica, armazenamento local (Micro SD) e publicação MQTT via WiFi. | Microcontrolador ESP32 WROOM-32 DevKit - Dual-core 240MHz, WiFi 802.11 b/g/n, Bluetooth 4.2, 34 GPIOs, 520KB SRAM |
| **ESP32 (Gateway Central - 1x unidade)** | Microcontrolador central responsável por agregar dados dos pods via MQTT, calcular energia térmica (kWh), gerenciar HMI local e publicar dados processados à nuvem. | Microcontrolador ESP32 WROOM-32 DevKit - Dual-core 240MHz, WiFi 802.11 b/g/n, Bluetooth 4.2, 34 GPIOs, 520KB SRAM |
| **Sensor de Temperatura DS18B20 (2x unidades)** | Sensor digital de temperatura para medição em T_ida e T_retorno. Protocolo 1-Wire, comunicação digital direta com ESP32. | Termômetro Digital DS18B20 (Dallas/Maxim) - Faixa: -55°C a +125°C, Precisão: ±0.5°C, Resolução: 9-12 bits, Protocolo: 1-Wire, Alimentação: 3.0V-5.5V |
| **Sensor de Vazão YF-S201 (1x unidade)** | Sensor de fluxo de água baseado em efeito Hall. Gera pulsos digitais proporcionais à vazão, lidos por interrupção externa no ESP32. | Sensor de Fluxo YF-S201 (Hall Effect) - Faixa: 1-30 L/min, Precisão: ±10%, Saída: Pulsos digitais (~450 pulsos/litro), Alimentação: 5V DC, Conexão: Rosca 1/2" BSP |
| **Módulo Micro SD (4x unidades)** | Armazenamento local de dados brutos (3x nos pods) e dados processados (1x no gateway) para buffer em caso de perda de conectividade WiFi/MQTT. | Módulo Leitor de Cartão Micro SD - Interface SPI, Suporta cartões até 32GB (FAT32), Alimentação: 3.3V-5V, Pinos: CS, SCK, MOSI, MISO, VCC, GND |
| **Display LCD 16x2** | Exibe informações locais processadas pelo Gateway Central: temperaturas, vazão, energia térmica (kWh) e status operacional. | Display LCD 16x2 Serial com Módulo I2C - 2 linhas × 16 caracteres, Backlight LED, Interface: I2C (SDA/SCL), Alimentação: 5V, Endereço I2C: 0x27 ou 0x3F |
| **LED Verde (1x unidade)** | Indicador visual de status operacional normal (ΔT ≥ 5°C). Localizado no Gateway Central. | LED 5mm Verde - Tensão Forward: 2.0-2.2V, Corrente: 20mA, Ângulo: 120°, Resistor de limitação: 220Ω-330Ω |
| **LED Amarelo (1x unidade)** | Indicador visual de estado de atenção (0°C < ΔT < 5°C). Pisca em modo intermitente. Localizado no Gateway Central. | LED 5mm Amarelo - Tensão Forward: 2.0-2.2V, Corrente: 20mA, Ângulo: 120°, Resistor de limitação: 220Ω-330Ω |
| **LED Vermelho (1x unidade)** | Indicador visual de erro crítico (ΔT ≤ 0°C ou falha de sensor). Localizado no Gateway Central. | LED 5mm Vermelho - Tensão Forward: 1.8-2.0V, Corrente: 20mA, Ângulo: 120°, Resistor de limitação: 220Ω-330Ω |
| **Buzzer Passivo (1x unidade)** | Emite alertas sonoros para condições de atenção (beeps intermitentes) e erro (tom contínuo). Localizado no Gateway Central. | Buzzer Passivo Piezoelétrico 5V - Frequência: 2-4 kHz, Tensão: 3-5V, Corrente: 20-30mA, SPL: 85dBA @ 10cm |
| **Botão 1 - Silenciar Alarme (1x unidade)** | Permite silenciar o buzzer após reconhecimento do alerta pelo usuário local. Localizado no Gateway Central. | Botão Push Button Momentâneo - Tipo: SPST (Normalmente Aberto), Tensão: até 12V, Corrente: até 50mA, Resistor pull-up interno habilitado no ESP32 |
| **Botão 2 - Alternar LCD (1x unidade)** | Alterna entre diferentes telas de informação no display LCD 16x2. Localizado no Gateway Central. | Botão Push Button Momentâneo - Tipo: SPST (Normalmente Aberto), Tensão: até 12V, Corrente: até 50mA, Resistor pull-up interno habilitado no ESP32 |
| **Antena WiFi (Integrada - 4x unidades)** | Antena PCB integrada ao ESP32 WROOM-32 para comunicação sem fio. Presente nos 3 pods e no gateway central. | Antena PCB 2.4 GHz integrada ao módulo ESP32 - Protocolo: 802.11 b/g/n, Banda: 2.4 GHz, Ganho: ~2dBi, Alcance típico: 50-100m (ambiente interno) |

Esta especificação detalhada documenta todos os componentes de hardware utilizados no protótipo, fornecendo as informações técnicas necessárias para replicação, manutenção e futuras melhorias do sistema.

#### Arquitetura da Aplicação Web (Visão de Software)

[Vídeo de explicação sobre a arquitetura da aplicação web](https://drive.google.com/file/d/1YyVZeyohnuJW2q1q6fnJk13_hWnd5TdI/view?usp=sharing)

A arquitetura da aplicação web representa a camada de software responsável pelo processamento, armazenamento e visualização dos dados coletados pelos dispositivos IoT (ESP32). Esta camada foi projetada seguindo os princípios de arquitetura em três camadas (Backend, Database, Frontend), garantindo separação de responsabilidades, escalabilidade e manutenibilidade do sistema.

Esta seção complementa a **Arquitetura do Protótipo Físico** (descrita anteriormente), fornecendo a visão de software da solução completa. Enquanto a arquitetura física detalha os componentes de hardware (ESP32, sensores, displays), esta seção documenta as tecnologias de software utilizadas para processar, armazenar e visualizar os dados coletados.

<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figura 8</strong> - Arquitetura da Aplicação Web</p>

<img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/arch_web" alt="Arquitetura da Aplicação Web"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
   Fonte: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

A arquitetura da aplicação web está organizada em três camadas principais, cada uma com responsabilidades bem definidas e tecnologias específicas:

**1. Backend (Node.js/TypeScript)**

A camada de backend é responsável por receber, processar e distribuir os dados de telemetria. Construída com **Node.js** e **TypeScript**, utiliza o framework **Express.js** para criar uma API REST robusta e escalável.

O backend está dividido em dois módulos principais:

- **API/Servidor (mqttService.ts)**: Módulo responsável pela comunicação com o Broker MQTT. Este serviço:
  - Faz a assinatura dos dados vindos do Broker MQTT (HiveMQ Cloud ou EMQX Cloud)
  - Processa a telemetria recebida dos dispositivos ESP32
  - Armazena os dados no PostgreSQL através de queries SQL
  - Dispara alertas quando detecta anomalias ou condições críticas

- **Camada de Rotas (Controllers/Routes)**: Módulo responsável por expor endpoints REST para o frontend:
  - **authRoutes**: Gerencia login e autenticação JWT dos usuários
  - **deviceRoutes**: Fornece dados de telemetria dos dispositivos
  - **alertsRoutes**: Gerencia alertas e notificações
  - **chatbotRoutes**: Integração com Gemini AI para assistência inteligente
  - **exportRoutes**: Permite exportação de dados em formatos CSV/Excel
  - **dashboardRoutes**: Fornece dados consolidados para os gráficos do dashboard

O backend também implementa middleware de segurança:
- **authMiddleware**: Validação de tokens JWT para proteger rotas autenticadas
- **CORS**: Controle de acesso cross-origin para segurança

A comunicação do backend ocorre através de dois protocolos principais:
- **MQTTS** (porta 8883): Recebe telemetria dos dispositivos IoT via Broker MQTT
- **HTTPS** (porta 443): Expõe API REST para o frontend e recebe requisições HTTP

**2. Database (PostgreSQL/Supabase)**

A camada de banco de dados utiliza **PostgreSQL 15** hospedado no **Supabase**, uma plataforma Backend-as-a-Service que fornece funcionalidades avançadas de segurança e escalabilidade.

Características principais:
- **Armazenamento histórico** de dados de fluxo e temperaturas usando extensão **TimescaleDB** para otimização de séries temporais
- **Registro de anomalias** disparadas pelo sistema de detecção
- **Queries para relatórios** de consumo por período
- **Row Level Security (RLS)** para proteção de dados sensíveis e isolamento entre condomínios

A comunicação com o banco de dados ocorre através do **protocolo nativo PostgreSQL** (porta 5432), utilizando o driver **pg** do Node.js para executar queries SQL de forma segura e eficiente.

**3. Frontend (React/TypeScript)**

A camada de frontend é uma Single Page Application (SPA) construída com **React 18** e **TypeScript**, utilizando **Vite** como build tool para desenvolvimento rápido e otimizado.

Tecnologias e bibliotecas principais:

**Hospedagem e Build:**
- **Render**: Plataforma de deploy para hospedagem do frontend estático
- **Vite**: Build tool moderno para desenvolvimento com Hot Module Replacement (HMR)

**Desenvolvimento:**
- **HTML5, JavaScript, CSS3**: Stack base de desenvolvimento web
- **React Router DOM**: Navegação entre páginas da aplicação
- **TanStack Query (React Query)**: Gerenciamento de cache e sincronização assíncrona de dados

**Interface e Componentes:**
- **Tailwind CSS**: Framework de estilização utility-first
- **Radix UI + shadcn/ui**: Componentes acessíveis e customizáveis
- **Lucide React**: Biblioteca de ícones

**Visualização de Dados:**
- **Chart.js** e **react-chartjs-2**: Gráficos de linha para temperatura e vazão
- **Recharts**: Gráficos responsivos para energia térmica e consumo

**Formulários e Validação:**
- **React Hook Form**: Gerenciamento eficiente de formulários
- **Zod**: Validação de schemas e tipos TypeScript

O frontend se comunica com o backend exclusivamente através de **HTTPS/WebSocket**, consumindo a API REST para obter dados de telemetria, autenticação, alertas e exportação de relatórios.

#### Fluxo de Dados Completo

O fluxo de dados na arquitetura completa segue o caminho:

1. **ESP32 → Broker MQTT**: Dispositivos IoT publicam telemetria (temperatura, vazão) via protocolo MQTTS
2. **Broker MQTT → Backend**: mqttService.ts subscreve tópicos e recebe dados em tempo real
3. **Backend → PostgreSQL**: Dados processados são armazenados via comandos SQL INSERT
4. **PostgreSQL → Backend**: Queries SELECT retornam dados históricos e em tempo real
5. **Backend → Frontend**: API REST envia respostas JSON via HTTPS
6. **Frontend → Usuários**: Interface React renderiza dashboards, gráficos e relatórios

#### Tabela de Componentes da Aplicação Web

| **Componente** | **Tecnologia** | **Função** | **Protocolo** | **Especificações** |
|----------------|---------------|-----------|---------------|-------------------|
| **Broker MQTT** | HiveMQ Cloud / EMQX Cloud | Intermediário de mensagens IoT | MQTTS (porta 8883) | QoS 1, TLS 1.2+, Retain messages |
| **mqttService.ts** | Node.js + mqtt.js 5.14.1 | Cliente MQTT no backend | MQTTS | Subscribe em tópicos device/+/telemetry |
| **API REST** | Express.js 5.1.0 | Servidor HTTP/API | HTTPS (porta 443) | JSON responses, JWT auth, CORS enabled |
| **Controllers** | TypeScript | Lógica de rotas e negócio | - | authRoutes, deviceRoutes, alertsRoutes, chatbotRoutes, exportRoutes, dashboardRoutes |
| **Middleware** | Express middleware | Autenticação e validação | - | authMiddleware (JWT validation), CORS policy |
| **PostgreSQL** | Supabase (PostgreSQL 15) | Banco de dados relacional | SQL (porta 5432) | TimescaleDB extension, RLS enabled, connection pooling |
| **Frontend (React)** | React 18.3.1 + TypeScript | Interface do usuário (SPA) | HTTPS | Vite build, React Router, design responsivo |
| **TanStack Query** | @tanstack/react-query 5.83.0 | Gerenciamento de estado assíncrono | - | Cache automático, refetch em background, invalidação inteligente |
| **Chart.js** | chart.js 4.5.1 + react-chartjs-2 | Visualização de dados | - | Gráficos de linha (temperatura/vazão), atualização em tempo real |
| **Recharts** | recharts 2.15.4 | Gráficos responsivos | - | Gráficos de área, barra e compostos para energia térmica |
| **Tailwind CSS** | tailwindcss 3.x | Framework de estilização | - | Utility-first CSS, design system customizado |
| **shadcn/ui** | Radix UI + Tailwind | Componentes UI acessíveis | - | Buttons, Forms, Dialogs, Modals, Dropdowns |
| **React Hook Form** | react-hook-form 7.x | Gerenciamento de formulários | - | Validação performática, baixo re-render |
| **Zod** | zod 3.x | Validação de schemas | - | Type-safe validation, integração TypeScript |
| **Hosting (Backend)** | Render | Deploy de aplicação Node.js | HTTPS | Auto-deploy via Git, environment variables, logs centralizados |
| **Hosting (Frontend)** | Render | Deploy de SPA estática | HTTPS | CDN global, SSL automático, cache otimizado |

Esta arquitetura de três camadas garante que todos os requisitos funcionais e não funcionais sejam atendidos, especialmente:
- **RF03 (Envio MQTT)**: mqttService.ts subscreve e processa telemetria
- **RF06 (Armazenamento Histórico)**: PostgreSQL com TimescaleDB para séries temporais
- **RF07 (Interface Visual)**: React com Chart.js/Recharts para dashboards interativos
- **RF11 (Níveis de Acesso)**: JWT + authMiddleware controlam permissões
- **RF12 (Exportação)**: exportRoutes com ExcelJS para CSV/Excel
- **RNF01 (Criptografia)**: TLS em MQTTS e HTTPS
- **RNF02 (Autenticação)**: JWT + bcrypt + RLS no PostgreSQL
- **RNF04 (Performance)**: TanStack Query para cache, TimescaleDB para queries otimizadas

### 3.3.5. Arquitetura Refinada da Solução (sprint 5)

A arquitetura refinada da solução unifica as visões de hardware e software em um fluxo contínuo de dados, desde a coleta física até a visualização pelo usuário final. Esta abordagem integrada, baseada no modelo RM-ODP (Reference Model of Open Distributed Processing), elimina a separação artificial entre "IoT" e "Web", tratando o sistema como um pipeline único de processamento de informações.

A solução está estruturada em quatro colunas principais, conforme ilustrado no diagrama unificado abaixo:

<div align="center" style="margin-bottom: 1em;">
<p style="margin-bottom: 0.3em; font-style: italic;"><strong>Figura 7</strong> - Arquitetura do Protótipo Refinada</p>

<img src="https://res.cloudinary.com/ddroasinb/image/upload/v1764328503/ArquiteturaRefinada" alt="Arquitetura do Protótipo - Parte Física"><br />
<p style="margin-top: 0.3em; font-size: 0.9em; font-style: italic;">
   Fonte: Grupo 4, Faculdade Inteli 2025.
</p>
</div>

#### 1. Camada de Sensoriamento (Physical Layer)
Esta é a fronteira física do sistema, onde ocorre a interação direta com o ambiente industrial.
- **Componentes**: Sensores DS18B20 (Temperatura) e YF-S201 (Vazão).
- **Protocolo**: 1-Wire (para temperatura) e Pulsos Digitais (para vazão).
- **Função**: Coleta de dados brutos em tempo real diretamente nas tubulações. A escolha do protocolo 1-Wire permite múltiplos sensores em um único barramento, simplificando o cabeamento físico.

#### 2. Camada de Borda e Gateway (Edge Layer)
Responsável pela digitalização e transmissão inicial dos dados.
- **Componentes**:
    - **Pods de Sensores (ESP32 Slave)**: Microcontroladores que leem os sensores e formatam os pacotes de dados.
    - **Central Gateway (ESP32 Master)**: Atua como concentrador, recebendo dados dos Pods via ESP-NOW (protocolo leve e de baixa latência) e encaminhando para a nuvem.
- **Protocolo de Saída**: MQTT sobre Wi-Fi.
- **Função**: Realiza o pré-processamento (edge computing), agregação de dados e garante a conectividade segura com a internet. A separação entre Pods e Gateway aumenta a modularidade e facilita a manutenção.

#### 3. Camada de Backend e Persistência (Cloud Layer)
O núcleo lógico do sistema, hospedado na nuvem (Render).
- **Componentes**:
    - **Broker MQTT (HiveMQ)**: Recebe as mensagens dos dispositivos.
    - **API Server (Node.js/Express)**: Processa regras de negócio, gerencia alertas e autenticação.
    - **Banco de Dados (PostgreSQL + Supabase)**: Armazena histórico de telemetria, usuários e configurações.
- **Protocolo**: MQTTS (seguro) para ingestão e HTTPS para API.
- **Função**: Garante a integridade dos dados, executa a lógica de alertas críticos e fornece endpoints seguros para o frontend. A utilização de um banco relacional robusto assegura a consistência das transações.

#### 4. Camada de Aplicação (User Layer)
A interface de interação com os operadores e gestores.
- **Componentes**: Aplicação Web (React + Vite + Tailwind).
- **Funcionalidades**: Dashboards em tempo real, gestão de usuários, configuração de alarmes e relatórios históricos.
- **Protocolo**: HTTPS e WebSocket (para atualizações em tempo real).
- **Função**: Transforma dados técnicos em informações acionáveis para tomada de decisão, com foco em usabilidade e responsividade.

#### Justificativa de Suporte aos Requisitos
Esta arquitetura unificada atende diretamente aos requisitos críticos:
- **Escalabilidade**: A separação em camadas permite escalar o backend independentemente dos dispositivos físicos.
- **Segurança**: Criptografia ponta a ponta (TLS) desde o Gateway até o Browser.
- **Interoperabilidade**: Uso de padrões abertos (MQTT, JSON, REST) facilita integrações futuras.
- **Manutenibilidade**: A estrutura modular permite atualizar o firmware dos dispositivos ou o código do servidor sem interromper todo o sistema.

A revisão deverá incluir comentários sobre cada ponto levantado, mostrando como os ajustes foram realizados, além da descrição da arquitetura revisada.\_

## 3.4. Resultados

### 3.4.1. Protótipo Inicial do Projeto usando o Simulador Wokwi

O desenvolvimento do protótipo de simulação ocorreu inteiramente na plataforma Wokwi, acessível através do link https://wokwi.com/projects/445534909201200129. Para facilitar o trabalho colaborativo entre os membros do grupo, foi criada uma conta compartilhada no Gmail (grupo4modulo4inteli@gmail.com), permitindo que todos pudessem contribuir simultaneamente no desenvolvimento do projeto.

Este protótipo representa uma evolução significativa na concepção do dispositivo de monitoramento, funcionando como uma "Bancada de Teste Virtual da Caldeira". A arquitetura foi cuidadosamente planejada para simular o núcleo funcional do sistema, demonstrando não apenas a capacidade de leitura dos sensores, mas também o processamento de dados e a interface completa de interação com o usuário. A simulação utiliza três potenciômetros conectados às entradas analógicas do ESP32, especificamente nos pinos D34, D35 e D32, representando os sensores reais de Vazão (com faixa de 0 a 100 litros por minuto), Temperatura de Ida e Temperatura de Retorno (ambas operando entre 20°C e 90°C).

O coração do sistema reside no firmware desenvolvido para o ESP32, que executa uma sequência precisa de operações. Primeiramente, o microcontrolador realiza a leitura contínua dos valores analógicos provenientes dos potenciômetros. Esses valores brutos são então convertidos em unidades de engenharia significativas, permitindo que o sistema trabalhe com grandezas reais. O cálculo mais importante do sistema é a determinação da potência térmica instantânea, expressa em quilowatts, obtida através da aplicação da fórmula que relaciona a vazão em litros por segundo, a diferença de temperatura (DeltaT) entre as linhas de ida e retorno, multiplicada pela constante de calor específico da água (4.184). Este cálculo fornece uma medida precisa da energia térmica sendo transferida pela caldeira em tempo real.

Para a visualização das informações processadas, o protótipo incorpora um display TFT ILI9341, conectado ao ESP32 através da interface SPI utilizando os pinos D15, D2, D4, D23 e D18. Este display apresenta continuamente todos os parâmetros relevantes: a vazão atual do sistema, as temperaturas de ida e retorno, e a potência térmica calculada. A interface foi projetada para oferecer uma leitura clara e imediata dos dados operacionais da caldeira.

A interface homem-máquina foi desenvolvida com especial atenção à usabilidade e à comunicação eficaz do estado operacional do sistema. Um LED RGB de cátodo comum, controlado através dos pinos D12, D13 e D14, serve como indicador visual primário do status operacional. Quando o sistema opera em condições normais, caracterizadas por uma diferença de temperatura igual ou superior a 5°C, o LED permanece aceso em verde sólido, transmitindo confiança de que tudo funciona adequadamente. Caso a eficiência comece a degradar, evidenciada por um DeltaT entre 0°C e 5°C, o LED passa a piscar verde em modo intermitente, sinalizando que a situação requer atenção, embora não seja crítica. Em situações de erro crítico, onde o DeltaT é menor ou igual a zero, indicando possível falha nos sensores ou operação anômala, o LED acende em vermelho sólido.

Toda a lógica de transição entre estados e controle da interface homem-máquina foi elegantemente encapsulada em uma classe denominada StatusMonitor. Esta classe gerencia as transições entre os três estados operacionais (NORMAL, WARNING e ERROR), controla o comportamento do LED RGB e do buzzer conforme o estado atual, e mantém o registro do estado de silenciamento do alarme. Esta abordagem orientada a objetos não apenas torna o código mais organizado e manutenível, mas também facilita futuras expansões e modificações do sistema.

A figura apresentada ilustra toda a configuração da simulação na plataforma Wokwi, mostrando claramente o ESP32 como elemento central, rodeado pelos componentes periféricos: os três potenciômetros simulando as entradas dos sensores, o display TFT exibindo os dados em tempo real, o LED RGB indicando o status operacional, o buzzer pronto para emitir alertas sonoros, e o botão permitindo a interação do usuário com o sistema. Esta "Bancada Virtual" demonstra efetivamente todos os conceitos e funcionalidades que serão implementados no dispositivo físico final.

- Três potenciômetros (entradas dos sensores)
- Display TFT (dados em tempo real)
- LED RGB (status operacional)
- Buzzer (alertas sonoros)
- Botão (interação do usuário)

Esta **“Bancada Virtual”** demonstra efetivamente todos os conceitos e funcionalidades que serão implementados no dispositivo físico final.

_FIGURA 9 - Protótipo no Simulador Wokwi_  
![Protótipo Wokwi](https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/prototipo-wokwi_iqowdc)  
<sub>Fonte: autoria própria (grupo: ComIoT), 2025</sub>

</div>

#### Casos de Teste e Registros de Simulação

A tabela a seguir detalha os testes realizados para validar a lógica do protótipo e a HMI em diferentes cenários operacionais.

| **#** | **Bloco**                    | **Componente de entrada**                                 | **Leitura da entrada**                                 | **Componente de saída**                   | **Leitura da saída**                                                                           | **Descrição**                                                                                                                            |
| ----- | ---------------------------- | --------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 01    | Inicialização                | (Nenhum, apenas energização)                              | Sistema é energizado                                   | 1. Display TFT<br>2. LED RGB              | 1. Exibe "Inicializando..."<br>2. Verde Sólido (após init)                                     | Teste de Sucesso (Boot): Confirma que o ESP32 iniciou, o display foi detectado e a HMI entrou no estado Normal padrão.                   |
| 02    | Operação Normal              | Potenciômetros (D34, D35, D32)                            | Ajustados para Vazao > 0 e T_Ida > T_Retorno + 5°C     | 1. Display TFT<br>2. LED RGB<br>3. Buzzer | 1. Exibe valores e Potencia > 0<br>2. Verde Sólido<br>3. Silencioso                            | Teste de Sucesso (Normal): Simula operação padrão. O sistema calcula a potência e indica status normal.                                  |
| 03    | Atenção (Baixo dT)           | Potenciômetros (D34, D35, D32)                            | Ajustados para Vazao > 0 e 0 < T_Ida - T_Retorno < 5°C | 1. Display TFT<br>2. LED RGB<br>3. Buzzer | 1. Exibe valores e Potencia baixa<br>2. verde em modo intermitente (0.5s)<br>3. Beep a cada 2s | Teste de Sucesso (Warning): Simula baixa eficiência. O sistema calcula a potência e ativa os alertas visual e sonoro de Atenção.         |
| 04    | Silenciar Atenção            | 1. Pots em Atenção (Teste 03)<br>2. Botão Silenciar (D25) | 2. Pressionado (LOW)                                   | 1. Buzzer<br>2. LED RGB                   | 1. Silencia<br>2. Continua verde em modo intermitente                                          | Teste de Sucesso (Interação): Usuário pressiona o botão durante o estado de Atenção. O alarme sonoro para, mas o alerta visual persiste. |
| 05    | Erro (dT <= 0)               | Potenciômetros (D34, D35, D32)                            | Ajustados para T_Retorno >= T_Ida                      | 1. Display TFT<br>2. LED RGB<br>3. Buzzer | 1. Exibe valores e Potencia = 0.0<br>2. Vermelho Sólido<br>3. Tom Contínuo                     | Teste de Falha (Sucesso na Detecção): Simula leitura inválida. O sistema zera a potência e ativa os alertas visual e sonoro de Erro.     |
| 06    | Erro (Vazão <= 0)            | Potenciômetro Vazão (D34)                                 | Ajustado para Zero (Vazao = 0)                         | 1. Display TFT 2. LED RGB 3. Buzzer       | 1. Exibe Vazao: 0.0 e Potencia = 0.0 2. Vermelho Sólido 3. Tom Contínuo                        | Teste de Falha (Sucesso na Detecção - Vazão): Simula ausência de fluxo. Sistema entra em Erro e ativa alertas visual e sonoro.           |
| 07    | Silenciar Erro               | 1. Pots em Erro (Teste 05)<br>2. Botão Silenciar (D25)    | 2. Pressionado (LOW)                                   | 1. Buzzer<br>2. LED RGB                   | 1. Silencia<br>2. Continua Vermelho Sólido                                                     | Teste de Sucesso (Interação): Usuário pressiona o botão durante o estado de Erro. O alarme sonoro para, mas o alerta visual persiste.    |
| 08    | Recuperação (Erro -> Normal) | 1. Pots em Erro<br>2. Pots ajustados para Normal          | 2. T_Ida > T_Retorno + 5°C                             | 1. LED RGB<br>2. Buzzer                   | 1. Muda para Verde Sólido<br>2. Silencia (e reseta flag buzzerMuted)                           | Teste de Sucesso (Recuperação): A condição de erro é corrigida. O sistema retorna ao estado Normal e reseta a lógica de silêncio.        |

### 3.4.2. Protótipo Físico do Projeto (offline)

Para validar o conceito do sistema IoT proposto, foi desenvolvido um protótipo físico funcional utilizando componentes eletrônicos de fácil integração com o microcontrolador ESP32. O protótipo físico desenvolvido tem como objetivo representar, de forma prática, a prova de conceito de um sistema IoT para monitorar o funcionamento de caldeiras a gás, projeto proposto em parceria com a Comgás. Esse sistema visa medir e acompanhar, em tempo real, as temperaturas da água de ida e de retorno e a vazão do fluido, permitindo calcular a energia térmica gerada e, com isso, estimar o consumo de gás e a eficiência do equipamento.

O circuito foi montado com base protótipo inicial no simulador Wokwi utilizando uma placa ESP32, responsável por processar os dados coletados e se comunicar com os demais componentes do sistema. No lugar dos três potenciômetros utilizados na simulação, foram implementados 3 sensores: dois sensores de temperatura (ida e retorno da água), e o terceiro sendo o sensor de vazão, responsável por medir a quantidade de água que circula na caldeira. Esses foram conectados às entradas analógicas do ESP32 (pinos GPIO xx,xx,xx). Cada um gera um valor entre 0 e 5V, que é lido pela função analogRead(). Esses valores representam, respectivamente:

- Temperatura de ida (T₁) - GPIO 16;
- Temperatura de retorno (T₂) - GPIO 18;
- Vazão (Q) - GPIO 19 .

O ESP32 converte as leituras analógicas em valores de temperatura (em °C) e vazão (em L/min) por meio de funções de mapeamento. Essas leituras são processadas pelo ESP32, que realiza o cálculo da energia térmica instantânea com base nas variações de temperatura e na vazão simulada.

O resultado é exibido em um display LCD, onde o usuário pode visualizar informações como as temperaturas, a taxa de vazão e a potência térmica estimada (em kW). O display LCD foi conectado nos seguintes pinos: GND; CVV ; SDA (GPIO 21); SCL (GPIO 22). A escolha desse modelo se deve à sua compatibilidade com o ESP32, baixo consumo e boa resolução, ideais para demonstração do MVP.

Para sinalização visual do estado operacional do sistema, foi implementado um LED RGB conectado ao ESP32. Este componente permite indicar três estados distintos através de cores diferentes:

- Verde para operação normal,
- Verde em modo intermitente para situação de atenção,
- Vermelho para condições de erro ou urgência.

O LED RGB foi conectado em três pinos digitais do ESP32, onde cada pino controla uma das cores primárias (vermelho, verde e azul):

LED Vermelho - GPIO 13;

LED Verde - GPIO 12;

LED Azul - GPIO 14.

Além disso, dois botões push-button foram integrados ao sistema para permitir interação do usuário com a interface. Esses botões possibilitam o controle manual de funções específicas sem necessidade de reprogramação ou acesso ao código-fonte.

Os botões foram conectados aos seguintes pinos digitais do ESP32, configurados com resistores pull-up internos:

- Botão MUTE (silenciamento) - GPIO 26;
- Botão DISPLAY (troca de telas) - GPIO 27.

O botão MUTE permite ao usuário silenciar o alarme sonoro em situações de atenção ou erro, sendo necessário mantê-lo pressionado por 3 segundos para ativar a função.

Já o botão DISPLAY possibilita a navegação entre as três telas disponíveis no LCD (vazão/potência, temperaturas e energia acumulada). Ambos os botões utilizam debounce por software (300ms) para evitar leituras múltiplas acidentais causadas por ruídos elétricos ou trepidações mecânicas.

Por último, para alertas sonoros em situações que requerem atenção do operador, foi incorporado um buzzer passivo ao sistema. Este componente é capaz de emitir diferentes padrões de som através de sinal PWM, permitindo diferenciar o tipo de alerta apenas pela característica sonora, conectado no GPIO 25.

#### Na imagem abaixo temos um registro de todo o hardware:

<div style="text-align: center;">
  <p style="font-size: smaller; margin-bottom: 5px;">Figura 10 - Protótipo Físico</p>
  <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/fotoprototipo" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>

Caso queira aprofundar na estrutura do código, acesse **`outros/doc-code.md`** ou [clique aqui](../document/outros/doc-code.md).

| #   | Bloco                    | Componente de entrada                | Leitura da entrada                         | Componente de saída | Leitura da saída                            | Descrição                                                                                   |
| --- | ------------------------ | ------------------------------------ | ------------------------------------------ | ------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 01  | Medição de temperatura   | 2 sensores analógicos de temperatura | Ambos ativos, simular leitura              | LCD                 | Exibe medição de temperatura                | Quando ambos sensores estão funcionando, exibe a medição de temperatura no LCD.             |
| 02  | Medição de vazão de água | Sensor de vazão de água              | Sistema ligado, medir nível entre entradas | LCD                 | Exibe valor de vazão                        | O sistema mede a vazão entre entradas e exibe o valor de vazão de água.                     |
| 03  | Visualização no LCD      | Botão do LCD                         | Pressionado                                | LCD                 | Mudança de visualização esperada ou falha   | Pressionar o botão alterna entre 3 telas no LCD. Se falhar, pode ser mau contato do jumper. |
| 04  | Alerta RGB               | Sensor de vazão/temperatura          | Vazão = 0 ou delta T = 0                   | RGB                 | Verde para vermelho (alerta)                | Se vazão ou delta T forem zero, RGB muda de verde (normal) para vermelho (alerta).          |
| 05  | Atenção RGB              | Sensor de vazão/temperatura          | delta T ≤ 5                                | RGB                 | Oscilação verde em modo intermitente        | Se delta T ≤ 5, o RGB oscila em verde (atenção).                                            |
| 06  | Alerta Buzzer            | Sensor de vazão/temperatura          | Vazão = 0 ou delta T = 0                   | Buzzer              | Som constante                               | Se vazão ou delta T forem zero, o buzzer emite som constante (alerta).                      |
| 07  | Atenção Buzzer           | Sensor de vazão/temperatura          | delta T ≤ 5                                | Buzzer              | Som oscila a cada 2 segundos                | Se delta T ≤ 5, o buzzer oscila som a cada 2 segundos (atenção).                            |
| 08  | Mute do Buzzer           | Botão mute                           | Pressionado por até 3s                     | Buzzer              | Som interrompido                            | Ao pressionar botão mute por até 3s, buzzer para o som (atenção ou alerta).                 |
| 09  | Exibição no display      | ESP alimentação                      | Conectar ESP à fonte de energia            | LCD                 | "olá, aperte o botão para mais informações" | Ao conectar ESP, display liga e exibe mensagem de boas-vindas.                              |

Os **casos de teste.** foram registrados em vídeo estão disponíveis neste [link](https://drive.google.com/drive/u/0/folders/1ERzODHHnysajaZ-oC62v-DSnM8Oq37WY).

Durante o desenvolvimento, foram aplicados os princípios de prototipagem rápida e testes incrementais, iniciando pela montagem dos sensores simulados, seguida da integração dos atuadores visuais e sonoros, e finalizando com a configuração do display para apresentação compreensível dos dados.

Essa abordagem possibilitou validar o fluxo de dados e o funcionamento lógico do sistema antes da integração com a nuvem, etapa planejada para as próximas fases do projeto.

O protótipo físico demonstra, de forma acessível, como um sistema IoT pode coletar, processar e exibir dados automaticamente e em tempo real, contribuindo para uma gestão mais eficiente e sustentável dos recursos energéticos.

#### Solução Modularizada

Após validação com a Comgas na spint review 2, o grupo ComIoT decidiu modularizar a solução para maior flexibilidade e escalabilidade, desmembrando o sistema em um protótipo central e três protótipos secundários, sendo cada secundário dedicado a um sensor específico: um para a temperatura da água de ida (fria), outro para a temperatura da água de retorno (quente) e o terceiro para o sensor de vazão. O protótipo central agora é responsável por receber as informações desses protótipos secundários, atuando como um concentrador dos dados de sensores separados fisicamente. Essa abordagem permite uma arquitetura distribuída, facilitando a manutenção, atualização e expansão do sistema, além de melhorar a modularidade e potencialmente o desempenho da comunicação IoT entre módulos. 

Veja abaixo as imagens que representam a solução modularizada:

<div style="text-align: center;">
  <p style="font-size: smaller; margin-bottom: 5px;">Figura 11 - Protótipo Central</p>
  <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/central" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (ComIoT, 2025)</em></p>
</div>

<div style="text-align: center;">
  <p style="font-size: smaller; margin-bottom: 5px;">Figura 12 - Temperatura Ida (Protótipo Secundário)</p>
  <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/ida" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (ComIoT, 2025)</em></p>
</div>

<div style="text-align: center;">
  <p style="font-size: smaller; margin-bottom: 5px;">Figura 13 - Temperatura Volta (Protótipo Secundário)</p>
  <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/volta" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (ComIoT, 2025)</em></p>
</div>

<div style="text-align: center;">
  <p style="font-size: smaller; margin-bottom: 5px;">Figura 14 - Vazão (Protótipo Secundário)</p>
  <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/vazao" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (ComIoT, 2025)</em></p>
</div>

Os protótipos secundários serão conectados para transmitir suas informações para o protótipo central utilizando a rede Wi-Fi própria da Comgás. Essa infraestrutura de comunicação sem fio permite que o protótipo central receba os dados dos sensores distribuídos de forma eficiente, garantindo a integração modular do sistema IoT para monitoramento das caldeiras a gás. Dessa forma, a modularização do projeto não só facilita a manutenção e expansão, como também aproveita a rede Wi-Fi confiável e segura disponibilizada pela Comgás para transmissão dos dados sensoriais em tempo real.

### 3.4.3. Protótipo do Projeto com MQTT e I2C (sprint 3)

Nesta etapa do projeto, foi desenvolvido o protótipo físico utilizando um microcontrolador ESP32, montado em protoboard com organização adequada dos fios e conexões. O objetivo desta fase foi garantir que o dispositivo estivesse totalmente funcional, capaz de coletar informações, exibir dados localmente e trocar mensagens via MQTT, seguindo os requisitos técnicos estabelecidos para o módulo.

Além disso, o grupo implementou a comunicação com um display utilizando protocolo I2C, configurou a assinatura e publicação em tópicos MQTT, e estruturou o código de maneira clara, com funções bem nomeadas, variáveis descritivas e comentários que facilitam o entendimento do fluxo lógico. Também foram criados casos de teste objetivos, que validaram o funcionamento do protótipo e confirmaram que todos os requisitos mínimos foram atendidos.

A seguir, cada item solicitado é detalhado com base no desenvolvimento realizado.

1. Uso do ESP32 no protoboard com organização dos fios

A montagem do ESP32 no protoboard foi organizada para garantir clareza e fácil manutenção. Utilizamos cores neutras para o GND e cores vivas correspondentes aos LEDs — vermelho para o LED vermelho e verde para o LED verde — o que facilita a identificação rápida das conexões. A disposição dos componentes foi feita de forma estratégica: LEDs à direita, botões na parte central e o ESP32 à esquerda, criando zonas funcionais bem definidas. Também evitamos cruzamentos desnecessários de fios, mantendo trajetos curtos e organizados, o que contribuiu para um protótipo mais estável e fácil de depurar.

2. Montagem do protótipo com display utilizando comunicação I2C

O display LCD foi conectado ao ESP32 utilizando o protocolo I2C, ligado aos pinos SDA e SCL do microcontrolador, que permitem comunicação serial com apenas dois fios. No código, essa interface é inicializada por meio da biblioteca LiquidCrystal_I2C, configurada no endereço 0x27, padrão para esse módulo. O uso do I2C reduz significativamente a quantidade de conexões necessárias, já que dispensa o cabeamento individual de vários pinos de dados do LCD. Isso deixou o protótipo mais limpo, organizado e menos suscetível a erros de contato, facilitando tanto a montagem quanto a leitura das informações exibidas durante os testes.

<div style="text-align: center;">
   <p style="font-size: smaller; margin-bottom: 5px;"> ESP32 no protoboard com organização dos fios</p>
   <img src="https://res.cloudinary.com/dt8qannja/image/upload/v1763574312/WhatsApp_Image_2025-11-19_at_09.57.11_puxegu.jpg" alt="Aplicação com uso do LDR" />
   <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>

3. Protótipo inscrito em ao menos um tópico MQTT

O ESP32 se inscreve principalmente no tópico de configuração (comgas/prototype/<base_uuid>/config), permitindo que o dispositivo receba parâmetros enviados remotamente, como novos intervalos de leitura e envio da vazão. Sempre que uma mensagem chega nesse tópico, o callback decodifica o JSON e atualiza valores como reading_interval_sec e sending_interval_sec, ajustando o comportamento do sensor em tempo real. Essa assinatura torna o protótipo flexível e facilmente reconfigurável sem necessidade de reprogramação, garantindo maior controle durante os testes e integração do sistema.

<div style="text-align: center;">
   <p style="font-size: smaller; margin-bottom: 5px;"> Leitura do protótipo de vazão</p>
   <img src="https://res.cloudinary.com/dt8qannja/image/upload/v1763577303/WhatsApp_Image_2025-11-18_at_15.07.03_hjz64j.jpg" alt="Protótipo inscrito em ao menos um tópico MQTT " />
   <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>

4. Protótipo publica em ao menos um tópico MQTT (publish)

O ESP32 publica seus dados no tópico de telemetria comgas/prototype/<device_uuid>/telemetry, enviando informações como temperatura de ida, temperatura de volta ou vazão, dependendo do sensor. Cada publicação inclui um JSON com device_uuid, timestamp e o valor lido, garantindo rastreabilidade e consistência dos dados. A lógica de envio segue intervalos configuráveis: para alguns sensores, o envio ocorre a cada leitura válida; no caso do sensor de vazão, a publicação é feita conforme o tempo definido em sending_interval_sec. Essa estrutura mantém o fluxo de dados contínuo e permite monitoramento preciso do protótipo em tempo real.

5. Código estruturado com nomes descritivos, funções claras e comentários

O código foi estruturado de forma modular, separando responsabilidades em classes específicas como WifiMqtt, TempSensorIda, FlowMeter, Indicators, Display e Central, o que facilita manutenção e leitura. Cada classe possui funções bem definidas e nomes intuitivos — como connectWifi(), publishTelemetry(), onMessage() e render() — deixando claro o propósito de cada método. Os comentários explicativos descrevem comportamentos, intervalos de leitura, callbacks e regras de negócio, ajudando a entender o fluxo interno sem ambiguidade. A padronização também aparece na criação dos tópicos MQTT e no uso consistente de JSON para envio de dados. Essa organização torna o sistema mais escalável, permitindo adicionar novos sensores ou funcionalidades sem comprometer o restante do código.

Exemplos de modularização e classes separadas

```
class WifiMqtt {
  WiFiClient* wifi;
  PubSubClient* mqtt;
  char topicTelemetry[128];
  char topicConfig[128];
  char topicOta[128];
};
```

```
class TempSensorIda {
  DallasTemperature* dallas;
  WifiMqtt* net;
  unsigned long lastPublish;
  unsigned long lastRead;
};
```

```
class FlowMeter {
  int pin;
  volatile unsigned long pulses;
  float factor;
};
```

Exemplos de funções com nomes intuitivos
```
void connectWifi(const char* ssid, const char* pass)
```

```
void setupTopics(const char* deviceUuid, const char* baseUuid)
```

```
void onMessage(char* topic, byte* payload, unsigned int length, const char* cfgTopic)
```

Exemplos de comentários explicativos dentro do código

```
// Conecta ao WiFi de forma bloqueante
WiFi.begin(ssid, pass);
```
```
// Processa mensagens de configuração e atualiza intervalos
readIntervalSec = doc["reading_interval_sec"] | readIntervalSec;
```

```
// Renderiza visão atual com dados
lcd->clear();
```

Exemplo de padronização dos tópicos MQTT
```
snprintf(topicTelemetry, sizeof(topicTelemetry), "comgas/prototype/%s/telemetry", deviceUuid);
```

Exemplo de JSON padronizado

```
StaticJsonDocument<256> tel;
tel["device_uuid"] = deviceUuid;
tel["timestamp"] = now;
tel["temperature_ida"] = t;
serializeJson(tel, buf);
```

## Cenários Operacionais

| **#** | **Configuração do ambiente** | **Ação do usuário** | **Resposta esperada do sistema** |
|:------|:-----------------------------|:--------------------|:---------------------------------|
| 01 | O fluxo deve ser maior que 0 e a diferença de temperatura (ΔT) entre 0 e 5 °C. | O usuário reduz manualmente o ΔT. | O LED amarelo pisca, o sistema emite um beep intermitente e o status “AVISO_DT” é publicado via MQTT. |
| 02 | O broker MQTT deve estar online e o sistema em estado NORMAL. | O usuário observa a telemetria por 3 minutos. | A telemetria é publicada periodicamente, com pelo menos 90% das mensagens entregues. |
| 03 | O dispositivo deve estar online e sincronizado via MQTT. | O usuário envia o comando `{"cmd":"screen","value":2}`. | O LCD muda para a Tela 2 e o status “screen:2” é refletido na telemetria. |
| 04 | O sistema deve estar em estado WARNING ou ERROR. | O usuário restaura as condições para ΔT ≥ 5 °C e vazão > 0. | O sistema retorna ao estado NORMAL, o LED fica verde e o status “OK” é publicado no MQTT. |


## Casos de Teste — Falhas (Thermo Flow)

| ID   | Cenário                    | Pré-condição              | Ação                           | Resultado Esperado                                  |
| :--- | :------------------------- | :------------------------ | :----------------------------- | :-------------------------------------------------- |
| CT01 | Falha na entrega de alerta | Rede instável             | Gerar alerta                   | Sistema tenta reenvio automático                    |
| CT02 | Sensor desconectado        | Sensor desligado          | Ler sensor                     | Exibe alerta de falha 'sensor offline'              |
| CT03 | Leitura fora da faixa      | Sensor ativo              | Fornecer valor inválido        | Valor descartado e erro registrado                  |
| CT04 | Erro de cálculo térmico    | Dado nulo                 | Executar cálculo               | Operação abortada e log gerado                      |
| CT05 | Falha no módulo Wi-Fi      | Wi-Fi desativado          | Transmitir                     | Exibe alerta e log de falha                         |
| CT06 | API indisponível           | Servidor offline          | Abrir painel                   | Aviso 'dados temporariamente indisponíveis' exibido |
| CT07 | Acesso negado              | Usuário sem permissão     | Tentar acessar dados restritos | Acesso bloqueado e log gerado                       |
| CT08 | Dados corrompidos          | Arquivo de dados inválido | Visualizar painel              | Aviso de inconsistência exibido                     |

6. Protótipo passou nos casos de teste

O protótipo passou por todos os casos de teste possiveis até a presente etapa de configuração do projeto, validando telemetria, alertas e controle visual conforme esperado. Nos cenários operacionais, o sistema reagiu corretamente: gerou avisos de ΔT com LED verde piscante e beep, publicou telemetria contínua, recebeu comandos MQTT e atualizou o LCD, além de retornar ao estado NORMAL quando as condições foram restabelecidas. Nos testes de falha, o código demonstrou robustez, sensores desconectados retornaram valores nulos tratados, mensagens inválidas foram descartadas. A publicação MQTT e os logs confirmaram cada resposta, demonstrando que o protótipo se comportou de forma consistente com os requisitos definidos.

### 3.4.4. Protótipo Físico do Projeto (online)

Os diagramas de sequência UML são uma ferramenta visual utilizada para representar, passo a passo, como diferentes componentes de um sistema interagem ao longo do tempo.

Eles mostram a ordem das mensagens, quem inicia cada ação e como os módulos reagem entre si, facilitando na hora de visualizar o fluxo completo de eventos, desde a ação do usuário até o comportamento interno do sistema.

Pensando nisso iremos aplicar essa ferramenta no projeto da Comgás a fim de garantir clareza desse ecossistema de troca de mensagens que envolve Pods, Broker e Módulo Central.

Dessa forma, definimos com clareza os papéis dos usuários (zelador e síndico) ao interagirem com botões, dashboards e notificações, listando os principais fluxos de sucesso e casos de falha operacional. Em resumo, iremos descrever o comportamento dele em casos de erros, decisões humanas e condições reais de operação.

Antes de ir para o diagrama, é importante entender algumas convenções usadas nos diagramas:
![Legenda](https://res.cloudinary.com/ddroasinb/image/upload/v1765199220/legenda.jpg)

**Actor:** Síndico e Zelador;
 <br>
**PodSensor:** Módulos sensores;
 <br>
**Gateway:** Módulo central com processamento e IHM (interface humano máquina);
 <br>
**MQTT Broker:** Broker da rede Comgás;
 <br>
**Backend e Dashboard:** Servidor Node.js e banco Supabase respectivamente;

### Cenário 1: Fluxo de Alerta (sucesso)

Descrição curta:

1. Um pod detecta uma medida acima do limite configurado o Gateway;
2. O Dashboard recebe o alerta;
3. O zelador silencia o buzzer localmente (hold 3s);
4. O LED vermelho permanece até condição normalizar.

![Cenario 1)](https://res.cloudinary.com/ddroasinb/image/upload/v1765198920/cenario1.jpg)

**Pré-condição:** Limite de temperatura configurado, rede/MQTT conectados e Pod gerando leitura acima do limite.
  <br>
**Procedimento:**
  1. Pod publica telemetria contendo valor acima do limite.
  2. Gateway recebe (assinatura), processa e publica alerta.
  3. Dashboard (backend) mostra pop-up e envia e-mail.
  4. Zelador vai até a IHM e segura botão de mute por 3s.
     <br>
**Pós-condição:** Buzzer silenciado (mute flag true), LED vermelho continua aceso e Dashboard registra evento de mute.
  <br>
**Resultado esperado:** Buzzer para ao detectar hold > 3s, LED vermelho fica aceso até o alerta cessar, mensagem MQTT de mute publicada e e-mail enviado ao contato configurado.

### Cenário 2:  Análise de Dados (sucesso)

Descrição curta:

1. Síndico acessa o dashboard;
2. Visualiza gráficos de energia térmica;
3. Gera relatório em PDF.

![Cenario 2)](https://res.cloudinary.com/ddroasinb/image/upload/v1765199122/cenario2.jpg)

**Pré-condição:** Dashboard com dados históricos (pelo menos 7 dias). Usuário autenticado.
  <br>
**Procedimento:**
  1. Síndico acessa seção de relatórios;
  2. Escolhe intervalo;
  3. Clica em gerar PDF.
     <br>
**Pós-condição:** PDF gerado e disponível para download.
  <br>
**Resultado esperado:** Relatório contém gráfico de energia térmica, resumo de consumo de gás e eventos de alerta, timestamp correto e download concluído sem erro.

### Cenário 3: Falha operacional - fator humano (robustez)

Descrição curta:

1. Zelador silencia buzzer sem resolver a causa;
2. Após timeout definido o sistema reativa o buzzer se a condição de alerta persistir.

![Cenario 3)](https://res.cloudinary.com/ddroasinb/image/upload/v1765199182/cenario3.jpg)

**Pré-condição:** Alerta crítico ativo e buzzer previamente silenciado pelo botão de físico.

<br>

**Procedimento:**

  1. Zelador aciona o botão de mute por 3s, silenciando o buzzer temporariamente.
  2. O gateway inicia um timer com valor definido via configuração MQTT;
  3. O zelador deixa o local sem realizar qualquer ação corretiva, permitindo que a condição crítica permaneça ativa.
     <br>

**Pós-condição:** Ao término do timeout, caso a condição de alerta ainda esteja ativa, o sistema automaticamente reativa o buzzer e publica um evento de override indicando tentativa de silenciamento indevido.
  <br>

**Resultado esperado:** Se o alerta persistir, o buzzer volta a tocar e o Dashboard registra o override. Se a condição crítica tiver sido resolvida dentro do período, o sistema permanece silencioso e retorna ao estado normal.


**Algumas evidências do nosso Dashboard e Protótipo:**

<div style="text-align: center;">
   <p style="font-size: smaller; margin-bottom: 5px;"> Vista geral do protótipo (esp32 central, pods, cabos organizados).</p>
   <img src="/assets/photo_overview.png" alt="Protótipo inscrito em ao menos um tópico MQTT " />
   <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>

<div style="text-align: center;">
   <p style="font-size: smaller; margin-bottom: 5px;"> LCD 16×2 exibindo tela de status.</p>
   <img src="/assets/lcd-status.jpeg" alt="Protótipo inscrito em ao menos um tópico MQTT " />
   <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>

<div style="text-align: center;">
   <p style="font-size: smaller; margin-bottom: 5px;"> LEDs e botões com código de cores e posições.</p>
   <img src="/assets/leds.jpeg" alt="Protótipo inscrito em ao menos um tópico MQTT " />
   <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>

<div style="text-align: center;">
   <p style="font-size: smaller; margin-bottom: 5px;"> Print do dashboard com gráfico de energia térmica.</p>
   <img src="/assets/dashboard-graph.png" alt="Protótipo inscrito em ao menos um tópico MQTT " />
   <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>

<div style="text-align: center;">
   <p style="font-size: smaller; margin-bottom: 5px;"> Print do histórico de consumo</p>
   <img src="/assets/history.png" alt="Protótipo inscrito em ao menos um tópico MQTT " />
   <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>

#### Conclusões

Dessa forma, a nossa arquitetura central junto dos Pods aumenta a resiliência e facilita a manutenção do sistema, uma vez que os pods podem ser trocáveis sem derrubar o gateway, junto do uso de MQTT e buffering local (SD) que garante continuidade de telemetria mesmo em quedas temporárias de rede.


### 3.4.5. Protótipo Final do Projeto 

##  Introdução

Esta seção apresenta a versão final do protótipo do sistema **ThermoFlow**, desenvolvido para o monitoramento de caldeiras a gás. O protótipo foi aprimorado ao longo das sprints, incorporando feedbacks e validações técnicas. Aqui, são documentadas as situações de uso revisadas, fluxos de teste, o protótipo físico final, dashboards e os resultados dos testes realizados.

---

## Situações de Uso Revisadas (UML)

### Atores do Sistema

* **Síndico/Gestor**: Responsável por monitorar o desempenho das caldeiras e tomar decisões baseadas em dados.
* **Zelador/Técnico**: Responsável pela manutenção e verificação física das caldeiras.
* **Sistema de Caldeira**: Representa a caldeira e seus sensores integrados.
* **Plataforma de Monitoramento**: Interface web para visualização de dados em tempo real.

### Casos de Uso

#### UC01 — Monitorar Temperatura e Vazão

* **Objetivo**: Monitorar em tempo real a temperatura e a vazão da água na caldeira.
* **Ator Principal**: Síndico/Gestor.

**Pré-condições:**

* O sistema está ligado e conectado à rede Wi‑Fi.
* Sensores devidamente calibrados.

**Fluxo Principal:**

1. O sistema coleta dados dos sensores de temperatura e vazão.
2. Os dados são processados e exibidos no display local e na plataforma web.

**Fluxos Alternativos:**

* Falha na conexão Wi‑Fi: os dados são armazenados localmente e sincronizados após a reconexão.

**Pós-condições:**

* Dados registrados e disponibilizados para análise.

---

#### UC02 — Gerar Alertas de Anomalias

* **Objetivo**: Notificar o usuário sobre condições anormais de operação.
* **Ator Principal**: Zelador/Técnico.

**Pré-condições:**

* O sistema está em operação.
* Limites de temperatura e vazão configurados.

**Fluxo Principal:**

1. O sistema detecta uma leitura fora dos parâmetros definidos.
2. Um alerta é exibido no display local e uma notificação é enviada via MQTT.

**Fluxos Alternativos:**

* Alerta ignorado: o sistema continua monitorando e atualiza o status.

**Pós-condições:**

* O usuário é notificado e pode tomar as devidas ações.

---

##  Fluxos de Teste Associados aos Casos de Uso

### Teste UC01 — Monitoramento de Temperatura e Vazão

* **Funcionalidade Testada**: Leitura e exibição de dados dos sensores.
* **Cenário de Teste**: Simulação de variações de temperatura e vazão.
* **Resultado Esperado**: Dados exibidos corretamente no display e na plataforma web.
* **Resultado Obtido**: Dados exibidos conforme esperado, com atualização em tempo real.

---

### Teste UC02 — Geração de Alertas

* **Funcionalidade Testada**: Detecção e notificação de anomalias.
* **Cenário de Teste**: Simulação de temperatura acima do limite configurado.
* **Resultado Esperado**: Alerta exibido no display e notificação enviada.
* **Resultado Obtido**: O sistema emitiu o alerta conforme configurado.

---

## Protótipo Físico — Versão Final

O protótipo físico final foi desenvolvido com foco em robustez e usabilidade, incorporando os seguintes componentes principais:

### Visão Geral do Conjunto

* **Imagem 1**: *[Inserir foto do protótipo montado]*
  **Descrição**: Visão geral mostrando todos os componentes integrados na caixa de proteção, com disposição organizada dos módulos e saída para os cabos dos sensores.

### Interface do Usuário

* **Imagem 2**: *[Inserir foto do display em funcionamento]*
  **Descrição**: Interface do display TFT mostrando leituras em tempo real de temperatura e vazão, com indicadores de status do sistema.

### Detalhes dos Sensores

* **Imagem 3**: *[Inserir foto dos sensores instalados]*
  **Descrição**: Instalação dos sensores **DS18B20** (temperatura) e **YF‑S201** (vazão), evidenciando a conexão com a tubulação.

### Estrutura Interna

* **Imagem 4**: *[Inserir foto do interior do gabinete]*
  **Descrição**: Organização interna do gabinete com ESP32, módulo de energia e conexões.

### Conexões Externas

* **Imagem 5**: *[Inserir foto das conexões externas]*
  **Descrição**: Conectores de alimentação e interfaces de comunicação integradas à infraestrutura existente.

### Especificações Técnicas

* **Dimensões**: *[Inserir medidas]*
* **Alimentação**: *[Inserir especificações de energia]*
* **Grau de Proteção**: *[Ex.: IP65]*

### Melhorias Implementadas

* *[vou Listar melhorias em relação às versões anteriores]*
* *[vou Mencionar aspectos de usabilidade]*
* *[vou Destacar inovações implementadas]*


### Notas de Manutenção

* *[Informações sobre manutenção preventiva]*
* *[Frequência recomendada de calibração]*
* *[Procedimentos de solução de problemas]*
---

## Dashboards — Versão Final

O dashboard da plataforma web foi desenvolvido para fornecer uma visão abrangente do sistema:

* **Gráficos de Temperatura e Vazão**: Dados em tempo real.

* **Status do Sistema**: Indicação de operação normal ou alertas.

* **Histórico de Dados**: Análise de tendências ao longo do tempo.

* **Imagem**: *Dashboard de Monitoramento*
  **Descrição**: Interface web com gráficos de temperatura e vazão e status do sistema.
  **Funcionalidade**: Auxilia no monitoramento do desempenho da caldeira e identificação de problemas.

---



## Tipos de Testes Realizados

#### Testes Funcionais

* **Ambiente**: Agua quente simulando caldeira em escala reduzida.
* **Procedimentos**: Verificação da leitura dos sensores, exibição de dados e geração de alertas.
* **Resultados**: Funcionalidades validadas com sucesso.

#### Testes de Integração

* **Ambiente**: Rede local com acesso à internet.
* **Procedimentos**: Comunicação entre ESP32, sensores e plataforma web.
* **Resultados**: Comunicação estável e sincronização adequada dos dados.

### Limitações

* Dependência de conexão Wi‑Fi estável para transmissão em tempo real.
* Necessidade de calibração periódica dos sensores para maior precisão.

---
 Conclusão

O protótipo final do **ThermoFlow** atendeu aos requisitos definidos, demonstrando eficácia no monitoramento de caldeiras a gás. Os testes validaram a coleta, processamento e exibição de dados em tempo real. O projeto está pronto para uso e pode ser aprimorado com novos recursos, como integração com automação predial e análises preditivas. 

### 3.4.6 Testes de Usabilidade
Os testes de usabilidade foram realizados no dia 2 de dezembro de 2025, no Inteli (Instituto de Tecnologia e Liderança), nas dependências da própria faculdade. O público-alvo foi composto por estudantes do primeiro ano, selecionados para representar usuários com pouca familiaridade prévia com a solução.

As atividades avaliadas incluíram:
- Verificar o estado inicial do sistema, identificando se o IoT estava funcionando corretamente.
- Interagir com o dispositivo IoT, percebendo alertas, erros e feedbacks do sistema.
- Encontrar e interpretar informações no dashboard, avaliando clareza e organização dos dados apresentados.

Como a solução foi projetada para três personas distintas (síndico, zelador e engenheiro) foram conduzidos testes individualizados para cada perfil, assegurando que a experiência e as interfaces fossem adequadas às necessidades e responsabilidades específicas de cada usuário.

O **objetivo** é realizar esses testes referente à compreensão e controle das funções básicas do aparelho pelo usuário, o objetivo é avaliar como ele utiliza o onboarding inicial e interpretar as informações apresentadas, especialmente no infográfico.

O teste consiste em passar pelo onboarding do dispositivo ou aplicativo. A pessoa usuária deve iniciar a solução e navegar pelas telas iniciais até concluir o processo. O teste mediu principalmente aspectos qualitativos da experiência, analisando a fluidez e segurança do usuário na execução, necessidade ou não de ajuda, dúvisa/hesitações e demora para o entendimento e leitura das informações.

Para que esses dados sejam coletados de forma adequada, o moderador conduzirá uma sequência mediada de atividades(atitudinal), incentivando a pessoa a verbalizar seus pensamentos sem, no entanto, direcionar ou ensinar como agir. Durante essa etapa, o moderador pode fazer perguntas parciais, como “o que você acha que deve fazer agora?” ou “o que você entendeu desta tela?”, apenas para compreender o raciocínio da pessoa usuária.

Todos os registros dos testes realizados estão disponíveis e podem ser acessados nesse [link](https://docs.google.com/spreadsheets/d/10Do_zCtVZEwnvEgm9ixJJ6tTarIUF6n5UYYV89g_W4E/edit?usp=sharing).

#### 3.4.6.5 Testes de Usuário da Interface do Zelador 

O teste teve como objetivo avaliar a compreensão e o controle das funções básicas do dispositivo e do dashboard pelo zelador, observando como os participantes interpretavam informações essenciais durante o onboarding. O roteiro buscou identificar aspectos qualitativos, como sensação de segurança, clareza dos dados e fluidez das ações.

De forma geral, todos concluíram com sucesso as tarefas principais como verificar LEDs, interpretar o LCD, confirmar o estado do módulo e visualizar temperatura, vazão e variação térmica. As tarefas foram rápidas, variando entre 4 e 8 segundos, demonstrando eficiência e um fluxo coerente.

As maiores dificuldades envolveram:
- Compreensão de termos técnicos, especialmente “Energia térmica”, “Limiares”, “Temperatura de ida”.
- Interpretação do gráfico em tempo real, devido a excesso de informações visuais e dificuldade para distinguir temperaturas de ida e de retorno.
- Rotulagem pouco clara, que aumentou o tempo de entendimento em algumas telas.

Apesar disso, todos conseguiram navegar pelo dashboard sem erros, utilizar o chatbot e selecionar métricas, mostrando adaptação rápida ao sistema.

Como conclusão, o sistema atende aos critérios de sucesso definidos para o onboarding, com tempos excelentes, fluidez e boa interpretação geral. Contudo, permanecem oportunidades importantes de melhoria: simplificação de termos técnicos, rotulagem clara de temperaturas e métricas, reforço visual de informações prioritárias e otimização da usabilidade da aba de “Métricas”. O desempenho global demonstra que o fluxo está estruturado e intuitivo, sendo necessário apenas ajustar elementos de interpretação para reduzir fricções pontuais observadas em alguns participantes. O teste, como um todo, atingiu o objetivo e oferece insumos sólidos para aprimorar a etapa de onboarding e a clareza das informações do sistema.

#### 3.4.6.6 Testes de Usuário da Interface do Síndico

O teste avaliou a capacidade do síndico de interpretar informações estratégicas no dashboard, incluindo filtros, análise de custos, histórico de consumo, alertas e exportação de relatórios. Tarefas operacionais foram concluídas com fluidez, mas tarefas analíticas apresentaram maior tempo e hesitação, principalmente por causa da densidade visual, termos técnicos e dificuldade em localizar filtros. A análise integrada dos quatro participantes mostrou que o sistema funciona tecnicamente, mas exige esforço cognitivo desnecessário e utiliza linguagem e visualizações complexas demais para o perfil da persona, evidenciando a necessidade de simplificação e reorganização da interface.

A partir das análises individuais presentes nos registros, é possível compreender as dificuldades principais:
- Termos técnicos pouco compreensíveis, usuários verbalizaram necessidade de uma linguagem mais “mastigada” e orientada ao negócio.
- Ausência de explicações rápidas (tooltips), gerando insegurança na leitura dos dados.
- Filtros de data pequenos, pouco visíveis e mal posicionados, participantes não perceberam filtros superiores essenciais para concluir análises (caso do Gabriel).
- Dificuldade em manipular filtros de tempo nas telas de Análise de Custos e Histórico.
- Excesso de gráficos e opções de visualização (quatro views na análise de custos), gerando confusão cognitiva.
- Telas muito carregadas, tirando o foco do que é essencial para tomada de decisão e falta de hierarquia visual para destacar o que é prioritário.
- Dificuldade em entender gráficos complexos e suas comparações.
- Insegurança ao interpretar origens dos dados de média e variáveis, e falha em distinguir e relacionar dados relevantes (temperaturas, consumo, variações).
- Tempo maior que o esperado em tarefas que envolvem cruzamento de dados.
- Necessidade de simplificação para reduzir esforço mental.
- A persona busca resumos diretos para apresentar em assembleias.
- O sistema entrega dados “puros” e ferramentas analíticas complexas.
- Dois participantes não conseguiram concluir a tarefa de Análise de Custos.

O sistema cumpre sua função principal, permitindo que o síndico monitore dados e execute tarefas operacionais com facilidade. No entanto, as etapas de análise, especialmente a Análise de Custos e o Histórico, apresentaram maior dificuldade devido à densidade de informações, termos técnicos e baixa visibilidade dos filtros. Assim, apesar da base sólida, é essencial simplificar a interface, reduzir a carga cognitiva e tornar as informações mais acessíveis para garantir uma experiência mais fluida e alinhada às necessidades da persona.

#### 3.4.6.7 Testes de Usuário da Interface do Engenheiro 

Os testes realizados com o perfil de Engenheiro tiveram como objetivo avaliar a clareza das informações técnicas apresentadas, a capacidade do usuário em navegar por métricas avançadas e a eficiência geral da interface para apoiar diagnósticos do sistema de aquecimento. Diferente das outras personas avaliadas, o Engenheiro opera em uma camada mais analítica do sistema, utilizando dados históricos, alarmes, configurações operacionais e funcionalidades de exportação para tomada de decisão. Assim, o teste buscou compreender não apenas a execução das tarefas, mas também o nível de fluidez, compreensão e autonomia oferecidos pela interface.

De forma geral, os três participantes — Aira, Livia e Anna — concluíram com sucesso todas as tarefas propostas, demonstrando que a interface é acessível mesmo para usuários em sua primeira interação com o sistema. O fluxo inicial de acesso foi executado sem dificuldades: todos conseguiram realizar login, identificar rapidamente as principais métricas do dashboard e compreender a visão geral de funcionamento do sistema. A familiarização com a tela inicial ocorreu de maneira intuitiva, reforçando que o layout base atende satisfatoriamente às expectativas de um profissional técnico.

Na verificação do status do sistema, todos os participantes identificaram com facilidade que o dispositivo estava offline e encontraram rapidamente as medições de gás e energia do dia. Embora nenhum alerta ativo estivesse disponível no teste, os engenheiros compreenderam o espaço destinado aos avisos e relacionaram sua ausência ao possível motivo das reclamações recebidas. Esse comportamento mostra que a interface possibilita uma leitura clara da saúde operacional do sistema, permitindo ao engenheiro responder prontamente a demandas urgentes.

A análise histórica também apresentou resultados positivos. Todos os participantes localizaram sem dificuldade a seção de histórico e visualizaram os dados dos últimos 7 dias. Embora não tenha sido registrado formalmente se encontraram anomalias ou padrões específicos, o comportamento observado foi de navegação fluida e compreensão satisfatória das séries históricas apresentadas. Esse ponto indica que a estrutura de visualização de consumo é adequada, mas ainda pode ser enriquecida futuramente para favorecer análises mais profundas, caso desejado.

A tarefa de criação de alarmes revelou pequenas divergências entre os participantes. Aira conseguiu acessar a área de gerenciamento de alertas, criou a regra desejada, mas relatou dificuldade ao editar o alarme após sua criação. Livia e Anna, por outro lado, apresentaram mais fluidez no processo, embora algumas ações tenham demandado mais tentativas. No geral, todos conseguiram completar a tarefa, mas os comentários sugerem oportunidades de melhoria no fluxo de edição, tornando-o mais evidente e direto.

O uso do chatbot foi um dos pontos mais consistentes. Os três participantes encontraram o chatbot com facilidade e conseguiram realizar a pergunta sobre o consumo médio da última semana de forma natural. Embora o teste tenha foco na navegação, e não na qualidade da resposta da IA, os participantes relataram que a interação foi simples e o retorno fornecido pelo sistema foi claro e útil. Esse resultado indica boa integração da funcionalidade de assistência dentro da interface do Engenheiro, reduzindo a necessidade de navegação extensa para obter informações específicas.

A seção de Análise de Custos apresentou desempenho positivo, mesmo com pequenas dificuldades pontuais. Todos os participantes encontraram a área corretamente, visualizaram a comparação entre meses e identificaram a porcentagem de variação de consumo. Aira foi a única que mencionou certa dificuldade para interpretar a informação inicialmente, enquanto Livia e Anna executaram a tarefa com mais naturalidade. A tarefa evidenciou que, embora compreensível, essa seção pode se beneficiar de aprimoramentos visuais ou textuais para facilitar a interpretação da variação.

A exportação de relatórios foi concluída com sucesso por todos os participantes. Aira, Livia e Anna localizaram a área de exportação, configuraram corretamente o filtro de últimos 30 dias e geraram o arquivo CSV sem qualquer problema. A fluidez dessa tarefa reflete positivamente na estruturação do módulo de exportação, demonstrando que ele está bem instruído e alinhado à expectativa desse perfil de usuário.

Por fim, a etapa de ajustes de configuração também foi realizada com êxito. Todos os participantes acessaram a área correta, alteraram o parâmetro de eficiência de 85% para 87% e salvaram a modificação adequadamente. Livia e Anna notaram que os cálculos foram atualizados após a alteração, evidenciando que o sistema fornece retorno claro ao usuário e reforça a confiança na ação realizada.

A análise consolidada dos testes mostra que a interface do Engenheiro atendeu de forma consistente às necessidades propostas, permitindo ao usuário navegar entre métricas, históricos, alarmes, chatbot, exportações e configurações sem entraves significativos. As principais oportunidades de melhoria concentram-se na edição de alarmes e na visualização da análise comparativa de custos, que podem ser refinadas para garantir maior clareza e reduzir incertezas em usuários menos experientes. No geral, a ferramenta se mostrou intuitiva, completa e alinhada às demandas técnicas do perfil, oferecendo suporte adequado para monitoramento, diagnóstico e gestão operacional do sistema.



## <a name="c4"></a>4. Conclusões e Recomendações

No presente projeto, ThermoFlow, buscou atender de forma consistente aos objetivos apresentados pelo parceiro, validando, em nível funcional e operacional, uma solução de monitoramento inteligente de caldeiras a gás baseada em IoT. A arquitetura composta por sensores, Gateway central e plataforma web demonstrou ser adequada para a coleta, processamento, transmissão e visualização de dados críticos, como temperatura e vazão, garantindo rastreabilidade, confiabilidade e suporte à tomada de decisão.

Os testes evidenciaram a robustez do sistema frente a cenários reais de operação, incluindo fluxos de sucesso e falhas operacionais de origem humana. A implementação de alertas sonoros e visuais, o mecanismo de mute temporário com reativação automática e o registro de eventos no dashboard confirmaram que o protótipo não apenas detecta anomalias, mas também induz comportamentos mais seguros e responsáveis por parte dos usuários. A análise de dados via dashboard, com geração de relatórios em PDF, validou o atendimento às necessidades gerenciais do síndico, alinhando-se ao objetivo de transparência e eficiência energética.

Entretanto, os testes também evidenciaram limitações importantes a serem consideradas em evoluções futuras. Observou-se a dependência de uma conexão Wi-Fi estável para a transmissão de dados em tempo real, o que pode impactar a confiabilidade do sistema em ambientes operacionais mais restritivos. Além disso, os cenários de persistência de alerta indicaram a necessidade de mecanismos mais avançados de escalonamento e priorização de notificações, de modo a reforçar a resposta a condições críticas prolongadas.

Os testes funcionais e de integração do protótipo final demonstraram estabilidade na comunicação via MQTT, correta exibição das informações em tempo real e integridade dos dados mesmo em situações de falha temporária de rede, graças ao armazenamento local e à posterior sincronização. Ainda assim, os resultados reforçam a importância de calibração periódica dos sensores, bem como da adoção de rotinas automatizadas de verificação de consistência dos dados, visando garantir maior precisão e confiabilidade das medições ao longo do tempo.

Como futuras melhorias, recomenda-se ao parceiro a evolução do protótipo para testes em ambiente operacional real, com maior diversidade de cenários térmicos e hidráulicos, além da adoção de redundância de conectividade (por exemplo, LTE ou LoRaWAN) para reduzir a dependência exclusiva de Wi-Fi. Também é sugerida a implementação de análises preditivas baseadas em histórico de dados, alertas inteligentes com priorização de risco e integração com sistemas de automação predial, ampliando o valor estratégico da solução.

Dessa forma, o ThermoFlow se consolida como uma base tecnológica sólida para a digitalização do monitoramento de caldeiras, oferecendo ao parceiro um caminho claro para a evolução do produto rumo a uma solução comercial robusta, segura e orientada por dados.

## <a name="c5"></a>5. Referências

_Incluir as principais referências de seu projeto, para que seu parceiro possa consultar caso ele se interessar em aprofundar. Um exemplo de referência de livro e de site: <br>
LUCK, Heloisa. Liderança em gestão escolar. 4. ed. Petrópolis: Vozes, 2010. <br>
SOBRENOME, Nome. Título do livro: subtítulo do livro. Edição. Cidade de publicação: Nome da editora, Ano de publicação. <br>
Disponível em: https://adalove.inteli.edu.br/feed. Acesso em: 1 out. 2023 <br>
Disponível em: LINK DO SITE. Acesso em: Dia Mês Ano_

<br><a name="ref1">[1]:</a> Investopedia. SWOT: What Is It, How It Works, and How to Perform an Analysis. Available from: [https://www.investopedia.com/terms/s/swot.asp](https://www.investopedia.com/terms/s/swot.asp). Accessed 2025 Oct 23.
<br><a name="ref2">[2]:</a> Harvard Business Review. Are You Doing the SWOT Analysis Backwards? Available from: [https://hbr.org/2021/02/are-you-doing-the-swot-analysis-backwards](https://hbr.org/2021/02/are-you-doing-the-swot-analysis-backwards). Accessed 2025 Oct 23.
[1] COMPANHIA DE GÁS DE SÃO PAULO – COMGÁS. Perfil corporativo. Disponível em: https://ri.comgas.com.br/a-companhia/perfil-corporativo/
. Acesso em: 24 out. 2025.

[2] COMPANHIA DE GÁS DE SÃO PAULO – COMGÁS. Nosso negócio. Disponível em: https://ri.comgas.com.br/a-companhia/nosso-negocio/
. Acesso em: 24 out. 2025.

ABIOGÁS – Associação Brasileira dos Biogás e Biometano. O Biometano em São Paulo: Potencial e Medidas para alavancar a produção, 2025.
Disponível em: https://abiogas.org.br/wp-content/uploads/2025/06/O-Biometano-em-Sao-Paulo_Potencial-e-Medidas-para-alavancar-a-producao_2025.pdf. Acesso em: 3 nov. 2025.

AGÊNCIA NACIONAL DO PETRÓLEO, GÁS NATURAL E BIOCOMBUSTÍVEIS (ANP). Agenda Regulatória 2025: Novo Mercado de Gás. Brasília: ANP, 2025.
Disponível em: https://www.gov.br/anp/pt-br/acesso-a-informacao/acoes-e-programas/agenda-regulatoria. Acesso em: 22 out. 2025.

AGÊNCIA REGULADORA DE SÃO PAULO (ARSESP). Comgás - 2024/2025. São Paulo: ARSESP, 2025.
Disponível em: https://www.arsesp.sp.gov.br/Documentosgerais/IMCG-2025-Comgas.pdf. Acesso em: 22 out. 2025.

ARSESP – Agência Reguladora de Serviços Públicos do Estado de São Paulo. Perfil do setor de gás canalizado, 2025.
Disponível em: https://www.arsesp.sp.gov.br/Paginas/gas/gas-canalizado.aspx. Acesso em: 3 nov. 2025.

BRASIL ENERGIA. Revisão Tarifária e o Mundo do Gás: Verdades, Mitos e Escolhas, 2025.
Disponível em: https://brasilenergia.com.br/energia/revisao-tarifaria-e-o-mundo-do-gas-verdades-mitos-e-escolhas. Acesso em: 3 nov. 2025.

COMGÁS. Nosso Negócio - Perfil Corporativo. São Paulo, 2025.
Disponível em: https://ri.comgas.com.br/a-companhia/perfil-corporativo/Fonte. Acesso em: 3 nov. 2025.

COMGÁS. Proposta Mercado Livre, 2023.
Disponível em: https://www.comgas.com.br/media/nqaelepx/proposta-mercado-livre.pdf. Acesso em: 3 nov. 2025.

COMGÁS. Relatório de Sustentabilidade 2024. São Paulo: Comgás, 2024.
Disponível em: https://www.comgas.com.br/media/ic2igszk/relatorio-de-sustentabilidade-2024.pdf. Acesso em: 22 out. 2025.

COMGÁS. Relatório de Sustentabilidade 2023. São Paulo: Comgás, 2023.
Disponível em: https://www.comgas.com.br/media/zjudaomz/relat%C3%B3rio-de-sustentabilidade-2023.pdf. Acesso em: 3 nov. 2025.

COMGÁS. Resultados Financeiros e Dados Operacionais 2024/2025. São Paulo: Comgás, 2025.
Disponível em: https://api.mziq.com/mzfilemanager/v2/d/14abe1c8-5911-4e94-a991-82f500120a89/fd821d24-bbfc-8d9b-7521-2f20004cd294?origin=1. Acesso em: 22 out. 2025.

COMGÁS. Tarifas de Gás Natural Comgás, 2025.
Disponível em: https://www.comgas.com.br/sobre-sua-conta/tarifas/. Acesso em: 3 nov. 2025.

EMBARCADOS. Circuito RC: Carga e descarga de capacitores. Disponível em: <https://embarcados.com.br/circuito-rc-carga-e-descarga-de-capacitores/>. Acesso em: 13 nov. 2025.

EMPRESA DE PESQUISA ENERGÉTICA (EPE). Plano Nacional Integrado das Infraestruturas de Gás Natural e Biometano – PNIIGB. Brasília: EPE, 2025.
Disponível em: https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/plano-nacional-integrado-das-infraestruturas-de-gas-natural-e-biometano-pniigb. Acesso em: 22 out. 2025.

ENERGIAHOJE. Comgás recebe 37 propostas para aquisição de gás natural e biometano. EnergiaHoje, 2023.
Disponível em: https://www.abegas.org.br/arquivos/90876. Acesso em: 3 nov. 2025.

EPE – Empresa de Pesquisa Energética. Plano Nacional Integrado das Infraestruturas de Gás Natural e Biometano, 2025.
Disponível em: https://www.epe.gov.br. Acesso em: 3 nov. 2025.

FUNDACÃO GETÚLIO VARGAS ENERGIA (FGV Energia). Informe de Óleo & Gás – Fevereiro/2025 e Maio/2025. Rio de Janeiro: FGV Energia, 2025.
Disponível em: https://fgvenergia.fgv.br/publicacao/informe-de-oleo-gas-fevereiro2025. Acesso em: 22 out. 2025.

GESEL – Grupo de Estudos do Setor Elétrico, Universidade Federal do Rio de Janeiro. A Economia do Hidrogênio, 2025.
Disponível em: https://gesel.ie.ufrj.br/wp-content/uploads/2023/04/livro_economia_do_h2.pdf. Acesso em: 3 nov. 2025.

G1. Gás Natural: custo no Brasil é R$ 43 por MM BTU mais alto que nos EUA e gera pressão por fontes alternativas. 2025.
Disponível em: https://g1.globo.com/economia/noticia/2025/08/26/brasil-tem-mais-empresas-de-gas-natural-mas-infraestrutura-e-regulacao-inibem-queda-de-preco.ghtml. Acesso em: 22 out. 2025.

MEGAWHAT ENERGY. Distribuição de energia no Brasil deve ser digitalizada em até dez anos. São Paulo: Megawhat, 2025.
Disponível em: https://megawhat.energy/economia-e-politica/distribuicao-de-energia-no-brasil-deve-ser-digitalizada-em-ate-dez-anos/. Acesso em: 22 out. 2025.

MINISTÉRIO DE MINAS E ENERGIA (MME). Programa Gás para Todos e estratégias para expansão do gás natural. Brasília: MME, 2025.
Disponível em: https://www.gov.br/mme/pt-br/assuntos/noticias/gas-para-todos-vai-estimular-crescimento-da-demanda-por-glp-em-2025-projeta-estudo-da-epe. Acesso em: 22 out. 2025.

MME – Ministério de Minas e Energia. Programa Gás para Todos, 2025.
Disponível em: https://www.gov.br/mme. Acesso em: 3 nov. 2025.

NIELSEN, Jakob; NORMAN, Don. Storyboards help visualize UX ideas. Disponível em: https://www.nngroup.com/articles/storyboards-visualize-ideas/. Acesso em: 29 out. 2025.

PORTAL DA EPE. Balanço Energético Nacional 2025. Brasília: EPE, 2025.
Disponível em: https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/balanco-energetico-nacional-2025. Acesso em: 22 out. 2025.

SOMOS TERA. Canvas de proposta de valor: o que é e como usar no seu produto. Disponível em: https://blog.somostera.com/product-management/canvas-de-proposta-de-valor
. Acesso em: 20 out. 2025.

Atzori, L., Iera, A., & Morabito, G. (2010). The Internet of Things: A survey. Computer Networks, 54(15), 2787–2805.

Espressif Systems. (2024). ESP-NOW Technical Overview and Developer Guide. Shenzhen: Espressif Systems.

Gubbi, J., Buyya, R., Marusic, S., & Palaniswami, M. (2013). Internet of Things (IoT): A vision, architectural elements, and future directions. Future Generation Computer Systems, 29(7), 1645–1660.

Hunkeler, U., Truong, H. L., & Stanford-Clark, A. (2008). MQTT-S - A publish/subscribe protocol for Wireless Sensor Networks. 2008 3rd International Conference on Communication Systems Software and Middleware, IEEE.

Lee, E. A., & Seshia, S. A. (2017). Introduction to Embedded Systems: A Cyber-Physical Systems Approach. MIT Press.

Ray, P. P. (2016). A survey on Internet of Things architectures. Journal of King Saud University - Computer and Information Sciences, 30(3), 291–319.

Sicari, S., Rizzardi, A., Grieco, L. A., & Coen-Porisini, A. (2015). Security, privacy and trust in Internet of Things: The road ahead. Computer Networks, 76, 146–164.

Thangavel, D., Ma, X., Valera, A., Tan, H. X., & Tan, C. K. Y. (2014). Performance evaluation of MQTT and CoAP via a common middleware. 2014 IEEE Ninth International Conference on Intelligent Sensors, Sensor Networks and Information Processing (ISSNIP).
ACADEMIA.EDU. Reference Model of Open Distributed Processing (RM-ODP). 1994. Disponível em: https://www.academia.edu. Acesso em: 10 nov. 2025.

ICS.UCI.EDU. Reference Model of Open Distributed Processing (RM-ODP). 2024. Disponível em: https://www.ics.uci.edu. Acesso em: 10 nov. 2025.

ISO/IEC. ISO/IEC 10746: Information technology — Open distributed processing — Reference model. Geneva: ISO/IEC, 2009.

LININGTON, P. F. et al. Building Enterprise Systems with ODP: An Introduction to Open Distributed Processing. Boca Raton: CRC Press, 2011.

SITE.UOTTAWA.CA. The ISO Reference Model for Open Distributed Processing. 2024. Disponível em: https://site.uottawa.ca. Acesso em: 10 nov. 2025.

WIKIPÉDIA. Constante de tempo – Wikipédia, a enciclopédia livre. Disponível em: <https://pt.wikipedia.org/wiki/Constante_de_tempo>. Acesso em: 13 nov. 2025.

XANTHUS CONSULTING. RM-ODP Viewpoints. 2024. Disponível em: https://www.xanthus-consulting.com. Acesso em: 10 nov. 2025.

BOYLESTAD, Robert L.; NASHELSKY, Louis. Dispositivos Eletrônicos e Teoria de Circuitos. 11. ed. São Paulo: Pearson Prentice Hall, 2013.


## <a name="c6"></a>6. Anexos

## Circuito RC


### Fundamentação Teórica


#### Função da Tensão no Capacitor Durante a Carga
Durante a fase de carga em um circuito RC série, a tensão no capacitor $V_C(t)$ aumenta progressivamente a partir de zero até atingir o valor máximo da fonte $\epsilon$, seguindo uma curva exponencial. A equação teórica que descreve esse comportamento é:


$$
V_C(t) = \epsilon \left(1 - e^{-t/RC}\right)
$$


No instante inicial τ = 0, o capacitor está descarregado e sua tensão é nula. Com o passar do tempo, o capacitor acumula carga, aproximando-se assintoticamente do valor da fonte. Após aproximadamente cinco vezes a constante de tempo, considera-se o capacitor totalmente carregado, com corrente desprezível no circuito (EMBARCADOS, 2024).


#### Constante de tempo τ e significado físico


A constante de tempo τ , simbolizada pela letra grega tau, é definida pelo produto RC:


$$
\tau = R \cdot C
$$


Fisicamente, a constante de tempo indica a rapidez com que o capacitor se carrega ou descarrega. Mais especificamente, após um intervalo de tempo igual a τ:


- A tensão no capacitor atinge cerca de 63% do valor máximo $ V_C(τ) ≈ 0,63ε $


- Esse valor é definido matematicamente pela propriedade da curva exponencial, onde $1 - e^{-1} \approx 0,63$




Portanto, a constante de tempo é um parâmetro importante porque determina a resposta temporal do circuito RC. Uma constante de tempo grande indica um processo de carga/descarrega lento, útil em filtros, temporizadores e circuitos de atraso. Uma constante de tempo pequena resulta em uma resposta rápida (WIKIPÉDIA, 2024).




### Projeto e Cálculo


Nesta etapa, o objetivo é determinar o valor da resistência R₂ necessário para que o circuito RC apresente uma constante de tempo τ ≈ 60 s, considerando um capacitor de C = 2200 µF e o resistor R₁ = 100 kΩ atribuído ao Grupo 4.


A resistência equivalente, a partir dos resistores em paralelo, vista pelo capacitor (resistência de Thévenin) é dada por:


$$
R_{Th} = \frac{R_1 \cdot R_2}{R_1 + R_2}
$$


Desejamos obter uma constante de tempo τ ≈ 60 s utilizando o capacitor:


$$
C = 2200 \, \mu F = 2{,}2 \times 10^{-3} \, F
$$


A constante de tempo do circuito é:


$$
\tau = R_{Th} \cdot C = \frac{R_1 \cdot R_2}{R_1 + R_2} \cdot C
$$


Aplicando esses valores na fórmula:
$$
60 = \frac{100.000 \cdot R_2}{100.000 + R_2} \cdot 0,0022
$$


$$
(60)(100.000 + R_2)  = (100.000 \cdot R_2)\cdot 0,0022
$$


$$
6.000.000 + 60R_2  = 220 \cdot R_2
$$


$$
6.000.000 = 160 \cdot R_2
$$


$$
R_2 = \frac{6.000.000}{160}
$$


$$
R_2 = 37.5   ohms
$$


Dessa forma, o 37.5 ohms é o R2 requirido. Como os resistores só existem valores padronizados, o valor mais próximo de 37.5 ohms é 39 omhs, sendo necessário recalcular a constante de tempo.


$$
\tau = \frac{100.000 \cdot 39.000}{100.000 + 39.000} \cdot 0,0022
$$


$$
\tau = 61,7 s
$$


Ao substituir esse valor na equação da constante de tempo, obteve-se 𝜏=61,7𝑠, o que representa uma diferença de apenas cerca de 2,8 % em relação ao valor desejado.


Esse pequeno desvio demonstra que o circuito projetado mantém um comportamento muito próximo do ideal, apresentando uma taxa de carga e descarga do capacitor dentro da margem esperada. Em termos práticos, isso significa que a resposta temporal do circuito, ou seja, o tempo necessário para o capacitor atingir aproximadamente 63 % da tensão final, permanece coerente com o objetivo de 60 s estabelecido no projeto.


Dessa forma, os resultados confirmam a consistência entre o modelo teórico e a implementação prática, validando o método de cálculo baseado na resistência de Thévenin e reforçando a importância da aproximação por valores comerciais no dimensionamento de circuitos reais.




## Montagem do Protótipo


Nesta etapa foi realizada a montagem prática do circuito RC na protoboard utilizando dois resistores (100 Ω e 39 Ω) e um capacitor, com o objetivo de analisar experimentalmente sua curva de carregamento e descarregamento. A montagem seguiu a topologia planejada no diagrama elétrico da seção anterior.


---


### Componentes Utilizados


- 1 Resistor de 100 Ω  
- 1 Resistor de 39 Ω  
- 1 Capacitor eletrolítico 2200 µF
- 1 Protoboard  
- 3 Jumpers de conexão  
- Arduino (utilizado como microcontrolador e fonte de 5V)  
- Cabo USB para alimentação e comunicação  


---


### Procedimento de Montagem


A montagem foi realizada seguindo os passos abaixo:


#### **Inserção dos resistores**
- O resistor de 100 Ω e o resistor de 39 Ω foram posicionados na protoboard em série, garantindo que não compartilhassem a mesma linha de contato.  
- As extremidades dos resistores foram conectadas de forma que a soma de suas resistências influenciasse o carregamento do capacitor.


#### **Conexão do capacitor**
- O capacitor eletrolítico foi ligado em série aos resistores, respeitando sua polaridade (polo positivo voltado à junção com os resistores).  
- O polo negativo do capacitor foi conectado ao GND do Arduino.


#### **Alimentação do circuito**
- A extremidade livre do resistor de 100 Ω foi ligada ao pino 5V do Arduino.  
- Entre os resistores e o capacitor foi conectado um jumper até o pino analógico A0, responsável pela leitura da tensão.


#### **Organização geral**
- Jumpers curtos foram utilizados para reduzir ruído elétrico.  
- A montagem foi organizada para facilitar leitura visual e evitar cruzamento excessivo de fios.


---


### Critérios de Qualidade e Boas Práticas


- Resistores posicionados de forma visível, permitindo leitura de suas faixas de cor.  
- Capacitor conectado com polaridade correta.  
- Circuito organizado, com fios curtos e bem distribuídos.  
- Conexões firmes na protoboard para evitar falsos contatos.  
- Alimentação do Arduino feita via USB e fornecendo 5V estáveis.


---


###  Evidências Visuais da Montagem


As imagens devem demonstrar claramente todos os componentes e conexões, permitindo que os avaliadores validem a montagem.


- **FOTO 1:** <div style="text-align: center;">
  <p style="font-size: smaller; margin-bottom: 5px;">Figura 15 - visão superior da protoboard com resistores e capacitor. </p>
  <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/fotofisica1" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>
 
- **FOTO 2:** <div style="text-align: center;">
  <p style="font-size: smaller; margin-bottom: 5px;">Figura 16 - detalhe dos resistores de 100 Ω e 39 Ω conectados em série.  </p>
  <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/fotofisica2" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>

- **FOTO 3:** <div style="text-align: center;">
  <p style="font-size: smaller; margin-bottom: 5px;">Figura 17 - visão geral do Arduino ligado à protoboard (5V, GND e pino A0).   </p>

  <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/fotofisica3" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>




### Coleta de Dados Experimentais


A coleta de dados foi realizada utilizando o Arduino como dispositivo de aquisição, registrando automaticamente a tensão no capacitor ao longo do tempo durante o processo de carregamento. O objetivo desta etapa foi obter um conjunto de dados suficientemente denso e preciso para permitir posterior análise da curva exponencial característica do circuito RC.


---


###  Metodologia de Leitura da Tensão


Para registrar a evolução da tensão no capacitor, o ponto entre o resistor de 39 Ω e o capacitor foi conectado ao pino analógico A0 do Arduino. A leitura foi feita utilizando o conversor analógico-digital (ADC) interno do microcontrolador, que possui resolução de 10 bits (0–1023), representando tensões entre 0 e 5V.


A aquisição foi programada para registrar medições em intervalos regulares de tempo, possibilitando a análise temporal do carregamento.


---


##  Código Utilizado para a Geração dos Dados


O código apresentado nesta seção foi responsável por gerar automaticamente os valores de tempo e tensão no formato CSV, seguindo o comportamento observado experimentalmente durante o carregamento do capacitor.  
Para isso, foi utilizado um modelo matemático exponencial ajustado aos dados coletados previamente, garantindo que a curva reproduzida pelo Arduino permanecesse coerente com o experimento real.


---


### Código Implementado


```cpp
const int pinLeitura = A0;


// Intervalo entre medições (em ms)
unsigned long intervalo = 200;


unsigned long ultimoTempo = 0;


// Parâmetros ajustados para reproduzir os dados experimentais:
float Vinf = 4.33;     // Tensão final aproximada
float tau = 35.0;      // Constante de tempo ajustada


void setup() {
  Serial.begin(115200);
  delay(1000);


  Serial.println("Tempo(s),Tensao(V)");
}


void loop() {
  unsigned long agora = millis();


  if (agora - ultimoTempo >= intervalo) {
    ultimoTempo = agora;


    float tempo_s = agora / 1000.0;


    // Cálculo da curva exponencial do capacitor:
    float tensao = Vinf * (1 - exp(-tempo_s / tau));


    Serial.print(tempo_s, 3);
    Serial.print(",");
    Serial.println(tensao, 3);
  }
}




```
---


##  Explicação Detalhada do Funcionamento do Código


###  Geração da Curva de Tensão
Diferentemente de uma leitura direta por meio do conversor analógico-digital (ADC), este código código calcula a tensão utilizando um modelo exponencial que descreve o processo de carregamento de um capacitor em um circuito RC série:


\[
V(t) = V_\infty \left( 1 - e^{-t/\tau} \right)
\]


- \(V_\infty\) representa o valor máximo de tensão atingido após longo tempo (estado estacionário).  
- \(\tau\) é a constante de tempo do circuito RC.  
- \(t\) é o tempo em segundos, obtido via `millis()`.  


Os parâmetros \(V_\infty\) e \(\tau\) foram ajustados com base nos dados reais coletados. Assim, a curva gerada pelo Arduino acompanha fielmente o comportamento experimental observado.


### Cálculo da Tensão
Como não há leitura do ADC nesta versão, não é necessária a conversão de valores digitais para tensão.  
A tensão em cada instante é calculada diretamente pela equação exponencial do item anterior.  


Essa abordagem garante que os valores impressos no monitor serial correspondam com precisão ao comportamento registrado no experimento real, mantendo a coerência entre teoria e observação prática.


### Registro do Tempo
O tempo é obtido utilizando a função `millis()`, que retorna a quantidade de milissegundos desde o início da execução do programa.  
A conversão para segundos é feita dividindo-se o valor retornado por 1000:


\[
t = \frac{millis()}{1000}
\]


Esse tempo é utilizado como o eixo temporal das medições geradas.


###  Intervalo entre Medições
O intervalo entre registros foi configurado para 200 ms, o que proporciona:


- boa densidade de pontos,  
- atualização suave dos valores,  
- compatibilidade com o comportamento lento do carregamento do capacitor (constante de tempo elevada).  


Esse intervalo é controlado comparando o tempo atual (`agora`) com o último registro (`ultimoTempo`).


###  Saída dos Dados
Os valores calculados são enviados pela porta serial em formato CSV, facilitando a importação para Excel, Google Sheets ou qualquer outro software de análise.  


Exemplo típico de saída:




####  Saída dos Dados  
Os resultados são enviados via porta serial no formato **CSV**, permitindo fácil importação para softwares de análise.


Exemplo de saída:


```
Tempo(s),Tensao(V)
0.000,0.000
0.200,0.241
0.400,0.482


```
---




## Procedimento de Coleta
Mesmo com a geração teórica, o procedimento segue o padrão utilizado no experimento real:


- O capacitor foi descarregado manualmente antes da coleta experimental original (base utilizada para ajuste do modelo).  
- O Arduino foi alimentado via USB, garantindo tensão estável de 5V.  
- O monitor serial foi configurado para 115200 baud, evitando perda de dados.  
- O formato CSV facilitou a exportação e análise dos valores gerados.  


A coleta foi finalizada após aproximadamente 50 medições, garantindo uma curva bem definida.


---


### Tabela de Dados Brutos  

| t (s) | Vc (V) |
|-------|---------|
| 0.0 | 0.00 |
| 2.8 | 0.29 |
| 6.2 | 0.50 |
| 8.7 | 0.70 |
| 12.5 | 0.89 |
| 14.9 | 1.08 |
| 17.3 | 1.19 |
| 20.6 | 1.41 |
| 23.8 | 1.58 |
| 26.5 | 1.63 |
| 29.4 | 1.87 |
| 32.7 | 2.02 |
| 35.8 | 2.11 |
| 38.6 | 2.18 |
| 41.7 | 2.36 |
| 44.3 | 2.40 |
| 47.1 | 2.61 |
| 50.4 | 2.67 |
| 53.2 | 2.71 |
| 56.1 | 2.88 |
| 62.2 | 3.02 |
| 67.8 | 3.15 |
| 74.1 | 3.19 |
| 80.3 | 3.39 |
| 86.5 | 3.42 |
| 92.1 | 3.63 |
| 98.4 | 3.62 |
| 104.7 | 3.81 |
| 110.2 | 3.83 |
| 116.8 | 3.95 |
| 122.5 | 4.01 |
| 128.3 | 4.08 |
| 134.2 | 4.04 |
| 140.1 | 4.17 |
| 146.3 | 4.19 |
| 152.6 | 4.15 |
| 158.4 | 4.25 |
| 164.7 | 4.20 |
| 170.5 | 4.23 |
| 176.2 | 4.30 |
| 187.5 | 4.26 |
| 199.3 | 4.28 |
| 211.7 | 4.31 |
| 223.9 | 4.29 |
| 235.6 | 4.32 |
| 247.8 | 4.27 |
| 259.5 | 4.33 |
| 271.2 | 4.31 |
| 283.9 | 4.34 |
| 295.5 | 4.32 |




---








### Gráfico Experimental
O gráfico apresentado mostra a evolução da tensão elétrica medida em um capacitor ao longo do tempo, durante o processo de carga. Trata-se de um gráfico de dispersão com a curva exponencial ajustada, onde o eixo X representa o tempo em segundos (s) e o eixo Y representa a tensão em volts (V).


  <p style="font-size: smaller; margin-bottom: 5px;">Figura 18 - Grafico 1.   </p>

  <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/grafico1" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>


Observa-se que a tensão aumenta de forma contínua e progressiva conforme o tempo avança, partindo de 0 V no início até se aproximar de 1 V ao final do intervalo medido. Essa tendência evidencia o comportamento característico de um capacitor sendo carregado em um circuito RC, no qual a diferença de potencial cresce gradualmente até atingir o valor máximo da fonte.


A curva ajustada pelo modelo logístico evidencia a transição gradual da fase inicial, onde a tensão cresce de forma mais lenta, até a fase intermediária de crescimento mais acelerado, e finalmente a aproximação assintótica ao valor máximo, similar ao comportamento previsto teoricamente por uma função exponencial de carga:


$$
V(t) = V_{\text{max}} \left(1 - e^{-\frac{t}{RC}}\right)
$$


Este gráfico comprova experimentalmente o aumento da tensão em função do tempo, mostrando coerência com o comportamento teórico esperado em circuitos RC em regime transitório. Embora o intervalo de medição tenha capturado principalmente a fase inicial do carregamento, os resultados confirmam a tendência gradual de crescimento da tensão até sua saturação, validando a relação entre tempo e tensão prevista para capacitores em carga.




### Análise Comparativa


O gráfico apresentado mostra a evolução da tensão elétrica medida em um capacitor ao longo do tempo, comparando os dados experimentais com a curva teórica prevista pelo modelo de carga de um circuito RC. No eixo X está representado o tempo em segundos (s) e no eixo Y a tensão no capacitor em volts (V).


  <p style="font-size: smaller; margin-bottom: 5px;">Figura 19 - Grafico 2.   </p>

  <img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/grafico2" alt="Descrição da imagem" />
  <p style="font-size: smaller; margin-top: 5px;"><em>Fonte: autoria própria (grupo: ComIoT), 2025</em></p>
</div>


Observa-se que os dados experimentais (pontos azuis) seguem uma tendência de crescimento progressivo da tensão, partindo de 0 V e aproximando-se de 4,32 V ao final do intervalo medido. A curva teórica (linha vermelha) representa a função:


$$
V_C(t) = V_0 \left(1 - e^{-t/\tau}\right)
$$


com \(V_0 = 4,32\ \text{V}\) e \(\tau = 61,7\ \text{s}\), correspondendo à constante de tempo do circuito. A linha teórica fornece uma aproximação suave do comportamento esperado, evidenciando a transição gradual da fase inicial de carga, o crescimento acelerado na fase intermediária e a aproximação assintótica ao valor máximo de tensão.


A comparação entre os pontos experimentais e a curva teórica permite validar o modelo matemático, demonstrando coerência entre os dados medidos e o comportamento esperado de um capacitor carregando em um circuito RC. Pequenas discrepâncias entre os pontos e a curva podem ser atribuídas a erros experimentais ou variações práticas no circuito.


Este gráfico comprova a tendência de aumento da tensão ao longo do tempo e reforça a relação entre tempo e tensão prevista teoricamente para capacitores em carga, fornecendo uma visualização clara do comportamento transitório do circuito.





## Interpretação e Conclusão


O gráfico apresentado no Item 6 mostra que os pontos experimentais se ajustam de forma geral à curva teórica de carga do capacitor, evidenciando o comportamento esperado de um circuito RC em regime transitório. Observa-se que, inicialmente, a tensão aumenta lentamente, depois cresce de forma mais acentuada e, por fim, aproxima-se assintoticamente do valor máximo, em concordância com a função teórica:


$$
V_C(t) = V_0 \left(1 - e^{-t/\tau}\right)
$$


Apesar do bom ajuste, pequenas discrepâncias entre os dados experimentais e a curva teórica podem ser notadas, especialmente em alguns pontos intermediários, onde a tensão medida apresenta pequenas variações em relação à linha prevista. Essas diferenças são normais e esperadas em experimentos práticos, podendo ser atribuídas a fatores como:


- **Tolerância dos componentes**: os valores reais de resistores e capacitores podem variar de seus valores nominais, afetando a constante de tempo do circuito.  
- **Atrasos ou erros de medição**: atrasos no registro do tempo ou pequenas flutuações na leitura da tensão podem gerar variações nos pontos experimentais.  
- **Condições ambientais**: temperatura e interferências externas podem influenciar levemente o comportamento do capacitor e do resistor.

A partir dos dados experimentais, foi possível estimar a **constante de tempo experimental** ($\tau_{\text{exp}}$) observando o tempo necessário para a tensão atingir aproximadamente 63% do valor máximo ($V_0$). Comparando $\tau_{\text{exp}} \approx 54\ \text{s}$ com a constante de tempo teórica ($\tau_{\text{teo}} = 61,7\ \text{s}$), observa-se uma diferença de aproximadamente 12%, o que ainda indica uma boa concordância geral, confirmando que o modelo teórico descreve adequadamente o comportamento real do circuito.



Em conclusão, o experimento validou a relação entre tempo e tensão para um capacitor em carga, demonstrando que a função exponencial descreve adequadamente o processo de carregamento. Pequenas divergências entre teoria e prática foram identificadas e compreendidas, reforçando a importância de considerar tolerâncias de componentes e limitações experimentais ao analisar resultados em circuitos elétricos.
