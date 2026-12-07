import bcrypt from 'bcryptjs'
import type { AuthUser } from '../auth/auth-user'
import type { User } from '../entities/user'
import { UnauthorizedError } from '../errors'

export interface UserLookup {
  findByEmail(email: string): Promise<User | null>
}

export interface TokenSigner {
  sign(user: AuthUser): string
}

// Compared when the email is unknown, so the response time does not reveal which emails exist.
const unknownUserHash = '$2b$10$5QnQ8QtEd6rbYV/z1rzGqeX47YvpW5vHNOS3Rsl7IfyApFYenHYy.'

export class AuthService {
  readonly #users: UserLookup
  readonly #tokens: TokenSigner

  constructor(users: UserLookup, tokens: TokenSigner) {
    this.#users = users
    this.#tokens = tokens
  }

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const user = await this.#users.findByEmail(email.trim().toLowerCase())
    const matches = await bcrypt.compare(password, user?.passwordHash ?? unknownUserHash)
    if (!user || !matches) {
      throw new UnauthorizedError('Invalid email or password')
    }
    return { token: this.#tokens.sign(user), user }
  }
}
