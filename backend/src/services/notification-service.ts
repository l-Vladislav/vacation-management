import { statuses } from '../entities/status'
import type { User } from '../entities/user'
import type { VacationRequest } from '../entities/vacation-request'

export type Mail = { to: string; subject: string; text: string }

export interface Mailer {
  send(mail: Mail): Promise<void>
}

export interface ValidatorFinder {
  findValidators(): Promise<User[]>
}

const describeDates = ({ startDate, endDate }: VacationRequest) =>
  startDate === endDate ? startDate : `${startDate} to ${endDate}`

export class NotificationService {
  readonly #users: ValidatorFinder
  readonly #mailer: Mailer

  constructor(users: ValidatorFinder, mailer: Mailer) {
    this.#users = users
    this.#mailer = mailer
  }

  requestSubmitted(request: VacationRequest): Promise<void> {
    return this.#notify(async () => {
      const author = request.user!.name
      for (const validator of await this.#users.findValidators()) {
        await this.#mailer.send({
          to: validator.email,
          subject: `New vacation request from ${author}`,
          text: `${author} asks for ${describeDates(request)}. Please approve or reject it.`,
        })
      }
    })
  }

  requestDecided(request: VacationRequest): Promise<void> {
    return this.#notify(async () => {
      const decision = request.statusId === statuses.approved ? 'approved' : 'rejected'
      const note = request.comment ? ` Comment: ${request.comment}` : ''
      await this.#mailer.send({
        to: request.user!.email,
        subject: `Your vacation request was ${decision}`,
        text: `Your request for ${describeDates(request)} was ${decision}.${note}`,
      })
    })
  }

  // The action is already saved: a failed notification is logged and must not turn it into an error.
  async #notify(send: () => Promise<void>) {
    try {
      await send()
    } catch (error) {
      console.error(error)
    }
  }
}
