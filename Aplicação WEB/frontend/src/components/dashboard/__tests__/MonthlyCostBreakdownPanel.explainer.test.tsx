import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MonthlyCostBreakdownPanel } from '../MonthlyCostBreakdownPanel'

const API_URL = 'http://localhost:3000'

describe('MonthlyCostBreakdownPanel – Análise Automática', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.includes('/api/monthly-estimate')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({
          projection: { monthlyCost: 11068.9 },
          average: { dailyGas: 73.793 },
          prices: { gasPricePerM3: 5 },
          totalDaysInMonth: 30,
          dailyCosts: [
            { date: new Date().toISOString(), gas: 2.1, cost: 10 },
          ]
        }) }) as any
      }
      if (url.includes('/api/cost-analysis/efficiency')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ comparison: { totals: { cost: 1000, gas: 50 }, gasPriceWeighted: 5 } }) }) as any
      }
      if (url.includes('/api/cost-analysis/historical')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ datasets: { primary: { series: [{ data: [{ periodStart: new Date().toISOString(), metrics: { gas: 2.1 } }] }] } } }) }) as any
      }
      if (url.includes('/api/cost-analysis/breakdown')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ byPeriodOfDay: [], byDayOfWeek: [] }) }) as any
      }
      if (url.includes('/api/chatbot/message')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ reply: 'Texto gerado de explicação automática.' }) }) as any
      }
      return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) }) as any
    }))
    localStorage.clear()
    vi.stubGlobal('import.meta', { env: { VITE_API_URL: API_URL } } as any)
  })

  it('renderiza card de análise automática e popula com texto gerado', async () => {
    const qc = new QueryClient()
    render(
      <QueryClientProvider client={qc}>
        <MonthlyCostBreakdownPanel />
      </QueryClientProvider>
    )
    expect(screen.getByText('Análise Automática')).toBeDefined()
    await waitFor(() => {
      expect(screen.getByText('Texto gerado de explicação automática.')).toBeDefined()
    })
  })
})

