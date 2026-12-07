import axios from 'axios'

export const api = axios.create({ baseURL: '/api' })

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) return error.response?.data?.error ?? 'The server is not reachable'
  return 'Something went wrong'
}
