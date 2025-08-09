import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import * as path from 'path';
import { dataSourceOptions } from '../config/data-source';

config();

async function runMigration() {
  const isCompiled = __dirname.includes('dist');
  const migrationsPath = isCompiled
    ? path.join(__dirname, '../database/migrations/*.js')
    : path.join(__dirname, '../database/migrations/*.ts');

  const dataSource = new DataSource({
    ...dataSourceOptions,
    migrations: [migrationsPath],
  });

  try {
    console.log('🔄 Initializing Data Source...');
    await dataSource.initialize();
    console.log('✅ Data Source initialized.');

    const migrations = await dataSource.runMigrations({ transaction: 'each' });

    if (migrations.length === 0) {
      console.log('✅ No pending migrations. Database is up to date.');
    } else {
      console.log(
        '✅ Migrations executed:',
        migrations.map((m) => m.name),
      );
    }
  } catch (error) {
    console.error('❌ Error during migration:', error);
    throw error;
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

runMigration()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
