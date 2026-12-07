import { Response } from 'commoneventframework'
import type { CommonEvent } from 'commoneventframework/dist/types/commonEvent'
import { getServices } from '../app'
import { authenticate, readJson } from '../http/request'
import { loginSchema } from '../http/schemas'
import { clearSession, setSession } from '../http/session-cookie'
import { toCurrentUser } from '../http/views'
import type { HandlerFn } from './types'

type LoginInput = { email: string; password: string }

export const parseLogin = (event: CommonEvent): LoginInput => loginSchema.parse(readJson(event))

export const login: HandlerFn<LoginInput> = async ({ email, password }) => {
  const { auth, vacations } = await getServices()
  const { token, user } = await auth.login(email, password)
  return new Response(200, toCurrentUser(user, vacations.earliestStart()), setSession(token))
}

export const logout: HandlerFn = async () => new Response(200, {}, clearSession())

export const parseUser = async (event: CommonEvent) => ({ user: await authenticate(event) })
