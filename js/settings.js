/* ========================================
   SETTINGS MODULE
   ======================================== */

// Initialize settings page
function initSettings() {
    loadSettings();
    setupSettingsTabs();
    setupSettingsForms();
}

// Load settings
function loadSettings() {
    const data = getData();
    const settings = data.settings;

    // Resort info
    if (settings) {
        document.getElementById('setting-resort-name').value = settings.resortName || '';
        document.getElementById('setting-resort-address').value = settings.resortAddress || '';
        document.getElementById('setting-resort-phone').value = settings.resortPhone || '';
        document.getElementById('setting-resort-email').value = settings.resortEmail || '';
        document.getElementById('setting-resort-logo').value = settings.resortLogo || '';
    }

    // Bedding rates
    document.getElementById('setting-bed-rate').value = settings.bedRate || 500;
    document.getElementById('setting-mattress-rate').value = settings.mattressRate || 350;

    // Tax and service charge
    document.getElementById('setting-tax-rate').value = settings.taxRate || DEFAULT_SETTINGS.taxRate;
    document.getElementById('setting-service-charge').value = settings.serviceCharge || DEFAULT_SETTINGS.serviceCharge;

    // Payment methods
    loadPaymentMethods(settings?.paymentMethods || []);

    // Notifications
    document.getElementById('setting-notify-reservations').checked = settings?.notifications?.reservations !== false;
    document.getElementById('setting-notify-checkouts').checked = settings?.notifications?.checkouts !== false;
    document.getElementById('setting-notify-inventory').checked = settings?.notifications?.inventory !== false;
    document.getElementById('setting-notify-unpaid').checked = settings?.notifications?.unpaid !== false;
    document.getElementById('setting-notify-pending').checked = settings?.notifications?.pending !== false;
}

// Setup settings tabs
function setupSettingsTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons and panels
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabPanels.forEach(panel => panel.classList.remove('active'));

            // Add active class to clicked button and corresponding panel
            button.classList.add('active');
            const tabId = button.dataset.tab;
            document.getElementById(`tab-${tabId}`).classList.add('active');
        });
    });
}

// Setup settings forms
function setupSettingsForms() {
    // Resort info form
    const resortForm = document.getElementById('resort-settings-form');
    if (resortForm) {
        resortForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveResortSettings();
        });
    }

    // Bedding rates form
    const beddingForm = document.getElementById('bedding-settings-form');
    if (beddingForm) {
        beddingForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveBeddingRates();
        });
    }

    // Tax settings form
    const taxForm = document.getElementById('tax-settings-form');
    if (taxForm) {
        taxForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveTaxSettings();
        });
    }

    // Notification settings form
    const notificationForm = document.getElementById('notification-settings-form');
    if (notificationForm) {
        notificationForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveNotificationSettings();
        });
    }
}

