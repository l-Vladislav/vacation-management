import type { CommonEvent } from 'commoneventframework/dist/types/commonEvent'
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

export async function authenticate(event: CommonEvent): Promise<AuthUser> {
  const token = readSession(event)
  if (!token) throw new UnauthorizedError('Please log in')
  return getTokens().verify(token)
}
