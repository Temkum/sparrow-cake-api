import { MigrationInterface, QueryRunner, TableIndex } from 'typeorm';

export class FixCustomerEmailUniqueConstraint1746998450000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the existing index with the problematic constraint
    await queryRunner.dropIndex('customers', 'IDX_CUSTOMER_EMAIL');

    // Create a new index that properly handles both NULL and empty string values
    await queryRunner.createIndex(
      'customers',
      new TableIndex({
        name: 'IDX_CUSTOMER_EMAIL',
        columnNames: ['email'],
        isUnique: true,
        where: "email IS NOT NULL AND email != ''", // This ensures empty strings are not considered for uniqueness
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the new index
    await queryRunner.dropIndex('customers', 'IDX_CUSTOMER_EMAIL');

    // Recreate the original index
    await queryRunner.createIndex(
      'customers',
      new TableIndex({
        name: 'IDX_CUSTOMER_EMAIL',
        columnNames: ['email'],
        isUnique: true,
        where: 'email IS NOT NULL',
      }),
    );
  }
}
