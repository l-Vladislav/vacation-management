import { invalidSession, type AuthUser } from '../auth/auth-user'
import type { User } from '../entities/user'
import { UnauthorizedError } from '../errors'

export interface UserFinder {
  findById(id: number): Promise<User | null>
}

export class UserService {
  readonly #users: UserFinder

  constructor(users: UserFinder) {
    this.#users = users
  }

  async me(user: AuthUser): Promise<User> {
    const found = await this.#users.findById(user.id)
    if (!found) throw new UnauthorizedError(invalidSession)
    return found
  }
}
