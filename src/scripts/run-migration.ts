import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { dataSourceOptions } from '../config/data-source';

config();

async function runMigration() {
  const migrationName = process.argv[2];
  if (!migrationName) {
    console.error('Please provide a migration name');
    process.exit(1);
  }

  const dataSource = new DataSource(dataSourceOptions);

  try {
    await dataSource.initialize();
    const migrations = await dataSource.runMigrations({ transaction: 'each' });
    console.log(
      'Migrations executed:',
      migrations.map((m) => m.name),
    );
    await dataSource.destroy();
  } catch (error) {
    console.error('Error running migration:', error);
    await dataSource.destroy();
    process.exit(1);
  }
}

runMigration();
