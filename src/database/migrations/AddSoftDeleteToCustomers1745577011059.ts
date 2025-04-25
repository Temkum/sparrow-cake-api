import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddSoftDeleteToCustomers1745577011059
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // await queryRunner.addColumn(
    //   'customers',
    //   new TableColumn({
    //     name: 'deleted_at',
    //     type: 'timestamp',
    //     isNullable: true,
    //   }),
    // );

    await queryRunner.addColumn(
      'customers',
      new TableColumn({
        name: 'is_deleted',
        type: 'boolean',
        default: false,
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('customers', 'deleted_at');
    await queryRunner.dropColumn('customers', 'is_deleted');
  }
}
