import { loadEnv } from 'commoneventframework'

const envReady = loadEnv()

import './generated/HandlerRegistry'

import {
  APIGatewayProxyStructuredResultV2,
  Context,
  buildCommonEvent,
  getRouteConfig,
  resolveHandlerRef,
  Response,
  setLambdaContext,
  startDevServer,
} from 'commoneventframework'
import path from 'node:path'
import { InvokeEvent, LambdaEvent } from 'commoneventframework/dist/types/commonEvent'
import { HandlerFn, InputParserFn } from './handlers/types'
import { toErrorResponse } from './http/error-response'

const routesFile = path.join(__dirname, 'root.yaml')
// CEF parses root.yaml each time it gets the path, so it gets it only on the first event.
let routesLoaded = false

// CEF adds routes that expose runtime details; only its API docs are kept.
const isHiddenBuiltin = (handler: string) =>
  handler.startsWith('__builtin__/') && !handler.startsWith('__builtin__/doc')

const isResult = (value: unknown): value is APIGatewayProxyStructuredResultV2 =>
  typeof value === 'object' && value !== null && 'statusCode' in value

export const handler = async (
  event: LambdaEvent,
  context: Context,
): Promise<APIGatewayProxyStructuredResultV2> => {
  await envReady
  await setLambdaContext(context)
  try {
    const commonEvent = buildCommonEvent(event, routesLoaded ? undefined : routesFile)
    routesLoaded = true
    const route = getRouteConfig(commonEvent)
    if (!route?.handler || isHiddenBuiltin(route.handler)) {
      return new Response(404, { error: 'Route not found' })
    }

    const handlerFn = resolveHandlerRef(route.handler) as HandlerFn
    const parserFn = route.inputParser
      ? (resolveHandlerRef(route.inputParser) as InputParserFn)
      : undefined
    const input = parserFn ? await parserFn(commonEvent) : {}
    if (input instanceof Response) return input

    const result = await handlerFn(input, commonEvent)
    return isResult(result) ? result : new Response(200, result)
  } catch (error) {
    return toErrorResponse(error)
  }
}

const rejectUnanswered: InvokeEvent = { path: '/jobs/reject-unanswered', body: {} }

if (process.argv.includes('--local')) {
  startDevServer(handler)
  // Stands in for the EventBridge schedule that invokes the Lambda in AWS.
  const runScheduledJob = () => void handler(rejectUnanswered, {} as Context)
  runScheduledJob()
  setInterval(runScheduledJob, 60_000)
}
