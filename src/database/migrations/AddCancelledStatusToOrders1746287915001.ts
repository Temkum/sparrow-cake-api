import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCancelledStatusToOrders1746287915001
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add the new enum value
    await queryRunner.query(`
      ALTER TYPE "orders_status_enum" ADD VALUE IF NOT EXISTS 'Cancelled';
    `);
  }

  public async down(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    queryRunner: QueryRunner,
  ): Promise<void> {
    // Note: PostgreSQL doesn't support removing values from an enum type
    // Therefore, we'll leave this empty as it's safer to not remove the enum value
  }
}
