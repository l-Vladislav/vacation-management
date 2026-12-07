import { defineConfig } from 'vitest/config'

// The 401 tests verify a forged token, so they need a secret even without a .env file.
export default defineConfig({ test: { env: { JWT_SECRET: 'test-secret' } } })
