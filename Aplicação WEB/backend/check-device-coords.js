const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function check() {
  const result = await pool.query('SELECT id, name, cep, city, state, latitude, longitude FROM devices');
  console.log(`📊 Total de dispositivos: ${result.rows.length}\n`);
  result.rows.forEach(device => {
    console.log(`ID ${device.id}: ${device.name}`);
    console.log(`  CEP: ${device.cep || 'não configurado'}`);
    console.log(`  Cidade: ${device.city || 'não configurado'}`);
    console.log(`  Coordenadas: ${device.latitude ? `${device.latitude}, ${device.longitude}` : 'não configurado'}`);
    console.log('');
  });
  await pool.end();
}

check();
