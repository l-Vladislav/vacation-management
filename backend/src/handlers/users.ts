import { getServices } from '../app'
import { toUserView } from '../http/views'
import type { HandlerFn, WithUser } from './types'

export const me: HandlerFn<WithUser> = async ({ user }) => {
  const { users } = await getServices()
  return toUserView(await users.me(user))
}
