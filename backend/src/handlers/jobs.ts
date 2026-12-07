import type { CommonEvent } from 'commoneventframework/dist/types/commonEvent'
import { getServices } from '../app'
import { NotFoundError } from '../errors'
import type { HandlerFn } from './types'

export const parseInvoke = (event: CommonEvent) => {
  if (event.version !== 'invokeEvent') throw new NotFoundError('Route not found')
  return {}
}

export const rejectUnanswered: HandlerFn = async () => {
  const { vacations } = await getServices()
  return { rejected: await vacations.rejectUnanswered() }
}
