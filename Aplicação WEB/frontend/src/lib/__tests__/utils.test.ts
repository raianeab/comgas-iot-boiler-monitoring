import { cn } from '../utils'

test('cn merges class names', () => {
  const result = cn('p-2', 'text-sm')
  expect(result).toContain('p-2')
  expect(result).toContain('text-sm')
})