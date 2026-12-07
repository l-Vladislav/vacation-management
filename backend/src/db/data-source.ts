import { types } from 'pg'
import { DataSource } from 'typeorm'
import { config } from '../config'
import { Department } from '../entities/department'
import { Role } from '../entities/role'
import { Status } from '../entities/status'
import { User } from '../entities/user'
import { VacationRequest } from '../entities/vacation-request'

// Keep DATE columns as 'YYYY-MM-DD' strings so no timezone shifts the day.
types.setTypeParser(types.builtins.DATE, (value) => value)

export function createDataSource(): DataSource {
  return new DataSource({
    type: 'postgres',
    url: config.databaseUrl(),
    entities: [Department, Role, Status, User, VacationRequest],
    migrations: [__dirname + '/migrations/*.ts'],
  })
}
