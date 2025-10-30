/**
 * Verifica se o usuário tem dados de leitura
 */

const pool = require('./dist/config/supabaseClient').default;

async function checkUserData() {
  try {
    // 1. Verificar usuário
    console.log('🔍 Verificando usuário...\n');
    const userResult = await pool.query(
      'SELECT id, email, full_name FROM user_profiles WHERE email = $1',
      ['engenheiro@comgas.com']
    );

    if (userResult.rows.length === 0) {
      console.log('❌ Usuário não encontrado!');
      return;
    }

    const user = userResult.rows[0];
    console.log('✅ Usuário encontrado:');
    console.log('   ID:', user.id);
    console.log('   Email:', user.email);
    console.log('   Nome:', user.full_name);

    // 2. Verificar dispositivos
    console.log('\n🔍 Verificando dispositivos...\n');
    const deviceResult = await pool.query(
      'SELECT id, name FROM devices WHERE user_id = $1',
      [user.id]
    );

    if (deviceResult.rows.length === 0) {
      console.log('❌ Nenhum dispositivo associado ao usuário!');
      console.log('\n💡 Solução: Associe um dispositivo ao usuário.');
      return;
    }

    console.log(`✅ ${deviceResult.rows.length} dispositivo(s) encontrado(s):`);
    deviceResult.rows.forEach(d => {
      console.log(`   - ID: ${d.id}, Nome: ${d.name}`);
    });

    // 3. Verificar leituras
    console.log('\n🔍 Verificando leituras...\n');
    const readingsResult = await pool.query(
      `SELECT COUNT(*) as total, 
              MAX(time) as ultima_leitura,
              MIN(time) as primeira_leitura
       FROM device_readings 
       WHERE device_id = ANY($1)`,
      [deviceResult.rows.map(d => d.id)]
    );

    const stats = readingsResult.rows[0];
    
    if (parseInt(stats.total) === 0) {
      console.log('❌ Nenhuma leitura encontrada!');
      console.log('\n💡 Solução: Execute o simulador MQTT para gerar dados:');
      console.log('   node mqtt-simulator.js');
      return;
    }

    console.log('✅ Leituras encontradas:');
    console.log('   Total:', stats.total);
    console.log('   Primeira:', new Date(stats.primeira_leitura).toLocaleString('pt-BR'));
    console.log('   Última:', new Date(stats.ultima_leitura).toLocaleString('pt-BR'));

    // 4. Verificar leituras recentes (últimos 7 dias)
    console.log('\n🔍 Verificando leituras recentes (últimos 7 dias)...\n');
    const recentResult = await pool.query(
      `SELECT COUNT(*) as total
       FROM device_readings 
       WHERE device_id = ANY($1)
       AND time >= NOW() - INTERVAL '7 days'`,
      [deviceResult.rows.map(d => d.id)]
    );

    const recentCount = parseInt(recentResult.rows[0].total);
    
    if (recentCount === 0) {
      console.log('⚠️  Nenhuma leitura nos últimos 7 dias!');
      console.log('\n💡 Solução: Execute o simulador MQTT para gerar dados recentes:');
      console.log('   node mqtt-simulator.js');
    } else {
      console.log('✅ Leituras recentes:', recentCount);
      console.log('\n🎉 Tudo OK! O chatbot deve funcionar.');
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await pool.end();
  }
}

checkUserData();
