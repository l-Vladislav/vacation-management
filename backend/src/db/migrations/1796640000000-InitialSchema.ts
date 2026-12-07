import { MigrationInterface, QueryRunner } from 'typeorm'

export class InitialSchema1796640000000 implements MigrationInterface {
  name = 'InitialSchema1796640000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS btree_gist`)
    await queryRunner.query(
      `CREATE TABLE "departments" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, CONSTRAINT "departments_name_key" UNIQUE ("name"), CONSTRAINT "departments_pkey" PRIMARY KEY ("id"))`,
    )
    await queryRunner.query(
      `CREATE TABLE "roles" ("id" integer NOT NULL, "name" character varying NOT NULL, CONSTRAINT "roles_name_key" UNIQUE ("name"), CONSTRAINT "roles_pkey" PRIMARY KEY ("id"))`,
    )
    await queryRunner.query(
      `INSERT INTO "roles" ("id", "name") VALUES (1, 'requester'), (2, 'validator')`,
    )
    await queryRunner.query(
      `CREATE TABLE "statuses" ("id" integer NOT NULL, "name" character varying NOT NULL, CONSTRAINT "statuses_name_key" UNIQUE ("name"), CONSTRAINT "statuses_pkey" PRIMARY KEY ("id"))`,
    )
    await queryRunner.query(
      `INSERT INTO "statuses" ("id", "name") VALUES (1, 'pending'), (2, 'approved'), (3, 'rejected'), (4, 'cancelled')`,
    )
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "email" character varying NOT NULL, "password_hash" character varying NOT NULL, "role_id" integer NOT NULL, "department_id" integer NOT NULL, CONSTRAINT "users_email_key" UNIQUE ("email"), CONSTRAINT "users_email_lowercase" CHECK ("email" = lower("email")), CONSTRAINT "users_pkey" PRIMARY KEY ("id"))`,
    )
    await queryRunner.query(
      `CREATE TABLE "vacation_requests" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "start_date" date NOT NULL, "end_date" date NOT NULL, "reason" text, "status_id" integer NOT NULL DEFAULT '1', "comment" text, "decided_by_id" integer, "decided_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "vacation_requests_comment_length" CHECK (char_length("comment") <= 500), CONSTRAINT "vacation_requests_reason_length" CHECK (char_length("reason") <= 500), CONSTRAINT "vacation_requests_decision_recorded" CHECK (CASE "status_id" WHEN 2 THEN "decided_by_id" IS NOT NULL AND "decided_at" IS NOT NULL WHEN 3 THEN "decided_at" IS NOT NULL ELSE "decided_by_id" IS NULL AND "decided_at" IS NULL END), CONSTRAINT "vacation_requests_rejection_has_comment" CHECK ("status_id" <> 3 OR ("comment" IS NOT NULL AND btrim("comment") <> '')), CONSTRAINT "vacation_requests_dates_in_order" CHECK ("end_date" >= "start_date"), CONSTRAINT "vacation_requests_no_overlap" EXCLUDE USING gist ("user_id" WITH =, daterange("start_date", "end_date", '[]') WITH &&) WHERE ("status_id" IN (1, 2)), CONSTRAINT "vacation_requests_pkey" PRIMARY KEY ("id"))`,
    )
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    )
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "users_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    )
    await queryRunner.query(
      `ALTER TABLE "vacation_requests" ADD CONSTRAINT "vacation_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    )
    await queryRunner.query(
      `ALTER TABLE "vacation_requests" ADD CONSTRAINT "vacation_requests_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "statuses"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    )
    await queryRunner.query(
      `ALTER TABLE "vacation_requests" ADD CONSTRAINT "vacation_requests_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "vacation_requests"`)
    await queryRunner.query(`DROP TABLE "users"`)
    await queryRunner.query(`DROP TABLE "statuses"`)
    await queryRunner.query(`DROP TABLE "roles"`)
    await queryRunner.query(`DROP TABLE "departments"`)
    await queryRunner.query(`DROP EXTENSION IF EXISTS btree_gist`)
  }
}
