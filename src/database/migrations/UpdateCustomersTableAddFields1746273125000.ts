import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class UpdateCustomersTableAddFields1746273125000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('customers', [
      new TableColumn({ name: 'country', type: 'varchar', isNullable: true }),
      new TableColumn({
        name: 'postal_code',
        type: 'varchar',
        isNullable: true,
      }),
      new TableColumn({ name: 'state', type: 'varchar', isNullable: true }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('customers', 'country');
    await queryRunner.dropColumn('customers', 'postal_code');
    await queryRunner.dropColumn('customers', 'state');
  }
}
