import * as path from 'path';
import { DataSource } from 'typeorm';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });

async function runSpecificMigration(migrationName: string) {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    synchronize: false,
    logging: true,
    entities: [path.join(__dirname, '../**/*.entity{.ts,.js}')],
  });

  try {
    console.log('🔄 Initializing data source...');
    await dataSource.initialize();
    console.log('✅ Data source initialized');

    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();

    // Import the specific migration file
    console.log(`🚀 Running migration: ${migrationName}`);
    const migrationModule = await import(
      path.join(__dirname, '../database/migrations', migrationName)
    );

    // Find the first class that implements MigrationInterface
    const MigrationClass = Object.values(migrationModule).find(
      (exp: any) =>
        exp &&
        exp.prototype &&
        exp.prototype.constructor &&
        exp.prototype.constructor.name &&
        typeof exp.prototype.up === 'function' &&
        typeof exp.prototype.down === 'function',
    ) as any;

    if (!MigrationClass) {
      throw new Error(`No valid migration class found in ${migrationName}`);
    }

    const migration = new MigrationClass();
    console.log(`🔄 Running migration: ${MigrationClass.name}`);

    await migration.up(queryRunner);
    console.log(`✅ Successfully ran migration: ${migrationName}`);

    await queryRunner.release();
    console.log('\n✨ Migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

// Get the migration name from command line arguments
const migrationName = process.argv[2];
if (!migrationName) {
  console.error('Please provide a migration name');
  process.exit(1);
}

// Run the specific migration
runSpecificMigration(migrationName);
