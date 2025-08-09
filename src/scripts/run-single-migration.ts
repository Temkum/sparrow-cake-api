import * as path from 'path';
import * as fs from 'fs';
import dataSource from '../config/data-source';

const AppDataSource = dataSource;

async function runSingleMigration(
  migrationName: string,
  direction: 'up' | 'down' = 'up',
) {
  try {
    console.log(`Running migration "${migrationName}" (${direction})...`);
    await AppDataSource.initialize();
    const queryRunner = AppDataSource.createQueryRunner();

    const migrationsPath = path.resolve(__dirname, '../database/migrations');
    const files = fs.readdirSync(migrationsPath);
    const migrationFile = files.find((file) =>
      file.includes(migrationName.replace(/\.ts$|\.js$/, '')),
    );

    if (!migrationFile)
      throw new Error(`Migration "${migrationName}" not found.`);

    const migrationModulePath = path.resolve(migrationsPath, migrationFile);
    const migrationModule = await import(migrationModulePath);

    const MigrationClass =
      migrationModule[migrationName] ||
      Object.values(migrationModule).find((exp: any) =>
        exp?.name?.includes(migrationName),
      );

    if (!MigrationClass)
      throw new Error(
        `Migration class "${migrationName}" not found in "${migrationFile}".`,
      );

    const migrationInstance = new MigrationClass();
    await migrationInstance[direction](queryRunner);

    console.log(`✅ Migration "${migrationName}" ${direction} completed.`);
    await queryRunner.release();
  } catch (err) {
    console.error('❌ Error during migration:', err);
  } finally {
    await AppDataSource.destroy();
  }
}

const migrationArg = process.argv[2];
const directionArg = (process.argv[3] as 'up' | 'down') || 'up';

if (!migrationArg || migrationArg === '--help') {
  console.log(
    'Usage: ts-node scripts/run-single-migration.ts <MigrationClassName> [up|down]',
  );
  process.exit(0);
}

runSingleMigration(migrationArg, directionArg);
