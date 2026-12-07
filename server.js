/* ========================================
   BAKASYUNAN RESORT - LOCAL SERVER
   ------------------------------------------------------------
   A dependency-free Node.js server that:
   1. Serves the static resort management app.
   2. Persists the whole dataset to data/db.json through a small
      JSON API, so the browser no longer relies only on localStorage.
   3. Bootstraps data/db.json from data/seed.json on first run
      (or MySQL when DB_DRIVER=mysql, see .env.example).

   Run with:  node server.js   (or npm start)
   ======================================== */

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { URL } = require('node:url');
const { loadEnv } = require('./db/env');
const { validateDataset } = require('./db/validate');
const { hashPassword, verifyPassword } = require('./db/password');

loadEnv(); // optional .env file (MySQL settings)
const USE_MYSQL = process.env.DB_DRIVER === 'mysql' || Boolean(process.env.MYSQL_DATABASE);

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SEED_FILE = path.join(DATA_DIR, 'seed.json');
const BACKUP_FILE = path.join(DATA_DIR, 'db.backup.json');
const PORT = Number(process.env.PORT) || 8000;
const HOST = process.env.HOST || '127.0.0.1';
const MAX_BODY_BYTES = 12 * 1024 * 1024; // 12 MB is plenty for this dataset.

// Only the front-end is public. Everything else (.env, data/, db/, server.js...) is never served.
const PUBLIC_FILES = /^\/(index\.html|(css|js|assets)\/.+)$/;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8'
};

let writeQueue = Promise.resolve();

function sendJson(res, status, payload) {
    const body = JSON.stringify(payload);
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        'Cache-Control': 'no-store'
    });
    res.end(body);
}

function setCommonHeaders(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', chunk => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                reject(Object.assign(new Error('Request body is too large'), { statusCode: 413 }));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });
}

async function ensureDatabase() {
    await fsp.mkdir(DATA_DIR, { recursive: true });
    try {
        await fsp.access(DB_FILE, fs.constants.F_OK);
    } catch {
        const seed = await fsp.readFile(SEED_FILE, 'utf8');
        await fsp.writeFile(DB_FILE, seed, 'utf8');
        console.log('Created data/db.json from data/seed.json');
    }
    await hashLegacyPasswords();
}

// Older versions stored plain-text passwords in db.json; hash them once.
async function hashLegacyPasswords() {
    const data = JSON.parse(await fsp.readFile(DB_FILE, 'utf8'));
    const legacy = (data.users || []).filter(user => typeof user.password === 'string' && user.password);
    if (!legacy.length) return;
    for (const user of legacy) {
        user.passwordHash = hashPassword(user.password);
        delete user.password;
    }
    await writeDatabase(data);
    console.log(`Hashed ${legacy.length} plain-text password(s) in data/db.json`);
}

async function readDatabase() {
    const raw = await fsp.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const invalid = validateDataset(parsed);
    if (invalid) throw new Error(`Stored database is invalid: ${invalid}`);
    return parsed;
}

/**
 * Queue writes so two rapid saves cannot race each other. The write is
 * atomic: write a temp file, back up the previous file, then rename.
 */
function writeDatabase(data) {
    writeQueue = writeQueue.then(async () => {
        const payload = { ...data, _meta: { updatedAt: Date.now(), version: 1 } };
        const invalid = validateDataset(payload);
        if (invalid) throw Object.assign(new Error(invalid), { statusCode: 400 });

        const tempFile = `${DB_FILE}.tmp`;
        await fsp.writeFile(tempFile, JSON.stringify(payload, null, 2), 'utf8');
        try {
            await fsp.copyFile(DB_FILE, BACKUP_FILE);
        } catch {
            // No previous file to back up on the very first write.
        }
        await fsp.rename(tempFile, DB_FILE);
        return payload;
    });
    return writeQueue;
}

/* ---------- storage drivers: JSON file (default) or MySQL ---------- */

const withoutSecrets = data => ({
    ...data,
    users: data.users.map(({ password, passwordHash, ...user }) => user)
});

const jsonStore = {
    name: 'json',
    init: ensureDatabase,
    async read() {
        return withoutSecrets(await readDatabase());
    },
    // The browser never receives password hashes, so users it sends back without a
    // password keep the hash already stored. A `password` field sets a new one.
    async write(data) {
        const current = await readDatabase().catch(() => ({ users: [] }));
        const hashes = new Map(current.users.map(user => [user.id, user.passwordHash]));
        const users = data.users.map(({ password, passwordHash, ...user }) => {
            const hash = typeof password === 'string' && password ? hashPassword(password) : hashes.get(user.id);
            return hash ? { ...user, passwordHash: hash } : user;
        });
        const saved = await writeDatabase({ ...data, users });
        return { updatedAt: saved._meta.updatedAt };
    },
    // Back to the default catalogue with no transactions. Staff accounts are kept.
    async reset() {
        const seed = JSON.parse(await fsp.readFile(SEED_FILE, 'utf8'));
        seed.users = (await readDatabase()).users;
        const saved = await writeDatabase(seed);
        return { updatedAt: saved._meta.updatedAt };
    },
    async login(email, password) {
        const data = await readDatabase();
        const wanted = String(email || '').trim().toLowerCase();
        const user = data.users.find(item => String(item.email).toLowerCase() === wanted);
        if (!user || user.status !== 'active' || !verifyPassword(String(password || ''), user.passwordHash)) return null;
        return { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role };
    }
};

