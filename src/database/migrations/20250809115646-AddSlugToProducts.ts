import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSlugToProducts1750000000000 implements MigrationInterface {
  name = 'AddSlugToProducts1750000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // First, add the column as nullable
    await queryRunner.query(`
      ALTER TABLE "products" 
      ADD COLUMN IF NOT EXISTS "slug" VARCHAR(255) NULL
    `);

    // Generate slugs for existing rows
    await queryRunner.query(`
      UPDATE "products" 
      SET "slug" = LOWER(REPLACE(REPLACE("name", ' ', '-'), '''', '')) || '-' || "id"
      WHERE "slug" IS NULL
    `);

    // Now alter the column to be NOT NULL
    await queryRunner.query(`
      ALTER TABLE "products" 
      ALTER COLUMN "slug" SET NOT NULL,
      ADD CONSTRAINT "UQ_products_slug" UNIQUE ("slug")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "products" 
      DROP CONSTRAINT IF EXISTS "UQ_products_slug",
      DROP COLUMN IF EXISTS "slug"
    `);
  }
}
