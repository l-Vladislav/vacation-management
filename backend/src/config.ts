function required(key: string): string {
  const value = process.env[key]
  if (!value) throw new Error(`Missing environment variable ${key}`)
  return value
}

export const config = {
  databaseUrl: () => required('DATABASE_URL'),
  jwtSecret: () => required('JWT_SECRET'),
}
