import type { RoleId } from '../entities/role'

export type AuthUser = { id: number; roleId: RoleId }

export const invalidSession = 'Your session is invalid or expired, please log in again'
