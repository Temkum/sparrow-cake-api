import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
} from 'typeorm';

export class CreateReviewsTable1746287915001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'reviews',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'rating',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'comment',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'display',
            type: 'boolean',
            default: true,
          },
          {
            name: 'is_reported',
            type: 'boolean',
            default: false,
          },
          {
            name: 'is_approved',
            type: 'boolean',
            default: false,
          },
          {
            name: 'is_rejected',
            type: 'boolean',
            default: false,
          },
          {
            name: 'is_edited',
            type: 'boolean',
            default: false,
          },
          {
            name: 'is_deleted',
            type: 'boolean',
            default: false,
          },
          {
            name: 'user_id',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'product_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'customer_id',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'deleted_at',
            type: 'timestamp',
            isNullable: true,
          },
        ],
      }),
      true,
    );

    // Add foreign key for user
    await queryRunner.createForeignKey(
      'reviews',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'users',
        onDelete: 'SET NULL',
      }),
    );

    // Add foreign key for product
    await queryRunner.createForeignKey(
      'reviews',
      new TableForeignKey({
        columnNames: ['product_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'products',
        onDelete: 'CASCADE',
      }),
    );

    // Add foreign key for customer
    await queryRunner.createForeignKey(
      'reviews',
      new TableForeignKey({
        columnNames: ['customer_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'SET NULL',
      }),
    );

    // Add indexes for better query performance
    await queryRunner.query(`
      CREATE INDEX idx_reviews_product_id ON reviews(product_id);
      CREATE INDEX idx_reviews_customer_id ON reviews(customer_id);
      CREATE INDEX idx_reviews_user_id ON reviews(user_id);
      CREATE INDEX idx_reviews_created_at ON reviews(created_at);
      CREATE INDEX idx_reviews_is_deleted ON reviews(is_deleted);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_reviews_product_id;
      DROP INDEX IF EXISTS idx_reviews_customer_id;
      DROP INDEX IF EXISTS idx_reviews_user_id;
      DROP INDEX IF EXISTS idx_reviews_created_at;
      DROP INDEX IF EXISTS idx_reviews_is_deleted;
    `);

    // Drop foreign keys
    const table = await queryRunner.getTable('reviews');
    const foreignKeys = table.foreignKeys;

    for (const foreignKey of foreignKeys) {
      await queryRunner.dropForeignKey('reviews', foreignKey);
    }

    // Drop table
    await queryRunner.dropTable('reviews');
  }
}