// Load payment methods
function loadPaymentMethods(methods) {
    const tbody = document.getElementById('payment-methods-tbody');
    if (!tbody) return;

    tbody.innerHTML = methods.map(method => `
        <tr>
            <td>${escapeHtml(method.name)}</td>
            <td>
                <label class="checkbox-wrapper">
                    <input type="checkbox" ${method.enabled !== false ? 'checked' : ''} onchange="togglePaymentMethod('${method.id}')" aria-label="Enable ${escapeHtml(method.name)}">
                </label>
            </td>
            <td>${escapeHtml(method.details || '—')}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn edit" title="Edit" onclick="openPaymentMethodModal('${method.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" title="Remove" onclick="removePaymentMethod('${method.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('') || `<tr class="table-empty-row"><td colspan="4"><div class="table-empty"><i class="fas fa-credit-card"></i><span>No payment methods yet</span></div></td></tr>`;
}

// Toggle payment method
function togglePaymentMethod(methodId) {
    const data = getData();
    const method = data.settings.paymentMethods.find(m => m.id === methodId);
    if (method) {
        method.enabled = !method.enabled;
        saveData(data);
        loadPaymentMethods(data.settings.paymentMethods);
        showToast(`${method.name} ${method.enabled ? 'enabled' : 'disabled'}`, 'success');
    }
}

// Remove payment method
function removePaymentMethod(methodId) {
    if (!confirm('Are you sure you want to remove this payment method?')) return;

    const data = getData();
    data.settings.paymentMethods = data.settings.paymentMethods.filter(m => m.id !== methodId);
    saveData(data);
    loadPaymentMethods(data.settings.paymentMethods);
    showToast('Payment method removed', 'success');
}

// Add or edit a payment method in an accessible modal.
function openPaymentMethodModal(methodId = '') {
    const data = getData();
    const method = methodId
        ? data.settings.paymentMethods.find(item => item.id === methodId)
        : null;

    document.getElementById('payment-method-modal')?.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'payment-method-modal';
    overlay.innerHTML = `
        <div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="payment-method-modal-title">
            <div class="modal-header">
                <h3 id="payment-method-modal-title">
                    <i class="fas fa-credit-card"></i> ${method ? 'Edit payment method' : 'Add payment method'}
                </h3>
                <button class="modal-close" type="button" aria-label="Close" onclick="closeModal(document.getElementById('payment-method-modal'))">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label for="payment-method-name">Method name</label>
                    <input type="text" id="payment-method-name" maxlength="40" placeholder="e.g. GCash, Bank transfer" value="${escapeHtml(method?.name || '')}" required>
                </div>
                <div class="form-group">
                    <label for="payment-method-details">Details (optional)</label>
                    <input type="text" id="payment-method-details" maxlength="120" placeholder="Account number, branch or instructions" value="${escapeHtml(method?.details || '')}">
                </div>
                <label class="checkbox-wrapper">
                    <input type="checkbox" id="payment-method-enabled" ${!method || method.enabled !== false ? 'checked' : ''}> Available at the front desk
                </label>
            </div>
            <div class="modal-footer">
                <button class="btn btn-outline" type="button" onclick="closeModal(document.getElementById('payment-method-modal'))">Cancel</button>
                <button class="btn btn-primary" type="button" onclick="savePaymentMethodFromModal('${method ? method.id : ''}')">
                    <i class="fas fa-save"></i> ${method ? 'Save changes' : 'Add method'}
                </button>
            </div>
        </div>`;
    (document.getElementById('modals-container') || document.body).appendChild(overlay);
    openModal(overlay);
    setTimeout(() => document.getElementById('payment-method-name')?.focus(), 80);
}

function addPaymentMethod() {
    openPaymentMethodModal();
}

function savePaymentMethodFromModal(methodId = '') {
    const name = document.getElementById('payment-method-name')?.value.trim();
    const details = document.getElementById('payment-method-details')?.value.trim() || '';
    const enabled = document.getElementById('payment-method-enabled')?.checked !== false;

    if (!name || name.length < 2) {
        showToast('Enter a payment method name with at least 2 characters.', 'error');
        return;
    }

    const data = getData();
    const methods = data.settings.paymentMethods;

    if (methodId) {
        const method = methods.find(item => item.id === methodId);
        if (!method) {
            showToast('That payment method no longer exists.', 'error');
            return;
        }
        method.name = name;
        method.details = details;
        method.enabled = enabled;
        saveData(data);
        loadPaymentMethods(methods);
        closeModal(document.getElementById('payment-method-modal'));
        showToast('Payment method updated.', 'success');
        return;
    }

    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!id) {
        showToast('Use letters or numbers in the payment method name.', 'error');
        return;
    }
    if (methods.some(item => item.id === id || item.name.toLowerCase() === name.toLowerCase())) {
        showToast('A payment method with that name already exists.', 'error');
        return;
    }

    methods.push({ id, name, details, enabled });
    saveData(data);
    loadPaymentMethods(methods);
    closeModal(document.getElementById('payment-method-modal'));
    showToast(`${name} added.`, 'success');
}

// Save resort settings
function saveResortSettings() {
    const data = getData();

    data.settings.resortName = document.getElementById('setting-resort-name').value || data.settings.resortName;
    data.settings.resortAddress = document.getElementById('setting-resort-address').value || data.settings.resortAddress;
    data.settings.resortPhone = document.getElementById('setting-resort-phone').value || data.settings.resortPhone;
    data.settings.resortEmail = document.getElementById('setting-resort-email').value || data.settings.resortEmail;
    data.settings.resortLogo = document.getElementById('setting-resort-logo').value || data.settings.resortLogo;

    saveData(data);
    showToast('Resort settings saved', 'success');
}

// Save bedding rates
function saveBeddingRates() {
    const data = getData();

    data.settings.bedRate = safeParseFloat(document.getElementById('setting-bed-rate').value) || data.settings.bedRate;
    data.settings.mattressRate = safeParseFloat(document.getElementById('setting-mattress-rate').value) || data.settings.mattressRate;

    saveData(data);
    showToast('Bedding rates saved', 'success');
}

// Save tax settings
function saveTaxSettings() {
    const data = getData();

    data.settings.taxRate = safeParseFloat(document.getElementById('setting-tax-rate').value) || data.settings.taxRate;
    data.settings.serviceCharge = safeParseFloat(document.getElementById('setting-service-charge').value) || data.settings.serviceCharge;

    saveData(data);
    showToast('Tax settings saved', 'success');
}

// Save notification settings
function saveNotificationSettings() {
    const data = getData();

    data.settings.notifications = {
        reservations: document.getElementById('setting-notify-reservations').checked,
        checkouts: document.getElementById('setting-notify-checkouts').checked,
        inventory: document.getElementById('setting-notify-inventory').checked,
        unpaid: document.getElementById('setting-notify-unpaid').checked,
        pending: document.getElementById('setting-notify-pending').checked
    };

    saveData(data);
    showToast('Notification settings saved', 'success');
}

// Resort header for printed statements: name, address, contact line (blank parts are skipped)
function getResortHeaderHtml() {
    const settings = getData().settings || {};
    const contact = [
        settings.resortPhone && `Tel: ${escapeHtml(settings.resortPhone)}`,
        settings.resortEmail && `Email: ${escapeHtml(settings.resortEmail)}`
    ].filter(Boolean).join(' | ');
    return `<h1>${escapeHtml(getResortName())}</h1>`
        + (settings.resortAddress ? `<p>${escapeHtml(settings.resortAddress)}</p>` : '')
        + (contact ? `<p>${contact}</p>` : '');
}

// Get resort name
function getResortName() {
    const data = getData();
    return data.settings?.resortName || DEFAULT_SETTINGS.resortName;
}

