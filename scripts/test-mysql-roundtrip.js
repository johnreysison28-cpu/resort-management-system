#!/usr/bin/env node
/*
 * Round-trip test: seed.json -> MySQL -> read back -> must be identical.
 * WARNING: replaces the data in the configured MySQL database. Use a test DB:
 *   MYSQL_DATABASE=resort_test npm run db:test
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { loadEnv } = require('../db/env');
loadEnv();
const store = require('../db/mysql-store');

const clone = value => JSON.parse(JSON.stringify(value));
const strip = data => { const copy = clone(data); delete copy._meta; return copy; };

// seed.json plus a few records of every kind, so the round trip covers real data shapes
function buildFixture(seed) {
    const data = clone(seed);
    const room = data.rooms[0];
    data.users = [{ id: 'USR-T01', firstName: 'Test', lastName: 'Admin', email: 'admin@example.com', role: 'admin', status: 'active', password: 'test-password-1' }];
    data.guests = [{ id: 'GST-T01', firstName: 'Test', lastName: 'Guest', email: 'guest@example.com', phone: '+639170000000' }];
    data.reservations = [{ ref: 'RES-T-001', guestId: 'GST-T01', guestName: 'Test Guest', roomId: room.id, roomNumber: room.number, checkIn: '2026-12-10', checkOut: '2026-12-12', guests: 1, totalCost: 3000, downPayment: 1500, balance: 1500, status: 'confirmed' }];
    data.roomAccounts = { [room.id]: { guestId: 'GST-T01', guestName: 'Test Guest', ref: 'RES-T-001', charges: [{ id: 'CHG-T1', date: '2026-12-10', description: 'Accommodation', amount: 3000, type: 'accommodation' }], payments: [{ id: 'PAY-T1', date: '2026-12-10', description: 'Down payment', amount: 1500, method: 'cash' }], discounts: 0, outstandingBalance: 1500 } };
    data.restaurantOrders = [{ id: 'ORD-T1', time: '2026-12-10 18:30', guestName: 'Test Guest', roomNumber: room.number, items: [{ name: 'Rice', qty: 1, price: 60 }], total: 60, paymentType: 'room', status: 'completed' }];
    return data;
}

async function main() {
    const file = process.argv[2] || path.join(__dirname, '../data/seed.json');
    const original = buildFixture(JSON.parse(fs.readFileSync(file, 'utf8')));
    const withoutPasswords = data => { const copy = strip(data); copy.users.forEach(user => delete user.password); return copy; };

    await store.init();
    await store.write(original);
    assert.deepEqual(strip(await store.read()), withoutPasswords(original));
    console.log('  ✓ dataset survives a MySQL round trip unchanged');

    // second save of the same data must be idempotent
    await store.write(original);
    assert.deepEqual(strip(await store.read()), withoutPasswords(original));
    console.log('  ✓ saving twice changes nothing');

    // edits, additions, removals and unknown fields
    const room = original.rooms[0];
    const edited = clone(original);
    edited.guests.push({ id: 'GST-999', firstName: 'Extra', lastName: 'Guest', email: 't@example.com', vip: true });
    edited.rooms[0].rate = 1800;
    edited.rooms[0].customField = { a: 1 };
    edited.roomAccounts[room.id].charges.push({ id: 'CHG-TEST', date: '2026-12-11', description: 'Test', amount: 99.5, type: 'misc' });
    edited.restaurantOrders[0].items.push({ name: 'Extra', qty: 2, price: 10 });
    edited.reservations[0].guestId = 'GST-DOES-NOT-EXIST'; // orphan reference must not break saving
    await store.write(edited);
    assert.deepEqual(strip(await store.read()), withoutPasswords(edited));
    edited.reservations.pop();
    await store.write(edited);
    assert.deepEqual(strip(await store.read()), withoutPasswords(edited));
    console.log('  ✓ edits, new rows, deleted rows and unknown fields are preserved');

    // staff passwords are hashed, never returned, and survive a save that omits them
    const read = await store.read();
    assert.ok(read.users.every(user => !('password' in user) && !('password_hash' in user) && !('passwordHash' in user)));
    await store.write(read);
    const user = await store.login('admin@example.com', 'test-password-1');
    assert.equal(user && user.role, 'admin');
    assert.equal(await store.login('admin@example.com', 'wrong'), null);
    console.log('  ✓ login works with hashed passwords and the browser never sees them');

    // reset restores the catalogue, clears transactions and keeps staff accounts
    await store.reset();
    const afterReset = await store.read();
    assert.equal(afterReset.guests.length, 0);
    assert.equal(afterReset.users.length, 1);
    assert.ok(await store.login('admin@example.com', 'test-password-1'));
    console.log('  ✓ reset clears transactions but keeps staff accounts');

    console.log('\nAll MySQL checks passed.');
}

main()
    .catch(error => { console.error('\nTest failed:', error.message); process.exitCode = 1; })
    .finally(() => store.close());
