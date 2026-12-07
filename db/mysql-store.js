'use strict';
/* ========================================
   MySQL STORE - Bakasyunan Resort
   ------------------------------------------------------------
   Keeps the exact same "whole dataset" contract the front-end
   already uses (GET/PUT /api/data) but persists it in normalised
   MySQL tables instead of data/db.json.

   Every record is split into known columns + an `extra` JSON column,
   so fields the UI adds later are never lost.
   ======================================== */

const fsp = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
const { REQUIRED_KEYS, validateDataset } = require('./validate');
const { hashPassword, verifyPassword } = require('./password');

const SCHEMA_FILE = path.join(__dirname, 'schema.sql');
const SEED_FILE = path.join(__dirname, '..', 'data', 'seed.json');

/* ---------- field specs: 'jsKey[:column[:type]]' ---------- */

const snake = key => key.replace(/[A-Z]/g, c => '_' + c.toLowerCase());
const fieldsOf = list => list.map(item => {
    const [js, col, type] = item.split(':');
    return { js, col: col || snake(js), type: type || 'str' };
});

const SPECS = {
    users: { table: 'users', pk: 'id', skip: ['password', 'passwordHash'], fields: fieldsOf(['id', 'firstName', 'lastName', 'email', 'phone', 'role', 'status', 'lastLogin']) },
    guests: { table: 'guests', pk: 'id', fields: fieldsOf(['id', 'firstName', 'lastName', 'email', 'phone', 'idType', 'idNumber', 'totalStays::num', 'lastStay::date', 'notes']) },
    rooms: { table: 'rooms', pk: 'id', fields: fieldsOf(['id', 'number', 'category', 'type', 'rate::num', 'maxOccupancy::num', 'description', 'availability::bool', 'status', 'image', 'extraBedAvailable::bool']) },
    reservations: {
        table: 'reservations', pk: 'ref', fks: { guestId: 'guests', roomId: 'rooms' },
        fields: fieldsOf(['ref', 'guestId', 'guestName', 'email', 'phone', 'roomId', 'roomNumber', 'checkIn::date', 'checkOut::date', 'guests:guest_count:num', 'extraBeds::num', 'bedCharges::num', 'totalCost::num', 'downPayment::num', 'balance::num', 'discount::num', 'status', 'createdAt::date'])
    },
    checkins: {
        table: 'checkins', pk: 'id', fks: { guestId: 'guests', roomId: 'rooms' },
        fields: fieldsOf(['id', 'ref', 'guestId', 'guestName', 'roomId', 'roomNumber', 'checkInTime', 'actualGuests::num', 'extraBeds::num', 'bedCharges::num', 'accommodationBalance::num', 'status'])
    },
    payments: { table: 'payments', pk: 'id', fields: fieldsOf(['id', 'date:paid_at', 'ref', 'guestName', 'type', 'method', 'amount::num', 'status', 'reference']) },
    foodItems: { table: 'food_items', pk: 'id', fields: fieldsOf(['id', 'name', 'category', 'price::num', 'status', 'image']) },
    beverages: { table: 'beverages', pk: 'id', fields: fieldsOf(['id', 'name', 'category', 'price::num', 'stock::num', 'minStock::num', 'status', 'image']) },
    souvenirs: { table: 'souvenirs', pk: 'id', fields: fieldsOf(['id', 'name', 'category', 'price::num', 'stock::num', 'minStock::num', 'status', 'image']) },
    inventory: { table: 'inventory', pk: 'id', fields: fieldsOf(['id', 'name', 'department', 'category', 'stock::num', 'minStock::num', 'unitCost::num', 'status']) },
    housekeeping: { table: 'housekeeping', pk: 'id', fields: fieldsOf(['id', 'roomNumber', 'status', 'assignedTo', 'startTime', 'endTime', 'inspection', 'notes']) },
    notifications: { table: 'notifications', pk: 'id', fields: fieldsOf(['id', 'title', 'message', 'time:notif_time', 'unread::bool', 'type']) },
    activityLogs: { table: 'activity_logs', pk: 'id', fields: fieldsOf(['id', 'time:log_time', 'user:user_name', 'action', 'details', 'type']) }
};

