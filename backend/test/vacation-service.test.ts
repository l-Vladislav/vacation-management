import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '../src/auth/auth-user'
import { roles } from '../src/entities/role'
import { statuses } from '../src/entities/status'
import type { User } from '../src/entities/user'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../src/errors'
import { CoverageService } from '../src/services/coverage-service'
import { NotificationService, type Mail } from '../src/services/notification-service'
import { VacationService } from '../src/services/vacation-service'
import { InMemoryRequests } from './in-memory-requests'

const alice: AuthUser = { id: 1, roleId: roles.requester }
const bob: AuthUser = { id: 2, roleId: roles.requester }
const victor: AuthUser = { id: 3, roleId: roles.validator }
const carol: AuthUser = { id: 4, roleId: roles.requester }
const users = [
  { ...alice, name: 'Alice', departmentId: 1 },
  { ...bob, name: 'Bob', departmentId: 1 },
  { ...victor, name: 'Victor', departmentId: 2 },
  { ...carol, name: 'Carol', departmentId: 1 },
].map((u) => ({ ...u, email: `${u.name.toLowerCase()}@example.com` })) as User[]
const directory = {
  findById: async (id: number) => users.find((u) => u.id === id) ?? null,
  countRequesters: async (departmentId: number) =>
    users.filter((u) => u.roleId === roles.requester && u.departmentId === departmentId).length,
  findValidators: async () => users.filter((u) => u.roleId === roles.validator),
}

let service: VacationService
let coverage: CoverageService
let today: string
let sent: Mail[]
let mailFails: boolean

