import { priceConfigSchema, createAlertRuleSchema } from '../validationSchemas'

test('priceConfigSchema aceita preço positivo', () => {
  const data = priceConfigSchema.parse({ gasPricePerM3: 7.5 })
  expect(data.gasPricePerM3).toBe(7.5)
})

test('priceConfigSchema rejeita preço inválido', () => {
  expect(() => priceConfigSchema.parse({ gasPricePerM3: -1 })).toThrow()
})

test('createAlertRuleSchema aceita regra mínima válida', () => {
  const rule = createAlertRuleSchema.parse({
    name: 'Regra',
    metric: 'temperature_ida',
    condition: 'greater_than',
    threshold_value: 70,
    severity: 'high',
    enabled: true,
    deviceId: 1
  })
  expect(rule.enabled).toBe(true)
})