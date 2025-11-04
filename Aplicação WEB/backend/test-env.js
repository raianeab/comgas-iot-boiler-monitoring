require("dotenv").config({ path: __dirname + "/.env" });

console.log("=== TESTE DE VARIÁVEIS DE AMBIENTE ===");
console.log("GOOGLE_API_KEY:", process.env.GOOGLE_API_KEY);
console.log("GOOGLE_TTS_API_KEY:", process.env.GOOGLE_TTS_API_KEY);
console.log("");

if (process.env.GOOGLE_API_KEY) {
  console.log("✅ GOOGLE_API_KEY está configurada");
} else {
  console.log("❌ GOOGLE_API_KEY NÃO está configurada");
}

if (process.env.GOOGLE_TTS_API_KEY) {
  console.log("✅ GOOGLE_TTS_API_KEY está configurada");
} else {
  console.log("❌ GOOGLE_TTS_API_KEY NÃO está configurada");
}
