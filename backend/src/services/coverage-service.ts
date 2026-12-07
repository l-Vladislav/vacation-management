import { invalidSession, requireRole, type AuthUser } from '../auth/auth-user'
import { roles } from '../entities/role'
import type { User } from '../entities/user'
import type { VacationRequest } from '../entities/vacation-request'
import { UnauthorizedError, ValidationError } from '../errors'
import { countDays } from './dates'

export interface ActiveRequests {
  findActiveInRange(from: string, to: string): Promise<VacationRequest[]>
}

export interface DepartmentUsers {
  findById(id: number): Promise<User | null>
  countRequesters(departmentId: number): Promise<number>
}

export type Risk = { size: number; maxOff: number; substituteOff: boolean; atRisk: boolean }

export type Absence = {
  userId: number
  departmentId: number
  startDate: string
  endDate: string
  substituteId: number | null
}

type AbsenceDates = Pick<Absence, 'startDate' | 'endDate'> & { substituteId?: number }

const maxPreviewDays = 62

export class CoverageService {
  readonly #requests: ActiveRequests
  readonly #users: DepartmentUsers

  constructor(requests: ActiveRequests, users: DepartmentUsers) {
    this.#requests = requests
    this.#users = users
  }

  async preview(user: AuthUser, dates: AbsenceDates): Promise<Risk> {
    requireRole(user, roles.requester, 'Only requesters can check their own coverage')
    if (dates.endDate < dates.startDate)
      throw new ValidationError('End date must be on or after the start date')
    if (countDays(dates.startDate, dates.endDate) > maxPreviewDays)
      throw new ValidationError(`The coverage check is limited to ${maxPreviewDays} days`)
    const requester = await this.#users.findById(user.id)
    if (!requester) throw new UnauthorizedError(invalidSession)
    return this.risk({
      ...dates,
      userId: user.id,
      departmentId: requester.departmentId,
      substituteId: dates.substituteId ?? null,
    })
  }

  async risk(absence: Absence): Promise<Risk> {
    const { userId, departmentId, startDate, endDate, substituteId } = absence
    const others = (await this.#requests.findActiveInRange(startDate, endDate)).filter(
      (other) => other.user?.departmentId === departmentId && other.userId !== userId,
    )
    const offOn = (day: string) =>
      others.filter((other) => other.startDate <= day && day <= other.endDate).length
    // The busiest day is the first day or a day when another absence starts.
    const days = [startDate, ...others.map((o) => o.startDate).filter((day) => day > startDate)]
    const maxOff = 1 + Math.max(...days.map(offOn))
    const size = await this.#users.countRequesters(departmentId)
    const substituteOff = others.some((other) => other.userId === substituteId)
    return { size, maxOff, substituteOff, atRisk: maxOff * 2 > size || substituteOff }
  }
}
