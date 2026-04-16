import fs from 'fs';
import path from 'path';
import { db } from '../config/database';

function migrate() {
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  console.log(`Running ${files.length} migrations...`);

  for (const file of files) {
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');

    // Split by semicolons and run each statement
    const statements = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);

    for (const stmt of statements) {
      try {
        db.exec(stmt);
      } catch (err: any) {
        // Ignore "already exists" errors
        if (!err.message.includes('already exists') && !err.message.includes('duplicate')) {
          console.error(`  ✗ ${file}: ${err.message}`);
          console.error(`  Statement: ${stmt.substring(0, 100)}`);
        }
      }
    }
    console.log(`  ✓ ${file}`);
  }

  console.log('All migrations complete.');
}

migrate();
