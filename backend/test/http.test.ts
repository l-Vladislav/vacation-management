import { describe, expect, it } from 'vitest'
import { call } from './call'

describe('HTTP entry point', () => {
  it('answers 404 for unknown routes and hidden CEF built-ins', async () => {
    expect(await call('GET', '/nope')).toEqual({ status: 404, body: { error: 'Route not found' } })
    expect((await call('GET', '/context')).status).toBe(404)
  })
})
