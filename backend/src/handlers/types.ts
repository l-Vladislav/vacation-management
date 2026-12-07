import { APIGatewayProxyStructuredResultV2 } from 'commoneventframework'
import { CommonEvent } from 'commoneventframework/dist/types/commonEvent'
import type { AuthUser } from '../auth/auth-user'

export type WithUser = { user: AuthUser }

export type InputParserFn = (event: CommonEvent) => unknown

export type HandlerFn<TInput = unknown> = (
  input: TInput,
  event: CommonEvent,
) => Promise<APIGatewayProxyStructuredResultV2 | object>
