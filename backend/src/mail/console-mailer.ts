import type { Mail, Mailer } from '../services/notification-service'

export const consoleMailer: Mailer = {
  async send({ to, subject, text }: Mail) {
    console.log(`Mail to ${to}: ${subject}\n${text}`)
  },
}
