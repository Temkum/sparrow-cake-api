import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixSchemaAndAddOffers1750000000001 implements MigrationInterface {
  name = 'FixSchemaAndAddOffers1750000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. First, create the update_updated_at_column function if it doesn't exist
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // 2. Handle the products.slug column safely
    const hasSlugColumn = await queryRunner.hasColumn('products', 'slug');

    if (!hasSlugColumn) {
      // Add the column as nullable first
      await queryRunner.query(`
        ALTER TABLE "products" 
        ADD COLUMN "slug" VARCHAR(255) NULL
      `);

      // Generate slugs for existing rows
      await queryRunner.query(`
        UPDATE "products" 
        SET "slug" = LOWER(REPLACE(REPLACE("name", ' ', '-'), '''', '')) || '-' || "id"
        WHERE "slug" IS NULL
      `);

      // Now make it NOT NULL and add unique constraint
      await queryRunner.query(`
        ALTER TABLE "products" 
        ALTER COLUMN "slug" SET NOT NULL,
        ADD CONSTRAINT "UQ_products_slug" UNIQUE ("slug")
      `);
    }

    // 3. Create the offers table if it doesn't exist
    const offersTableExists = await queryRunner.hasTable('offers');

    if (!offersTableExists) {
      await queryRunner.query(`
        CREATE TABLE offers (
          id SERIAL PRIMARY KEY,
          product_id INTEGER NOT NULL,
          discount_type VARCHAR(20) CHECK (discount_type IN ('percentage', 'fixed')),
          discount_value NUMERIC(10, 2) NOT NULL,
          start_time TIMESTAMP NOT NULL,
          end_time TIMESTAMP NOT NULL,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
          CONSTRAINT fk_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        );
      `);

      // Create the trigger for updated_at
      await queryRunner.query(`
        CREATE TRIGGER update_offers_updated_at
        BEFORE UPDATE ON offers
        FOR EACH ROW
        EXECUTE PROCEDURE update_updated_at_column();
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the offers table and its trigger
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS update_offers_updated_at ON offers;
      DROP TABLE IF EXISTS offers;
    `);

    // We won't drop the slug column as it might be in use
    // But we'll drop the unique constraint if it exists
    const hasSlugConstraint = await queryRunner.query(`
      SELECT 1 FROM pg_constraint WHERE conname = 'UQ_products_slug'
    `);

    if (hasSlugConstraint && hasSlugConstraint.length > 0) {
      await queryRunner.query(`
        ALTER TABLE products DROP CONSTRAINT IF EXISTS "UQ_products_slug";
      `);
    }
  }
}
