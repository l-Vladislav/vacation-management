import { beforeEach, describe, expect, it } from 'vitest'
import type { AuthUser } from '../src/auth/auth-user'
import { roles } from '../src/entities/role'
import { statuses } from '../src/entities/status'
import { ConflictError, ForbiddenError, ValidationError } from '../src/errors'
import { VacationService } from '../src/services/vacation-service'
import { InMemoryRequests } from './in-memory-requests'

const alice: AuthUser = { id: 1, roleId: roles.requester }
const bob: AuthUser = { id: 2, roleId: roles.requester }
const victor: AuthUser = { id: 3, roleId: roles.validator }

let service: VacationService
let today: string

beforeEach(() => {
  today = '2026-12-07'
  service = new VacationService(new InMemoryRequests(), () => today)
})

const submit = (user: AuthUser, startDate: string, endDate: string) =>
  service.create(user, { startDate, endDate })

describe('business rules', () => {
  it('1. end date must be on or after the start date, one day is allowed', async () => {
    await expect(submit(alice, '2026-12-10', '2026-12-09')).rejects.toThrow(ValidationError)
    await expect(submit(alice, '2026-12-10', '2026-12-10')).resolves.toMatchObject({
      statusId: statuses.pending,
    })
  })

  it('2. no overlapping active requests for the same user', async () => {
    await submit(alice, '2026-12-10', '2026-12-15')
    await expect(submit(alice, '2026-12-15', '2026-12-20')).rejects.toThrow(ConflictError)
    await expect(submit(bob, '2026-12-10', '2026-12-15')).resolves.toBeDefined()
  })

  it('3. no requests in the past', async () => {
    await expect(submit(alice, '2026-12-06', '2026-12-10')).rejects.toThrow(
      'A vacation cannot start in the past',
    )
  })

  it('submitted at least 3 working days ahead, Friday and Saturday are the weekend', async () => {
    expect(service.earliestStart()).toBe('2026-12-10')
    await expect(submit(alice, '2026-12-09', '2026-12-09')).rejects.toThrow(ValidationError)
    await expect(submit(alice, '2026-12-10', '2026-12-10')).resolves.toBeDefined()

    today = '2026-12-10'
    await expect(submit(bob, '2026-12-14', '2026-12-14')).rejects.toThrow(ValidationError)
    await expect(submit(bob, '2026-12-15', '2026-12-15')).resolves.toBeDefined()
  })

  it('only requesters submit requests', async () => {
    await expect(submit(victor, '2026-12-10', '2026-12-10')).rejects.toThrow(ForbiddenError)
  })
})
