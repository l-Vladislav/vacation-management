import type { DataSource, Repository } from 'typeorm'
import { roles } from '../entities/role'
import { User } from '../entities/user'
import type { UserLookup } from '../services/auth-service'
import type { DepartmentUsers } from '../services/coverage-service'
import type { UserFinder } from '../services/user-service'

export class TypeOrmUsers implements UserLookup, UserFinder, DepartmentUsers {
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

  countRequesters(departmentId: number) {
    return this.#repository.countBy({ departmentId, roleId: roles.requester })
  }

  findRequesters() {
    return this.#repository.find({ where: { roleId: roles.requester }, order: { name: 'ASC' } })
  }
}
