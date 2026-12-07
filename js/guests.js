/* ========================================
   GUEST MANAGEMENT MODULE
   ======================================== */

// Global state
let currentGuestFilter = {
    search: ''
};

// Initialize guests page
function initGuests() {
    loadGuests();
    setupGuestFilters();
    setupGuestModal();
}

// Load guests
function loadGuests() {
    const data = getData();
    let guests = data.guests;

    // Apply filters
    guests = guests.filter(guest => {
        if (currentGuestFilter.search) {
            const search = currentGuestFilter.search.toLowerCase();
            if (!guest.firstName.toLowerCase().includes(search) &&
                !guest.lastName.toLowerCase().includes(search) &&
                !guest.email.toLowerCase().includes(search) &&
                !guest.phone.toLowerCase().includes(search)) {
                return false;
            }
        }
        return true;
    });

    const tbody = document.getElementById('guests-tbody');
    if (!tbody) return;

    tbody.innerHTML = guests.map(guest => {
        const reservations = getReservationsByGuest(guest.id);
        const totalSpent = reservations.reduce((sum, r) => sum + r.totalCost, 0);

        return `
            <tr>
                <td>${guest.id}</td>
                <td>${guest.firstName} ${guest.lastName}</td>
                <td>${guest.email}</td>
                <td>${guest.phone}</td>
                <td>${guest.idType}</td>
                <td>${guest.idNumber}</td>
                <td>${guest.totalStays}</td>
                <td>${guest.lastStay ? formatDateShort(guest.lastStay) : '—'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" title="View Profile" onclick="viewGuest('${guest.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn edit" title="Edit" onclick="openGuestModal('${guest.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn" title="History" onclick="viewGuestHistory('${guest.id}')" style="color: var(--info);">
                            <i class="fas fa-history"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Setup guest filters
function setupGuestFilters() {
    const searchInput = document.querySelector('#page-guests .search-input');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentGuestFilter.search = e.target.value;
                loadGuests();
            }, 300);
        });
    }
}

// Setup guest modal
function setupGuestModal() {
    // Called when modal opens
}

// Open guest modal
function openGuestModal(guestId = null) {
    const isEdit = !!guestId;
    const data = getData();
    const guest = isEdit ? data.guests.find(g => g.id === guestId) : null;

    const modalHTML = `
        <div class="modal-overlay" id="guest-modal-overlay">
            <div class="modal modal-lg">
                <div class="modal-header">
                    <h3><i class="fas fa-user"></i> ${isEdit ? 'Edit Guest' : 'Add New Guest'}</h3>
                    <button class="modal-close" onclick="closeGuestModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="guest-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-user"></i> Personal Information</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="guest-firstname">First Name *</label>
                                    <input type="text" id="guest-firstname" name="firstName" value="${guest?.firstName || ''}" required>
                                </div>
                                <div class="form-group">
                                    <label for="guest-lastname">Last Name *</label>
                                    <input type="text" id="guest-lastname" name="lastName" value="${guest?.lastName || ''}" required>
                                </div>
                                <div class="form-group">
                                    <label for="guest-email">Email *</label>
                                    <input type="email" id="guest-email" name="email" value="${guest?.email || ''}" required>
                                </div>
                                <div class="form-group">
                                    <label for="guest-phone">Phone *</label>
                                    <input type="tel" id="guest-phone" name="phone" value="${guest?.phone || ''}" required>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-id-card"></i> Identification</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="guest-id-type">ID Type</label>
                                    <select id="guest-id-type" name="idType">
                                        <option value="" ${!guest?.idType ? 'selected' : ''}>Select ID type</option>
                                        <option value="passport" ${guest?.idType === 'passport' ? 'selected' : ''}>Passport</option>
                                        <option value="drivers_license" ${guest?.idType === 'drivers_license' ? 'selected' : ''}>Driver's License</option>
                                        <option value="national_id" ${guest?.idType === 'national_id' ? 'selected' : ''}>National ID</option>
                                        <option value="other" ${guest?.idType === 'other' ? 'selected' : ''}>Other</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="guest-id-number">ID Number</label>
                                    <input type="text" id="guest-id-number" name="idNumber" value="${guest?.idNumber || ''}" placeholder="Identification number">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-address-card"></i> Address</h4>
                            <div class="form-grid">
                                <div class="form-group" style="grid-column: 1 / -1;">
                                    <label for="guest-address">Address</label>
                                    <textarea id="guest-address" name="address" rows="2" placeholder="Full address">${guest?.address || ''}</textarea>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-sticky-note"></i> Notes</h4>
                            <div class="form-group">
                                <textarea id="guest-notes" name="notes" rows="3" placeholder="Special preferences, notes...">${guest?.notes || ''}</textarea>
                            </div>
                        </div>

                        ${isEdit ? `<input type="hidden" name="id" value="${guest.id}">` : ''}
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeGuestModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveGuestFromModal()">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update Guest' : 'Add Guest'}
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    setTimeout(() => {
        const overlay = document.getElementById('guest-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeGuestModal() {
    const overlay = document.getElementById('guest-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function saveGuestFromModal() {
    const form = document.getElementById('guest-form');
    if (!form) return;

    const formData = new FormData(form);
    const guestId = formData.get('id');
    const firstName = formData.get('firstName');
    const lastName = formData.get('lastName');
    const email = formData.get('email');
    const phone = formData.get('phone');
    const idType = formData.get('idType');
    const idNumber = formData.get('idNumber');
    const address = formData.get('address');
    const notes = formData.get('notes');

    // Validate
    if (!firstName || !lastName || !email || !phone) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    const data = getData();

    if (guestId) {
        // Update existing
        const guestIndex = data.guests.findIndex(g => g.id === guestId);
        if (guestIndex === -1) {
            showToast('Guest not found', 'error');
            return;
        }
        data.guests[guestIndex] = {
            ...data.guests[guestIndex],
            firstName,
            lastName,
            email,
            phone,
            idType,
            idNumber,
            address,
            notes
        };
        showToast('Guest updated successfully', 'success');
    } else {
        // Add new
        data.guests.push({
            id: `GST-${Date.now()}`,
            firstName,
            lastName,
            email,
            phone,
            idType,
            idNumber,
            address,
            notes,
            totalStays: 0,
            lastStay: ''
        });
        showToast('Guest added successfully', 'success');
    }

    saveData(data);
    closeGuestModal();
    loadGuests();
}

// View guest profile
function viewGuest(guestId) {
    const data = getData();
    const guest = data.guests.find(g => g.id === guestId);
    if (!guest) return;

    const reservations = getReservationsByGuest(guestId);
    const payments = getPaymentsByGuest(guestId);
    const totalSpent = payments.reduce((sum, p) => sum + p.amount, 0);

    const modalHTML = `
        <div class="modal-overlay" id="guest-view-modal">
            <div class="modal modal-lg">
                <div class="modal-header">
                    <h3><i class="fas fa-user"></i> ${guest.firstName} ${guest.lastName}</h3>
                    <button class="modal-close" onclick="closeGuestViewModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Guest ID</label>
                            <div class="fw-600">${guest.id}</div>
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <div>${guest.email}</div>
                        </div>
                        <div class="form-group">
                            <label>Phone</label>
                            <div>${guest.phone}</div>
                        </div>
                        <div class="form-group">
                            <label>ID Type</label>
                            <div>${guest.idType || '—'}</div>
                        </div>
                        <div class="form-group">
                            <label>ID Number</label>
                            <div>${guest.idNumber || '—'}</div>
                        </div>
                        <div class="form-group">
                            <label>Address</label>
                            <div>${guest.address || '—'}</div>
                        </div>
                        <div class="form-group">
                            <label>Total Stays</label>
                            <div class="fw-600">${guest.totalStays}</div>
                        </div>
                        <div class="form-group">
                            <label>Last Stay</label>
                            <div>${guest.lastStay ? formatDateShort(guest.lastStay) : '—'}</div>
                        </div>
                        <div class="form-group">
                            <label>Total Spent</label>
                            <div class="fw-600 text-primary">${formatPHP(totalSpent)}</div>
                        </div>
                    </div>

                    ${guest.notes ? `
                        <div class="data-entry-section" style="margin-top: 20px;">
                            <h4 class="data-entry-section-title"><i class="fas fa-sticky-note"></i> Notes</h4>
                            <div class="fw-500">${guest.notes}</div>
                        </div>
                    ` : ''}

                    <div class="data-entry-section" style="margin-top: 20px;">
                        <h4 class="data-entry-section-title"><i class="fas fa-calendar-check"></i> Reservation History (${reservations.length})</h4>
                        ${reservations.length > 0 ? `
                            <div class="table-container">
                                <table class="data-table">
                                    <thead>
                                        <tr>
                                            <th>Reference</th>
                                            <th>Room</th>
                                            <th>Check-in</th>
                                            <th>Check-out</th>
                                            <th>Status</th>
                                            <th>Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${reservations.map(r => `
                                            <tr>
                                                <td>${r.ref}</td>
                                                <td>${r.roomNumber}</td>
                                                <td>${formatDateShort(r.checkIn)}</td>
                                                <td>${formatDateShort(r.checkOut)}</td>
                                                <td><span class="status-badge status-${r.status}">${r.status}</span></td>
                                                <td>${formatPHP(r.totalCost)}</td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        ` : '<p class="text-muted">No reservations yet.</p>'}
                    </div>

                    <div class="data-entry-section" style="margin-top: 20px;">
                        <h4 class="data-entry-section-title"><i class="fas fa-credit-card"></i> Payment History (${payments.length})</h4>
                        ${payments.length > 0 ? `
                            <div class="table-container">
                                <table class="data-table">
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Reservation</th>
                                            <th>Type</th>
                                            <th>Method</th>
                                            <th>Amount</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${payments.map(p => `
                                            <tr>
                                                <td>${formatDateShort(p.date)}</td>
                                                <td>${p.ref || 'N/A'}</td>
                                                <td>${p.type}</td>
                                                <td><span class="status-badge status-${p.method}">${p.method}</span></td>
                                                <td>${formatPHP(p.amount)}</td>
                                                <td><span class="status-badge status-${p.status}">${p.status}</span></td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        ` : '<p class="text-muted">No payments yet.</p>'}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" onclick="closeGuestViewModal(); openGuestModal('${guest.id}')">
                        <i class="fas fa-edit"></i> Edit Guest
                    </button>
                    <button class="btn btn-outline" onclick="closeGuestViewModal()">Close</button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.insertAdjacentHTML('beforeend', modalHTML);

    setTimeout(() => {
        const overlay = document.getElementById('guest-view-modal');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeGuestViewModal() {
    const overlay = document.getElementById('guest-view-modal');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

// View guest history
function viewGuestHistory(guestId) {
    viewGuest(guestId);
}

// Filter guests
function filterGuests() {
    currentGuestFilter = {
        search: document.querySelector('#page-guests .search-input')?.value || ''
    };
    loadGuests();
}

