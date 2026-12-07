import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string({ error: 'Email is required' }).min(1, { error: 'Email is required' }),
  password: z.string({ error: 'Password is required' }).min(1, { error: 'Password is required' }),
})
