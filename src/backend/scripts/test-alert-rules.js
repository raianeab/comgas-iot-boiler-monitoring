#!/usr/bin/env node
/**
 * Script para testar o endpoint de regras de alarme
 */

const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function testAlertRules() {
  const client = await pool.connect();
  
  try {
    console.log('\n🔍 Testando sistema de regras de alarme...\n');

    // 1. Verificar se a tabela existe
    console.log('1️⃣ Verificando se tabela alert_rules existe...');
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'alert_rules'
      );
    `);
    
    if (!tableCheck.rows[0].exists) {
      console.log('❌ Tabela alert_rules NÃO existe!');
      console.log('   Execute: psql -f migrations/create_alert_rules.sql\n');
      return;
    }
    console.log('✅ Tabela alert_rules existe\n');

    // 2. Verificar estrutura da tabela
    console.log('2️⃣ Verificando estrutura da tabela...');
    const columns = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'alert_rules'
      ORDER BY ordinal_position;
    `);
    
    console.log('Colunas:');
    columns.rows.forEach(col => {
      console.log(`   - ${col.column_name}: ${col.data_type}`);
    });
    console.log('');

    // 3. Contar regras
    console.log('3️⃣ Contando regras existentes...');
    const countResult = await client.query('SELECT COUNT(*) FROM alert_rules');
    const count = parseInt(countResult.rows[0].count);
    console.log(`   Total de regras: ${count}\n`);

    // 4. Listar regras
    if (count > 0) {
      console.log('4️⃣ Listando regras:');
      const rules = await client.query(`
        SELECT 
          ar.*,
          up.name as created_by_name
        FROM alert_rules ar
        LEFT JOIN user_profiles up ON ar.created_by = up.id
        ORDER BY ar.created_at DESC
      `);
      
      console.log('─'.repeat(100));
      rules.rows.forEach(rule => {
        console.log(`ID: ${rule.id}`);
        console.log(`Nome: ${rule.name}`);
        console.log(`Métrica: ${rule.metric}`);
        console.log(`Condição: ${rule.condition}`);
        console.log(`Threshold: ${rule.threshold_value || `[${rule.threshold_min}, ${rule.threshold_max}]`}`);
        console.log(`Severidade: ${rule.severity}`);
        console.log(`Ativo: ${rule.is_active ? 'Sim' : 'Não'}`);
        console.log(`Criado por: ${rule.created_by_name || 'N/A'}`);
        console.log(`Device ID: ${rule.device_id}`);
        console.log('─'.repeat(100));
      });
    } else {
      console.log('4️⃣ Nenhuma regra encontrada\n');
    }

    // 5. Verificar devices
    console.log('5️⃣ Verificando dispositivos...');
    const devices = await client.query('SELECT id, device_uuid, name FROM devices');
    console.log(`   Total de dispositivos: ${devices.rows.length}`);
    devices.rows.forEach(device => {
      console.log(`   - ID: ${device.id}, UUID: ${device.device_uuid}, Nome: ${device.name}`);
    });
    console.log('');

    // 6. Verificar user_profiles
    console.log('6️⃣ Verificando usuários...');
    const users = await client.query('SELECT id, email, name, role FROM user_profiles LIMIT 5');
    console.log(`   Total de usuários: ${users.rows.length}`);
    users.rows.forEach(user => {
      console.log(`   - ID: ${user.id}, Email: ${user.email}, Role: ${user.role}`);
    });
    console.log('');

    // 7. Testar query do controller
    console.log('7️⃣ Testando query do controller...');
    const testUserId = users.rows[0]?.id;
    if (testUserId) {
      console.log(`   Usando userId: ${testUserId}`);
      
      const userResult = await client.query(
        'SELECT can_access_device_id FROM user_profiles WHERE id = $1',
        [testUserId]
      );
      
      let deviceId = userResult.rows[0]?.can_access_device_id;
      console.log(`   can_access_device_id: ${deviceId || 'NULL'}`);
      
      if (!deviceId) {
        const deviceResult = await client.query('SELECT id FROM devices LIMIT 1');
        deviceId = deviceResult.rows[0]?.id;
        console.log(`   Usando primeiro device: ${deviceId}`);
      }
      
      if (deviceId) {
        const rulesResult = await client.query(
          `SELECT 
            ar.*,
            up.name as created_by_name
          FROM alert_rules ar
          LEFT JOIN user_profiles up ON ar.created_by = up.id
          WHERE ar.device_id = $1
          ORDER BY ar.created_at DESC`,
          [deviceId]
        );
        
        console.log(`   Regras encontradas para device ${deviceId}: ${rulesResult.rows.length}`);
      }
    }
    console.log('');

    console.log('✅ Teste concluído!\n');

  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.error(error);
  } finally {
    client.release();
    await pool.end();
  }
}

testAlertRules().catch(console.error);
