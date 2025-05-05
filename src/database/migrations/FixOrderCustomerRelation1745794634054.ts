import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixOrderCustomerRelation1745794634054
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop existing foreign key if it exists
    await queryRunner.query(`
            DO $$ 
            BEGIN
                IF EXISTS (
                    SELECT 1 
                    FROM information_schema.table_constraints 
                    WHERE constraint_name = 'FK_orders_customer' 
                    AND table_name = 'orders'
                ) THEN
                    ALTER TABLE "orders" DROP CONSTRAINT "FK_orders_customer";
                END IF;
            END $$;
        `);

    // Add the foreign key constraint with proper configuration
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "FK_orders_customer"
            FOREIGN KEY ("customer_id")
            REFERENCES "customers"("id")
            ON DELETE SET NULL
            ON UPDATE CASCADE;
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the new foreign key
    await queryRunner.query(`
            ALTER TABLE "orders" DROP CONSTRAINT "FK_orders_customer";
        `);

    // Restore the original foreign key
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "FK_orders_customer"
            FOREIGN KEY ("customer_id")
            REFERENCES "customers"("id")
            ON DELETE SET NULL;
        `);
  }
}
