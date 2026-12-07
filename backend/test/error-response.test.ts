import { describe, expect, it, vi } from 'vitest'
import { ConflictError } from '../src/errors'
import { toErrorResponse } from '../src/http/error-response'

const read = (error: unknown) => {
  const response = toErrorResponse(error)
  return { status: response.statusCode, body: JSON.parse(String(response.body)) }
}

describe('toErrorResponse', () => {
  it('maps a known error to its status and message', () => {
    expect(read(new ConflictError('Overlap'))).toEqual({ status: 409, body: { error: 'Overlap' } })
  })

  it('hides unexpected errors behind 500', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(read(new Error('secret'))).toEqual({
      status: 500,
      body: { error: 'Internal server error' },
    })
  })
})
