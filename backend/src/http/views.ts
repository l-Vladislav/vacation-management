import type { Department } from '../entities/department'
import type { User } from '../entities/user'
import type { VacationRequest } from '../entities/vacation-request'
import type { Risk } from '../services/coverage-service'
import { countDays } from '../services/dates'
import type { WithRisk } from '../services/vacation-service'

export const toUserView = ({ id, name, roleId, departmentId }: User) => ({
  id,
  name,
  roleId,
  departmentId,
})

export const toDepartmentView = ({ id, name }: Department) => ({ id, name })

export const toCurrentUser = (user: User, dates: { today: string; earliestStart: string }) => ({
  ...toUserView(user),
  ...dates,
})

export const toRequestView = (request: VacationRequest & { risk?: Risk | null }) => ({
  id: request.id,
  userId: request.userId,
  userName: request.user?.name ?? '',
  startDate: request.startDate,
  endDate: request.endDate,
  reason: request.reason,
  substituteId: request.substituteId,
  substituteName: request.substitute?.name ?? null,
  statusId: request.statusId,
  comment: request.comment,
  decidedByName: request.decidedBy?.name ?? null,
  risk: request.risk ?? null,
})

export const toCalendarView = (request: WithRisk) => ({
  id: request.id,
  userName: request.user?.name ?? '',
  departmentId: request.user?.departmentId ?? null,
  startDate: request.startDate,
  endDate: request.endDate,
  days: countDays(request.startDate, request.endDate),
  substituteName: request.substitute?.name ?? null,
  statusId: request.statusId,
  risk: request.risk,
})
