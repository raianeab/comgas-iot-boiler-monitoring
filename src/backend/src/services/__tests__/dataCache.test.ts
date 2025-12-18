import cache, { cached, getCachedDeviceInfo, getCachedConsumptionData, getCachedSystemStats, invalidateCache } from '../dataCache'

test('cached retorna miss e depois hit', async () => {
  const key = 'k1'
  const fn = jest.fn(async () => 'v1')
  const v1 = await cached(key, fn, 1000)
  expect(v1).toBe('v1')
  const v2 = await cached(key, fn, 1000)
  expect(v2).toBe('v1')
  expect(fn).toHaveBeenCalledTimes(1)
})

test('cached respeita TTL curto', async () => {
  const key = 'k2'
  const fn = jest.fn(async () => 'v2')
  const v1 = await cached(key, fn, 10)
  expect(v1).toBe('v2')
  await new Promise(r => setTimeout(r, 20))
  const v2 = await cached(key, fn, 10)
  expect(fn).toHaveBeenCalledTimes(2)
})

test('helpers de cache usam TTLs distintos', async () => {
  const dev = await getCachedDeviceInfo('u1', async () => 'A')
  const cons = await getCachedConsumptionData('u1', 7, async () => 'B')
  const sys = await getCachedSystemStats('u1', async () => 'C')
  expect([dev, cons, sys].join(',')).toBe('A,B,C')
})

test('invalidateCache limpa entradas', async () => {
  await cached('k3', async () => 'x', 1000)
  invalidateCache()
  const fn = jest.fn(async () => 'y')
  const v = await cached('k3', fn, 1000)
  expect(v).toBe('y')
})