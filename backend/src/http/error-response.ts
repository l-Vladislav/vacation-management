import { Response } from 'commoneventframework'
import { ZodError } from 'zod'
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../errors'

const statusByError = new Map<new (message?: string) => Error, number>([
  [ValidationError, 400],
  [UnauthorizedError, 401],
  [ForbiddenError, 403],
  [NotFoundError, 404],
  [ConflictError, 409],
])

export function toErrorResponse(error: unknown): Response {
  if (error instanceof ZodError) {
    return new Response(400, { error: error.issues[0]?.message ?? 'Invalid input' })
  }
  for (const [type, status] of statusByError) {
    if (error instanceof type) return new Response(status, { error: error.message })
  }
  console.error(error)
  return new Response(500, { error: 'Internal server error' })
}
