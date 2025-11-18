import { startMqttClient, getMqttClient, getLastStatusForDevice, getActiveErrorForDevice, getActiveStatusErrors, getRecentStatusErrors, deleteRecentStatusError } from '../mqttService'

const handlers: Record<string, Function[]> = {}

jest.mock('mqtt', () => ({
  connect: () => ({
    subscribe: jest.fn((topic: string, cb: Function) => cb(undefined)),
    on: (ev: string, fn: Function) => { (handlers[ev] = handlers[ev] || []).push(fn) }
  })
}))

jest.mock('../databaseService', () => ({
  saveTelemetryData: jest.fn(async () => true),
  saveAlert: jest.fn(async () => true),
  updateDeviceHeartbeat: jest.fn(async () => true)
}))

jest.mock('../alertEvaluationService', () => ({
  evaluateAlertRules: jest.fn(async () => true)
}))

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: { query: jest.fn(async () => ({ rows: [{ id: 1 }] })) }
}))

function emit(ev: string, ...args: any[]) {
  (handlers[ev] || []).forEach((fn) => fn(...args))
}

test('startMqttClient inicia e processa telemetria e status', async () => {
  startMqttClient()
  emit('connect')
  const client = getMqttClient()
  expect(client).toBeTruthy()

  const telemetry = JSON.stringify({ temperatura_ida: 44.5, temperatura_volta: 33.2, vazao_lpm: 11.1, energy_kwh: 1.2, gas_m3: 0.3 })
  await emit('message', 'comgas/prototype/uuid-1/telemetry', Buffer.from(telemetry))
  const statusPayload = JSON.stringify({ status: 'error', sensor_id: 'temp', error: 'timeout_sensor' })
  await emit('message', 'comgas/prototype/uuid-1/status', Buffer.from(statusPayload))
  const okPayload = JSON.stringify({ status: 'ok' })
  await emit('message', 'comgas/prototype/uuid-1/status', Buffer.from(okPayload))

  const last = getLastStatusForDevice('uuid-1')
  expect(last?.payload.status).toBe('ok')
  const active = getActiveErrorForDevice('uuid-1')
  expect(active).toBeNull()
  const recent = getRecentStatusErrors()
  expect(recent.length).toBeGreaterThanOrEqual(1)
  const removed = deleteRecentStatusError(recent[0].id)
  expect(removed).toBe(true)
  const list = getActiveStatusErrors()
  expect(Array.isArray(list)).toBe(true)
})

test('handlers de erro e fechamento são chamados', async () => {
  startMqttClient()
  emit('error', new Error('fail'))
  emit('close')
  emit('message', 'comgas/prototype/uuid-2/status', Buffer.from(JSON.stringify({ status: 'error', error: 'timeout_sensor', sensor_id: 'f1' })))
  const act = getActiveStatusErrors()
  expect(act.length).toBeGreaterThanOrEqual(1)
})

test('telemetria falha não quebra o fluxo', async () => {
  const db: any = await import('../databaseService')
  db.saveTelemetryData.mockResolvedValueOnce(false)
  startMqttClient()
  const telemetry = JSON.stringify({ energia_kwh: 1.0, gas_m3: 0.1 })
  await emit('message', 'comgas/prototype/uuid-3/telemetry', Buffer.from(telemetry))
  expect(getLastStatusForDevice('uuid-3')).toBeNull()
})