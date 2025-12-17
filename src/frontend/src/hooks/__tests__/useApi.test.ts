import { renderHook, act } from '@testing-library/react'
import { useApi } from '../useApi'

test('useApi executa com sucesso e atualiza estado', async () => {
  const apiFn = async (x: number) => x + 1
  const onSuccess = vi.fn()
  const { result } = renderHook(() => useApi(apiFn, { onSuccess }))
  await act(async () => {
    const out = await result.current.execute(1)
    expect(out).toBe(2)
  })
  expect(result.current.loading).toBe(false)
  expect(result.current.error).toBeNull()
  expect(result.current.data).toBe(2)
  expect(onSuccess).toHaveBeenCalledWith(2)
})

test('useApi trata erro e atualiza estado', async () => {
  const apiFn = async () => { throw new Error('falhou') }
  const onError = vi.fn()
  const { result } = renderHook(() => useApi(apiFn, { onError }))
  await act(async () => {
    try {
      await result.current.execute()
    } catch {}
  })
  expect(result.current.loading).toBe(false)
  expect(result.current.error).toBe('falhou')
  expect(onError).toHaveBeenCalledWith('falhou')
})