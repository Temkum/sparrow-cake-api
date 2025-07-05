import { exec } from 'child_process';
import { watch } from 'fs';
import { join } from 'path';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const entitiesPath = join(__dirname, '../**/*.entity.ts');
const migrationName = `auto-migration-${Date.now()}`;

console.log('Watching for entity changes...');

watch(join(__dirname, '../'), { recursive: true }, (eventType, filename) => {
  if (filename && filename.endsWith('.entity.ts')) {
    console.log(`Entity change detected in ${filename}`);

    // Generate migration
    const command = `pnpm run typeorm:generate-migration --name=${migrationName}`;

    exec(command, (error, stdout, stderr) => {
      if (error) {
        console.error(`Error generating migration: ${error}`);
        return;
      }
      if (stderr) {
        console.error(`Migration generation stderr: ${stderr}`);
        return;
      }
      console.log(`Migration generated successfully: ${stdout}`);
    });
  }
});
