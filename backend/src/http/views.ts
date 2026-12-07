import type { User } from '../entities/user'
import type { VacationRequest } from '../entities/vacation-request'

export const toUserView = ({ id, name, roleId, departmentId }: User) => ({
  id,
  name,
  roleId,
  departmentId,
})

export const toCurrentUser = (user: User, earliestStart: string) => ({
  ...toUserView(user),
  earliestStart,
})

export const toRequestView = (request: VacationRequest) => ({
  id: request.id,
  userId: request.userId,
  userName: request.user?.name ?? '',
  startDate: request.startDate,
  endDate: request.endDate,
  reason: request.reason,
  statusId: request.statusId,
  comment: request.comment,
  decidedByName: request.decidedBy?.name ?? null,
})
