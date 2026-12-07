import { requireRole, type AuthUser } from '../auth/auth-user'
import { roles } from '../entities/role'
import type { VacationRequest } from '../entities/vacation-request'
import { ConflictError, ValidationError } from '../errors'
import { addWorkingDays } from './dates'

export type RequestInput = { startDate: string; endDate: string; reason?: string }
export type NewRequest = Pick<VacationRequest, 'userId' | 'startDate' | 'endDate' | 'reason'>

export interface VacationRequestRepository {
  findByUser(userId: number): Promise<VacationRequest[]>
  findActiveByUser(userId: number): Promise<VacationRequest[]>
  create(request: NewRequest): Promise<VacationRequest>
}

export const overlapMessage = 'These dates overlap another of your requests'
const noticeWorkingDays = 3

type DateRange = { startDate: string; endDate: string }

const overlaps = (a: DateRange, b: DateRange) =>
  a.startDate <= b.endDate && b.startDate <= a.endDate

const toRecord = (input: RequestInput) => ({
  startDate: input.startDate,
  endDate: input.endDate,
  reason: input.reason?.trim() || null,
})

export class VacationService {
  readonly #requests: VacationRequestRepository
  readonly #today: () => string

  constructor(requests: VacationRequestRepository, today: () => string) {
    this.#requests = requests
    this.#today = today
  }

  async create(user: AuthUser, input: RequestInput): Promise<VacationRequest> {
    requireRole(user, roles.requester, 'Only requesters can submit vacation requests')
    this.#checkDates(input)
    await this.#checkOverlap(user, input)
    return this.#requests.create({ userId: user.id, ...toRecord(input) })
  }

  earliestStart(): string {
    return addWorkingDays(this.#today(), noticeWorkingDays)
  }

  listMine(user: AuthUser): Promise<VacationRequest[]> {
    return this.#requests.findByUser(user.id)
  }

  #checkDates(input: RequestInput) {
    if (input.endDate < input.startDate)
      throw new ValidationError('End date must be on or after the start date')
    if (input.startDate < this.#today())
      throw new ValidationError('A vacation cannot start in the past')
    if (input.startDate < this.earliestStart())
      throw new ValidationError(
        `Submit at least ${noticeWorkingDays} working days before the start date`,
      )
  }

  async #checkOverlap(user: AuthUser, input: RequestInput) {
    const own = await this.#requests.findActiveByUser(user.id)
    if (own.some((other) => overlaps(other, input))) throw new ConflictError(overlapMessage)
  }
}
