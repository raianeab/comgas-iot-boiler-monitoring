import { analyzeWeatherImpact, formatWeatherForChatbot, WeatherData, WeatherForecast } from '../weatherService'

const currentCold: WeatherData = {
  temperature: 12,
  feelsLike: 10,
  humidity: 85,
  pressure: 1015,
  description: 'nublado',
  windSpeed: 5,
  cloudiness: 80,
  city: 'São Paulo',
  timestamp: new Date()
}

const forecast3: WeatherForecast[] = [
  { date: new Date(), tempMin: 12, tempMax: 20, description: 'nublado', humidity: 70, precipitation: 60 },
  { date: new Date(), tempMin: 14, tempMax: 22, description: 'nublado', humidity: 65, precipitation: 80 },
  { date: new Date(), tempMin: 16, tempMax: 24, description: 'nublado', humidity: 60, precipitation: 50 },
]

test('analyzeWeatherImpact com frio indica aumento de consumo e recomendações', () => {
  const res = analyzeWeatherImpact(currentCold, forecast3)
  expect(res.currentImpact).toContain('Temperatura baixa')
  expect(res.recommendations.length).toBeGreaterThan(0)
  expect(res.forecastImpact).toContain('ANÁLISE DOS PRÓXIMOS 3 DIAS')
})

test('formatWeatherForChatbot inclui cidade, impacto e previsão', () => {
  const text = formatWeatherForChatbot(currentCold, forecast3)
  expect(text).toContain('CLIMA E CONSUMO DE GÁS')
  expect(text).toContain('São Paulo')
  expect(text).toMatch(/PREVISÃO DETALHADA/)
})