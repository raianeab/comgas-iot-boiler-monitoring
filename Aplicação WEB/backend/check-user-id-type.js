// Script para verificar o tipo de ID dos usuários
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'iot_database',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD
});

async function checkUserIdType() {
  const client = await pool.connect();
  
  try {
    console.log('🔍 Verificando estrutura da tabela user_profiles...\n');
    
    // Verificar estrutura da tabela
    const structureResult = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'user_profiles'
      ORDER BY ordinal_position;
    `);
    
    console.log('📊 Estrutura da tabela user_profiles:');
    console.table(structureResult.rows);
    
    // Verificar usuários existentes
    const usersResult = await client.query(`
      SELECT id, email, role, can_access_device_id
      FROM user_profiles
      LIMIT 5;
    `);
    
    console.log('\n👥 Usuários no banco:');
    if (usersResult.rows.length === 0) {
      console.log('⚠️ Nenhum usuário encontrado!');
      console.log('\n💡 Dica: Crie usuários usando o endpoint /auth/register');
    } else {
      usersResult.rows.forEach(user => {
        console.log(`\n- Email: ${user.email}`);
        console.log(`  ID: ${user.id} (tipo: ${typeof user.id})`);
        console.log(`  Role: ${user.role}`);
        console.log(`  Device ID: ${user.can_access_device_id}`);
      });
    }
    
    // Verificar dispositivos
    const devicesResult = await client.query('SELECT COUNT(*) as count FROM devices');
    console.log(`\n📱 Dispositivos no sistema: ${devicesResult.rows[0].count}`);
    
    // Verificar leituras
    const readingsResult = await client.query('SELECT COUNT(*) as count FROM sensor_readings');
    console.log(`📊 Leituras no sistema: ${readingsResult.rows[0].count}`);
    
    if (readingsResult.rows[0].count === 0) {
      console.log('\n⚠️ Nenhuma leitura encontrada!');
      console.log('💡 Dica: Inicie o simulador MQTT: node mqtt-simulator.js');
    }
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

checkUserIdType();
