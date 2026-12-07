import { z } from 'zod'

const date = (name: string) => z.iso.date({ error: `${name} must be a date in YYYY-MM-DD format` })

export const loginSchema = z.object({
  email: z.string({ error: 'Email is required' }).min(1, { error: 'Email is required' }),
  password: z.string({ error: 'Password is required' }).min(1, { error: 'Password is required' }),
})

export const requestSchema = z.object({
  startDate: date('Start date'),
  endDate: date('End date'),
  reason: z.string().max(500, { error: 'Reason is limited to 500 characters' }).optional(),
})
