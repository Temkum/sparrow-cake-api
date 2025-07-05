import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateOrderStatusEnum1746287915001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    try {
      // First, check if the enum value already exists
      const enumValues = await queryRunner.query(`
        SELECT enum_range(NULL::orders_status_enum);
      `);

      const values = enumValues[0].enum_range.replace(/[{}]/g, '').split(',');

      if (!values.includes('Cancelled')) {
        // Add the new enum value if it doesn't exist
        await queryRunner.query(`
          ALTER TYPE orders_status_enum ADD VALUE IF NOT EXISTS 'Cancelled';
        `);
      }
    } catch (error) {
      console.error('Error updating enum:', error);
      throw error;
    }
  }

  public async down(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    queryRunner: QueryRunner,
  ): Promise<void> {
    // Note: PostgreSQL doesn't support removing values from an enum type
    // Therefore, we'll leave this empty as it's safer to not remove the enum value
  }
}
