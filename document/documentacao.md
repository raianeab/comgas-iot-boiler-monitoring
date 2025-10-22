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


### 3.1.1. Contexto da Indústria (sprint 1)

#### O Cenário Competitivo:
  
O projeto de monitoramento de caldeiras se insere em um mercado Business-to-Business (B2B) que experimenta crescimento acelerado. Segundo a Grand View Research, o mercado global de Internet das Coisas (IoT) para Utilities foi avaliado em US$ 47,1 bilhões em 2024 e deve atingir US$ 94,8 bilhões até 2031, com taxa de crescimento anual composta (CAGR, do inglês Compound Annual Growth Rate) de 10,5% [Fonte: Grand View Research, 2024].

No Brasil, os números são ainda mais expressivos: o mercado de IoT em Utilities apresenta CAGR de 9,5%, evoluindo de US$ 1.658,4 milhões em 2024 para US$ 2.975,3 milhões projetados em 2030 [Fonte: MundoGEO, 2024]. O país fechou 2024 com 47,3 milhões de acessos de Internet das Coisas via redes celulares, crescimento de 9,9% em relação a 2023 [Fonte: TELETIME, 2025]. Como avalia o diretor da Globalsat Group, "quando o mercado praticamente dobra de tamanho em menos de uma década, isso sinaliza que as concessionárias já entenderam o retorno do investimento, seja na redução de perdas, na automação de processos ou na melhoria do atendimento ao consumidor" [Fonte: MundoGEO, 2024].

Este crescimento reflete a maturação do setor: o mercado brasileiro de IoT evoluiu significativamente desde a publicação do Plano Nacional de IoT em junho de 2019, com a gestão e monitoramento de ativos passando a ser comum em telecomunicações, agronegócio, medicina, logística e processos fabris [Fonte: MundoGEO, 2024].

No cenário competitivo direto, a concorrência é formada por empresas que já oferecem soluções verticalizadas (hardware + software) que se sobrepõem diretamente ao escopo deste projeto. Elas são concorrentes por atacarem o mesmo problema (telemetria de gás) e o mesmo público-alvo (gestores de edifícios/condomínios). A Viridi é a concorrente mais direta, sendo explicitamente citada no TAPI como o "modelo de referência do que atualmente é ofertado por esse mercado". A CAS Tecnologia compete no nível da concessionária, oferecendo a "Plataforma Hemera" para concessionárias de gás, água e energia, alinhando-se ao objetivo da Comgás de desenvolver uma "plataforma de análise remota" ; além disso, seu aplicativo "MOBii Minha Conta" já visa o usuário final para monitorar o consumo de gás, espelhando o objetivo do TAPI de fornecer visões para condôminos. A Metam ataca exatamente o mesmo nicho de cliente e aplicação definidos no projeto (monitoramento em "prédios residenciais" ), oferecendo uma "Plataforma de Telemetria em Nuvem" focada na "individualização de água e gás" para a vertical de "condomínios". Por fim, a XRIOT oferece uma "PLATAFORMA de SENSORIAMENTO" que monitora explicitamente o "Consumo de Energia, Água e Gás" e já inclui "Análise de Dados através da ferramenta de Inteligência Artificial (AI)".

#### Modelo de Negócio: SaaS como Padrão do Setor

O modelo Software as a Service (SaaS) predomina no setor, onde clientes pagam assinatura mensal por ponto monitorado em troca de acesso a dashboards e análise de dados em tempo real. Este modelo transforma investimento de capital (CAPEX, do inglês Capital Expenditure) em custo operacional (OPEX, do inglês Operational Expenditure) previsível — uma proposta atraente para síndicos e gestores prediais que buscam flexibilidade financeira.

A receita recorrente mensal (MRR, do inglês Monthly Recurring Revenue) oferece escalabilidade e previsibilidade de fluxo de caixa para as empresas fornecedoras, enquanto reduz a barreira de entrada para os clientes, que evitam grandes desembolsos iniciais com aquisição de hardware proprietário. Este modelo consolidou-se como padrão do setor por alinhar os incentivos de ambas as partes: o fornecedor garante receita estável e o cliente mantém flexibilidade operacional.

#### Tendências Tecnológicas: Conectividade LPWAN e Inteligência Embarcada

