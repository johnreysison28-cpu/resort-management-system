/* ========================================
   DATA & STORAGE - Resort Management System
   ======================================== */

// Empty dataset used when no server is reachable and nothing is saved yet.
// Rooms, menus and other starting data live in data/seed.json (loaded by the server).
const DEFAULT_SETTINGS = {
    resortName: "Bakasyunan Resort & Spa",
    resortAddress: "",
    resortPhone: "",
    resortEmail: "",
    resortLogo: "assets/logo.svg",
    bedRate: 500,
    mattressRate: 350,
    taxRate: 12,
    serviceCharge: 10,
    paymentMethods: [
        { id: "cash", name: "Cash", enabled: true, details: "" },
        { id: "gcash", name: "GCash", enabled: true, details: "" },
        { id: "maya", name: "Maya", enabled: true, details: "" },
        { id: "bank", name: "Bank Transfer", enabled: true, details: "" },
        { id: "other", name: "Other Payment", enabled: true, details: "" }
    ],
    notifications: { reservations: true, checkouts: true, inventory: true, unpaid: true, pending: true }
};

const DEFAULT_DATA = {
    settings: DEFAULT_SETTINGS,
    users: [],
    rooms: [],
    guests: [],
    reservations: [],
    checkins: [],
    roomAccounts: {},
    payments: [],
    foodItems: [],
    beverages: [],
    souvenirs: [],
    restaurantOrders: [],
    barOrders: [],
    souvenirOrders: [],
    inventory: [],
    housekeeping: [],
    notifications: [],
    activityLogs: []
};

const DATA_STORAGE_KEY = 'resort_data';
const SERVER_MIGRATION_KEY = 'resort_backend_migrated';
const SERVER_SAVE_DELAY = 350;

let backendOnline = false;
let serverSaveTimer = null;
let pendingServerData = null;

// Clone helper used for defaults and safe exports.
function cloneData(value) {
    return JSON.parse(JSON.stringify(value));
}

function updateSyncStatus(state, message) {
    const labels = {
        synced: 'Saved to server',
        saving: 'Saving…',
        offline: 'Offline · saved on this device',
        loading: 'Loading…'
    };
    document.querySelectorAll('[data-sync-status]').forEach(element => {
        element.dataset.state = state;
        element.title = message || labels[state] || '';
        const label = element.querySelector('.sync-label');
        if (label) label.textContent = message || labels[state] || '';
    });
}

function dispatchDataEvent(reason) {
    document.dispatchEvent(new CustomEvent('resort:datachange', { detail: { reason } }));
}

async function fetchServerData() {
    if (location.protocol === 'file:') return null;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
        const response = await fetch('api/data', {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: controller.signal
        });
        if (!response.ok) return null;
        const data = await response.json();
        return data && typeof data === 'object' && data.settings ? data : null;
    } catch {
        return null;
    } finally {
        clearTimeout(timeout);
    }
}

/**
 * Load the shared dataset from the Node backend when it is available.
 * The first time a browser connects, its existing localStorage data is
 * pushed to the server so no local work is lost. After that the server is
 * the source of truth and localStorage is the offline cache.
 */
async function bootstrapData() {
    updateSyncStatus('loading');
    const remote = await fetchServerData();

    if (!remote) {
        backendOnline = false;
        updateSyncStatus('offline');
        document.dispatchEvent(new CustomEvent('resort:dataready', { detail: { source: 'local' } }));
        return;
    }

    backendOnline = true;
    const localRaw = localStorage.getItem(DATA_STORAGE_KEY);
    const alreadyMigrated = localStorage.getItem(SERVER_MIGRATION_KEY) === 'true';

    if (localRaw && !alreadyMigrated) {
        // Preserve data created before the backend existed.
        try {
            const local = JSON.parse(localRaw);
            await pushDataToServer(local);
            localStorage.setItem(SERVER_MIGRATION_KEY, 'true');
            updateSyncStatus('synced');
            document.dispatchEvent(new CustomEvent('resort:dataready', { detail: { source: 'local-migrated' } }));
            return;
        } catch {
            // Fall through and accept the server copy.
        }
    }

    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(remote));
    localStorage.setItem(SERVER_MIGRATION_KEY, 'true');
    updateSyncStatus('synced');
    dispatchDataEvent('sync');
    document.dispatchEvent(new CustomEvent('resort:dataready', { detail: { source: 'server' } }));
}

