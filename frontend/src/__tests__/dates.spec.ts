import { describe, expect, it } from 'vitest'
import { addMonths, monthWeeks } from '@/lib/dates'

describe('calendar dates', () => {
  it('builds whole Sunday-to-Saturday weeks around a month', () => {
    const november = monthWeeks('2026-11-15')
    expect(november.map((week) => week[0])).toEqual([
      '2026-11-01',
      '2026-11-08',
      '2026-11-15',
      '2026-11-22',
      '2026-11-29',
    ])
    expect(november[4]?.[6]).toBe('2026-12-05')
    expect(monthWeeks('2026-02-10')).toHaveLength(4)
  })

  it('moves between months across the new year', () => {
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-01')
    expect(addMonths('2027-01-31', -1)).toBe('2026-12-01')
  })
})
