// Same ids as the roles and statuses tables in the backend.
export const roles = { requester: 1, validator: 2 } as const
export type RoleId = (typeof roles)[keyof typeof roles]
export const roleNames: Record<RoleId, string> = {
  [roles.requester]: 'requester',
  [roles.validator]: 'validator',
}

export const statuses = { pending: 1, approved: 2, rejected: 3, cancelled: 4 } as const
export type StatusId = (typeof statuses)[keyof typeof statuses]
export const statusNames: Record<StatusId, string> = {
  [statuses.pending]: 'pending',
  [statuses.approved]: 'approved',
  [statuses.rejected]: 'rejected',
  [statuses.cancelled]: 'cancelled',
}

export type User = { id: number; name: string; roleId: RoleId; departmentId: number }

export type CurrentUser = User & { today: string; earliestStart: string }

export type VacationRequest = {
  id: number
  userId: number
  userName: string
  startDate: string
  endDate: string
  reason: string | null
  substituteId: number | null
  substituteName: string | null
  statusId: StatusId
  comment: string | null
  decidedByName: string | null
  risk: Risk | null
}

export type Risk = { size: number; maxOff: number; substituteOff: boolean; atRisk: boolean }

export type Department = { id: number; name: string }

export type CalendarEntry = {
  id: number
  userName: string
  departmentId: number | null
  startDate: string
  endDate: string
  days: number
  substituteName: string | null
  statusId: StatusId
  risk: Risk | null
}

export type RequestForm = {
  startDate: string
  endDate: string
  reason: string
  substituteId: number | null
}

export type Page<T> = { items: T[]; total: number; pageSize: number }