As tendências tecnológicas do setor convergem para três eixos principais:

**1. Conectividade de Baixo Consumo e Longo Alcance (LPWAN)**

Para o caso de uso específico deste projeto — sensores estáticos em subsolos e casas de máquinas com conectividade limitada — a tecnologia crítica não é o 4G ou 5G, mas sim redes Low Power Wide Area Network (LPWAN), como LoRaWAN. Estas redes são projetadas especificamente para:

- Alcance de vários quilômetros mesmo em ambientes confinados
- Consumo energético extremamente baixo (baterias com duração de anos)
- Baixo custo de conectividade (sem dependência de operadoras celulares)
- Penetração em ambientes com paredes espessas e estruturas metálicas

A LPWAN resolve o problema prático de instalação em locais de difícil acesso, onde cabos de rede são inviáveis e sinal celular é fraco — exatamente o cenário de casas de máquinas de condomínios. A escolha da tecnologia de conectividade (ex: LoRaWAN) impacta diretamente o custo de instalação e a viabilidade do modelo de negócio, sendo uma decisão de arquitetura fundamental para a escalabilidade da solução.

**2. Inteligência Artificial Embarcada (AIoT)**

A Artificial Intelligence of Things (AIoT) envolve a integração de Inteligência Artificial em dispositivos de IoT, permitindo operações automatizadas e manutenção preditiva. Microprocessadores com aceleração de IA embarcada estão se tornando catalisadores para adoção da IoT nos setores empresarial e de consumo [Fonte: MundoGEO, 2024]. O mercado está migrando da simples coleta de dados para análise com inteligência artificial, com IA operando tanto na nuvem quanto diretamente nos dispositivos.

**3. Conformidade ESG e Contabilização de Carbono**

Uma tendência silenciosa mas poderosa está transformando o setor. No Brasil, o número de empresas que relatam emissões de carbono dobrou nos últimos três anos: 305 companhias publicaram inventário de gases de efeito estufa em 2021, crescimento de 108% em relação às 146 de 2018 [Fonte: Sistema de Registro Nacional de Emissões, 2022].

A pressão regulatória está se intensificando globalmente. A nova legislação ESG europeia (CSRD, do inglês Corporate Sustainability Reporting Directive) obriga grandes empresas a divulgar anualmente resultados de práticas de sustentabilidade, informações sobre emissões de CO2 e estratégias para cumprir a meta de 1,5ºC do Acordo de Paris [Fonte: Legale Educacional, 2024].

No mercado financeiro, os investimentos em ESG no Brasil registraram crescimento explosivo: o número de fundos sustentáveis subiu de 134 para 257 em 2024, com captação de R$ 10,9 bilhões (mais de 10 vezes o valor de 2023), e emissão de títulos verdes atingindo volume recorde de R$ 94,5 bilhões em 2024 [Fonte: Anbima, 2024].

#### Análise das Forças Disruptivas do Mercado

Uma análise estratégica revela que as ameaças existenciais não vêm dos players listados acima. Três forças disruptivas operam além da concorrência imediata:

**1. A Integração Silenciosa dos Fabricantes de Equipamentos Originais (OEMs)**

A Bosch já possui caldeiras industriais conectadas com sistema de monitoramento remoto MEC (Master Energy Control) conectado à internet, permitindo controle inteligente e completamente automático da caldeira [Fonte: Bosch Industrial, 2024]. A extensão dessa tecnologia para a linha residencial é uma questão de tempo, não de viabilidade técnica.

Quando fabricantes como Bosch e Siemens embarcarem sensores nativos em caldeiras residenciais — extensão natural de suas linhas industriais já conectadas — soluções de hardware "add-on" de terceiros se tornarão obsoletas instantaneamente, como os GPS automotivos após o Google Maps.

**Implicação estratégica:** Qualquer vantagem competitiva baseada em hardware proprietário tem prazo de validade limitado. A única defesa sustentável é controlar a camada de software e dados, não o dispositivo físico.

**2. A Comoditização da Infraestrutura de Nuvem (PaaS)**

