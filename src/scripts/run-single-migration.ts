import * as path from 'path';
import * as fs from 'fs';
import dataSource from '../config/data-source';

const AppDataSource = dataSource;

console.log('Running single migration script...', AppDataSource.options);

async function runSingleMigration(migrationName: string) {
  try {
    console.log('Initializing AppDataSource...');
    await AppDataSource.initialize();
    console.log('AppDataSource initialized successfully.');

    const queryRunner = AppDataSource.createQueryRunner();
    console.log('QueryRunner created.');

    const migrationsPath = path.join(__dirname, '../database/migrations');
    const files = fs.readdirSync(migrationsPath);

    const migrationFile = files.find((file) =>
      file.includes(migrationName.replace(/\.ts$/, '').replace(/\.js$/, '')),
    );

    if (!migrationFile) {
      throw new Error(
        `Migration "${migrationName}" not found in migrations directory.`,
      );
    }

    const migrationModulePath = path.join(migrationsPath, migrationFile);
    const migrationModule = await import(migrationModulePath);

    const MigrationClass =
      migrationModule[migrationName] || migrationModule.default;
    if (!MigrationClass) {
      throw new Error(
        `Migration class "${migrationName}" not exported from file "${migrationFile}".`,
      );
    }

    const migrationInstance = new MigrationClass();
    await migrationInstance.up(queryRunner);

    console.log(`✅ Migration "${migrationName}" ran successfully.`);
  } catch (err) {
    console.error('Error during script execution:', err);
  } finally {
    await AppDataSource.destroy();
  }
}

// Read migration name from CLI argument
const migrationArg = process.argv[2];
if (!migrationArg) {
  console.error(
    '❌ Please provide a migration class name, e.g. "CreateCustomersTable1745491863352"',
  );
  process.exit(1);
}

runSingleMigration(migrationArg);
