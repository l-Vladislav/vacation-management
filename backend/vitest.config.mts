import { configDefaults, defineConfig } from 'vitest/config'

// The 401 tests verify a forged token, so they need a secret even without a .env file.
export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, 'test/db/**'],
    env: { JWT_SECRET: 'test-secret' },
  },
})
