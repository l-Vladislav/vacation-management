import { requireRole, type AuthUser } from '../auth/auth-user'
import { roles } from '../entities/role'
import type { VacationRequest } from '../entities/vacation-request'
import { statuses, type StatusId } from '../entities/status'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors'
import type { Absence, CoverageService, Risk } from './coverage-service'
import { addWorkingDays, countDays } from './dates'
import type { NotificationService } from './notification-service'
import type { UserFinder } from './user-service'

export type RequestInput = {
  startDate: string
  endDate: string
  reason?: string | null
  substituteId?: number | null
}
export type NewRequest = Pick<
  VacationRequest,
  'userId' | 'startDate' | 'endDate' | 'reason' | 'substituteId'
>
export type PendingChanges = Partial<
  Pick<
    VacationRequest,
    | 'startDate'
    | 'endDate'
    | 'reason'
    | 'substituteId'
    | 'statusId'
    | 'comment'
    | 'decidedById'
    | 'decidedAt'
  >
>
export type WithRisk = VacationRequest & { risk: Risk | null }
export type ListFilter = { statusId?: StatusId; userId?: number; page: number }

export interface VacationRequestRepository {
  findById(id: number): Promise<VacationRequest | null>
  findByUser(userId: number): Promise<VacationRequest[]>
  findActiveByUser(userId: number): Promise<VacationRequest[]>
  findPage(filter: ListFilter): Promise<{ items: VacationRequest[]; total: number }>
  findActiveInRange(from: string, to: string): Promise<VacationRequest[]>
  create(request: NewRequest): Promise<VacationRequest>
  updatePending(id: number, changes: PendingChanges): Promise<VacationRequest | null>
  findPendingStartingBy(date: string): Promise<VacationRequest[]>
}

export const overlapMessage = 'These dates overlap another of your requests'
const noticeWorkingDays = 3
export const pageSize = 10
const maxCalendarDays = 62
const notPendingToChange = 'Only pending requests can be changed'
const notPendingToDecide = 'Only pending requests can be approved or rejected'
const decideMessage = 'Only validators can approve or reject requests'
const startedToApprove = 'A request cannot be approved on or after its start date'
export const unansweredComment = 'No decision before the start date'

type DateRange = { startDate: string; endDate: string }

const overlaps = (a: DateRange, b: DateRange) =>
  a.startDate <= b.endDate && b.startDate <= a.endDate

const toRecord = (input: RequestInput) => ({
  startDate: input.startDate,
  endDate: input.endDate,
  reason: input.reason?.trim() || null,
  substituteId: input.substituteId ?? null,
})

const absenceOf = (request: VacationRequest): Absence => ({
  userId: request.userId,
  departmentId: request.user!.departmentId,
  startDate: request.startDate,
  endDate: request.endDate,
  substituteId: request.substituteId,
})

export class VacationService {
  readonly #requests: VacationRequestRepository
  readonly #users: Pick<UserFinder, 'findById'>
  readonly #coverage: Pick<CoverageService, 'risk'>
  readonly #notifications: Pick<NotificationService, 'requestSubmitted' | 'requestDecided'>
  readonly #today: () => string

  constructor(
    requests: VacationRequestRepository,
    users: Pick<UserFinder, 'findById'>,
    coverage: Pick<CoverageService, 'risk'>,
    notifications: Pick<NotificationService, 'requestSubmitted' | 'requestDecided'>,
    today: () => string,
  ) {
    this.#requests = requests
    this.#users = users
    this.#coverage = coverage
    this.#notifications = notifications
    this.#today = today
  }

  async create(user: AuthUser, input: RequestInput): Promise<VacationRequest> {
    requireRole(user, roles.requester, 'Only requesters can submit vacation requests')
    this.#checkDates(input)
    await this.#checkSubstitute(user, input)
    await this.#checkOverlap(user, input)
    const created = await this.#requests.create({ userId: user.id, ...toRecord(input) })
    await this.#notifications.requestSubmitted(created)
    return created
  }

