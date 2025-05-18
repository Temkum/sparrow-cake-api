import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddImageUrlToCustomers1683849600000 implements MigrationInterface {
  name = 'AddImageUrlToCustomers1683849600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('customers', 'image_url');
    if (!hasColumn) {
      await queryRunner.addColumn(
        'customers',
        new TableColumn({
          name: 'image_url',
          type: 'varchar',
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('customers', 'image_url');
  }
}
