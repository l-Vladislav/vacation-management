import { describe, expect, it } from 'vitest'
import { addWorkingDays } from '../src/services/dates'

describe('dates', () => {
  it('adds working days, skipping Friday and Saturday, across the new year', () => {
    expect(addWorkingDays('2026-12-07', 3)).toBe('2026-12-10')
    expect(addWorkingDays('2026-12-10', 3)).toBe('2026-12-15')
    expect(addWorkingDays('2026-12-30', 3)).toBe('2027-01-04')
  })
})
