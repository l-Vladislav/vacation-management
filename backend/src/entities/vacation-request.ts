import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Exclusion,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { Status, statuses, type StatusId } from './status'
import { User } from './user'

const { pending, approved, rejected } = statuses

@Entity('vacation_requests')
@Check('vacation_requests_dates_in_order', `"end_date" >= "start_date"`)
@Check('vacation_requests_substitute_not_self', `"substitute_id" <> "user_id"`)
@Check(
  'vacation_requests_rejection_has_comment',
  `"status_id" <> ${rejected} OR ("comment" IS NOT NULL AND btrim("comment") <> '')`,
)
@Check(
  'vacation_requests_decision_recorded',
  `CASE "status_id" WHEN ${approved} THEN "decided_by_id" IS NOT NULL AND "decided_at" IS NOT NULL WHEN ${rejected} THEN "decided_at" IS NOT NULL ELSE "decided_by_id" IS NULL AND "decided_at" IS NULL END`,
)
@Exclusion(
  'vacation_requests_no_overlap',
  `USING gist ("user_id" WITH =, daterange("start_date", "end_date", '[]') WITH &&) WHERE ("status_id" IN (${pending}, ${approved}))`,
)
export class VacationRequest {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'vacation_requests_pkey' })
  id!: number

  @Column('int', { name: 'user_id' })
  userId!: number

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'vacation_requests_user_id_fkey' })
  user?: User

  @Column('date', { name: 'start_date' })
  startDate!: string

  @Column('date', { name: 'end_date' })
  endDate!: string

  @Column('varchar', { length: 500, nullable: true })
  reason!: string | null

  @Column('int', { name: 'substitute_id', nullable: true })
  substituteId!: number | null

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'substitute_id',
    foreignKeyConstraintName: 'vacation_requests_substitute_id_fkey',
  })
  substitute?: User | null

  @Column('int', { name: 'status_id', default: pending })
  statusId!: StatusId

  @ManyToOne(() => Status)
  @JoinColumn({ name: 'status_id', foreignKeyConstraintName: 'vacation_requests_status_id_fkey' })
  status?: Status

  @Column('varchar', { length: 500, nullable: true })
  comment!: string | null

  // Null on a rejected request means the system rejected it automatically.
  @Column('int', { name: 'decided_by_id', nullable: true })
  decidedById!: number | null

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'decided_by_id',
    foreignKeyConstraintName: 'vacation_requests_decided_by_id_fkey',
  })
  decidedBy?: User | null

  @Column('timestamptz', { name: 'decided_at', nullable: true })
  decidedAt!: Date | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date
}
