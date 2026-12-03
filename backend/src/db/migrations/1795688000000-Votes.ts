import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Votes1795688000000 implements MigrationInterface {
  name = 'Votes1795688000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."vote_direction" AS ENUM('UP', 'DOWN')`,
    );

    await queryRunner.query(`
      CREATE TABLE "votes" (
        "user_id" integer NOT NULL,
        "model_id" integer NOT NULL,
        "direction" "public"."vote_direction" NOT NULL,
        CONSTRAINT "PK_votes" PRIMARY KEY ("user_id", "model_id"),
        CONSTRAINT "FK_votes_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id")
          ON DELETE CASCADE,
        CONSTRAINT "FK_votes_model"
          FOREIGN KEY ("model_id") REFERENCES "models"("id")
          ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "IDX_votes_model_id" ON "votes" ("model_id")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "votes"`);
    await queryRunner.query(`DROP TYPE "public"."vote_direction"`);
  }
}
