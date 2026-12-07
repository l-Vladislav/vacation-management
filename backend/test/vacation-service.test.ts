import { beforeEach, describe, expect, it } from 'vitest'
import type { AuthUser } from '../src/auth/auth-user'
import { roles } from '../src/entities/role'
import { statuses } from '../src/entities/status'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../src/errors'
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

    const next = await submit(alice, '2026-12-16', '2026-12-17')
    await expect(
      service.update(alice, next.id, { startDate: '2026-12-14', endDate: '2026-12-17' }),
    ).rejects.toThrow(ConflictError)

    await service.cancel(alice, next.id)
    await expect(submit(alice, '2026-12-16', '2026-12-17')).resolves.toBeDefined()
  })

  it('3. no requests in the past', async () => {
    await expect(submit(alice, '2026-12-06', '2026-12-10')).rejects.toThrow(
      'A vacation cannot start in the past',
    )
    const request = await submit(alice, '2026-12-10', '2026-12-10')
    await expect(
      service.update(alice, request.id, { startDate: '2026-12-06', endDate: '2026-12-10' }),
    ).rejects.toThrow('A vacation cannot start in the past')
  })

  it('submitted at least 3 working days ahead, Friday and Saturday are the weekend', async () => {
    expect(service.earliestStart()).toBe('2026-12-10')
    await expect(submit(alice, '2026-12-09', '2026-12-09')).rejects.toThrow(ValidationError)
    await expect(submit(alice, '2026-12-10', '2026-12-10')).resolves.toBeDefined()

    today = '2026-12-10'
    await expect(submit(bob, '2026-12-14', '2026-12-14')).rejects.toThrow(ValidationError)
    await expect(submit(bob, '2026-12-15', '2026-12-15')).resolves.toBeDefined()
  })

  it('4. only the owner edits or cancels, and only while pending', async () => {
    const request = await submit(alice, '2026-12-10', '2026-12-11')
    await expect(service.cancel(bob, request.id)).rejects.toThrow(ForbiddenError)
    await expect(
      service.update(bob, request.id, { startDate: '2026-12-12', endDate: '2026-12-12' }),
    ).rejects.toThrow(ForbiddenError)
    await expect(
      service.update(alice, request.id, { startDate: '2026-12-11', endDate: '2026-12-12' }),
    ).resolves.toMatchObject({ startDate: '2026-12-11', endDate: '2026-12-12' })

    await expect(service.cancel(alice, request.id)).resolves.toMatchObject({
      statusId: statuses.cancelled,
    })
    await expect(service.cancel(alice, request.id)).rejects.toThrow(ConflictError)
    await expect(
      service.update(alice, request.id, { startDate: '2026-12-12', endDate: '2026-12-12' }),
    ).rejects.toThrow(ConflictError)
    await expect(service.cancel(alice, 99)).rejects.toThrow(NotFoundError)

    const approved = await submit(alice, '2026-12-14', '2026-12-14')
    await service.approve(victor, approved.id)
    await expect(service.cancel(alice, approved.id)).rejects.toThrow(ConflictError)
  })

  it('5. a rejection needs a comment', async () => {
    const request = await submit(alice, '2026-12-10', '2026-12-11')
    await expect(service.reject(victor, request.id, '  ')).rejects.toThrow(ValidationError)
    await expect(service.reject(victor, request.id, ' Release week ')).resolves.toMatchObject({
      statusId: statuses.rejected,
      comment: 'Release week',
      decidedById: victor.id,
    })
  })

  it('6. only validators approve, reject or list all requests, and only pending ones', async () => {
    const request = await submit(alice, '2026-12-10', '2026-12-11')
    await expect(service.approve(bob, request.id)).rejects.toThrow(ForbiddenError)
    await expect(service.reject(alice, request.id, 'No')).rejects.toThrow(ForbiddenError)
    await expect(service.list(alice, { page: 1 })).rejects.toThrow(ForbiddenError)

    await expect(service.approve(victor, request.id)).resolves.toMatchObject({
      statusId: statuses.approved,
      decidedById: victor.id,
    })
    await expect(service.reject(victor, request.id, 'Too late')).rejects.toThrow(ConflictError)
    await expect(service.approve(victor, 99)).rejects.toThrow(NotFoundError)
  })

  it('only requesters submit requests', async () => {
    await expect(submit(victor, '2026-12-10', '2026-12-10')).rejects.toThrow(ForbiddenError)
  })
})