const SETTINGS_FIELDS = fieldsOf(['resortName', 'resortAddress', 'resortPhone', 'resortEmail', 'resortLogo', 'bedRate::num', 'mattressRate::num', 'taxRate::num', 'serviceCharge::num']);
const PAYMENT_METHOD_FIELDS = fieldsOf(['id', 'name', 'enabled::bool', 'details']);
const ORDER_FIELDS = fieldsOf(['id', 'time:order_time', 'guestName', 'roomNumber', 'total::num', 'paymentType', 'status']);
const ORDER_ITEM_FIELDS = fieldsOf(['name', 'qty::num', 'price::num']);
const ACCOUNT_FIELDS = fieldsOf(['guestId', 'guestName', 'ref', 'checkIn::date', 'discounts::num', 'outstandingBalance::num']);
const CHARGE_FIELDS = fieldsOf(['id', 'date:charge_date', 'description', 'amount::num', 'type']);
const ROOM_PAYMENT_FIELDS = fieldsOf(['id', 'date:paid_on', 'description', 'amount::num', 'method']);

const ORDER_DEPARTMENTS = { restaurantOrders: 'restaurant', barOrders: 'bar', souvenirOrders: 'souvenir' };

/* ---------- value conversion (lossless: anything odd goes to `extra`) ---------- */

function convert(type, value) {
    if (value === undefined || value === null) return { ok: true, value: null };
    switch (type) {
        case 'num': return typeof value === 'number' && Number.isFinite(value) ? { ok: true, value } : { ok: false };
        case 'bool': return typeof value === 'boolean' ? { ok: true, value: value ? 1 : 0 } : { ok: false };
        case 'date': return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? { ok: true, value } : { ok: false };
        default: return typeof value === 'string' ? { ok: true, value } : { ok: false };
    }
}

function parseJson(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === 'string') {
        try { return JSON.parse(value); } catch { return null; }
    }
    return value;
}

function toRow(record, fields, skip = [], extraAdd = {}) {
    const row = {};
    const extra = { ...extraAdd };
    const known = new Set(fields.map(f => f.js));
    const ignored = new Set(skip);
    for (const field of fields) {
        const result = convert(field.type, record[field.js]);
        if (result.ok) {
            row[field.col] = result.value;
        } else {
            row[field.col] = null;
            extra[field.js] = record[field.js];
        }
    }
    for (const [key, value] of Object.entries(record)) {
        if (!known.has(key) && !ignored.has(key)) extra[key] = value;
    }
    row.extra = Object.keys(extra).length ? JSON.stringify(extra) : null;
    return row;
}

function fromRow(row, fields) {
    const out = {};
    for (const field of fields) {
        const value = row[field.col];
        if (value === null || value === undefined) continue;
        out[field.js] = field.type === 'bool' ? Boolean(value) : value;
    }
    const extra = parseJson(row.extra);
    if (extra && typeof extra === 'object') Object.assign(out, extra);
    return out;
}

/* ---------- connection ---------- */

let pool = null;

function config() {
    return {
        host: process.env.MYSQL_HOST || '127.0.0.1',
        port: Number(process.env.MYSQL_PORT) || 3306,
        user: process.env.MYSQL_USER || 'root',
        password: process.env.MYSQL_PASSWORD || '',
        database: process.env.MYSQL_DATABASE || 'resort_db'
    };
}

function getPool() {
    if (!pool) {
        pool = mysql.createPool({
            ...config(),
            waitForConnections: true,
            connectionLimit: 5,
            charset: 'utf8mb4',
            decimalNumbers: true, // DECIMAL -> JS number
            dateStrings: true     // DATE -> 'YYYY-MM-DD' string
        });
    }
    return pool;
}

function httpError(statusCode, message) {
    return Object.assign(new Error(message), { statusCode });
}

function wrapError(error) {
    if (error.statusCode) return error;
    const code = String(error.code || '');
    if (code.startsWith('ER_')) return httpError(400, `Database rejected the data: ${error.sqlMessage || error.message}`);
    if (['ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ETIMEDOUT'].includes(code)) return httpError(503, 'Cannot reach the MySQL server.');
    return error;
}

/* ---------- bulk helpers ---------- */

