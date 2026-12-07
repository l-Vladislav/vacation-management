import { z } from 'zod'
import { statuses } from '../entities/status'

const date = (name: string) => z.iso.date({ error: `${name} must be a date in YYYY-MM-DD format` })

export const rangeSchema = z.object({ from: date('"from"'), to: date('"to"') })

export const riskSchema = z.object({
  startDate: date('Start date'),
  endDate: date('End date'),
  substituteId: z.coerce
    .number({ error: 'Invalid substitute' })
    .int({ error: 'Invalid substitute' })
    .positive({ error: 'Invalid substitute' })
    .optional(),
})

export const loginSchema = z.object({
  email: z.string({ error: 'Email is required' }).min(1, { error: 'Email is required' }),
  password: z.string({ error: 'Password is required' }).min(1, { error: 'Password is required' }),
})

export const requestSchema = z.object({
  startDate: date('Start date'),
  endDate: date('End date'),
  reason: z
    .string()
    .max(500, { error: 'Reason is limited to 500 characters' })
    .nullable()
    .optional(),
  substituteId: z
    .number({ error: 'Invalid substitute' })
    .int({ error: 'Invalid substitute' })
    .positive({ error: 'Invalid substitute' })
    .nullable()
    .optional(),
})

export const rejectSchema = z.object({
  comment: z.string().max(500, { error: 'Comment is limited to 500 characters' }).optional(),
})

export const listSchema = z.object({
  statusId: z.coerce
    .number({ error: 'Unknown status' })
    .pipe(z.literal(Object.values(statuses), { error: 'Unknown status' }))
    .optional(),
  userId: z.coerce
    .number({ error: 'Invalid user' })
    .int({ error: 'Invalid user' })
    .positive({ error: 'Invalid user' })
    .optional(),
  page: z.coerce
    .number({ error: 'Invalid page' })
    .int({ error: 'Invalid page' })
    .min(1, { error: 'Invalid page' })
    .default(1),
})