Gigantes como AWS IoT Core, Azure IoT Hub e Google Cloud IoT estão democratizando os serviços de backend de IoT através de Platform as a Service (PaaS). O mercado brasileiro de Tecnologia da Informação (TI) registrou crescimento de 13,9% em 2024, atingindo US$ 58,6 bilhões, com destaque para digitalização empresarial e modernização de infraestruturas de nuvem [Fonte: IDC Brasil, 2024].

O diferencial técnico de construir plataformas proprietárias de ingestão de dados está evaporando rapidamente, comprimindo margens e eliminando vantagens competitivas baseadas apenas em tecnologia de backend.

**Implicação estratégica:** O valor não está na infraestrutura de nuvem (que se tornou commodity), mas na inteligência aplicada aos dados e na proposta de valor entregue ao cliente final.

**3. A Convergência dos Mercados Adjacentes**

Empresas de eficiência energética já monitoram energia elétrica e veem o gás como expansão natural. Sua proposta de "gestão unificada de utilities" (água + energia + gás) é mais atraente que soluções pontuais — clientes corporativos preferem um único fornecedor a múltiplos dashboards desconectados.

Pesquisa da Associação Brasileira da Infraestrutura para Cidades Inteligentes (Abinc) com 55 profissionais de utilities brasileiras identificou desafios estruturais que favorecem fornecedores consolidados: 65% das companhias têm como prioridade a melhora na qualidade de serviço, 59% o combate às perdas e furtos, e 57% apontam redução de custos operacionais. Contudo, mais da metade das utilities consultadas ainda não têm sistemas de treinamento adequados para implementação de IoT [Fonte: MundoGEO, 2024].

**Implicação estratégica:** A ausência de expertise interna cria demanda por fornecedores que ofereçam soluções "chave na mão" para múltiplas utilities simultaneamente. Soluções verticais isoladas (apenas gás) perderão mercado para plataformas horizontais que resolvem a lacuna de treinamento e oferecem visão consolidada. A estratégia de produto deve considerar extensibilidade futura para outras utilities.

#### A Transição para o Modelo Energy as a Service

Há uma tendência de negócio ainda mais disruptiva que a IA: a transição de "venda de commodity" para "Energy as a Service" (EaaS). Este modelo transforma fundamentalmente a proposta de valor: em vez de vender metros cúbicos de gás, a concessionária vende o resultado final — "água quente garantida" ou "conforto térmico por preço fixo mensal".

O mercado global de Energy as a Service foi estimado em US$ 74,43 bilhões em 2024 e deve atingir US$ 145,18 bilhões até 2030, crescendo a CAGR de 12,3% [Fonte: Future Market Insights, 2024]. Utilities estão mudando de fornecedoras tradicionais de energia para provedoras orientadas a serviços através do EaaS, usando produtos como painéis solares, armazenamento em baterias e sistemas de gestão energética [Fonte: Future Market Insights, 2024].

No Brasil, essa transição já se materializa:

- **Primeira subestação EaaS do país:** Minas Gerais recebeu em outubro de 2024 a primeira subestação Energy as a Service do Brasil, com investimento de R$ 11 milhões, transformando investimentos de capital em custos operacionais mensais [Fonte: Sices, 2024]
- **Revo Energia:** Fechou 720 contratos de telhados solares em menos de um ano usando o modelo EaaS [Fonte: Época Negócios, 2024]
- **GreenYellow:** Pioneira no modelo "Utilities as a Service", já possui mais de mil projetos implantados no Brasil [Fonte: GreenYellow Brasil, 2024]

O modelo EaaS permite que empresas direcionem recursos para atividades principais com mais flexibilidade financeira e previsibilidade, enquanto a concessionária assume o risco de eficiência operacional dos equipamentos.

Este projeto não é apenas operacional — é a tecnologia habilitadora para a transformação estratégica do core business da Comgás. Para viabilizar o modelo EaaS, a concessionária precisa monitorar eficiência em tempo real e assumir o risco de performance dos equipamentos. Sem dados precisos de consumo, o modelo EaaS é inviável. A empresa que dominar os dados de consumo estará posicionada para liderar essa transição.

#### Análise das 5 Forças de Porter

Para validar a estratégia proposta, é fundamental aplicar o modelo das Cinco Forças de Porter. Esta análise disseca a estrutura de poder do setor e demonstra por que as táticas "API-First", "Efeito de Rede de Dados" e "Conformidade de Carbono" são respostas estratégicas às forças competitivas do mercado.

