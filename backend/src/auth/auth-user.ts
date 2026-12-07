import type { RoleId } from '../entities/role'
import { ForbiddenError } from '../errors'

export type AuthUser = { id: number; roleId: RoleId }

export const invalidSession = 'Your session is invalid or expired, please log in again'

export function requireRole(user: AuthUser, roleId: RoleId, message: string): void {
  if (user.roleId !== roleId) throw new ForbiddenError(message)
}