const store = USE_MYSQL ? { name: 'mysql', ...require('./db/mysql-store') } : jsonStore;

function safeStaticPath(pathname) {
    let decoded;
    try {
        decoded = decodeURIComponent(pathname);
    } catch {
        return null;
    }
    if (!PUBLIC_FILES.test(decoded)) return null;
    const relative = decoded.replace(/^\/+/, '');
    const target = path.resolve(ROOT, relative);
    if (target !== ROOT && !target.startsWith(ROOT + path.sep)) return null;
    return target;
}

async function serveStatic(req, res, pathname) {
    const target = safeStaticPath(pathname);
    if (!target) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>404 — Page not found</h1><p><a href="/">Return to the resort app</a></p>');
        return;
    }

    try {
        const stat = await fsp.stat(target);
        if (!stat.isFile()) throw new Error('Not a file');

        const ext = path.extname(target).toLowerCase();
        const isCode = ext === '.html' || ext === '.js' || ext === '.css';
        res.writeHead(200, {
            'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
            'Content-Length': stat.size,
            'Cache-Control': isCode ? 'no-cache' : 'public, max-age=300'
        });
        if (req.method === 'HEAD') {
            res.end();
            return;
        }
        fs.createReadStream(target).pipe(res);
    } catch {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>404 — Page not found</h1><p><a href="/">Return to the resort app</a></p>');
    }
}

async function handleApi(req, res, url) {
    setCommonHeaders(res);

    if (url.pathname === '/api/health' && req.method === 'GET') {
        sendJson(res, 200, { status: 'ok', service: 'bakasyunan-resort', storage: store.name, time: new Date().toISOString() });
        return true;
    }

    if (url.pathname === '/api/data' && req.method === 'GET') {
        const data = await store.read();
        sendJson(res, 200, data);
        return true;
    }

    if (url.pathname === '/api/data' && (req.method === 'PUT' || req.method === 'POST')) {
        const raw = await readBody(req);
        let data;
        try {
            data = JSON.parse(raw);
        } catch {
            sendJson(res, 400, { ok: false, error: 'Request body is not valid JSON.' });
            return true;
        }
        const invalid = validateDataset(data);
        if (invalid) {
            sendJson(res, 400, { ok: false, error: invalid });
            return true;
        }
        const saved = await store.write(data);
        sendJson(res, 200, { ok: true, updatedAt: saved.updatedAt });
        return true;
    }

    if (url.pathname === '/api/data' && req.method === 'DELETE') {
        const saved = await store.reset();
        sendJson(res, 200, { ok: true, reset: true, updatedAt: saved.updatedAt });
        return true;
    }

    if (url.pathname === '/api/login' && req.method === 'POST') {
        const raw = await readBody(req);
        let body;
        try {
            body = JSON.parse(raw);
        } catch {
            sendJson(res, 400, { ok: false, error: 'Request body is not valid JSON.' });
            return true;
        }
        const user = await store.login(body.email, body.password);
        if (!user) {
            sendJson(res, 401, { ok: false, error: 'Invalid email or password.' });
            return true;
        }
        sendJson(res, 200, { ok: true, user });
        return true;
    }

    if (url.pathname.startsWith('/api/')) {
        sendJson(res, 404, { ok: false, error: 'Unknown API endpoint.' });
        return true;
    }

    return false;
}

const server = http.createServer(async (req, res) => {
    const started = Date.now();
    let url;
    try {
        url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Bad request');
        return;
    }

    try {
        if (url.pathname.startsWith('/api/')) {
            const handled = await handleApi(req, res, url);
            if (!handled) sendJson(res, 404, { ok: false, error: 'Unknown API endpoint.' });
        } else if (req.method === 'GET' || req.method === 'HEAD') {
            await serveStatic(req, res, url.pathname === '/' ? '/index.html' : url.pathname);
        } else {
            res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
            res.end('Method not allowed');
        }
    } catch (error) {
        console.error(error);
        if (!res.headersSent) {
            sendJson(res, error.statusCode || 500, { ok: false, error: error.message || 'Server error.' });
        } else {
            res.end();
        }
    } finally {
        if (!url.pathname.startsWith('/api/health')) {
            console.log(`${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - started}ms`);
        }
    }
});

store.init()
    .then(() => {
        server.listen(PORT, HOST, () => {
            console.log(`Bakasyunan Resort running at http://${HOST}:${PORT}`);
            console.log(`API: http://${HOST}:${PORT}/api/data  (storage: ${store.name})`);
        });
    })
    .catch(error => {
        console.error('Could not initialise the data store:', error);
        process.exit(1);
    });
