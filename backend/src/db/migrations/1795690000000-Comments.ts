import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Comments1795690000000 implements MigrationInterface {
  name = 'Comments1795690000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "comments" (
        "id" SERIAL NOT NULL,
        "user_id" integer NOT NULL,
        "model_id" integer NOT NULL,
        "content" character varying(1000) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_comments" PRIMARY KEY ("id"),
        CONSTRAINT "FK_comments_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id")
          ON DELETE CASCADE,
        CONSTRAINT "FK_comments_model"
          FOREIGN KEY ("model_id") REFERENCES "models"("id")
          ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "IDX_comments_model_id" ON "comments" ("model_id")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_comments_model_id"`);
    await queryRunner.query(`DROP TABLE "comments"`);
  }
}
