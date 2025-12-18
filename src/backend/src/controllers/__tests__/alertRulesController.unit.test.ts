import { getAlertRules, createAlertRule, updateAlertRule, deleteAlertRule, toggleAlertRule } from '../alertRulesController'

jest.mock('../../utils/dbHelpers', () => ({
  __esModule: true,
  getUserDeviceIdOrDefault: jest.fn(async () => 1)
}))

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async (sql: string, params: any[]) => {
      if (sql.includes('FROM alert_rules') && sql.includes('SELECT')) {
        return { rows: [{ id: 1, device_id: 1, name: 'Regra', metric: 'temp_ida', condition: 'greater_than', threshold_value: 70, severity: 'high' }] }
      }
      if (sql.startsWith('INSERT INTO alert_rules')) {
        return { rows: [{ id: 2 }] }
      }
      if (sql.startsWith('UPDATE alert_rules') && sql.includes('WHERE id')) {
        if (String(params[9]) === '999') return { rows: [] }
        return { rows: [{ id: params[9], is_active: params[8] }] }
      }
      if (sql.startsWith('DELETE FROM alert_rules')) {
        if (String(params[0]) === '9999') return { rows: [] }
        return { rows: [{ id: params[0] }] }
      }
      return { rows: [] }
    })
  }
}))

function mkRes() {
  const res: any = { status: jest.fn(() => res), json: jest.fn(() => res) }
  return res
}









test('updateAlertRule 200 para admin', async () => {
  const req: any = { user: { userId: 'u1', role: 'engenheiro' }, params: { id: '2' }, body: { name: 'Atual', metric: 'temp_retorno', condition: 'less_than', threshold_value: 40, severity: 'medium', is_active: true } }
  const res = mkRes()
  const next = jest.fn()
  await updateAlertRule(req, res, next)
  expect(res.status).toHaveBeenCalledWith(200)
})




test('deleteAlertRule 200', async () => {
  const req: any = { user: { userId: 'u1', role: 'engenheiro' }, params: { id: '2' } }
  const res = mkRes()
  const next = jest.fn()
  await deleteAlertRule(req, res, next)
  expect(res.status).toHaveBeenCalledWith(200)
})




test('toggleAlertRule 200', async () => {
  const req: any = { user: { userId: 'u1', role: 'engenheiro' }, params: { id: '2' }, body: { is_active: false } }
  const res = mkRes()
  const next = jest.fn()
  await toggleAlertRule(req, res, next)
  expect(res.status).toHaveBeenCalledWith(200)
})