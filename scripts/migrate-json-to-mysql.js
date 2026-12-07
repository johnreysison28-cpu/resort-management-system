#!/usr/bin/env node
/*
 * Copy your existing JSON data into MySQL.
 *
 *   npm run db:migrate                 # uses data/db.json (falls back to data/seed.json)
 *   node scripts/migrate-json-to-mysql.js path/to/backup.json
 *
 * Reads MySQL settings from .env. Replaces whatever is in the MySQL tables.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { loadEnv } = require('../db/env');
loadEnv();

const store = require('../db/mysql-store');

async function main() {
    const root = path.resolve(__dirname, '..');
    const candidates = [process.argv[2], path.join(root, 'data/db.json'), path.join(root, 'data/seed.json')].filter(Boolean);
    const file = candidates.find(item => fs.existsSync(item));
    if (!file) throw new Error('No JSON data file found.');

    console.log(`Source: ${path.relative(root, file) || file}`);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));

    await store.init();               // creates the tables (and loads data/seed.json on an empty DB)
    await store.write(data);          // then replaces it with your file (password hashes are kept)

    const copy = await store.read();
    for (const [key, value] of Object.entries(copy)) {
        if (key === '_meta') continue;
        console.log(`  ${key.padEnd(18)} ${Array.isArray(value) ? value.length : Object.keys(value).length}`);
    }
    console.log('Done.');
}

main()
    .catch(error => { console.error('Migration failed:', error.message); process.exitCode = 1; })
    .finally(() => store.close());
