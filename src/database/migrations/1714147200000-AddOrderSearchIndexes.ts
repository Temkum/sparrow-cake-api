import { MigrationInterface, QueryRunner, TableIndex } from 'typeorm';

export class AddOrderSearchIndexes1714147200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add index for order search
    await queryRunner.createIndex(
      'orders',
      new TableIndex({
        name: 'IDX_ORDERS_SEARCH',
        columnNames: ['order_number', 'status', 'created_at'],
      }),
    );

    // Add index for customer relation search
    await queryRunner.createIndex(
      'customers',
      new TableIndex({
        name: 'IDX_CUSTOMERS_SEARCH',
        columnNames: ['name', 'email'],
      }),
    );

    // Add index for is_deleted flag
    await queryRunner.createIndex(
      'orders',
      new TableIndex({
        name: 'IDX_ORDERS_IS_DELETED',
        columnNames: ['is_deleted'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('orders', 'IDX_ORDERS_SEARCH');
    await queryRunner.dropIndex('customers', 'IDX_CUSTOMERS_SEARCH');
    await queryRunner.dropIndex('orders', 'IDX_ORDERS_IS_DELETED');
  }
}
