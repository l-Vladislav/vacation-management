import type { CommonEvent } from 'commoneventframework/dist/types/commonEvent'

const name = 'session'
export const sessionSeconds = 8 * 60 * 60

function cookie(value: string, maxAge: number): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${name}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`
}

export const setSession = (token: string) => ({ 'Set-Cookie': cookie(token, sessionSeconds) })

export const clearSession = () => ({ 'Set-Cookie': cookie('', 0) })

export function readSession(event: CommonEvent): string | undefined {
  // API Gateway passes cookies separately; the local dev server only as a header.
  if (event.cookies?.[name]) return event.cookies[name]
  const header = Object.entries(event.headers ?? {}).find(([key]) => key.toLowerCase() === 'cookie')
  return header?.[1]
    ?.split(';')
    .map((part) => part.trim().split('='))
    .find(([key]) => key === name)?.[1]
}
