import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/**
 * Migration class `UpdateProductsTable1680000000000` for updating the `products` table.
 *
 * This migration performs the following operations:
 * - Adds new columns to the `products` table:
 *   - `costPerUnit` (int, nullable): Represents the cost per unit of a product.
 *   - `discount` (int, nullable): Represents the discount applied to a product.
 *   - `quantity` (int, nullable): Represents the quantity of the product available.
 *   - `imageUrls` (text[], nullable): Stores an array of image URLs for the product.
 *   - `categories` (text[], nullable): Stores an array of categories the product belongs to.
 *   - `reviews` (text[], nullable): Stores an array of reviews for the product.
 *   - `isActive` (boolean, default: true): Indicates whether the product is active.
 *   - `created_at` (timestamp, default: CURRENT_TIMESTAMP): Stores the creation timestamp of the product.
 *   - `updated_at` (timestamp, default: CURRENT_TIMESTAMP): Stores the last update timestamp of the product.
 *
 * - Removes the above columns during rollback.
 *
 * Methods:
 * - `up(queryRunner: QueryRunner)`: Executes the migration to add the new columns to the `products` table.
 * - `down(queryRunner: QueryRunner)`: Reverts the migration by removing the added columns from the `products` table.
 */
export class UpdateProductsTable1681234567890 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('products', [
      new TableColumn({
        name: 'slug',
        type: 'string',
        isNullable: true,
      }),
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
      'slug',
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
