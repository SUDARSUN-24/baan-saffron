// Writes seed.sql (history relative to now) for `wrangler d1 execute --file`.
import { writeFileSync } from 'node:fs';
import { buildSeed } from '../src/seed';

const stmts = buildSeed(Date.now());
writeFileSync(new URL('../seed.sql', import.meta.url), stmts.map((s) => s + ';').join('\n') + '\n');
console.log(`seed.sql: ${stmts.length} statements`);
