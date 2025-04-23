// src/migrations/1712345678902-CreateCategorySearchIndexes.ts
import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCategorySearchIndexes1712345678902
  implements MigrationInterface
{
  name = 'CreateCategorySearchIndexes1712345678902';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create GIN indexes for trigram search
    await queryRunner.query(`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS IDX_CATEGORY_NAME_GIN 
      ON categories USING gin (name gin_trgm_ops);
    `);

    await queryRunner.query(`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS IDX_CATEGORY_DESCRIPTION_GIN 
      ON categories USING gin (description gin_trgm_ops);
    `);

    // Create B-tree index for sorting
    await queryRunner.query(`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS IDX_CATEGORY_NAME_SORT 
      ON categories(name);
    `);

    // Partial index for active categories
    await queryRunner.query(`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS IDX_CATEGORY_ACTIVE 
      ON categories(isActive) WHERE isActive = true;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS IDX_CATEGORY_NAME_GIN`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS IDX_CATEGORY_DESCRIPTION_GIN`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS IDX_CATEGORY_NAME_SORT`);
    await queryRunner.query(`DROP INDEX IF EXISTS IDX_CATEGORY_ACTIVE`);
  }
}
