import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddSubstitute1796660000000 implements MigrationInterface {
  name = 'AddSubstitute1796660000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "vacation_requests" ADD "substitute_id" integer`)
    await queryRunner.query(
      `ALTER TABLE "vacation_requests" ADD CONSTRAINT "vacation_requests_substitute_not_self" CHECK ("substitute_id" <> "user_id")`,
    )
    await queryRunner.query(
      `ALTER TABLE "vacation_requests" ADD CONSTRAINT "vacation_requests_substitute_id_fkey" FOREIGN KEY ("substitute_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "vacation_requests" DROP CONSTRAINT "vacation_requests_substitute_id_fkey"`,
    )
    await queryRunner.query(
      `ALTER TABLE "vacation_requests" DROP CONSTRAINT "vacation_requests_substitute_not_self"`,
    )
    await queryRunner.query(`ALTER TABLE "vacation_requests" DROP COLUMN "substitute_id"`)
  }
}