async function bulkUpsert(conn, table, rows, keyCols) {
    if (!rows.length) return;
    const cols = Object.keys(rows[0]);
    const updates = cols.filter(c => !keyCols.includes(c)).map(c => `\`${c}\` = VALUES(\`${c}\`)`);
    const sql = `INSERT INTO \`${table}\` (${cols.map(c => `\`${c}\``).join(', ')}) VALUES ?` +
        (updates.length ? ` ON DUPLICATE KEY UPDATE ${updates.join(', ')}` : '');
    await conn.query(sql, [rows.map(row => cols.map(c => row[c]))]);
}

async function bulkInsert(conn, table, rows) {
    if (!rows.length) return;
    const cols = Object.keys(rows[0]);
    const sql = `INSERT INTO \`${table}\` (${cols.map(c => `\`${c}\``).join(', ')}) VALUES ?`;
    await conn.query(sql, [rows.map(row => cols.map(c => row[c]))]);
}

async function deleteMissing(conn, table, pkCol, ids) {
    if (!ids.length) {
        await conn.query(`DELETE FROM \`${table}\``);
    } else {
        await conn.query(`DELETE FROM \`${table}\` WHERE \`${pkCol}\` NOT IN (?)`, [ids]);
    }
}

function idOf(record, pk, label, index) {
    const value = record && record[pk];
    if (value === undefined || value === null || String(value) === '') {
        throw httpError(400, `${label}[${index}] has no "${pk}".`);
    }
    return String(value);
}

/** Upsert a list of records into their table and delete rows that are no longer present. */
async function syncSimple(conn, key, records, ctx) {
    const spec = SPECS[key];
    const pkField = spec.fields.find(f => f.js === spec.pk);
    const ids = [];
    const rows = [];
    records.forEach((record, index) => {
        const id = idOf(record, spec.pk, key, index);
        ids.push(id);
        const copy = { ...record, [spec.pk]: id };
        const orphans = {};
        for (const [jsKey, refTable] of Object.entries(spec.fks || {})) {
            if (copy[jsKey] !== undefined && copy[jsKey] !== null && !ctx.ids[refTable].has(String(copy[jsKey]))) {
                orphans[jsKey] = copy[jsKey]; // keep the original value in `extra`
                delete copy[jsKey];
            }
        }
        const row = toRow(copy, spec.fields, spec.skip, orphans);
        row[pkField.col] = id;
        row.pos = index;
        rows.push(row);
    });
    ctx.ids[spec.table] = new Set(ids);
    await bulkUpsert(conn, spec.table, rows, [pkField.col]);
    await deleteMissing(conn, spec.table, pkField.col, ids);
    return rows;
}

/* ---------- write (replace the whole dataset, in one transaction) ---------- */

let writeQueue = Promise.resolve();

function write(data) {
    const run = writeQueue.then(() => doWrite(data));
    writeQueue = run.catch(() => {});
    return run;
}

