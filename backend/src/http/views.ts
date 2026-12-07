import type { User } from '../entities/user'

export const toUserView = ({ id, name, roleId, departmentId }: User) => ({
  id,
  name,
  roleId,
  departmentId,
})
