import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm'

@Entity('departments')
@Unique('departments_name_key', ['name'])
export class Department {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'departments_pkey' })
  id!: number

  @Column('varchar')
  name!: string
}
