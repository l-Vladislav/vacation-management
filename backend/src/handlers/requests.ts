import { Response } from 'commoneventframework'
import type { CommonEvent } from 'commoneventframework/dist/types/commonEvent'
import type { z } from 'zod'
import { getServices } from '../app'
import { authenticate, readJson } from '../http/request'
import { requestSchema } from '../http/schemas'
import { toRequestView } from '../http/views'
import type { HandlerFn, WithUser } from './types'

type RequestBody = z.infer<typeof requestSchema>

export const parseCreate = async (event: CommonEvent) => ({
  user: await authenticate(event),
  body: requestSchema.parse(readJson(event)),
})

export const create: HandlerFn<WithUser & { body: RequestBody }> = async ({ user, body }) => {
  const { vacations } = await getServices()
  return new Response(201, toRequestView(await vacations.create(user, body)))
}

export const listMine: HandlerFn<WithUser> = async ({ user }) => {
  const { vacations } = await getServices()
  return (await vacations.listMine(user)).map(toRequestView)
}