**1. Rivalidade entre Concorrentes Existentes (Força: Alta)**

**Análise:** A rivalidade entre os players estabelecidos (Viridi, CAS Tecnologia, Metam, XRIOT) é intensa. Embora o mercado esteja em crescimento, a diferenciação entre os produtos de software (dashboards, relatórios) é baixa. Isso inevitavelmente leva a uma competição focada em preço e custo de instalação, comprimindo as margens de todos os participantes.

**Implicação estratégica:** Competir neste eixo (hardware mais barato, dashboard mais elaborado) é uma disputa de baixo valor agregado. A estratégia do projeto deve contornar essa rivalidade, focando em uma proposta de valor que os concorrentes, centrados em "economia de gás", não estão oferecendo: a conformidade de carbono como diferencial competitivo.

**2. Ameaça de Produtos ou Serviços Substitutos (Força: Alta)**

**Análise:** Esta é a força mais crítica e existencial. O "substituto" para um dispositivo "add-on" de telemetria é a caldeira com telemetria nativa de fábrica. Como documentado, Fabricantes de Equipamentos Originais (OEMs) como a Bosch já possuem soluções industriais conectadas e estão expandindo para o mercado residencial.

**Implicação estratégica:** Esta força torna qualquer estratégia baseada em hardware proprietário insustentável a longo prazo. A única resposta viável é a arquitetura "API-First". Ao se posicionar como uma plataforma compatível com múltiplas fontes que pode ingerir dados do substituto (caldeiras Bosch conectadas), o projeto transforma a maior ameaça em um parceiro de dados.

**3. Ameaça de Novos Entrantes (Força: Alta)**

**Análise:** As barreiras de entrada para este mercado estão em declínio. A barreira de hardware é praticamente nula (componentes commoditizados). A barreira de software está sendo reduzida pelos gigantes de Platform as a Service (PaaS) como AWS IoT Core e Azure IoT Hub, que democratizam infraestrutura de backend. Concorrentes adjacentes (empresas de eficiência energética) podem entrar facilmente no mercado.

**Implicação estratégica:** Se a barreira de entrada é baixa, a vantagem competitiva deve ser construída através de ativos intangíveis. Um novo entrante pode replicar hardware e software, mas não pode replicar instantaneamente a base de dados acumulada. Isso justifica o efeito de rede através de benchmarking: um novo entrante começa com zero instalações e não pode oferecer comparações significativas, tornando seu produto inerentemente menos valioso.

**4. Poder de Barganha dos Compradores (Força: Alta)**

**Análise:** Os compradores (condomínios, administradoras, clientes industriais) detêm alto poder de barganha. Com produtos de SaaS similares no mercado, o custo de trocar um provedor por outro é relativamente baixo. Clientes podem facilmente comparar ofertas em busca do menor preço, pressionando as margens de todos os concorrentes.

**Implicação estratégica:** A única forma de reduzir o poder do comprador é criando custos de mudança (switching costs) elevados. A "economia de gás" não cria aprisionamento do cliente (lock-in). O que cria dependência estratégica é a conformidade de carbono: se a plataforma da Comgás se torna o sistema de registro oficial para auditoria de emissões (ESG), trocar de provedor significa perder histórico certificado e ter que recertificar auditorias — um risco estratégico, legal e de conformidade que poucos clientes estarão dispostos a assumir.

**5. Poder de Barganha dos Fornecedores (Força: Alta)**

**Análise:** O poder dos fornecedores de hardware (sensores, microcontroladores) é baixo devido à disponibilidade de múltiplos fabricantes. No entanto, o poder dos fornecedores estratégicos — as plataformas de nuvem PaaS (AWS, Google Cloud, Microsoft Azure) — é alto. Eles ditam os preços da infraestrutura essencial para operação e escalabilidade da solução de software.

**Implicação estratégica:** Esta força reforça a tese de construir valor sobre a infraestrutura de nuvem, não competir com ela. A estratégia deve se concentrar na lógica de negócios (API, benchmarking, conformidade de carbono) que opera nessa nuvem, pois é onde o valor real e defensável reside. A infraestrutura é custo operacional; a inteligência aplicada aos dados é ativo estratégico.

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

