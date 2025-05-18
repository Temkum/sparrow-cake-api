import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class UpdateProductsTable1681234567890 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('products', [
      new TableColumn({
        name: 'cost_per_unit',
        type: 'int',
        isNullable: true,
      }),
      new TableColumn({
        name: 'discount',
        type: 'int',
        isNullable: true,
      }),
      new TableColumn({
        name: 'quantity',
        type: 'int',
        isNullable: true,
      }),
      new TableColumn({
        name: 'images_urls',
        type: 'text',
        isArray: true,
        isNullable: true,
      }),
      new TableColumn({
        name: 'categories',
        type: 'text',
        isArray: true,
        isNullable: true,
      }),
      new TableColumn({
        name: 'reviews',
        type: 'text',
        isArray: true,
        isNullable: true,
      }),
      new TableColumn({
        name: 'is_active',
        type: 'boolean',
        default: true,
      }),
      new TableColumn({
        name: 'availability',
        type: 'timestamp',
        isNullable: true,
        default: () => 'CURRENT_TIMESTAMP',
      }),
      new TableColumn({
        name: 'created_at',
        type: 'timestamp',
        default: 'CURRENT_TIMESTAMP',
      }),
      new TableColumn({
        name: 'updated_at',
        type: 'timestamp',
        default: 'CURRENT_TIMESTAMP',
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumns('products', [
      'cost_per_unit',
      'discount',
      'quantity',
      'images_urls',
      'reviews',
      'categories',
      'availability',
      'is_active',
      'created_at',
      'updated_at',
    ]);
  }
}
