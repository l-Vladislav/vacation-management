import type { DataSource, Repository } from 'typeorm'
import { User } from '../entities/user'
import type { UserLookup } from '../services/auth-service'
import type { UserFinder } from '../services/user-service'

export class TypeOrmUsers implements UserLookup, UserFinder {
  readonly #repository: Repository<User>

  constructor(dataSource: DataSource) {
    this.#repository = dataSource.getRepository(User)
  }

  findById(id: number) {
    return this.#repository.findOneBy({ id })
  }

  findByEmail(email: string) {
    return this.#repository.findOneBy({ email })
  }
}
