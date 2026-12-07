import { statuses } from '../src/entities/status'
import type { VacationRequest } from '../src/entities/vacation-request'
import type { NewRequest, VacationRequestRepository } from '../src/services/vacation-service'

const isActive = (request: VacationRequest) =>
  request.statusId === statuses.pending || request.statusId === statuses.approved

export class InMemoryRequests implements VacationRequestRepository {
  #rows: VacationRequest[] = []

  async findByUser(userId: number) {
    return this.#rows.filter((request) => request.userId === userId).map((row) => ({ ...row }))
  }

  async findActiveByUser(userId: number) {
    return (await this.findByUser(userId)).filter(isActive)
  }

  async create(request: NewRequest) {
    const row: VacationRequest = {
      ...request,
      id: this.#rows.length + 1,
      statusId: statuses.pending,
      comment: null,
      decidedById: null,
      decidedAt: null,
      createdAt: new Date(),
    }
    this.#rows.push(row)
    return { ...row }
  }
}
