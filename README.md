# Inteli - Instituto de Tecnologia e Liderança 

<p align="center">
<a href= "https://www.inteli.edu.br/"><img src="https://res.cloudinary.com/ddroasinb/image/upload/f_auto,q_auto/inteli_kumw99" alt="Inteli - Instituto de Tecnologia e Liderança" border="0" width=40% height=40%></a>
</p>

<br>

# ThermoFlow

## ComIoT

## 👨‍🎓 Integrantes: 
- <a href="https://www.linkedin.com/in/leunam/">Leunam Sousa de Jesus</a>
- <a href="https://www.linkedin.com/in/pietro-alkmin/">Pietro Augusto Mota Alkmin</a>
- <a href="https://www.linkedin.com/in/raianearaujobrandao/">Raiane Araujo Brandão</a> 
- <a href="https://www.linkedin.com/in/nathaliafigueredo/">Nathalia Pires de Figueredo</a>
- <a href="https://www.linkedin.com/in/sara-sbardelotto/">Sara Sbardelotto </a>

- <a href="https://www.linkedin.com/in/vitor-ribeiro-ms/">Vitor Ribeiro de Mattos Silva</a> 
- <a href="www.linkedin.com/in/joãocardosodias">João Cardoso Dias</a>

## 👩‍🏫 Professores:
### Orientador(a) 
- <a href="https://www.linkedin.com/in/juliastateri/">Julia Stateri</a>
### Instrutores
- <a href="https://www.linkedin.com/in/cristiano-benites-ph-d-687647a8/">Cristiano Benites</a>
- <a href="https://www.linkedin.com/in/gui-cestari/">Guilherme Cestari</a> 
- <a href="https://www.linkedin.com/in/geraldo-magela-severino-vasconcelos-22b1b220/">Geraldo Magela Severino Vasconcelos</a> 
- <a href="https://www.linkedin.com/in/marcelo-gon%C3%A7alves-phd-a550652/">Marcelo Gonçalves</a>
- <a href="https://www.linkedin.com/in/pedroteberga/">Pedro Teberga</a> 


## 📜 Descrição

O projeto desenvolvido em parceria com a Comgás tem como objetivo aprimorar o monitoramento e a análise de caldeiras a gás utilizadas em ambientes residenciais e comerciais. A empresa, maior distribuidora de gás natural do Brasil, enfrenta desafios em seu sistema atual de telemetria, que não permite o acompanhamento em tempo real nem a prevenção eficiente de falhas operacionais, comprometendo a eficiência energética e elevando custos.

Para solucionar essas limitações, o projeto propõe o desenvolvimento de uma plataforma inteligente baseada em IoT, capaz de coletar, centralizar e analisar dados de desempenho das caldeiras. A solução visa otimizar o consumo de gás, reduzir custos operacionais e aumentar a eficiência dos sistemas de aquecimento, além de oferecer dashboards interativos para apoiar a tomada de decisões por gestores e técnicos.

