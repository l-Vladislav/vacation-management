import { Response } from 'commoneventframework'
import type { CommonEvent } from 'commoneventframework/dist/types/commonEvent'
import type { z } from 'zod'
import { getServices } from '../app'
import { authenticate, readId, readJson, readQuery } from '../http/request'
import { listSchema, rangeSchema, rejectSchema, requestSchema, riskSchema } from '../http/schemas'
import { toCalendarView, toRequestView } from '../http/views'
import { pageSize } from '../services/vacation-service'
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

export const parseReject = async (event: CommonEvent) => ({
  ...(await parseId(event)),
  comment: rejectSchema.parse(readJson(event)).comment,
})

export const parseList = async (event: CommonEvent) => ({
  user: await authenticate(event),
  filter: listSchema.parse(readQuery(event)),
})

export const parseRange = async (event: CommonEvent) => ({
  user: await authenticate(event),
  range: rangeSchema.parse(readQuery(event)),
})

export const parseRisk = async (event: CommonEvent) => ({
  user: await authenticate(event),
  dates: riskSchema.parse(readQuery(event)),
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

export const list: HandlerFn<WithUser & { filter: z.infer<typeof listSchema> }> = async ({
  user,
  filter,
}) => {
  const { vacations } = await getServices()
  const { items, total } = await vacations.list(user, filter)
  return { items: items.map(toRequestView), total, pageSize }
}

export const approve: HandlerFn<WithId> = async ({ user, id }) => {
  const { vacations } = await getServices()
  return toRequestView(await vacations.approve(user, id))
}

export const reject: HandlerFn<WithId & { comment?: string }> = async ({ user, id, comment }) => {
  const { vacations } = await getServices()
  return toRequestView(await vacations.reject(user, id, comment))
}

export const calendar: HandlerFn<WithUser & { range: z.infer<typeof rangeSchema> }> = async ({
  user,
  range,
}) => {
  const { vacations } = await getServices()
  return (await vacations.calendar(user, range.from, range.to)).map(toCalendarView)
}

export const risk: HandlerFn<WithUser & { dates: z.infer<typeof riskSchema> }> = async ({
  user,
  dates,
}) => {
  const { coverage } = await getServices()
  return coverage.preview(user, dates)
}
