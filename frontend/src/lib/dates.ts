export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

const dayMs = 24 * 60 * 60 * 1000

const toIso = (date: Date) => date.toISOString().slice(0, 10)

export function addDays(iso: string, days: number): string {
  return toIso(new Date(Date.parse(iso) + days * dayMs))
}

export function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / dayMs
}

export function addMonths(iso: string, months: number): string {
  const date = new Date(iso)
  date.setUTCMonth(date.getUTCMonth() + months, 1)
  return toIso(date)
}

const sundayOf = (iso: string) => addDays(iso, -new Date(iso).getUTCDay())

export function weekDays(iso: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(sundayOf(iso), i))
}

export function monthWeeks(iso: string): string[][] {
  const month = iso.slice(0, 7)
  const weeks: string[][] = []
  for (let day = sundayOf(`${month}-01`); day.slice(0, 7) <= month; day = addDays(day, 7)) {
    weeks.push(weekDays(day))
  }
  return weeks
}
