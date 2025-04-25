import AppDataSource from '../config/data-source';
import * as path from 'path';
import * as fs from 'fs';

async function runSingleMigration(migrationName: string) {
  await AppDataSource.initialize();
  const queryRunner = AppDataSource.createQueryRunner();

  try {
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

    const MigrationClass = migrationModule[migrationName];
    if (!MigrationClass) {
      throw new Error(
        `Migration class "${migrationName}" not exported from file "${migrationFile}".`,
      );
    }

    const migrationInstance = new MigrationClass();
    await migrationInstance.up(queryRunner);

    console.log(`✅ Migration "${migrationName}" ran successfully.`);
  } catch (err) {
    console.error(`❌ Failed to run migration:`, err);
  } finally {
    await queryRunner.release();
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
