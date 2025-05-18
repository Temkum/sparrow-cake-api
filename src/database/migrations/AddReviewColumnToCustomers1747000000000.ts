import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddReviewColumnToCustomers1747000000000
  implements MigrationInterface
{
  name = 'AddReviewColumnToCustomers1747000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add customer_id column to reviews table if it doesn't exist
    await queryRunner.query(
      `ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "customer_id" integer`,
    );

    // Add foreign key constraint for customer_id
    await queryRunner.query(`
            ALTER TABLE "reviews" 
            ADD CONSTRAINT "fk_review_customer" 
            FOREIGN KEY ("customer_id") 
            REFERENCES "customers"("id") 
            ON DELETE CASCADE
        `);

    // Add index for better query performance
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_reviews_customer_id" 
            ON "reviews" ("customer_id")
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the index
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_reviews_customer_id"`);

    // Remove foreign key constraint
    await queryRunner.query(
      `ALTER TABLE "reviews" DROP CONSTRAINT IF EXISTS "fk_review_customer"`,
    );

    // Remove customer_id column
    await queryRunner.query(
      `ALTER TABLE "reviews" DROP COLUMN IF EXISTS "customer_id"`,
    );
  }
}