Vídeo de demonstração: [https://drive.google.com/drive/folders/1Saa-2N7kXlplVcPQ-sO_MtZcOzHpUYyZ?usp=sharing](https://drive.google.com/drive/folders/1Saa-2N7kXlplVcPQ-sO_MtZcOzHpUYyZ?usp=sharing) 

## 📁 Estrutura de pastas

Dentre os arquivos e pastas presentes na raiz do projeto, definem-se:

- <b>assets</b>: aqui estão os arquivos relacionados a parte gráfica do projeto, ou seja, as imagens e vídeos que os representam (O logo do grupo pode ser adicionado nesta pasta).

- <b>document</b>: aqui estão todos os documentos do projeto, incluindo o manual de instruções (se aplicável). Há também uma pasta denominada <b>outros</b> onde estão presentes outros documentos complementares.

- <b>src</b>: Todo o código fonte criado para o desenvolvimento do projeto, incluindo firmware, notebooks, backend e frontend, se aplicáveis.

- <b>README.md</b>: arquivo que serve como guia e explicação geral sobre o projeto (o mesmo que você está lendo agora).

## 🔧 Instalação

## Pré-requisitos

Para executar este projeto, você precisará de:

- **Dispositivos IoT**: Módulos sensores e controlador central (conforme especificado no manual)
- **Conexão de rede**: Rede Wi-Fi 2.4 GHz com sinal estável
- **Plataforma de dados**: Conta no Supabase para armazenamento
- **Servidor**: VPS na nuvem para hospedagem do sistema
- **Ferramentas de desenvolvimento**: Arduino IDE e Node.js para configuração inicial

## Instalação Básica

### 1. Configurar os dispositivos IoT

- Abra os arquivos de firmware na pasta `src/firmware/` e substitua os valores de `WIFI_SSID`, `WIFI_PASSWORD`, `MQTT_BROKER`, `MQTT_PORT`, `MQTT_USER`, `MQTT_PASS` e `CA_CERT` pelas informações da sua rede e servidor MQTT:
```cpp
WIFI_SSID = "sua_rede_wifi"
WIFI_PASSWORD = "sua_senha_wifi"
MQTT_BROKER = "IP_do_servidor_MQTT"
MQTT_PORT = 8883
MQTT_USER = "thermoflow"
MQTT_PASS = "ThermoFlow@2024!"
CA_CERT = "certificado_CA"
```

### 2. Configurar o servidor backend

- Instale as dependências e configure o arquivo `.env`:
```bash
cd backend/
npm install
```

- Crie o arquivo `.env` com as seguintes variáveis:
```env
PORT=3000
SUPABASE_URL=sua_url_supabase
SUPABASE_KEY=sua_chave_supabase
MQTT_BROKER_URL=mqtt://localhost:1883
```

- Execute as migrações e inicie o servidor:
```bash
npm run migrate
npm run build
npm start
```

### 3. Configurar a interface web

- Preparar o dashboard web para visualização dos dados.

## Manual de Instruções Completo

Para instruções detalhadas sobre cada etapa da instalação, incluindo procedimentos de segurança, configurações técnicas e solução de problemas, consulte o **[Manual de Instruções Completo](https://github.com/Inteli-College/2025-2B-T16-IN04-G04/blob/main/document/ThermoFlow%20-%20Manual%20de%20Instru%C3%A7%C3%B5es.docx.pdf)**.

Para mais detalhamento, o manual contém todas as informações necessárias para instalação física, configuração de software e manutenção do sistema.


## 🗃 Histórico de lançamentos

* 0.5.0 - 18/11/2025
    * Revisões
    * Finalização da prova de conceito e código
* 0.4.0 - 05/11/2025
    * Manual de instruções 
    * Arquitetura específica
* 0.3.0 - 21/11/2025
    * Modelo de arquitetura
    * Protótipo do Projeto com MQTT e I2C
* 0.2.0 - 07/11/2025
    * Requisitos não funcionais
    * Entendimento de Usuário
    * Prova de conceito física
* 0.1.0 - 24/10/2025
    - Entendimento de negócio;
    - Prova de Conceito;

## 📋 Licença/License
<img style="height:22px!important;margin-left:3px;vertical-align:text-bottom;" 
     src="https://mirrors.creativecommons.org/presskit/icons/cc.svg?ref=chooser-v1">
<img style="height:22px!important;margin-left:3px;vertical-align:text-bottom;" 
     src="https://mirrors.creativecommons.org/presskit/icons/by.svg?ref=chooser-v1">

<p xmlns:cc="http://creativecommons.org/ns#" xmlns:dct="http://purl.org/dc/terms/">
  <a property="dct:title" rel="cc:attributionURL" href="https://github.dev/Intelihub/Template_M3">ThermoFlow</a> 
  by Inteli — desenvolvido por 
  <span property="cc:attributionName">
    <a href="https://www.linkedin.com/in/leunam/">Leunam Sousa de Jesus</a>,
    <a href="https://www.linkedin.com/in/pietro-alkmin/">Pietro Augusto Mota Alkmin</a>,
    <a href="https://www.linkedin.com/in/raianearaujobrandao/">Raiane Araujo Brandão</a>,
    <a href="https://www.linkedin.com/in/nathaliafigueredo/">Nathalia Pires de Figueredo</a>,
    <a href="https://www.linkedin.com/in/sara-sbardelotto/">Sara Sbardelotto</a>,
    <a href="https://www.linkedin.com/in/vitor-ribeiro-ms/">Vitor Ribeiro de Mattos Silva</a> e
    <a href="https://www.linkedin.com/in/joãocardosodias">João Cardoso Dias</a>
  </span>
  — está licenciado sob 
  <a href="http://creativecommons.org/licenses/by/4.0/?ref=chooser-v1" 
     target="_blank" rel="license noopener noreferrer" style="display:inline-block;">
     CC Attribution 4.0 International
  </a>.
</p>