async function doWrite(data) {
    const invalid = validateDataset(data);
    if (invalid) throw httpError(400, invalid);

    const conn = await getPool().getConnection();
    const ctx = { ids: {} };
    const updatedAt = Date.now();
    try {
        await conn.beginTransaction();

        // settings (single row) + payment methods
        const { paymentMethods = [], notifications = null, ...rest } = data.settings;
        const settingsRow = toRow(rest, SETTINGS_FIELDS);
        settingsRow.id = 1;
        settingsRow.notifications = notifications === null ? null : JSON.stringify(notifications);
        await bulkUpsert(conn, 'settings', [settingsRow], ['id']);

        const methodIds = [];
        const methodRows = paymentMethods.map((method, index) => {
            const id = idOf(method, 'id', 'settings.paymentMethods', index);
            methodIds.push(id);
            return { ...toRow({ ...method, id }, PAYMENT_METHOD_FIELDS), id, pos: index };
        });
        await bulkUpsert(conn, 'payment_methods', methodRows, ['id']);
        await deleteMissing(conn, 'payment_methods', 'id', methodIds);

        // users (passwords are hashed, never stored in plain text)
        const userRows = await syncSimple(conn, 'users', data.users, ctx);
        for (const [index, user] of data.users.entries()) {
            // `password` sets a new password; `passwordHash` carries an existing hash (used by the JSON -> MySQL migration).
            const hash = typeof user.password === 'string' && user.password
                ? hashPassword(user.password)
                : (typeof user.passwordHash === 'string' && user.passwordHash.startsWith('scrypt$') ? user.passwordHash : null);
            if (hash) await conn.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, userRows[index].id]);
        }

        // parents first, then tables that reference them
        for (const key of ['guests', 'rooms', 'reservations', 'checkins']) {
            await syncSimple(conn, key, data[key], ctx);
        }

        // room folios: account + charges + payments
        const accountRows = [];
        const chargeRows = [];
        const roomPaymentRows = [];
        Object.entries(data.roomAccounts).forEach(([roomId, account], index) => {
            const acct = account || {};
            accountRows.push({ ...toRow(acct, ACCOUNT_FIELDS, ['charges', 'payments']), room_id: roomId, pos: index });
            (Array.isArray(acct.charges) ? acct.charges : []).forEach((charge, i) => {
                chargeRows.push({ room_id: roomId, ...toRow(charge, CHARGE_FIELDS), pos: i });
            });
            (Array.isArray(acct.payments) ? acct.payments : []).forEach((payment, i) => {
                roomPaymentRows.push({ room_id: roomId, ...toRow(payment, ROOM_PAYMENT_FIELDS), pos: i });
            });
        });
        await bulkUpsert(conn, 'room_accounts', accountRows, ['room_id']);
        await deleteMissing(conn, 'room_accounts', 'room_id', accountRows.map(r => r.room_id));
        await conn.query('DELETE FROM room_charges');
        await conn.query('DELETE FROM room_payments');
        await bulkInsert(conn, 'room_charges', chargeRows);
        await bulkInsert(conn, 'room_payments', roomPaymentRows);

        // everything else
        for (const key of ['payments', 'foodItems', 'beverages', 'souvenirs', 'inventory', 'housekeeping', 'notifications', 'activityLogs']) {
            await syncSimple(conn, key, data[key], ctx);
        }

        // orders (three front-end arrays -> one table) and their line items
        const orderRows = [];
        const itemRows = [];
        let orderPos = 0;
        for (const [key, department] of Object.entries(ORDER_DEPARTMENTS)) {
            data[key].forEach((order, index) => {
                const id = idOf(order, 'id', key, index);
                orderRows.push({ ...toRow({ ...order, id }, ORDER_FIELDS, ['items']), id, department, pos: orderPos++ });
                (Array.isArray(order.items) ? order.items : []).forEach((item, i) => {
                    itemRows.push({ order_id: id, ...toRow(item, ORDER_ITEM_FIELDS), pos: i });
                });
            });
        }
        await bulkUpsert(conn, 'orders', orderRows, ['id']);
        await deleteMissing(conn, 'orders', 'id', orderRows.map(r => r.id));
        await conn.query('DELETE FROM order_items');
        await bulkInsert(conn, 'order_items', itemRows);

        await conn.query(
            'INSERT INTO app_meta (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
            ['updatedAt', String(updatedAt)]
        );

        await conn.commit();
        return { updatedAt };
    } catch (error) {
        await conn.rollback().catch(() => {});
        throw wrapError(error);
    } finally {
        conn.release();
    }
}

/* ---------- read (rebuild the dataset the front-end expects) ---------- */

