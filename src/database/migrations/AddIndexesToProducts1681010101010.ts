import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIndexesToProducts1681010101010 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "IDX_product_name" ON "products" ("name")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_product_slug" ON "products" ("slug")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_product_price" ON "products" ("price")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_product_costPerUnit" ON "products" ("costPerUnit")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_product_isActive" ON "products" ("isActive")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_product_created_at" ON "products" ("created_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_product_updated_at" ON "products" ("updated_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_product_name"`);
    await queryRunner.query(`DROP INDEX "IDX_product_slug"`);
    await queryRunner.query(`DROP INDEX "IDX_product_price"`);
    await queryRunner.query(`DROP INDEX "IDX_product_costPerUnit"`);
    await queryRunner.query(`DROP INDEX "IDX_product_isActive"`);
    await queryRunner.query(`DROP INDEX "IDX_product_created_at"`);
    await queryRunner.query(`DROP INDEX "IDX_product_updated_at"`);
  }
}
