import { seedDatabase } from './seed.js';

async function main() {
  console.log('Running database seed with complete Maharashtra APMC baseline...');
  await seedDatabase(true);
  console.log('Seed completed successfully!');
  process.exit(0);
}

main().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
