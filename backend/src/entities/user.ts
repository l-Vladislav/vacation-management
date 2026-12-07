import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { Department } from './department'
import { Role, type RoleId } from './role'

@Entity('users')
@Unique('users_email_key', ['email'])
@Check('users_email_lowercase', `"email" = lower("email")`)
export class User {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'users_pkey' })
  id!: number

  @Column('varchar')
  name!: string

  @Column('varchar')
  email!: string

  @Column('varchar', { name: 'password_hash' })
  passwordHash!: string

  @Column('int', { name: 'role_id' })
  roleId!: RoleId

  @ManyToOne(() => Role)
  @JoinColumn({ name: 'role_id', foreignKeyConstraintName: 'users_role_id_fkey' })
  role?: Role

  @Column('int', { name: 'department_id' })
  departmentId!: number

  @ManyToOne(() => Department)
  @JoinColumn({ name: 'department_id', foreignKeyConstraintName: 'users_department_id_fkey' })
  department?: Department
}
