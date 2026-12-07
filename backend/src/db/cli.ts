import { loadEnv } from 'commoneventframework'
import { createDataSource } from './data-source'

// loadEnv reads .env synchronously before its first await, so DATABASE_URL is set below.
void loadEnv()

export default createDataSource()
