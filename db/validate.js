'use strict';

const REQUIRED_KEYS = [
    'settings', 'users', 'rooms', 'guests', 'reservations', 'checkins',
    'roomAccounts', 'payments', 'foodItems', 'beverages', 'souvenirs',
    'restaurantOrders', 'barOrders', 'souvenirOrders', 'inventory',
    'housekeeping', 'notifications', 'activityLogs'
];

function validateDataset(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return 'The request body must be a JSON object.';
    }
    for (const key of REQUIRED_KEYS) {
        if (!(key in data)) return `Missing required data section: ${key}.`;
    }
    if (!data.settings || typeof data.settings !== 'object') return 'settings must be an object.';
    if (!data.roomAccounts || typeof data.roomAccounts !== 'object' || Array.isArray(data.roomAccounts)) {
        return 'roomAccounts must be an object keyed by room id.';
    }
    for (const key of REQUIRED_KEYS) {
        if (key === 'settings' || key === 'roomAccounts') continue;
        if (!Array.isArray(data[key])) return `${key} must be an array.`;
    }
    return null;
}

module.exports = { REQUIRED_KEYS, validateDataset };
