// Same ids as the roles table in the backend.
export const roles = { requester: 1, validator: 2 } as const
export type RoleId = (typeof roles)[keyof typeof roles]
export const roleNames: Record<RoleId, string> = {
  [roles.requester]: 'requester',
  [roles.validator]: 'validator',
}

export type User = { id: number; name: string; roleId: RoleId; departmentId: number }
