const pool = require('./dist/config/supabaseClient').default;

async function checkTables() {
  try {
    // Ver estrutura da tabela user_profiles
    console.log('📋 Estrutura da tabela user_profiles:\n');
    const userProfilesSchema = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'user_profiles'
      ORDER BY ordinal_position
    `);
    console.log(userProfilesSchema.rows);

    // Ver estrutura da tabela devices
    console.log('\n📋 Estrutura da tabela devices:\n');
    const devicesSchema = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'devices'
      ORDER BY ordinal_position
    `);
    console.log(devicesSchema.rows);

    // Ver estrutura da tabela device_readings
    console.log('\n📋 Estrutura da tabela device_readings:\n');
    const readingsSchema = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'device_readings'
      ORDER BY ordinal_position
    `);
    console.log(readingsSchema.rows);

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await pool.end();
  }
}

checkTables();
