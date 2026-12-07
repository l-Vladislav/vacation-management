import bcrypt from 'bcryptjs'
import { loadEnv } from 'commoneventframework'
import { Department } from '../entities/department'
import { roles, type RoleId } from '../entities/role'
import { statuses } from '../entities/status'
import { User } from '../entities/user'
import { VacationRequest } from '../entities/vacation-request'
import { addDays, today } from '../services/dates'
import { unansweredComment } from '../services/vacation-service'
import { createDataSource } from './data-source'

const departments = ['Development', 'Support', 'Management']

const people: { name: string; roleId: RoleId; department: string }[] = [
  { name: 'Alice Cohen', roleId: roles.requester, department: 'Development' },
  { name: 'Ben Levi', roleId: roles.requester, department: 'Development' },
  { name: 'Eli Katz', roleId: roles.requester, department: 'Development' },
  { name: 'Dana Mizrahi', roleId: roles.requester, department: 'Support' },
  { name: 'Noa Shapiro', roleId: roles.requester, department: 'Support' },
  { name: 'Omer Biton', roleId: roles.requester, department: 'Support' },
  { name: 'Victor Peretz', roleId: roles.validator, department: 'Management' },
]

async function seed() {
  await loadEnv()
  const dataSource = createDataSource()
  await dataSource.initialize()
  const start = today()
  const day = (offset: number) => addDays(start, offset)
  const passwordHash = await bcrypt.hash('password', 10)

  await dataSource.transaction(async (manager) => {
    // Restarting ids keeps the demo users' ids stable across resets.
    await manager.query('TRUNCATE vacation_requests, users, departments RESTART IDENTITY')
    const savedDepartments = await manager.save(
      Department,
      departments.map((name) => ({ name })),
    )
    const saved = await manager.save(
      User,
      people.map(({ department, ...person }) => ({
        ...person,
        departmentId: savedDepartments.find((d) => d.name === department)!.id,
        email: `${person.name.split(' ')[0]!.toLowerCase()}@example.com`,
        passwordHash,
      })),
    )
    const id = (firstName: string) => saved.find((u) => u.name.startsWith(firstName))!.id
    const decided = { decidedById: id('Victor'), decidedAt: new Date(day(-7)) }

    const requests = [
      {
        userId: id('Alice'),
        startDate: day(-2),
        endDate: day(2),
        statusId: statuses.approved,
        ...decided,
        reason: 'Family trip',
      },
      {
        userId: id('Eli'),
        startDate: day(6),
        endDate: day(7),
        statusId: statuses.approved,
        ...decided,
      },
      {
        userId: id('Ben'),
        startDate: day(5),
        endDate: day(9),
        reason: 'Ski trip',
        substituteId: id('Alice'),
      },
      { userId: id('Dana'), startDate: day(5), endDate: day(6), substituteId: id('Noa') },
      {
        userId: id('Noa'),
        startDate: day(12),
        endDate: day(16),
        statusId: statuses.approved,
        ...decided,
      },
      {
        userId: id('Omer'),
        startDate: day(0),
        endDate: day(1),
        reason: 'Family event',
        statusId: statuses.rejected,
        decidedById: null,
        decidedAt: new Date(day(0)),
        comment: unansweredComment,
      },
      {
        userId: id('Omer'),
        startDate: day(10),
        endDate: day(10),
        statusId: statuses.rejected,
        ...decided,
        comment: 'Release day',
      },
    ]
    await manager.save(
      VacationRequest,
      requests.map((request) => ({ ...request, createdAt: new Date(day(-10)) })),
    )
  })
  await dataSource.destroy()
  console.log('Demo data reset: 6 requesters, 1 validator, password "password"')
}

void seed()
