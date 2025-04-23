import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateProductCategoryRelation1648422000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get the actual constraint name
    const result = await queryRunner.query(`
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE table_name = 'products'
            AND constraint_type = 'FOREIGN KEY'
            AND constraint_name LIKE '%category%'
        `);

    if (result && result.length > 0) {
      const constraintName = result[0].constraint_name;

      // Drop the existing constraint
      await queryRunner.query(`
                ALTER TABLE products
                DROP CONSTRAINT "${constraintName}"
            `);

      // Add the new constraint with ON DELETE SET NULL
      await queryRunner.query(`
                ALTER TABLE products
                ADD CONSTRAINT "${constraintName}"
                FOREIGN KEY ("categoryId")
                REFERENCES categories(id)
                ON DELETE SET NULL
            `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Get the actual constraint name
    const result = await queryRunner.query(`
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE table_name = 'products'
            AND constraint_type = 'FOREIGN KEY'
            AND constraint_name LIKE '%category%'
        `);

    if (result && result.length > 0) {
      const constraintName = result[0].constraint_name;

      // Drop the existing constraint
      await queryRunner.query(`
                ALTER TABLE products
                DROP CONSTRAINT "${constraintName}"
            `);

      // Add the new constraint with ON DELETE CASCADE
      await queryRunner.query(`
                ALTER TABLE products
                ADD CONSTRAINT "${constraintName}"
                FOREIGN KEY ("categoryId")
                REFERENCES categories(id)
                ON DELETE CASCADE
            `);
    }
  }
}
