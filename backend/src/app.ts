import { JwtTokens } from './auth/jwt-tokens'
import { config } from './config'
import { createDataSource } from './db/data-source'
import { TypeOrmUsers } from './repositories/typeorm-users'
import { TypeOrmVacationRequests } from './repositories/typeorm-vacation-requests'
import { AuthService } from './services/auth-service'
import { today } from './services/dates'
import { UserService } from './services/user-service'
import { VacationService } from './services/vacation-service'

export type Services = {
  auth: AuthService
  users: UserService
  vacations: VacationService
}

async function createServices(): Promise<Services> {
  const dataSource = await createDataSource().initialize()
  const users = new TypeOrmUsers(dataSource)
  return {
    auth: new AuthService(users, getTokens()),
    users: new UserService(users),
    vacations: new VacationService(new TypeOrmVacationRequests(dataSource), users, today),
  }
}

let tokens: JwtTokens | undefined

export function getTokens(): JwtTokens {
  tokens ??= new JwtTokens(config.jwtSecret())
  return tokens
}

let services: Promise<Services> | undefined

export function getServices(): Promise<Services> {
  services ??= createServices().catch((error: unknown) => {
    services = undefined
    throw error
  })
  return services
}
