import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import * as path from 'path';
import { dataSourceOptions } from '../config/data-source';

config();

async function runMigration() {
  const dataSource = new DataSource({
    ...dataSourceOptions,
    migrations: [path.join(__dirname, '../database/migrations/*.{ts,js}')],
  });

  try {
    await dataSource.initialize();
    console.log('Data Source has been initialized');

    const migrations = await dataSource.runMigrations({ transaction: 'each' });
    console.log(
      'Migrations executed:',
      migrations.map((m) => m.name),
    );
  } catch (error) {
    console.error('Error during migration:', error);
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
