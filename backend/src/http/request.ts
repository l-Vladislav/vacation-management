import type { CommonEvent } from 'commoneventframework/dist/types/commonEvent'
import { z } from 'zod'
import { getTokens } from '../app'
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

export function readQuery(event: CommonEvent): Record<string, string> {
  const query: Record<string, string> = {}
  for (const [key, value] of Object.entries(event.queryStringParameters ?? {})) {
    if (!value) continue
    try {
      // CEF passes query values without URL decoding.
      query[key] = decodeURIComponent(value.replace(/\+/g, ' '))
    } catch {
      throw new ValidationError('Invalid query string')
    }
  }
  return query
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
