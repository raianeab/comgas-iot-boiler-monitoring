/**
 * 📊 TESTE DE GERAÇÃO DE GRÁFICOS
 */

const axios = require("axios");

const API_URL = "http://localhost:3000";

async function test() {
  try {
    console.log("📊 TESTE DE GERAÇÃO DE GRÁFICOS\n");
    console.log("=".repeat(80) + "\n");

    // 1. Login
    console.log("🔐 Login...");
    let token;
    try {
      const loginResp = await axios.post(`${API_URL}/auth/login`, {
        email: "engenheiro@comgas.com",
        password: "senha123",
      });
      token = loginResp.data.token;
      console.log("✅ Login OK\n");
    } catch (error) {
      console.error("❌ Erro no login:", error.response?.data || error.message);
      console.error("💡 Certifique-se de que o servidor está rodando");
      return;
    }

    // Testes de gráficos
    const chartRequests = [
      "Mostre um gráfico de temperatura",
      "Gere um gráfico de consumo",
      "Plote um gráfico de vazão",
      "Mostre gráfico de alertas por severidade",
    ];

    for (const request of chartRequests) {
      console.log("=".repeat(80));
      console.log(`📊 Teste: "${request}"`);
      console.log("=".repeat(80));

      try {
        const response = await axios.post(
          `${API_URL}/api/chatbot/message`,
          { message: request },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (response.data.type === "chart") {
          console.log("✅ Gráfico gerado com sucesso!");
          console.log(`📊 Tipo: ${response.data.chartType}`);
          console.log(`📝 Título: ${response.data.title}`);
          console.log(`📈 Labels: ${response.data.data.labels.join(", ")}`);
          console.log(`📊 Datasets: ${response.data.data.datasets.length}`);
          response.data.data.datasets.forEach((dataset, i) => {
            console.log(
              `   ${i + 1}. ${dataset.label}: ${dataset.data.length} pontos`
            );
            console.log(
              `      Dados: [${dataset.data.slice(0, 5).join(", ")}${dataset.data.length > 5 ? "..." : ""}]`
            );
          });
          console.log(`💬 Mensagem: ${response.data.message}`);
        } else {
          console.log("❌ Resposta não é um gráfico");
          console.log(`📝 Resposta: ${response.data.reply}`);
        }
      } catch (error) {
        console.log("❌ Erro:", error.response?.data?.error || error.message);
      }

      console.log("");

      // Aguardar 1 segundo entre requests
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    console.log("=".repeat(80));
    console.log("🎉 TESTES CONCLUÍDOS!");
    console.log("=".repeat(80));
  } catch (error) {
    console.error("❌ Erro:", error.response?.data || error.message);
  }
}

test();
