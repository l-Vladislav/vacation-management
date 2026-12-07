import { JwtTokens } from './auth/jwt-tokens'
import { config } from './config'
import { createDataSource } from './db/data-source'
import { TypeOrmUsers } from './repositories/typeorm-users'
import { AuthService } from './services/auth-service'
import { UserService } from './services/user-service'

export type Services = {
  auth: AuthService
  users: UserService
}

async function createServices(): Promise<Services> {
  const dataSource = await createDataSource().initialize()
  const users = new TypeOrmUsers(dataSource)
  return {
    auth: new AuthService(users, getTokens()),
    users: new UserService(users),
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
