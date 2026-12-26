import fs from 'fs';

fs.mkdirSync('dist/db', { recursive: true });
fs.copyFileSync('src/db/schema.sql', 'dist/db/schema.sql');
console.log('✅ schema.sql copied to dist/db/schema.sql');
