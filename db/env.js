'use strict';
/* Tiny .env loader so the project stays dependency-free. */
const fs = require('node:fs');
const path = require('node:path');

function loadEnv(file = path.join(__dirname, '..', '.env')) {
    if (!fs.existsSync(file)) return;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
        if (!line.trim() || line.trim().startsWith('#')) continue;
        const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
        if (!match) continue;
        let value = match[2];
        if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
        if (!(match[1] in process.env)) process.env[match[1]] = value;
    }
}

module.exports = { loadEnv };
