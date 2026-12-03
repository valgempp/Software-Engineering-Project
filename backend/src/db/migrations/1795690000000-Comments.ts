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
        CONSTRAINT "FK_4c675567d2a58f0b07cef09c13d"
          FOREIGN KEY ("user_id") REFERENCES "users"("id")
          ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_0da0a249f71e90b4948e21d4bc4"
          FOREIGN KEY ("model_id") REFERENCES "models"("id")
          ON DELETE RESTRICT ON UPDATE NO ACTION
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
