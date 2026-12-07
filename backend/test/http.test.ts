import { describe, expect, it } from 'vitest'
import { getTokens } from '../src/app'
import { roles } from '../src/entities/role'
import { call } from './call'

describe('HTTP entry point', () => {
  it('answers 404 for unknown routes and hidden CEF built-ins', async () => {
    expect(await call('GET', '/nope')).toEqual({ status: 404, body: { error: 'Route not found' } })
    expect((await call('GET', '/context')).status).toBe(404)
  })

  it('accepts the scheduled job only as a Lambda invoke, not over HTTP', async () => {
    expect(await call('PUT', '/jobs/reject-unanswered')).toEqual({
      status: 404,
      body: { error: 'Route not found' },
    })
  })

  it('refuses protected routes without a valid session', async () => {
    expect(await call('GET', '/auth/me')).toEqual({ status: 401, body: { error: 'Please log in' } })
    expect((await call('GET', '/auth/me', { cookie: 'session=forged' })).status).toBe(401)
  })

  it('answers 400 with the validation message before reaching the database', async () => {
    const cookie = `session=${getTokens().sign({ id: 1, roleId: roles.requester })}`
    const body = { startDate: '2026-13-01', endDate: '2026-12-20' }
    expect(await call('POST', '/requests', { cookie, body })).toEqual({
      status: 400,
      body: { error: 'Start date must be a date in YYYY-MM-DD format' },
    })
  })
})
