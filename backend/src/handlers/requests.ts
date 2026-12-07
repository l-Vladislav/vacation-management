import { Response } from 'commoneventframework'
import type { CommonEvent } from 'commoneventframework/dist/types/commonEvent'
import type { z } from 'zod'
import { getServices } from '../app'
import { authenticate, readId, readJson } from '../http/request'
import { requestSchema } from '../http/schemas'
import { toRequestView } from '../http/views'
import type { HandlerFn, WithUser } from './types'

type WithId = WithUser & { id: number }
type RequestBody = z.infer<typeof requestSchema>

export const parseId = async (event: CommonEvent) => ({
  user: await authenticate(event),
  id: readId(event),
})

export const parseCreate = async (event: CommonEvent) => ({
  user: await authenticate(event),
  body: requestSchema.parse(readJson(event)),
})

export const parseUpdate = async (event: CommonEvent) => ({
  ...(await parseId(event)),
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

export const update: HandlerFn<WithId & { body: RequestBody }> = async ({ user, id, body }) => {
  const { vacations } = await getServices()
  return toRequestView(await vacations.update(user, id, body))
}

export const cancel: HandlerFn<WithId> = async ({ user, id }) => {
  const { vacations } = await getServices()
  return toRequestView(await vacations.cancel(user, id))
}