  dates(): { today: string; earliestStart: string } {
    return { today: this.#today(), earliestStart: this.earliestStart() }
  }

  earliestStart(): string {
    return addWorkingDays(this.#today(), noticeWorkingDays)
  }

  listMine(user: AuthUser): Promise<VacationRequest[]> {
    return this.#requests.findByUser(user.id)
  }

  async update(user: AuthUser, id: number, input: RequestInput): Promise<VacationRequest> {
    this.#checkDates(input)
    await this.#checkOwnPending(user, id)
    await this.#checkSubstitute(user, input)
    await this.#checkOverlap(user, input, id)
    return this.#updatePending(id, toRecord(input), notPendingToChange)
  }

  async cancel(user: AuthUser, id: number): Promise<VacationRequest> {
    await this.#checkOwnPending(user, id)
    return this.#updatePending(id, { statusId: statuses.cancelled }, notPendingToChange)
  }

  async list(user: AuthUser, filter: ListFilter): Promise<{ items: WithRisk[]; total: number }> {
    requireRole(user, roles.validator, 'Only validators can see all requests')
    const { items, total } = await this.#requests.findPage(filter)
    return { items: await this.#withRisk(items), total }
  }

  async approve(user: AuthUser, id: number): Promise<VacationRequest> {
    requireRole(user, roles.validator, decideMessage)
    return this.#decide(user, id, statuses.approved, null)
  }

  async reject(user: AuthUser, id: number, comment: string | undefined): Promise<VacationRequest> {
    requireRole(user, roles.validator, decideMessage)
    const text = comment?.trim()
    if (!text) throw new ValidationError('A comment is required to reject a request')
    return this.#decide(user, id, statuses.rejected, text)
  }

  async calendar(user: AuthUser, from: string, to: string): Promise<WithRisk[]> {
    if (to < from) throw new ValidationError('"to" must be on or after "from"')
    if (countDays(from, to) > maxCalendarDays)
      throw new ValidationError(`The calendar range is limited to ${maxCalendarDays} days`)
    const requests = await this.#requests.findActiveInRange(from, to)
    if (user.roleId === roles.validator) return this.#withRisk(requests)
    return requests.map((request) => ({ ...request, risk: null }))
  }

  async rejectUnanswered(): Promise<number> {
    const changes = {
      statusId: statuses.rejected,
      comment: unansweredComment,
      decidedAt: new Date(),
    }
    let rejected = 0
    for (const request of await this.#requests.findPendingStartingBy(this.#today())) {
      const saved = await this.#requests.updatePending(request.id, changes)
      if (!saved) continue
      await this.#notifications.requestDecided(saved)
      rejected++
    }
    return rejected
  }

  async #decide(user: AuthUser, id: number, statusId: StatusId, comment: string | null) {
    const request = await this.#find(id)
    if (request.statusId !== statuses.pending) throw new ConflictError(notPendingToDecide)
    if (statusId === statuses.approved && request.startDate <= this.#today())
      throw new ConflictError(startedToApprove)
    const decision = { statusId, comment, decidedById: user.id, decidedAt: new Date() }
    const saved = await this.#updatePending(id, decision, notPendingToDecide)
    await this.#notifications.requestDecided(saved)
    return saved
  }

  async #updatePending(id: number, changes: PendingChanges, conflictMessage: string) {
    const updated = await this.#requests.updatePending(id, changes)
    if (!updated) throw new ConflictError(conflictMessage)
    return updated
  }

  // Computed on read, so the validator sees absences booked after the request.
  #withRisk(requests: VacationRequest[]): Promise<WithRisk[]> {
    return Promise.all(
      requests.map(async (request) => ({
        ...request,
        risk:
          request.statusId === statuses.pending
            ? await this.#coverage.risk(absenceOf(request))
            : null,
      })),
    )
  }

  async #checkOwnPending(user: AuthUser, id: number): Promise<void> {
    const request = await this.#find(id)
    if (request.userId !== user.id)
      throw new ForbiddenError('You can only change your own requests')
    if (request.statusId !== statuses.pending) throw new ConflictError(notPendingToChange)
  }

  async #find(id: number): Promise<VacationRequest> {
    const request = await this.#requests.findById(id)
    if (!request) throw new NotFoundError('Vacation request not found')
    return request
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

  async #checkOverlap(user: AuthUser, input: RequestInput, excludeId?: number) {
    const own = await this.#requests.findActiveByUser(user.id)
    if (own.some((other) => other.id !== excludeId && overlaps(other, input)))
      throw new ConflictError(overlapMessage)
  }

  async #checkSubstitute(user: AuthUser, input: RequestInput) {
    if (!input.substituteId) return
    const [requester, substitute] = await Promise.all([
      this.#users.findById(user.id),
      this.#users.findById(input.substituteId),
    ])
    if (
      !substitute ||
      substitute.id === user.id ||
      substitute.roleId !== roles.requester ||
      substitute.departmentId !== requester?.departmentId
    )
      throw new ValidationError('Choose a colleague from your department as your substitute')
    const away = await this.#requests.findActiveByUser(substitute.id)
    if (away.some((other) => overlaps(other, input)))
      throw new ConflictError(`${substitute.name} is on vacation on these dates`)
  }
}