beforeEach(() => {
  today = '2026-12-07'
  const requests = new InMemoryRequests(users)
  coverage = new CoverageService(requests, directory)
  sent = []
  mailFails = false
  const mailer = {
    send: async (mail: Mail) => {
      if (mailFails) throw new Error('Mail server is down')
      sent.push(mail)
    },
  }
  const notifications = new NotificationService(directory, mailer)
  service = new VacationService(requests, directory, coverage, notifications, () => today)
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

describe('calendar', () => {
  it('shows pending and approved requests in the range, not rejected or cancelled ones', async () => {
    const approved = await submit(alice, '2026-12-10', '2026-12-12')
    await service.approve(victor, approved.id)
    await submit(bob, '2026-12-31', '2027-01-02')
    const rejected = await submit(bob, '2026-12-15', '2026-12-16')
    await service.reject(victor, rejected.id, 'No')
    const cancelled = await submit(alice, '2026-12-20', '2026-12-21')
    await service.cancel(alice, cancelled.id)
    await submit(alice, '2027-01-10', '2027-01-11')

    const result = await service.calendar(alice, '2026-12-01', '2026-12-31')
    expect(result.map((r) => [r.userId, r.statusId])).toEqual([
      [alice.id, statuses.approved],
      [bob.id, statuses.pending],
    ])
  })

  it('needs an ordered range of at most 62 days', async () => {
    await expect(service.calendar(alice, '2026-12-01', '2027-01-31')).resolves.toBeDefined()
    await expect(service.calendar(alice, '2026-12-01', '2027-02-01')).rejects.toThrow(
      ValidationError,
    )
    await expect(service.calendar(alice, '2026-12-02', '2026-12-01')).rejects.toThrow(
      ValidationError,
    )
  })
})

describe('requests with no decision', () => {
  it('cannot be approved once their start date comes, but can still be rejected', async () => {
    const due = await submit(alice, '2026-12-10', '2026-12-11')

    today = '2026-12-10'
    await expect(service.approve(victor, due.id)).rejects.toThrow(
      'A request cannot be approved on or after its start date',
    )
    await expect(service.reject(victor, due.id, 'Too late')).resolves.toMatchObject({
      statusId: statuses.rejected,
    })
  })

  it('are rejected automatically with a comment on their start date', async () => {
    const due = await submit(alice, '2026-12-10', '2026-12-11')
    const approved = await submit(bob, '2026-12-10', '2026-12-10')
    await service.approve(victor, approved.id)
    await submit(carol, '2026-12-14', '2026-12-14')

    today = '2026-12-10'
    expect(await service.rejectUnanswered()).toBe(1)
    expect(await service.listMine(alice)).toMatchObject([
      {
        id: due.id,
        statusId: statuses.rejected,
        comment: 'No decision before the start date',
        decidedById: null,
      },
    ])
    expect(await service.listMine(carol)).toMatchObject([{ statusId: statuses.pending }])
    expect(sent.at(-1)).toMatchObject({
      to: 'alice@example.com',
      subject: 'Your vacation request was rejected',
    })
  })
})

describe('own features', () => {
  it('a substitute is a colleague from the department who is not away on the same dates', async () => {
    const withSubstitute = (substituteId: number) =>
      service.create(alice, { startDate: '2026-12-10', endDate: '2026-12-11', substituteId })
    await expect(withSubstitute(alice.id)).rejects.toThrow(ValidationError)
    await expect(withSubstitute(victor.id)).rejects.toThrow(ValidationError)
    await submit(bob, '2026-12-11', '2026-12-12')
    await expect(withSubstitute(bob.id)).rejects.toThrow('Bob is on vacation on these dates')
    await expect(withSubstitute(carol.id)).resolves.toMatchObject({ substituteId: carol.id })
  })

  it('a department is at risk when more than half of it is off or the substitute is off', async () => {
    const absence = {
      userId: alice.id,
      departmentId: 1,
      startDate: '2026-12-10',
      endDate: '2026-12-12',
      substituteId: null,
    }
    expect(await coverage.risk(absence)).toMatchObject({ size: 3, maxOff: 1, atRisk: false })
    await expect(
      coverage.preview(alice, { startDate: '2026-12-10', endDate: '2027-02-10' }),
    ).rejects.toThrow(ValidationError)

    await submit(bob, '2026-12-12', '2026-12-14')
    expect(await coverage.risk(absence)).toMatchObject({ maxOff: 2, atRisk: true })
    await submit(carol, '2026-12-10', '2026-12-11')
    expect(await coverage.risk(absence)).toMatchObject({ maxOff: 2 })
    expect(await coverage.risk({ ...absence, substituteId: bob.id })).toMatchObject({
      substituteOff: true,
    })
  })

  it('only validators see the risk, computed with absences booked after the request', async () => {
    const request = await submit(alice, '2026-12-10', '2026-12-12')
    await submit(bob, '2026-12-12', '2026-12-14')
    const { items } = await service.list(victor, { page: 1 })
    expect(items.find((r) => r.id === request.id)?.risk).toMatchObject({ maxOff: 2, atRisk: true })
    const calendar = await service.calendar(alice, '2026-12-01', '2026-12-31')
    expect(calendar.every((r) => r.risk === null)).toBe(true)
  })
})

describe('email notifications', () => {
  it('tell validators about a new request and the requester about the decision', async () => {
    const request = await submit(alice, '2026-12-10', '2026-12-11')
    expect(sent).toEqual([
      {
        to: 'victor@example.com',
        subject: 'New vacation request from Alice',
        text: 'Alice asks for 2026-12-10 to 2026-12-11. Please approve or reject it.',
      },
    ])

    await service.reject(victor, request.id, 'Release week')
    expect(sent.at(-1)).toEqual({
      to: 'alice@example.com',
      subject: 'Your vacation request was rejected',
      text: 'Your request for 2026-12-10 to 2026-12-11 was rejected. Comment: Release week',
    })
  })

  it('do not fail a saved action when a notification fails', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    mailFails = true
    const request = await submit(alice, '2026-12-10', '2026-12-11')
    await expect(service.approve(victor, request.id)).resolves.toMatchObject({
      statusId: statuses.approved,
    })
    const lookup = vi
      .spyOn(directory, 'findValidators')
      .mockRejectedValue(new Error('Database is down'))
    await expect(submit(bob, '2026-12-10', '2026-12-11')).resolves.toBeDefined()
    expect(logged).toHaveBeenCalledTimes(3)
    lookup.mockRestore()
    logged.mockRestore()
  })
})