async function pushDataToServer(data) {
    const response = await fetch('api/data', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Server rejected the saved data');
    return response.json();
}

// The server stores passwords hashed, so the browser copy must not keep them in plain text.
function stripLocalPasswords() {
    try {
        const cached = JSON.parse(localStorage.getItem(DATA_STORAGE_KEY));
        if (!cached || !Array.isArray(cached.users) || !cached.users.some(user => 'password' in user)) return;
        cached.users.forEach(user => { delete user.password; });
        localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(cached));
    } catch {
        // Nothing to clean up if the cache is unreadable.
    }
}

function scheduleServerSave(data) {
    if (!backendOnline) return;
    pendingServerData = data;
    updateSyncStatus('saving');
    clearTimeout(serverSaveTimer);
    serverSaveTimer = setTimeout(flushServerSave, SERVER_SAVE_DELAY);
}

async function flushServerSave() {
    if (!pendingServerData) return;
    const data = pendingServerData;
    pendingServerData = null;
    try {
        await pushDataToServer(data);
        stripLocalPasswords();
        updateSyncStatus('synced');
    } catch (error) {
        backendOnline = false;
        updateSyncStatus('offline');
        console.warn('Could not save to the server. Your changes are still stored locally.', error);
    }
}

// Flush a queued save when the page is hidden so changes are not lost.
window.addEventListener('pagehide', () => {
    if (!pendingServerData) return;
    clearTimeout(serverSaveTimer);
    flushServerSave();
});

// Keep multiple open tabs in sync with each other.
window.addEventListener('storage', event => {
    if (event.key !== DATA_STORAGE_KEY || !event.newValue) return;
    dispatchDataEvent('storage');
});

function getData() {
    const stored = localStorage.getItem(DATA_STORAGE_KEY);
    if (!stored) return cloneData(DEFAULT_DATA);

    try {
        return JSON.parse(stored);
    } catch (error) {
        console.error('Stored resort data could not be read. Using defaults.', error);
        return cloneData(DEFAULT_DATA);
    }
}

function saveData(data) {
    data._meta = { updatedAt: Date.now(), version: 1 };
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
    scheduleServerSave(data);
    dispatchDataEvent('save');
}

// Online orders from customers start as "pending" and may be cancelled. Only orders
// that are not pending/cancelled count as sales in the dashboard and reports.
function salesOrders(orders) {
    return (orders || []).filter(order => order.status !== 'pending' && order.status !== 'cancelled');
}

// Pull the latest shared data from the server before a write that must not
// overwrite what staff or other customers saved in the meantime.
async function refreshFromServer() {
    if (!backendOnline) return false;
    if (pendingServerData) {
        clearTimeout(serverSaveTimer);
        await flushServerSave();
    }
    const remote = await fetchServerData();
    if (!remote) return false;
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(remote));
    dispatchDataEvent('sync');
    return true;
}

// Save and push to the server right away (instead of waiting for the short debounce).
async function saveDataNow(data) {
    saveData(data);
    if (backendOnline) {
        clearTimeout(serverSaveTimer);
        await flushServerSave();
    }
}

// Restore the default catalogue and clear reservations, sales, etc.
// Staff accounts are kept so nobody is locked out.
async function resetResortData() {
    const users = getData().users;
    let fresh = null;

    if (backendOnline) {
        clearTimeout(serverSaveTimer);
        pendingServerData = null;
        const response = await fetch('api/data', { method: 'DELETE' });
        if (!response.ok) throw new Error('The server could not reset the data.');
        fresh = await fetchServerData();
    }
    if (!fresh) fresh = { ...cloneData(DEFAULT_DATA), users };

    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(fresh));
    localStorage.setItem(SERVER_MIGRATION_KEY, 'true');
    dispatchDataEvent('reset');
    return fresh;
}

// Begin the backend handshake on load.
window.resortDataReady = bootstrapData();


/* ========================================
   ON-DEMAND LIBRARIES
   jsPDF and SheetJS are heavy and only needed when exporting,
   so they are fetched the first time they are used.
   ======================================== */
const LIBRARY_URLS = {
    jspdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
    xlsx: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
};
const LIBRARY_READY = { jspdf: () => window.jspdf, xlsx: () => window.XLSX };
const libraryPromises = {};

function loadLibrary(name) {
    if (LIBRARY_READY[name]()) return Promise.resolve();
    if (!libraryPromises[name]) {
        libraryPromises[name] = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = LIBRARY_URLS[name];
            script.onload = resolve;
            script.onerror = () => {
                delete libraryPromises[name];
                reject(new Error('Could not load ' + name + '. Check your internet connection.'));
            };
            document.head.appendChild(script);
        });
    }
    return libraryPromises[name];
}
