// src/scripts/create-migration.ts
import { execSync } from 'child_process';
import * as path from 'path';

const migrationName = process.argv[2];

if (!migrationName) {
  console.error('❌ Please provide a migration name, e.g. CreateUsersTable');
  process.exit(1);
}

// Generate Laravel-style timestamp: YYYYMMDDHHMMSS
const timestamp = new Date()
  .toISOString()
  .replace(/[-T:\.Z]/g, '')
  .slice(0, 14);

const fileName = `${timestamp}-${migrationName}`;

const migrationsDir = path.join(__dirname, '../database/migrations');

try {
  console.log(`📦 Creating migration: ${fileName}...`);
  execSync(
    `ts-node ./node_modules/typeorm/cli.js migration:create ${path.join(
      migrationsDir,
      fileName,
    )}`,
    { stdio: 'inherit' },
  );
  console.log(`✅ Migration "${fileName}" created successfully.`);
} catch (err) {
  console.error('❌ Failed to create migration:', err);
  process.exit(1);
}