\_BOM (Bill of Material) pode ser definido como uma lista completa de materiais, que detalha todos os itens necessários para construir, fabricar ou reparar um produto. Deve-se preencher o template fornecido.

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

| **RF#** | **Descrição**                                                        | **Regra de negócio**                                               |
| ------- | -------------------------------------------------------------------- | ------------------------------------------------------------------ |
| RF01    | Ex. O dispositivo deve permitir acionamento por botão liga e desliga | Ex. A solução deve funcionar apenas durante seu uso por operadores |
| RF02    | Preencha aqui seus requisitos                                        | Preencha aqui as regras de negócio relacionadas                    |

### 3.3.2. Requisitos Não Funcionais (sprint 2)

_Descreva quais são os requisitos não funcionais e sua relação com aspectos de qualidade seguindo a norma ISO25010 (visão de aspectos de qualidade). Evolua estes requisitos conforme o desenvolvimento do projeto._

| **RNF#** | **Descrição**                                             | **Aspecto de qualidade**             |
| -------- | --------------------------------------------------------- | ------------------------------------ |
| RNF01    | Ex. O painel dashboard deve estar disponível 99% do tempo | Ex. Disponibilidade                  |
| RNF02    | Preencha aqui seus requisitos                             | Preencha aqui o aspecto de qualidade |

### 3.3.3. Arquitetura da Solução (sprint 3)

_Vídeo de explicação sobre a arquitetura da solução: (coloque aqui o link do vídeo)_

\_Descreva a arquitetura técnica da solução de forma detalhada (visão de arquitetura).

Justifique como a arquitetura suporta os requisitos funcionais e não funcionais.

O diagrama de arquitetura deve:\_

- _Mostrar microcontroladores, incluindo descrições de sua função no sistema (por exemplo: "Irá processar o sinal dos sensores a cada X minutos")_
- _Mostrar sensores, incluindo descrição de função e especificações técnicas do tipo de informação que será coletada_
- _Mostrar apresentadores de informação (displays), incluindo descrição de que tipo de informação será apresentada (por exemplo, "Mostrar temperatura dos sensores")_
- _Mostrar atuadores, caso existam na solução, incluindo descrições do que irão acionar (por exemplo, "Ligar motor de irrigação durante x minutos")_
- _Mostrar o broker MQTT e o dashboard que é a interface do usuário_
- _Mostrar ligações entre os elementos (com fio ou sem fio) – incluindo conexões com sensores e atuadores, conexão com WiFi, entre outros_

### 3.3.4. Arquitetura do Protótipo(sprint 4)

_Vídeo de explicação sobre a arquitetura do protótipo físico: (coloque aqui o link do vídeo)_

\_Descreva as tecnologias utilizadas de forma detalhada (visão de tecnologia).

Descreva a arquitetura usando um diagrama de blocos similar à visão anterior, porém especificando as tecnologias utilizadas. O diagrama de arquitetura deve:\_

- _Mostrar microcontroladores, incluindo descrições de sua função no sistema (por exemplo: "Irá processar o sinal dos sensores a cada X minutos")_
- _Mostrar sensores, incluindo descrição de função e especificações técnicas do tipo de informação que será coletada_
- _Mostrar apresentadores de informação (displays), incluindo descrição de que tipo de informação será apresentada (por exemplo, "Mostrar temperatura dos sensores")_
- _Mostrar atuadores, caso existam na solução, incluindo descrições do que irão acionar (por exemplo, "Ligar motor de irrigação durante x minutos")_
- _Mostrar o broker MQTT e o dashboard que é a interface do usuário_
- _Mostrar ligações entre os elementos (com fio ou sem fio) – incluindo conexões com sensores e atuadores, conexão com WiFi, entre outros._
  _Faça uma tabela dos possíveis componentes utilizados. Todos os componentes devem estar presentes na arquitetura._

| **Componente**             | **Descrição**                                                                                                                                                               | **Tipo**              |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| E.g. ESP32 WROOM 32 Devkit | E.g. Trata-se de um microcontrolador amplamente usado na indústria e em projetos educacionais, que possui interfaces mais amigáveis para conexão de componentes diversos... | E.g. Microcontrolador |
| E.g. sensor XPTO           | E.g. Este sensor mede o sinal de XYZ em unidades q/s, e possui tolerância de abcd...                                                                                        | E.g. Sensor           |

