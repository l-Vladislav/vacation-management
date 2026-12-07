import type { CommonEvent } from 'commoneventframework/dist/types/commonEvent'
import { getTokens } from '../app'
import { z } from 'zod'
import type { AuthUser } from '../auth/auth-user'
import { UnauthorizedError, ValidationError } from '../errors'
import { readSession } from './session-cookie'

export function readJson(event: CommonEvent): unknown {
  if (!event.body) return {}
  try {
    return JSON.parse(event.body)
  } catch {
    throw new ValidationError('Invalid JSON body')
  }
}

const idSchema = z
  .string({ error: 'Invalid id' })
  .regex(/^[1-9]\d{0,8}$/, { error: 'Invalid id' })
  .transform(Number)

export function readId(event: CommonEvent): number {
  return idSchema.parse(event.pathParameters?.id)
}

export async function authenticate(event: CommonEvent): Promise<AuthUser> {
  const token = readSession(event)
  if (!token) throw new UnauthorizedError('Please log in')
  return getTokens().verify(token)
}
