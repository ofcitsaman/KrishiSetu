import fs from 'fs';
import path from 'path';
import { CONFIG } from '../config/env.js';
import { seedDatabase } from './seed.js';

async function reset() {
  console.log('🗑️ Resetting KrishiSetu database and clearing stored data...');

  const dbFile = CONFIG.DB_PATH;
  if (fs.existsSync(dbFile)) {
    fs.unlinkSync(dbFile);
    console.log(`Deleted database file: ${dbFile}`);
  }

  // Re-seed with fresh baseline structure
  await seedDatabase(true);
  console.log('✨ Fresh baseline database initialized successfully!');
  process.exit(0);
}

reset().catch(err => {
  console.error('Error resetting database:', err);
  process.exit(1);
});