async function read() {
    const db = getPool();
    const all = async (table, order = 'pos') => (await db.query(`SELECT * FROM \`${table}\` ORDER BY ${order}`))[0];

    try {
        const [settingsRows, methods, orders, items, accounts, charges, roomPayments, metaRows] = await Promise.all([
            all('settings', 'id'), all('payment_methods'), all('orders'), all('order_items', 'order_id, pos'),
            all('room_accounts'), all('room_charges', 'room_id, pos'), all('room_payments', 'room_id, pos'),
            all('app_meta', 'name')
        ]);

        const result = {};
        for (const key of REQUIRED_KEYS) result[key] = null;

        const settingsRow = settingsRows[0] || {};
        const settings = fromRow(settingsRow, SETTINGS_FIELDS);
        const notifications = parseJson(settingsRow.notifications);
        if (notifications) settings.notifications = notifications;
        settings.paymentMethods = methods.map(row => fromRow(row, PAYMENT_METHOD_FIELDS));
        result.settings = settings;

        for (const [key, spec] of Object.entries(SPECS)) {
            const rows = await all(spec.table);
            result[key] = rows.map(row => fromRow(row, spec.fields));
        }

        const itemsByOrder = new Map();
        for (const row of items) {
            if (!itemsByOrder.has(row.order_id)) itemsByOrder.set(row.order_id, []);
            itemsByOrder.get(row.order_id).push(fromRow(row, ORDER_ITEM_FIELDS));
        }
        for (const key of Object.keys(ORDER_DEPARTMENTS)) result[key] = [];
        for (const row of orders) {
            const key = Object.keys(ORDER_DEPARTMENTS).find(k => ORDER_DEPARTMENTS[k] === row.department);
            if (!key) continue;
            result[key].push({ ...fromRow(row, ORDER_FIELDS), items: itemsByOrder.get(row.id) || [] });
        }

        const chargesByRoom = new Map();
        for (const row of charges) {
            if (!chargesByRoom.has(row.room_id)) chargesByRoom.set(row.room_id, []);
            chargesByRoom.get(row.room_id).push(fromRow(row, CHARGE_FIELDS));
        }
        const paymentsByRoom = new Map();
        for (const row of roomPayments) {
            if (!paymentsByRoom.has(row.room_id)) paymentsByRoom.set(row.room_id, []);
            paymentsByRoom.get(row.room_id).push(fromRow(row, ROOM_PAYMENT_FIELDS));
        }
        result.roomAccounts = {};
        for (const row of accounts) {
            result.roomAccounts[row.room_id] = {
                ...fromRow(row, ACCOUNT_FIELDS),
                charges: chargesByRoom.get(row.room_id) || [],
                payments: paymentsByRoom.get(row.room_id) || []
            };
        }

        const meta = Object.fromEntries(metaRows.map(row => [row.name, row.value]));
        const ordered = {};
        for (const key of REQUIRED_KEYS) ordered[key] = result[key];
        ordered._meta = { updatedAt: Number(meta.updatedAt) || Date.now(), version: 1 };
        return ordered;
    } catch (error) {
        throw wrapError(error);
    }
}

/* ---------- init / reset / login ---------- */

async function ensureSchema() {
    const { database, ...conn } = config();
    const admin = await mysql.createConnection(conn);
    try {
        await admin.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        await admin.changeUser({ database });
        const sql = (await fsp.readFile(SCHEMA_FILE, 'utf8'))
            .split(/\r?\n/).filter(line => !line.trim().startsWith('--')).join('\n');
        for (const statement of sql.split(';').map(s => s.trim()).filter(Boolean)) {
            if (/^CREATE\s+TABLE/i.test(statement)) await admin.query(statement);
        }
        // Uploaded pictures are stored as data URLs, which need more than VARCHAR(255).
        // Older databases are widened here; running it again changes nothing.
        for (const table of ['rooms', 'food_items', 'beverages', 'souvenirs']) {
            await admin.query(`ALTER TABLE \`${table}\` MODIFY image MEDIUMTEXT`);
        }
    } finally {
        await admin.end();
    }
}

async function init() {
    await ensureSchema();
    const [rows] = await getPool().query('SELECT COUNT(*) AS n FROM settings');
    if (!rows[0].n) {
        const seed = JSON.parse(await fsp.readFile(SEED_FILE, 'utf8'));
        await write(seed);
        console.log('Created MySQL data from data/seed.json');
    }
    const { host, port, database } = config();
    console.log(`MySQL connected: ${host}:${port}/${database}`);
}

// Restore the default catalogue and clear transactions. Staff accounts are kept
// so nobody gets locked out (their password hashes stay in the users table).
async function reset() {
    const seed = JSON.parse(await fsp.readFile(SEED_FILE, 'utf8'));
    seed.users = (await read()).users;
    return write(seed);
}

async function login(email, password) {
    const [rows] = await getPool().query(
        'SELECT id, email, first_name, last_name, role, status, password_hash FROM users WHERE LOWER(email) = ? LIMIT 1',
        [String(email || '').trim().toLowerCase()]
    );
    const user = rows[0];
    if (!user || user.status !== 'active' || !verifyPassword(String(password || ''), user.password_hash)) return null;
    return { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, role: user.role };
}

async function close() {
    if (pool) await pool.end();
    pool = null;
}

module.exports = { init, read, write, reset, login, close, hashPassword, verifyPassword };
