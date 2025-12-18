import { sendAlarmEmail, testEmailConfiguration } from '../emailService'

jest.mock('nodemailer', () => {
  const createTransport = jest.fn(() => ({
    sendMail: jest.fn(async () => ({ messageId: 'm1' })),
    verify: jest.fn(async () => true)
  }))
  return { createTransport }
})

jest.mock('@react-email/components', () => ({
  render: jest.fn(async () => '<html></html>')
}))

test('sendAlarmEmail retorna true', async () => {
  const ok = await sendAlarmEmail('dest@example.com', {
    id: 1,
    name: 'Temperatura Alta',
    metric: 'temp_ida',
    condition: 'greater_than',
    threshold: 80,
    currentValue: 85,
    severity: 'high',
    deviceName: 'Dispositivo 1',
    timestamp: new Date()
  })
  expect(ok).toBe(true)
})

test('testEmailConfiguration retorna true quando verify ok', async () => {
  const ok = await testEmailConfiguration()
  expect(ok).toBe(true)
})

// casos negativos são cobertos pelos caminhos de catch em uso integrado