import { Column, Entity, PrimaryColumn, Unique } from 'typeorm'

// The initial migration inserts these rows with these ids, so the code can refer to them as constants.
export const statuses = { pending: 1, approved: 2, rejected: 3, cancelled: 4 } as const
export type StatusId = (typeof statuses)[keyof typeof statuses]

@Entity('statuses')
@Unique('statuses_name_key', ['name'])
export class Status {
  @PrimaryColumn('int', { primaryKeyConstraintName: 'statuses_pkey' })
  id!: StatusId

  @Column('varchar')
  name!: string
}
