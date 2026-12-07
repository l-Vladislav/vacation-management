import { getServices } from '../app'
import { toCurrentUser, toDepartmentView, toUserView } from '../http/views'
import type { HandlerFn, WithUser } from './types'

export const me: HandlerFn<WithUser> = async ({ user }) => {
  const { users, vacations } = await getServices()
  return toCurrentUser(await users.me(user), vacations.dates())
}

export const listRequesters: HandlerFn<WithUser> = async ({ user }) => {
  const { users } = await getServices()
  return (await users.listRequesters(user)).map(toUserView)
}

export const listDepartments: HandlerFn<WithUser> = async () => {
  const { users } = await getServices()
  return (await users.listDepartments()).map(toDepartmentView)
}

export const listColleagues: HandlerFn<WithUser> = async ({ user }) => {
  const { users } = await getServices()
  return (await users.listColleagues(user)).map(toUserView)
}
