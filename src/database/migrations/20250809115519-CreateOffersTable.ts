import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOffersTable1740000000000 implements MigrationInterface {
  name = 'CreateOffersTable1740000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE offers (
                id SERIAL PRIMARY KEY,
                product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
                discount_type VARCHAR(20) CHECK (discount_type IN ('percentage', 'fixed')),
                discount_value NUMERIC(10, 2) NOT NULL,
                start_time TIMESTAMP NOT NULL,
                end_time TIMESTAMP NOT NULL,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMP NOT NULL DEFAULT NOW()
            );
        `);

    await queryRunner.query(`
            CREATE TRIGGER update_offers_updated_at
            BEFORE UPDATE ON offers
            FOR EACH ROW
            EXECUTE PROCEDURE update_updated_at_column();
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS update_offers_updated_at ON offers;`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS offers;`);
  }
}
