import * as charts from '../chartDataService'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string) => {
      if (sql.includes('AVG(temperature_ida)')) {
        return { rows: [{ date: new Date().toISOString(), avg_temp_ida: '70.1', avg_temp_retorno: '50.2' }] }
      }
      if (sql.includes('SUM(calculated_kwh)')) {
        return { rows: [{ date: new Date().toISOString(), total_energy: '10.5', total_gas: '2.3' }] }
      }
      if (sql.includes('EXTRACT(HOUR')) {
        return { rows: [{ hour: 10, avg_flow: '15.7' }] }
      }
      if (sql.includes('FROM alerts')) {
        return { rows: [{ severity: 'high', count: '3' }, { severity: 'low', count: '1' }] }
      }
      return { rows: [] }
    })
  }
}))

test('detectAndGenerateChart temperatura', async () => {
  const res = await charts.detectAndGenerateChart('Plote um gráfico de temperatura', 1)
  expect(res?.chartType).toBe('line')
  expect(res?.data.datasets[0].data.length).toBeGreaterThan(0)
})

test('detectAndGenerateChart consumo', async () => {
  const res = await charts.detectAndGenerateChart('Mostre gráfico de consumo de energia e gás', 1)
  expect(res?.chartType).toBe('bar')
})

test('detectAndGenerateChart vazão', async () => {
  const res = await charts.detectAndGenerateChart('Quero gráfico de vazão', 1)
  expect(res?.chartType).toBe('area')
})

test('detectAndGenerateChart alertas', async () => {
  const res = await charts.detectAndGenerateChart('Plote alertas por severidade', 1)
  expect(res?.chartType).toBe('pie')
  expect(res?.data.datasets[0].data.reduce((a, b) => a + b, 0)).toBe(4)
})