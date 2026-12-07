import { Context } from 'commoneventframework'
import { LambdaEvent } from 'commoneventframework/dist/types/commonEvent'
import { handler } from '../src/index'

export async function call(
  method: string,
  path: string,
  { cookie, body }: { cookie?: string; body?: unknown } = {},
) {
  const event = {
    version: 'commonEvent',
    method,
    path,
    body: body === undefined ? '' : JSON.stringify(body),
    headers: cookie ? { cookie } : {},
    queryStringParameters: {},
    pathParameters: {},
  } as unknown as LambdaEvent
  const response = await handler(event, {} as Context)
  return { status: response.statusCode, body: JSON.parse(String(response.body)) }
}
