import { Column, Entity, PrimaryColumn, Unique } from 'typeorm'

// The initial migration inserts these rows with these ids, so the code can refer to them as constants.
export const roles = { requester: 1, validator: 2 } as const
export type RoleId = (typeof roles)[keyof typeof roles]

@Entity('roles')
@Unique('roles_name_key', ['name'])
export class Role {
  @PrimaryColumn('int', { primaryKeyConstraintName: 'roles_pkey' })
  id!: RoleId

  @Column('varchar')
  name!: string
}
