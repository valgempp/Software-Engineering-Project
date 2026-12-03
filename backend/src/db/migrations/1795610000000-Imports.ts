import { Table, type MigrationInterface, type QueryRunner } from 'typeorm';

export class Imports1795610000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.createTable(
      new Table({
        name: 'model_aliases',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          { name: 'source_id', type: 'integer' },
          { name: 'external_name', type: 'varchar', length: '255' },
          { name: 'model_id', type: 'integer', isNullable: true },
        ],
        uniques: [{ columnNames: ['source_id', 'external_name'] }],
        foreignKeys: [
          {
            columnNames: ['source_id'],
            referencedTableName: 'sources',
            referencedColumnNames: ['id'],
            onDelete: 'RESTRICT',
          },
          {
            columnNames: ['model_id'],
            referencedTableName: 'models',
            referencedColumnNames: ['id'],
            onDelete: 'SET NULL',
          },
        ],
      }),
    );
    await runner.createTable(
      new Table({
        name: 'news',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          { name: 'title', type: 'varchar', length: '500' },
          { name: 'url', type: 'text', isUnique: true },
          { name: 'published_at', type: 'timestamptz' },
          { name: 'source_id', type: 'integer' },
        ],
        foreignKeys: [
          {
            columnNames: ['source_id'],
            referencedTableName: 'sources',
            referencedColumnNames: ['id'],
            onDelete: 'RESTRICT',
          },
        ],
      }),
    );
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.dropTable('news');
    await runner.dropTable('model_aliases');
  }
}
