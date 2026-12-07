import { loadEnv } from 'commoneventframework'
import { DataSource } from 'typeorm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDataSource } from '../../src/db/data-source'
import { Department } from '../../src/entities/department'
import { Role, roles } from '../../src/entities/role'
import { Status, statuses } from '../../src/entities/status'
import { User } from '../../src/entities/user'
import { VacationRequest } from '../../src/entities/vacation-request'
import { ConflictError } from '../../src/errors'
import { TypeOrmVacationRequests } from '../../src/repositories/typeorm-vacation-requests'

// These tests share the dev database, so they use their own user and dates in 2099 and delete them afterwards.
let dataSource: DataSource
let requests: TypeOrmVacationRequests
let owner: User
let department: Department

const request = (startDate: string, endDate: string) => ({
  userId: owner.id,
  startDate,
  endDate,
  reason: null,
  substituteId: null,
})

beforeAll(async () => {
  await loadEnv()
  dataSource = await new DataSource({ ...createDataSource().options, migrations: [] }).initialize()
  requests = new TypeOrmVacationRequests(dataSource)
  const tag = Date.now()
  department = await dataSource.getRepository(Department).save({ name: `Database tests ${tag}` })
  owner = await dataSource.getRepository(User).save({
    name: 'Owner',
    email: `owner-${tag}@db-test.example.com`,
    passwordHash: '',
    roleId: roles.requester,
    departmentId: department.id,
  })
})

afterAll(async () => {
  if (!dataSource?.isInitialized) return
  await dataSource.getRepository(VacationRequest).delete({ userId: owner.id })
  await dataSource.getRepository(User).delete(owner.id)
  await dataSource.getRepository(Department).delete(department.id)
  await dataSource.destroy()
})

describe('PostgreSQL and TypeORM', () => {
  it('has the role and status rows the code refers to by id', async () => {
    const rows = async (entity: typeof Role | typeof Status) =>
      Object.fromEntries((await dataSource.getRepository(entity).find()).map((r) => [r.name, r.id]))
    expect(await rows(Role)).toEqual(roles)
    expect(await rows(Status)).toEqual(statuses)
  })

  it('accepts only one of ten overlapping requests sent at once', async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => requests.create(request('2099-01-10', '2099-01-12'))),
    )
    const refused = results.filter((result) => result.status === 'rejected')
    expect(results.length - refused.length).toBe(1)
    for (const result of refused) expect(result.reason).toBeInstanceOf(ConflictError)
  })

  it('lets only one of two decisions sent at once change a pending request', async () => {
    const { id } = await requests.create(request('2099-02-01', '2099-02-02'))
    const decision = { decidedById: owner.id, decidedAt: new Date() }
    const results = await Promise.all([
      requests.updatePending(id, { ...decision, statusId: statuses.approved }),
      requests.updatePending(id, { ...decision, statusId: statuses.rejected, comment: 'Too late' }),
    ])
    expect(results.filter((result) => result !== null)).toHaveLength(1)
  })

  it('returns dates as plain strings and finds requests that overlap a range', async () => {
    const { id } = await requests.create(request('2099-03-30', '2099-04-02'))
    const found = await requests.findActiveInRange('2099-04-01', '2099-04-30')
    expect(found.find((r) => r.id === id)).toMatchObject({
      startDate: '2099-03-30',
      endDate: '2099-04-02',
    })
  })
})
