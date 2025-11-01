/**
 * Verificar se as colunas de clima existem no banco
 */

const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function checkColumns() {
  try {
    console.log("🔍 Verificando colunas da tabela devices...\n");

    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'devices'
      ORDER BY ordinal_position
    `);

    console.log("📊 Colunas encontradas:");
    result.rows.forEach((row) => {
      console.log(`   - ${row.column_name} (${row.data_type})`);
    });

    console.log("");

    // Verificar se as colunas de clima existem
    const climaColumns = ["cep", "city", "state", "latitude", "longitude"];
    const existingColumns = result.rows.map((r) => r.column_name);

    console.log("✅ Colunas de clima:");
    climaColumns.forEach((col) => {
      const exists = existingColumns.includes(col);
      console.log(`   ${exists ? "✅" : "❌"} ${col}`);
    });

    await pool.end();
  } catch (error) {
    console.error("❌ Erro:", error.message);
    await pool.end();
  }
}

checkColumns();
