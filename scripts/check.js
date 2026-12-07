#!/usr/bin/env node
/*
 * Lightweight project check.
 *
 * Verifies JavaScript syntax across the app and sanity-checks the seed
 * dataset and required files. No dependencies: run with `npm run check`.
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const skipDirs = new Set(['node_modules', '.git', 'data']);
let failures = 0;

function walk(dir, files = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith('.') && entry.name !== '.gitignore') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!skipDirs.has(entry.name)) walk(full, files);
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
            files.push(full);
        }
    }
    return files;
}

function fail(message) {
    failures += 1;
    console.error(`  ✗ ${message}`);
}

function pass(message) {
    console.log(`  ✓ ${message}`);
}

console.log('\nJavaScript syntax');
for (const file of walk(root).sort()) {
    const relative = path.relative(root, file);
    try {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
        pass(relative);
    } catch (error) {
        fail(relative);
        const detail = (error.stderr || error.stdout || '').toString().trim();
        if (detail) console.error(detail.split('\n').slice(0, 6).map(line => `      ${line}`).join('\n'));
    }
}

console.log('\nProject files');
for (const required of ['index.html', 'server.js', 'css/main.css', 'css/enhancements.css', 'js/data.js', 'data/seed.json']) {
    if (fs.existsSync(path.join(root, required))) pass(required);
    else fail(`missing ${required}`);
}

console.log('\nSeed dataset');
try {
    const seed = JSON.parse(fs.readFileSync(path.join(root, 'data/seed.json'), 'utf8'));
    const { REQUIRED_KEYS, validateDataset } = require('../db/validate');
    const invalid = validateDataset(seed);
    if (invalid) fail(`seed.json is invalid: ${invalid}`);
    else pass(`${REQUIRED_KEYS.length} data sections present`);
    pass(`${seed.rooms.length} rooms, ${seed.foodItems.length} dishes, ${seed.beverages.length} drinks, ${seed.souvenirs.length} souvenirs`);
    for (const key of ['users', 'guests', 'reservations', 'payments']) {
        if (seed[key].length) fail(`seed.json should not ship sample ${key}`);
    }
    for (const item of [...seed.rooms, ...seed.foodItems, ...seed.beverages, ...seed.souvenirs]) {
        if (item.image && !fs.existsSync(path.join(root, item.image))) fail(`missing image ${item.image}`);
    }
} catch (error) {
    fail(`seed.json could not be checked: ${error.message}`);
}

if (failures > 0) {
    console.error(`\n${failures} check(s) failed.\n`);
    process.exit(1);
}

console.log('\nAll checks passed.\n');