### 3.3.5. Arquitetura Refinada da Solução (sprint 5)

\_Descreva a revisão da arquitetura técnica da solução de forma detalhada (visão de arquitetura). <br>

Justifique como a arquitetura suporta os requisitos funcionais e não funcionais. <br>

A revisão deverá incluir comentários sobre cada ponto levantado, mostrando como os ajustes foram realizados, além da descrição da arquitetura revisada.\_

## 3.4. Resultados

_Nesta seção, detalhe os resultados obtidos com a implementação, de acordo com o disposto nas subseções._

### 3.4.1.Protótipo Inicial do Projeto usando o Simulador Wokwi (sprint 1)

_Preencha aqui o link para o protótipo inicial no Wokwi_

_Abaixo você deve registrar diversas situações de teste, indicando exemplos de leitura (entrada) e escrita (saída) apresentadas pelo seu sistema no simulador. Estes registros serão utilizados para testar seus componentes, portanto, descreva várias situações, incluindo não apenas casos de sucesso, mas também de possíveis falhas nas leituras de entradas e saídas. <br>
Siga as nomenclaturas e convenções já utilizadas anteriormente, e não se esqueça dos alinhamentos de negócios e experiência do usuário para pensar em situações representativas. Inclua figuras do simulador e descreva os testes realizados para ilustrar o funcionamento do protótipo simulado. A tabela a seguir serve como exemplo._

| **#** | **Bloco**                             | **Componente de entrada**    | **Leitura da entrada** | **Componente de saída** | **Leitura da saída**        | **Descrição**                                    |
| ----- | ------------------------------------- | ---------------------------- | ---------------------- | ----------------------- | --------------------------- | ------------------------------------------------ |
| 01    | ex. medidor de umidade relativa do ar | ex. “sensor de umidade XPTO” | < 100                  | ex. led amarelo         | piscante em intervalo de 1s | quando a umidade está baixa, o led amarelo pisca |

### 3.4.2. Protótipo Físico do Projeto (offline) (sprint 2)

_Aqui você deve registrar diversas situações de teste, indicando exemplos de leitura (entrada) e escrita (saída) apresentadas pelo seu sistema físico. Estes registros serão utilizados para testar seus componentes, portanto, descreva várias situações, incluindo não apenas casos de sucesso, mas também de possíveis falhas nas leituras de entradas e saídas. <br>
Siga as nomenclaturas e convenções já utilizadas anteriormente, e não se esqueça dos alinhamentos de negócios e experiência do usuário para pensar em situações representativas. Inclua figuras do protótipo físico e descrições dos testes realizados para ilustrar o funcionamento do protótipo. A tabela a seguir serve como exemplo._

| **#** | **Descrição**                                    | **Pré-condição**                  | **Procedimento de teste**                                                                                                 | **Pós-condição/Resultado esperado**                                                                         | **Observações** (opcional) |
| ----- | ------------------------------------------------ | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------- |
| 01    | ex. Verificação de conexão de rede bem-sucedida. | ex. O dispositivo está desligado. | ex. Ligue o dispositivo, aguarde alguns segundos e verifique se ele estabelece uma conexão bem-sucedida com a rede Wi-Fi. | ex. O LED verde indicador de conexão acende de forma contínua, sinalizando uma conexão bem-sucedida à rede. |

### 3.4.3. Protótipo do Projeto com MQTT e I2C (sprint 3)

_Aqui você deve registrar diversas situações de uso de seu sistema como um todo, indicando exemplos de ação do usuário e resposta do sistema, apontando como o ambiente deverá estar configurado para receber a ação e produzir a resposta. Estes registros serão utilizados para testar seu sistema, portanto, descreva várias situações, incluindo não apenas casos de sucesso, mas também de falha nos comportamentos do sistema. <br>
Siga as nomenclaturas e convenções já utilizadas anteriormente, e não se esqueça dos alinhamentos de negócios e experiência do usuário para pensar em situações representativas. Inclua figuras do protótipo físico e dashboards, além de descrições dos testes realizados para ilustrar o funcionamento do protótipo. A tabela a seguir serve como exemplo._

