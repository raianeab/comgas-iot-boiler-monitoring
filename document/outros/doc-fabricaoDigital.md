# Relatório de Prototipação de Hardware: Case ESP Gateway

## 1. Introdução e Objetivo

O objetivo principal durante a aula foi desenvolver um protótipo físico de baixa fidelidade (papel kraft) para o *case* do nosso produto principal, o **ESP Gateway**.

Este protótipo focou na interface Humano-Máquina (HMI) do sistema e o maior desafio foi traduzir os componentes de hardware em um formato físico que fosse:

* **Ergonômico:** Um dispositivo confortável e de fácil manuseio.
* **Affordances:** Com um design intuitivo sobre como o produto deve ser usado (ex: onde apertar, onde olhar).

## 2. Processo de Ideação e Definição de Escopo

Antes de qualquer corte, todos se juntaram para um brainstorming no quadro para definir o escopo do protótipo. As principais dúvidas e decisões estruturais levantadas foram:

* **Fonte de Alimentação:** O case deveria ser projetado para uma **bateria** (portátil) ou para um **cabo** de alimentação (fixo)?
    * *Decisão inicial:* Prototipar com bateria.
* **Formato da Caixa:** Qual seria o formato geral? Retangular, quadrado, inclinado?
    * *Decisão inicial:* Retangular
* **Acesso aos Componentes:** Como seria a manutenção? Similar a um gabinete de computador ou uma caixa de sapato?
    * *Decisão inicial:* Abertura lateral, similar a um **gabinete de computador**.
* **Acesso à Bateria:** Se usássemos bateria, como seria a troca? Com tampa deslizante tal qual um controle remoto, ou uma tampa simples que se abre por completo?
    * *Decisão inicial* Uma tampa simples que se abre completamente.

## 3. Execução e Divisão de Tarefas

Com o escopo inicial definido, nos dividimos para otimizar tempo e trabalhar de forma mais efetiva:

#### Equipe 1: Prototipação Visual e Conceitual
* **Membros:** Leunam, Sara e Vitor.
* **Responsabilidade:** Criar um protótipo visual rápido (rascunho) de como seriam os encaixes e o formato esperado do case. Este modelo não se preocupou com medidas exatas, mas sim com a disposição e a experiência visual.
![prototipoDigital](https://res.cloudinary.com/dx1sljffq/image/upload/v1762973742/prototipo-digital_vwtucp.png)

#### Equipe 2: Levantamento Técnico e Medidas
* **Membros:** Pietro, Nathalia e Raiane.
* **Responsabilidade:** Tiraram as medidas precisas de todos os componentes de hardware (ESP32, LCD, botões, etc.). Definiram as proporções finais do case (largura, comprimento, altura) e mediram a espessura do material de prototipação (papelão) para garantir encaixes corretos.
![medição](https://res.cloudinary.com/dx1sljffq/image/upload/v1762973694/medicao_mko0rc.jpg)

#### Equipe 3: Priorização e Suporte à Ideação
* **Membros:** João Cardoso.
* **Responsabilidade:** Ficou responsável por hierarquizar a importância dos diferentes *cases* do projeto (já que este é o Gateway principal), garantindo que o foco estivesse no componente certo. Também contribuiu ativamente na ideação da caixa e disposição dos componentes.

## 4. Montagem e Construção

Após a conclusão do protótipo visual (Equipe 1) e do levantamento de medidas (Equipe 2), **todo o grupo se uniu** para a fase de construção física.

Como dito, este primeiro case foi focado no **ESP Gateway**, que atua como o cérebro do sistema, recebendo sinais de outros sensores e servindo como HMI principal.

O processo de montagem envolveu:

1.  **Recorte e Projeção:** Transferir as medidas para o papelão e recortar as peças.
2.  **Encaixe de Arestas:** Montar a estrutura principal da caixa.
3.  **Furação:** Fazer as aberturas precisas para os componentes na interface.
4.  **Fixação:** Definir os métodos de fixação interna (para os componentes) e externa (para o fechamento da caixa).
5.  **Divisões:** Criar compartimentos internos (ex: para a bateria).


## 5. Componentes do Protótipo (HMI)

Os seguintes componentes de hardware foram considerados para as medidas e furos deste protótipo:

* 1x ESP 32 (Microcontrolador)
* 1x Fonte de Alimentação (prototipado com bateria)
* 3x LEDs (com seus respectivos suportes)
* 2x Botões (Push-buttons)
* 1x Display LCD
* 1x Buzzer
* 1x Leitor de MicroSD

## 6. Resultado: Imagens do Protótipo

Abaixo estão as fotos do protótipo físico finalizado.

![Vista frontal do protótipo do case](https://res.cloudinary.com/dx1sljffq/image/upload/v1762973791/case1_v8uny6.jpg)

![Vista lateral com compartimento de bateria](https://res.cloudinary.com/dx1sljffq/image/upload/v1762973791/case2_b92bmm.jpg)

![Vista interna com todos componentes 1](https://res.cloudinary.com/dx1sljffq/image/upload/v1762973791/case3_shwqm5.jpg)

![Vista interna com todos componente 2](https://res.cloudinary.com/dx1sljffq/image/upload/v1762973791/case4_t17hbz.jpg)
