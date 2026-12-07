import { getServices } from '../app'
import { toCurrentUser } from '../http/views'
import type { HandlerFn, WithUser } from './types'

export const me: HandlerFn<WithUser> = async ({ user }) => {
  const { users, vacations } = await getServices()
  return toCurrentUser(await users.me(user), vacations.earliestStart())
}
