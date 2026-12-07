const dayMs = 24 * 60 * 60 * 1000

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10)
}

const companyTimeZone = 'Asia/Jerusalem'

export function today(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: companyTimeZone }).format(new Date())
}
