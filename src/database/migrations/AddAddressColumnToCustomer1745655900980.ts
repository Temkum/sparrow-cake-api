import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddAddressColumnToCustomer1745655900980
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'customers',
      new TableColumn({
        name: 'address',
        type: 'varchar',
        isNullable: true,
        length: '255',
        default: null,
        comment: 'Customer address',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('customers', 'address');
  }
}
