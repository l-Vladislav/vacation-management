import {
  In,
  LessThanOrEqual,
  MoreThanOrEqual,
  QueryFailedError,
  type DataSource,
  type Repository,
} from 'typeorm'
import { statuses, type StatusId } from '../entities/status'
import { VacationRequest } from '../entities/vacation-request'
import { ConflictError } from '../errors'
import {
  overlapMessage,
  pageSize,
  type ListFilter,
  type NewRequest,
  type PendingChanges,
  type VacationRequestRepository,
} from '../services/vacation-service'

const active: StatusId[] = [statuses.pending, statuses.approved]
const withNames = { user: true, substitute: true, decidedBy: true } as const

// The service checks overlaps first; this constraint catches two requests that pass that check at the same time.
async function guardOverlap<T>(write: Promise<T>): Promise<T> {
  try {
    return await write
  } catch (error) {
    if (
      error instanceof QueryFailedError &&
      (error.driverError as { constraint?: string }).constraint === 'vacation_requests_no_overlap'
    )
      throw new ConflictError(overlapMessage)
    throw error
  }
}

export class TypeOrmVacationRequests implements VacationRequestRepository {
  readonly #repository: Repository<VacationRequest>

  constructor(dataSource: DataSource) {
    this.#repository = dataSource.getRepository(VacationRequest)
  }

  findById(id: number) {
    return this.#repository.findOneBy({ id })
  }

  findByUser(userId: number) {
    return this.#repository.find({
      where: { userId },
      relations: withNames,
      order: { startDate: 'DESC', id: 'DESC' },
    })
  }

  findActiveByUser(userId: number) {
    return this.#repository.findBy({ userId, statusId: In(active) })
  }

  findActiveInRange(from: string, to: string) {
    return this.#repository.find({
      where: {
        statusId: In(active),
        startDate: LessThanOrEqual(to),
        endDate: MoreThanOrEqual(from),
      },
      relations: { user: true, substitute: true },
      order: { startDate: 'ASC', id: 'ASC' },
    })
  }

  async findPage({ statusId, userId, page }: ListFilter) {
    const [items, total] = await this.#repository.findAndCount({
      where: { ...(statusId && { statusId }), ...(userId && { userId }) },
      relations: withNames,
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    })
    return { items, total }
  }

  async create(request: NewRequest) {
    const { id } = await guardOverlap(this.#repository.save(this.#repository.create(request)))
    return this.#repository.findOneOrFail({ where: { id }, relations: withNames })
  }

  async updatePending(id: number, changes: PendingChanges) {
    // The status condition makes a change that lost a race with another one update nothing.
    const result = await guardOverlap(
      this.#repository.update({ id, statusId: statuses.pending }, changes),
    )
    if (!result.affected) return null
    return this.#repository.findOneOrFail({ where: { id }, relations: withNames })
  }

  findPendingStartingBy(date: string) {
    return this.#repository.findBy({ statusId: statuses.pending, startDate: LessThanOrEqual(date) })
  }
}
