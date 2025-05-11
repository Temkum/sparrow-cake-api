import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropReviewsTable01746584106000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints first
    await queryRunner.query(`
      ALTER TABLE reviews DROP CONSTRAINT IF EXISTS "FK_reviews_user_id";
      ALTER TABLE reviews DROP CONSTRAINT IF EXISTS "FK_reviews_product_id";
      ALTER TABLE reviews DROP CONSTRAINT IF EXISTS "FK_reviews_customer_id";
    `);

    // Drop indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_reviews_product_id;
      DROP INDEX IF EXISTS idx_reviews_customer_id;
      DROP INDEX IF EXISTS idx_reviews_user_id;
      DROP INDEX IF EXISTS idx_reviews_created_at;
      DROP INDEX IF EXISTS idx_reviews_is_deleted;
    `);

    // Finally drop the table
    await queryRunner.query(`DROP TABLE IF EXISTS reviews;`);
  }

  public async down(): Promise<void> {
    // No down migration needed as this is a cleanup migration
  }
}
