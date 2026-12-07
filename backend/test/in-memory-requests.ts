import { statuses } from '../src/entities/status'
import type { User } from '../src/entities/user'
import type { VacationRequest } from '../src/entities/vacation-request'
import {
  pageSize,
  type ListFilter,
  type NewRequest,
  type PendingChanges,
  type VacationRequestRepository,
} from '../src/services/vacation-service'

const isActive = (request: VacationRequest) =>
  request.statusId === statuses.pending || request.statusId === statuses.approved

export class InMemoryRequests implements VacationRequestRepository {
  readonly #users: User[]
  #rows: VacationRequest[] = []

  constructor(users: User[]) {
    this.#users = users
  }

  async findById(id: number) {
    const row = this.#rows.find((request) => request.id === id)
    return row ? { ...row } : null
  }

  async findByUser(userId: number) {
    return this.#rows.filter((request) => request.userId === userId).map((row) => ({ ...row }))
  }

  async findActiveByUser(userId: number) {
    return (await this.findByUser(userId)).filter(isActive)
  }

  async findActiveInRange(from: string, to: string) {
    return this.#rows
      .filter((row) => isActive(row) && row.startDate <= to && row.endDate >= from)
      .map((row) => ({ ...row }))
  }

  async findPage({ statusId, userId, page }: ListFilter) {
    const matching = this.#rows.filter(
      (row) => (!statusId || row.statusId === statusId) && (!userId || row.userId === userId),
    )
    return { items: matching.slice((page - 1) * pageSize, page * pageSize), total: matching.length }
  }

  async create(request: NewRequest) {
    const row: VacationRequest = {
      ...request,
      id: this.#rows.length + 1,
      user: this.#users.find((user) => user.id === request.userId),
      statusId: statuses.pending,
      comment: null,
      decidedById: null,
      decidedAt: null,
      createdAt: new Date(),
    }
    this.#rows.push(row)
    return { ...row }
  }

  async updatePending(id: number, changes: PendingChanges) {
    const row = this.#rows.find(
      (request) => request.id === id && request.statusId === statuses.pending,
    )
    if (!row) return null
    Object.assign(row, changes)
    return { ...row }
  }

  async findPendingStartingBy(date: string) {
    return this.#rows
      .filter((row) => row.statusId === statuses.pending && row.startDate <= date)
      .map((row) => ({ ...row }))
  }
}
