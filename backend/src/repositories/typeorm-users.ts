import type { DataSource, Repository } from 'typeorm'
import { Department } from '../entities/department'
import { roles } from '../entities/role'
import { User } from '../entities/user'
import type { UserLookup } from '../services/auth-service'
import type { DepartmentUsers } from '../services/coverage-service'
import type { ValidatorFinder } from '../services/notification-service'
import type { UserFinder } from '../services/user-service'

export class TypeOrmUsers implements UserLookup, UserFinder, DepartmentUsers, ValidatorFinder {
  readonly #repository: Repository<User>
  readonly #departments: Repository<Department>

  constructor(dataSource: DataSource) {
    this.#repository = dataSource.getRepository(User)
    this.#departments = dataSource.getRepository(Department)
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

  findValidators() {
    return this.#repository.findBy({ roleId: roles.validator })
  }

  findDepartments() {
    return this.#departments.find({ order: { name: 'ASC' } })
  }
}
