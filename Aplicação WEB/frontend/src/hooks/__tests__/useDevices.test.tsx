import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { useDevices, useDeviceConfig } from '../useDevices'
import * as api from '../../services/api'

vi.spyOn(api.devicesAPI, 'getAll').mockResolvedValue([{ id: 1 }])
vi.spyOn(api.devicesAPI, 'getConfig').mockResolvedValue({ deviceId: '1', cfg: true })

function wrapper({ children }: any) {
  const qc = new QueryClient()
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

test('useDevices busca lista de dispositivos', async () => {
  const { result } = renderHook(() => useDevices(), { wrapper })
  await waitFor(() => expect(result.current.data).toEqual([{ id: 1 }]))
})

test('useDeviceConfig só executa quando deviceId existe', async () => {
  const { result: idle } = renderHook(() => useDeviceConfig(''), { wrapper })
  expect(idle.current.isFetched).toBe(false)
  const { result } = renderHook(() => useDeviceConfig('1'), { wrapper })
  await waitFor(() => expect(result.current.data).toEqual({ deviceId: '1', cfg: true }))
})