| **#** | **Configuração do ambiente**                                                                                                                   | **Ação do usuário**                                                                     | **Resposta esperada do sistema**                                                                                                                 |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01    | ex. precisa de um computador conectado na interface, dois ou mais dispositivos que simulem o posicionamento de um item X no espaço físico etc. | ex. usuário logado busca a localização do item X, que está ativo e operando normalmente | ex. interface do sistema acessa os dados da última localização registrada do item X e apresenta, constando local e horário de última atualização |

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

GRAND VIEW RESEARCH. IoT In Utilities Market Size, Share And Growth Report, 2030. Disponível em: https://www.grandviewresearch.com/industry-analysis/iot-utilities-market-report. Acesso em: 20 out. 2025.

MUNDOGEO. IoT e conectividade avançada fortalecem a gestão de infraestrutura no setor de Utilities. Disponível em: https://mundogeo.com/2025/09/10/iot-e-conectividade-avancada-fortalecem-a-gestao-de-infraestrutura-no-setor-de-utilities/. Acesso em: 20 out. 2025.

TELETIME. Internet das Coisas na rede móvel avança quase 10% no Brasil em 2024. Disponível em: https://teletime.com.br/04/02/2025/mercado-movel-cresce-7-milhoes-de-acessos-em-2024-iot-puxa-alta/. Acesso em: 20 out. 2025.

SISTEMA DE REGISTRO NACIONAL DE EMISSÕES. Estimativas Anuais De Emissões De Gases De Efeito Estufa, 2022. Disponível em: https://www.gov.br/mcti/pt-br/acompanhe-o-mcti/sirene/publicacoes/estimativas-anuais-de-emissoes-gee. Acesso em: 20 out. 2025.

LEGALE EDUCACIONAL. Corporate sustainability reporting - Finance (European Commission), 2024. Disponível em: https://finance.ec.europa.eu/capital-markets-union-and-financial-markets/company-reporting-and-auditing/company-reporting/corporate-sustainability-reporting_en. Acesso em: 20 out. 2025.

ANBIMA. Fundos ESG ganham novo fôlego com renda fixa e Selic nas alturas (Capital Reset citando Anbima), 2024. Disponível em: https://capitalreset.uol.com.br/financas/investimentos/fundos-esg-ganham-novo-folego-com-renda-fixa-e-selic-nas-alturas/. Acesso em: 20 out. 2025.

BOSCH INDUSTRIAL. Caldeiras Industriais Bosch, 2024. Disponível em: https://www.bosch.com.br/noticias-e-historias/mineracao-na-era-digital/caldeiras-industriais/. Acesso em: 20 out. 2025.

IT FORUM. IT Forum - Mercado de TI cresce 13,9% em 2024, 2024. Disponível em: https://itforum.com.br/noticias/investimentos-ti-crescem-brasil-2024/. Acesso em: 20 out. 2025.

FUTURE MARKET INSIGHTS. Top Trends Shaping the Future of the Energy-as-a-Service (EaaS) Market (LinkedIn Pulse citando FMI), 2024. Disponível em: https://www.linkedin.com/pulse/top-trends-shaping-future-energy-as-a-service-eaas-market-cmfe-gvr-wblcf. Acesso em: 20 out. 2025.

SICES. EaaS Em Minas: A Nova Subestação Que Promete Revolucionar O Fornecimento De Energia (Cenário Energia mencionando a subestação), 2024. Disponível em: https://cenarioenergia.com.br/2024/10/16/eaas-em-minas-a-nova-subestacao-que-promete-revolucionar-o-fornecimento-de-energia/. Acesso em: 20 out. 2025.

ÉPOCA NEGÓCIOS. Revo mira 500 mil telhados solares no modelo de serviço em 5 anos (Brasil Energia, como fonte alternativa), 2024. Disponível em: https://brasilenergia.com.br/energia/solar/revo-mira-500-mil-telhados-solares-no-modelo-de-servico-em-5-anos. Acesso em: 20 out. 2025.

GREENYELLOW BRASIL. GreenYellow Brasil - Quem Somos, 2024. Disponível em: https://www.greenyellow.com.br/sobre-nos/. Acesso em: 20 out. 2025.
