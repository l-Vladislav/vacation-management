const dayMs = 24 * 60 * 60 * 1000

export function countDays(startDate: string, endDate: string): number {
  return (Date.parse(endDate) - Date.parse(startDate)) / dayMs + 1
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10)
}

const weekendDays = [5, 6] // Friday and Saturday, the weekend in Israel

export function addWorkingDays(date: string, days: number): string {
  let result = date
  for (let added = 0; added < days;) {
    result = addDays(result, 1)
    if (!weekendDays.includes(new Date(result).getUTCDay())) added++
  }
  return result
}

const companyTimeZone = 'Asia/Jerusalem'

export function today(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: companyTimeZone }).format(new Date())
}
