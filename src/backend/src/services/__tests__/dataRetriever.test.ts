import { detectPeriod, getDeviceInfo, getSystemStats, getUserConsumptionData, getHourlyData, getPeakConsumption, getDailyData, getUsersInfo } from '../dataRetriever'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string) => {
      if (sql.includes('FROM devices') && sql.includes('LEFT JOIN device_configs')) {
        return { rows: [{ id: 1, device_uuid: 'uuid', name: 'D1', location: 'BR', created_at: new Date().toISOString(), efficiency: 0.8, calorific_value: 10.5, reading_interval_sec: 10, sending_interval_sec: 30, config_updated_at: new Date().toISOString() }] }
      }
      if (sql.includes('FROM sensor_readings') && sql.includes('COUNT(*) as total_readings')) {
        return { rows: [{ total_readings: '10', first_reading: new Date().toISOString(), last_reading: new Date().toISOString(), avg_temp_ida: '45', avg_temp_retorno: '35', avg_flow: '12', total_kwh: '5.4', max_temp_ida: '85', min_temp_ida: '15' }] }
      }
      if (sql.includes('ORDER BY time DESC LIMIT 1')) {
        return { rows: [{ time: new Date().toISOString(), kwh: 1.2, temp_ida: 44.5, temp_retorno: 33.2, vazao: 11.1 }] }
      }
      if (sql.includes('SUM(sr.calculated_kwh)')) {
        return { rows: [{ total_readings: '10', total_kwh: '12.5', total_m3: '2.75', avg_temp_ida: '44', avg_temp_retorno: '33', avg_vazao: '11', max_kwh: '2.3', min_kwh: '0.2', last_reading_time: new Date().toISOString() }] }
      }
      if (sql.includes('SELECT') && sql.includes('FROM sensor_readings') && sql.includes('WHERE time >= $1 AND time < $2')) {
        return { rows: [{ total_kwh: '10.0' }] }
      }
      if (sql.includes('EXTRACT(HOUR FROM time)')) {
        return { rows: [
          { hour: 8, avg_kwh: '1.1', avg_temp_ida: '44.0', avg_flow: '10.0', readings_count: 3 },
          { hour: 9, avg_kwh: '1.5', avg_temp_ida: '45.0', avg_flow: '11.0', readings_count: 4 }
        ] }
      }
      if (sql.includes('ORDER BY calculated_kwh DESC LIMIT 5')) {
        return { rows: [
          { time: new Date().toISOString(), kwh: '2.3', gas_m3: '0.12', temperature_ida: '46.0', temperature_retorno: '34.0', flow_rate_lpm: '12.0' }
        ] }
      }
      if (sql.includes('GROUP BY DATE(time)')) {
        return { rows: [
          { date: new Date().toISOString(), total_kwh: '4.5', total_gas_m3: '0.22', avg_temp_ida: '44.0', avg_temp_retorno: '33.0', avg_flow: '10.0', readings_count: 10 }
        ] }
      }
      if (sql.includes('FROM user_profiles')) {
        return { rows: [
          { id: 1, email: 'a@b.com', full_name: 'Alice', role: 'admin', can_access_device_id: 1, created_at: new Date().toISOString() },
          { id: 2, email: 'c@d.com', full_name: 'Bob', role: 'user', can_access_device_id: 1, created_at: new Date().toISOString() }
        ] }
      }
      return { rows: [] }
    })
  }
}))

test('detectPeriod identifica períodos comuns', () => {
  expect(detectPeriod('hoje')).toBe(1)
  expect(detectPeriod('semana')).toBe(7)
  expect(detectPeriod('mês')).toBe(30)
})

test('getDeviceInfo retorna texto com configurações', async () => {
  const txt = await getDeviceInfo('u1', 1)
  expect(txt).toContain('INFORMAÇÕES DO DISPOSITIVO')
  expect(txt).toContain('CONFIGURAÇÕES DO DISPOSITIVO')
})

test('getSystemStats retorna estatísticas formatadas', async () => {
  const txt = await getSystemStats('u1', 1)
  expect(txt).toContain('ESTATÍSTICAS GERAIS DO SISTEMA')
})

test('getUserConsumptionData retorna contexto com gás total', async () => {
  const txt = await getUserConsumptionData('u1', 7, 1)
  expect(txt).toContain('GÁS TOTAL CONSUMIDO')
})

test('getHourlyData retorna resumo por hora', async () => {
  const txt = await getHourlyData('u1', 1, 1)
  expect(txt).toContain('DADOS POR HORA')
})

test('getPeakConsumption retorna picos', async () => {
  const txt = await getPeakConsumption('u1', 7, 1)
  expect(txt).toContain('PICOS DE CONSUMO')
})

test('getDailyData retorna consumo diário', async () => {
  const txt = await getDailyData('u1', 7, 1)
  expect(txt).toContain('CONSUMO DIÁRIO')
})

test('getUsersInfo retorna lista de usuários', async () => {
  const txt = await getUsersInfo('u1')
  expect(txt).toContain('USUÁRIOS DO SISTEMA')
})