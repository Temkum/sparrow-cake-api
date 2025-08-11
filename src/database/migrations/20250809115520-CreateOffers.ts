import { MigrationInterface, QueryRunner } from 'typeorm';

export class _20250809115520CreateOffers implements MigrationInterface {
  name = '20250809115520-CreateOffers';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create the update_updated_at_column function if it doesn't exist
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Create the offers table if it doesn't exist
    const tableExists = await queryRunner.hasTable('offers');
    if (!tableExists) {
      await queryRunner.query(`
        CREATE TABLE offers (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          product_id INTEGER NOT NULL,
          discount_type VARCHAR(20) CHECK (discount_type IN ('percentage', 'fixed')),
          discount_value NUMERIC(10, 2) NOT NULL,
          start_time TIMESTAMP NOT NULL,
          end_time TIMESTAMP NOT NULL,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
          CONSTRAINT fk_offer_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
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
    await queryRunner.query(
      'DROP TRIGGER IF EXISTS update_offers_updated_at ON offers',
    );
    await queryRunner.query('DROP TABLE IF EXISTS offers');
    await queryRunner.query(
      'DROP FUNCTION IF EXISTS update_updated_at_column()',
    );
  }
}
