import jwt from 'jsonwebtoken'
import { roles } from '../entities/role'
import { UnauthorizedError } from '../errors'
import { sessionSeconds } from '../http/session-cookie'
import { invalidSession, type AuthUser } from './auth-user'

const roleIds: number[] = Object.values(roles)

export class JwtTokens {
  readonly #secret: string

  constructor(secret: string) {
    this.#secret = secret
  }

  sign(user: AuthUser): string {
    return jwt.sign({ roleId: user.roleId }, this.#secret, {
      subject: String(user.id),
      expiresIn: sessionSeconds,
    })
  }

  verify(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.#secret, { algorithms: ['HS256'] })
      if (typeof payload === 'string' || !roleIds.includes(payload.roleId)) throw new Error()
      return { id: Number(payload.sub), roleId: payload.roleId }
    } catch {
      throw new UnauthorizedError(invalidSession)
    }
  }
}
