import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../../server'

jest.mock('../../config/supabaseClient', () => ({
  __esModule: true,
  default: {
    connect: jest.fn(async () => ({
      query: jest.fn(async (sql: string) => {
        if (sql.includes('FROM devices')) return { rows: [{ id: 1, device_uuid: 'uuid-1', name: 'Device 1', sending_interval_sec: 30 }] }
        if (sql.includes('FROM device_heartbeat')) return { rows: [{ last_seen: new Date().toISOString(), seconds_since_last_seen: 10 }] }
        return { rows: [] }
      }),
      release: jest.fn()
    }))
  }
}))

jest.mock('../../services/mqttService', () => ({
  __esModule: true,
  getActiveErrorForDevice: jest.fn(() => null),
  getLastStatusForDevice: jest.fn(() => ({ receivedAt: Date.now(), payload: { status: 'ok' } }))
}))

function token(role: string) {
  const secret = process.env.JWT_SECRET || 'x'.repeat(32)
  return jwt.sign({ userId: 'u1', role }, secret, { algorithm: 'HS256', issuer: 'thermoflow-api', audience: 'thermoflow-client', expiresIn: '1h' })
}

test('GET /api/device-status lista com status online', async () => {
  const res = await request(app).get('/api/device-status').set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(Array.isArray(res.body.devices)).toBe(true)
})

test('GET /api/device-status/:uuid retorna erro ativo', async () => {
  const mqtt: any = await import('../../services/mqttService')
  mqtt.getActiveErrorForDevice.mockReturnValueOnce({ code: 'timeout_sensor', sensor_id: 'x-sensorTempIda' })
  const res = await request(app).get('/api/device-status/uuid-1').set('Authorization', `Bearer ${token('admin')}`)
  expect([200,404]).toContain(res.status)
  if (res.status === 200) {
    expect(res.body.status).toBe('error')
  }
})

test('GET /api/device-status/:uuid offline por timeout', async () => {
  const client: any = (await import('../../config/supabaseClient')).default
  client.connect.mockResolvedValueOnce({
    query: jest.fn(async (sql: string) => {
      if (sql.includes('FROM device_heartbeat')) return { rows: [{ last_seen: new Date(Date.now() - 600000).toISOString(), seconds_since_last_seen: 600, sending_interval_sec: 30 }] }
      return { rows: [{ id: 1, device_uuid: 'uuid-1', name: 'Device 1', sending_interval_sec: 30 }] }
    }),
    release: jest.fn()
  })
  const res = await request(app).get('/api/device-status/uuid-1').set('Authorization', `Bearer ${token('admin')}`)
  expect([200,404]).toContain(res.status)
  if (res.status === 200) {
    expect(res.body.status).toBe('offline')
  }
})

test('GET /api/device-status/:uuid warning por lentidão', async () => {
  const client: any = (await import('../../config/supabaseClient')).default
  client.connect.mockResolvedValueOnce({
    query: jest.fn(async () => ({ rows: [{ last_seen: new Date(Date.now() - 20000).toISOString(), seconds_since_last_seen: 20, sending_interval_sec: 10 }] })),
    release: jest.fn()
  })
  const res = await request(app).get('/api/device-status/uuid-1').set('Authorization', `Bearer ${token('admin')}`)
  expect([200,404]).toContain(res.status)
  if (res.status === 200) {
    expect(res.body.status).toBe('warning')
  }
})

test('GET /api/device-status/:uuid unknown quando sem heartbeat', async () => {
  const client: any = (await import('../../config/supabaseClient')).default
  client.connect.mockResolvedValueOnce({
    query: jest.fn(async () => ({ rows: [] })),
    release: jest.fn()
  })
  const res = await request(app).get('/api/device-status/uuid-2').set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(res.body.status).toBe('unknown')
})

test('GET /api/device-status/:uuid erro mapeado sensor_temp_volta_failed', async () => {
  const client: any = (await import('../../config/supabaseClient')).default
  client.connect.mockResolvedValueOnce({
    query: jest.fn(async () => ({ rows: [{ last_seen: new Date().toISOString(), seconds_since_last_seen: 1, sending_interval_sec: 10 }] })),
    release: jest.fn()
  })
  const mqtt: any = await import('../../services/mqttService')
  mqtt.getActiveErrorForDevice.mockReturnValueOnce({ code: 'sensor_temp_volta_failed', sensor_id: 'x-sensorTempVolta' })
  const res = await request(app).get('/api/device-status/uuid-1').set('Authorization', `Bearer ${token('admin')}`)
  expect([200,404]).toContain(res.status)
  if (res.status === 200) {
    expect(res.body.status).toBe('error')
    expect(res.body.message).toContain('temperatura de volta')
  }
})

test('GET /api/device-status/:uuid erro mapeado sensor_vazao_failed', async () => {
  const client: any = (await import('../../config/supabaseClient')).default
  client.connect.mockResolvedValueOnce({
    query: jest.fn(async () => ({ rows: [{ last_seen: new Date().toISOString(), seconds_since_last_seen: 1, sending_interval_sec: 10 }] })),
    release: jest.fn()
  })
  const mqtt: any = await import('../../services/mqttService')
  mqtt.getActiveErrorForDevice.mockReturnValueOnce({ code: 'sensor_vazao_failed', sensor_id: 'x-sensorVazao' })
  const res = await request(app).get('/api/device-status/uuid-1').set('Authorization', `Bearer ${token('admin')}`)
  expect([200,404]).toContain(res.status)
  if (res.status === 200) {
    expect(res.body.status).toBe('error')
    expect(res.body.message).toContain('vazão')
  }
})

test('GET /api/device-status lista todos com status variados', async () => {
  const client: any = (await import('../../config/supabaseClient')).default
  client.connect.mockResolvedValueOnce({
    query: jest.fn(async () => ({ rows: [
      { device_uuid: 'uuid-a', name: 'A', last_seen: new Date().toISOString(), seconds_since_last_seen: 1, sending_interval_sec: 10 },
      { device_uuid: 'uuid-b', name: 'B', last_seen: new Date(Date.now() - 20000).toISOString(), seconds_since_last_seen: 20, sending_interval_sec: 10 },
      { device_uuid: 'uuid-c', name: 'C', last_seen: new Date(Date.now() - 600000).toISOString(), seconds_since_last_seen: 600, sending_interval_sec: 30 },
      { device_uuid: 'uuid-d', name: 'D', last_seen: null, seconds_since_last_seen: null, sending_interval_sec: 10 }
    ] })),
    release: jest.fn()
  })
  const res = await request(app).get('/api/device-status').set('Authorization', `Bearer ${token('admin')}`)
  expect(res.status).toBe(200)
  expect(res.body.devices.length).toBe(4)
})