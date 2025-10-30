/**
 * Script de teste para validar acesso completo do chatbot a todos os dados
 */

const API_URL = "http://localhost:3000";

// Perguntas de teste para validar acesso completo
const testQuestions = [
  {
    category: "Dispositivo",
    questions: [
      "Quais são as informações do dispositivo conectado?",
      "Qual é o UUID do dispositivo?",
      "Qual é a eficiência configurada?",
      "Qual é o intervalo de leitura do sensor?",
    ],
  },
  {
    category: "Status Atual",
    questions: [
      "Qual é o status atual do sistema?",
      "Qual é a temperatura atual?",
      "Qual é a vazão atual?",
    ],
  },
  {
    category: "Estatísticas",
    questions: [
      "Quantas leituras foram registradas no total?",
      "Qual é a temperatura máxima já registrada?",
      "Qual é a energia total acumulada?",
    ],
  },
  {
    category: "Consumo",
    questions: [
      "Mostre o consumo dos últimos 7 dias",
      "Quais foram os picos de consumo este mês?",
      "Como está o consumo por hora hoje?",
    ],
  },
  {
    category: "Comparações",
    questions: [
      "Compare o consumo desta semana com a anterior",
      "O consumo aumentou ou diminuiu?",
    ],
  },
];

async function testChatbot(token) {
  console.log("🤖 TESTE DE ACESSO COMPLETO DO CHATBOT\n");
  console.log("=".repeat(80));

  for (const category of testQuestions) {
    console.log(`\n📂 CATEGORIA: ${category.category}`);
    console.log("-".repeat(80));

    for (const question of category.questions) {
      console.log(`\n❓ Pergunta: "${question}"`);

      try {
        const response = await fetch(`${API_URL}/api/chatbot/message`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ message: question }),
        });

        if (!response.ok) {
          console.log(`❌ Erro HTTP: ${response.status}`);
          continue;
        }

        const data = await response.json();
        console.log(`✅ Resposta:\n${data.reply}\n`);

        // Verificar se a resposta indica falta de acesso
        const reply = data.reply.toLowerCase();
        if (
          reply.includes("não tenho acesso") ||
          reply.includes("não consigo") ||
          reply.includes("não sei") ||
          reply.includes("não disponível")
        ) {
          console.log("⚠️  ALERTA: Resposta indica falta de acesso aos dados!");
        }

        // Aguardar 1 segundo entre perguntas
        await new Promise((resolve) => setTimeout(resolve, 1000));
      } catch (error) {
        console.log(`❌ Erro: ${error.message}`);
      }
    }
  }

  console.log("\n" + "=".repeat(80));
  console.log("✅ TESTE CONCLUÍDO\n");
}

// Função de login
async function login() {
  console.log("🔐 Fazendo login...\n");

  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: "admin@thermoflow.com",
      password: "admin123",
    }),
  });

  if (!response.ok) {
    throw new Error(`Erro no login: ${response.status}`);
  }

  const data = await response.json();
  console.log(`✅ Login realizado com sucesso!\n`);
  return data.token;
}

// Executar teste
(async () => {
  try {
    const token = await login();
    await testChatbot(token);
  } catch (error) {
    console.error("❌ Erro fatal:", error.message);
    process.exit(1);
  }
})();
