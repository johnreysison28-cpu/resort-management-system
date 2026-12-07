/* ========================================
   RESERVATION MANAGEMENT MODULE
   ======================================== */

// Global state
let currentReservationFilter = {
    status: '',
    dateFrom: '',
    dateTo: '',
    search: ''
};

// Initialize reservations page
function initReservations() {
    loadReservations();
    setupReservationFilters();
    setupReservationModal();
}

// Load reservations
function loadReservations() {
    const data = getData();
    let reservations = data.reservations;

    // Apply filters
    reservations = reservations.filter(res => {
        if (currentReservationFilter.status && res.status !== currentReservationFilter.status) return false;
        if (currentReservationFilter.dateFrom && res.checkIn < currentReservationFilter.dateFrom) return false;
        if (currentReservationFilter.dateTo && res.checkIn > currentReservationFilter.dateTo) return false;
        if (currentReservationFilter.search) {
            const search = currentReservationFilter.search.toLowerCase();
            if (!res.ref.toLowerCase().includes(search) &&
                !res.guestName.toLowerCase().includes(search) &&
                !res.roomNumber.toLowerCase().includes(search)) {
                return false;
            }
        }
        return true;
    });

    // Sort by date (newest first)
    reservations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const tbody = document.getElementById('reservations-tbody');
    if (!tbody) return;

    tbody.innerHTML = reservations.map(res => {
        const room = getRoom(res.roomId);
        const downPaymentPercent = res.totalCost > 0 ? Math.round((res.downPayment / res.totalCost) * 100) : 0;

        return `
            <tr>
                <td>${res.ref}</td>
                <td>${res.guestName}</td>
                <td>${res.roomNumber} (${room?.type || res.roomId})</td>
                <td>${formatDateShort(res.checkIn)}</td>
                <td>${formatDateShort(res.checkOut)}</td>
                <td>${res.guests}</td>
                <td>${formatPHP(res.totalCost)}</td>
                <td>${formatPHP(res.downPayment)}</td>
                <td>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <div style="flex: 1; background: var(--gray-200); height: 8px; border-radius: 4px; overflow: hidden;">
                            <div style="width: ${downPaymentPercent}%; height: 100%; background: ${downPaymentPercent >= 50 ? 'var(--success)' : 'var(--warning)'};"></div>
                        </div>
                        <span style="font-size: 0.75rem;">${downPaymentPercent}%</span>
                    </div>
                </td>
                <td>${formatPHP(res.balance)}</td>
                <td>
                    <span class="status-badge status-${res.status}">
                        ${res.status.charAt(0).toUpperCase() + res.status.slice(1)}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" title="View Details" onclick="viewReservation('${res.ref}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn edit" title="Edit" onclick="openReservationModal('${res.ref}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        ${res.status === 'confirmed' ? `
                            <button class="action-btn" title="Check-in" onclick="navigateToCheckin('${res.ref}')" style="color: var(--success);">
                                <i class="fas fa-door-open"></i>
                            </button>
                        ` : ''}
                        ${res.status === 'pending' ? `
                            <button class="action-btn" title="Record Payment" onclick="openPaymentForReservation('${res.ref}')" style="color: var(--info);">
                                <i class="fas fa-credit-card"></i>
                            </button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    updatePendingReservationsBadge();
}

// Setup reservation filters
function setupReservationFilters() {
    const statusFilter = document.getElementById('res-status-filter');
    const dateFromFilter = document.getElementById('res-date-from');
    const dateToFilter = document.getElementById('res-date-to');
    const searchInput = document.querySelector('#page-reservations .search-input');

    // Set default date range to current month
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    if (dateFromFilter && !dateFromFilter.value) {
        dateFromFilter.value = firstDay.toISOString().split('T')[0];
    }
    if (dateToFilter && !dateToFilter.value) {
        dateToFilter.value = lastDay.toISOString().split('T')[0];
    }

    if (statusFilter) {
        statusFilter.addEventListener('change', (e) => {
            currentReservationFilter.status = e.target.value;
            loadReservations();
        });
    }

    if (dateFromFilter) {
        dateFromFilter.addEventListener('change', (e) => {
            currentReservationFilter.dateFrom = e.target.value;
            loadReservations();
        });
    }

    if (dateToFilter) {
        dateToFilter.addEventListener('change', (e) => {
            currentReservationFilter.dateTo = e.target.value;
            loadReservations();
        });
    }

    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentReservationFilter.search = e.target.value;
                loadReservations();
            }, 300);
        });
    }
}

// Setup reservation modal
function setupReservationModal() {
    // This will be called when modal opens
}

// Open reservation modal
function openReservationModal(reservationRef = null) {
    const isEdit = !!reservationRef;
    const data = getData();
    const reservation = isEdit ? data.reservations.find(r => r.ref === reservationRef) : null;

    const availableRooms = getAvailableRooms();
    const guests = data.guests;

    // Generate modal HTML
    const modalHTML = `
        <div class="modal-overlay" id="reservation-modal-overlay">
            <div class="modal modal-lg">
                <div class="modal-header">
                    <h3><i class="fas fa-calendar-check"></i> ${isEdit ? 'Edit Reservation' : 'New Reservation'}</h3>
                    <button class="modal-close" onclick="closeReservationModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="reservation-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-user"></i> Guest Information</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="res-guest">Guest *</label>
                                    <select id="res-guest" name="guestId" required>
                                        <option value="">Select existing guest</option>
                                        ${guests.map(g => `
                                            <option value="${g.id}" ${reservation?.guestId === g.id ? 'selected' : ''}>
                                                ${g.firstName} ${g.lastName} (${g.email})
                                            </option>
                                        `).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="res-new-guest-name">New Guest Name</label>
                                    <input type="text" id="res-new-guest-name" name="newGuestName" placeholder="First Last" value="${!isEdit ? '' : ''}">
                                </div>
                                <div class="form-group">
                                    <label for="res-new-guest-email">New Guest Email</label>
                                    <input type="email" id="res-new-guest-email" name="newGuestEmail" placeholder="email@example.com">
                                </div>
                                <div class="form-group">
                                    <label for="res-new-guest-phone">New Guest Phone</label>
                                    <input type="tel" id="res-new-guest-phone" name="newGuestPhone" placeholder="+63 9xx xxx xxxx">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-bed"></i> Room Selection</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="res-category">Room Category</label>
                                    <select id="res-category" name="category" onchange="filterAvailableRoomsForReservation()">
                                        <option value="">All Categories</option>
                                        <option value="non-ac">Non-Air-Conditioned</option>
                                        <option value="ac">Air-Conditioned</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="res-type">Room Type</label>
                                    <select id="res-type" name="type" onchange="filterAvailableRoomsForReservation()">
                                        <option value="">All Types</option>
                                        <option value="single">Single (1 Person)</option>
                                        <option value="double">Double / Couple (2 Persons)</option>
                                        <option value="family">Family (3-5 Persons)</option>
                                        <option value="company">Company / Group (6-12 Persons)</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="res-room">Available Room *</label>
                                    <select id="res-room" name="roomId" required>
                                        <option value="">Select room category and type first</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-calendar"></i> Dates & Guests</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="res-checkin">Check-in Date *</label>
                                    <input type="date" id="res-checkin" name="checkIn" value="${reservation?.checkIn || getTodayDate()}" required min="${getTodayDate()}">
                                </div>
                                <div class="form-group">
                                    <label for="res-checkout">Check-out Date *</label>
                                    <input type="date" id="res-checkout" name="checkOut" value="${reservation?.checkOut || getTomorrowDate()}" required min="${getTomorrowDate()}">
                                </div>
                                <div class="form-group">
                                    <label for="res-guests">Number of Guests *</label>
                                    <input type="number" id="res-guests" name="guests" value="${reservation?.guests || 1}" required min="1" max="20">
                                </div>
                                <div class="form-group">
                                    <label for="res-extra-beds">Additional Beds/Mattresses</label>
                                    <select id="res-extra-beds" name="extraBeds" onchange="calculateReservationCostPreview()">
                                        <option value="0" ${reservation?.extraBeds === 0 ? 'selected' : ''}>None</option>
                                        <option value="1" ${reservation?.extraBeds === 1 ? 'selected' : ''}>1 Additional Bed</option>
                                        <option value="2" ${reservation?.extraBeds === 2 ? 'selected' : ''}>2 Additional Beds</option>
                                        <option value="3" ${reservation?.extraBeds === 3 ? 'selected' : ''}>3 Additional Beds</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-calculator"></i> Cost Calculation</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label>Total Room Cost</label>
                                    <div class="fw-600 text-primary" id="res-total-cost" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label>Down Payment (50%)</label>
                                    <div class="fw-600 text-success" id="res-down-payment" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label>Remaining Balance</label>
                                    <div class="fw-600 text-warning" id="res-balance" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label for="res-discount">Discount (₱)</label>
                                    <input type="number" id="res-discount" name="discount" value="${reservation?.discount || 0}" min="0" step="1" onchange="calculateReservationCostPreview()">
                                </div>
                            </div>
                        </div>

                        ${isEdit ? `<input type="hidden" name="ref" value="${reservation.ref}">` : ''}
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeReservationModal()">Cancel</button>
                    ${isEdit ? `
                        <button class="btn btn-primary" onclick="saveReservationFromModal()">
                            <i class="fas fa-save"></i> Update Reservation
                        </button>
                    ` : `
                        <button class="btn btn-primary" onclick="createReservation()">
                            <i class="fas fa-plus"></i> Create Reservation
                        </button>
                    `}
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    // Show modal
    setTimeout(() => {
        const overlay = document.getElementById('reservation-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');

        // Initialize room filters
        if (!isEdit) {
            filterAvailableRoomsForReservation();
        } else {
            // Pre-fill room selection for edit
            const roomSelect = document.getElementById('res-room');
            if (roomSelect) {
                roomSelect.value = reservation?.roomId || '';
            }
            calculateReservationCostPreview();
        }

        // Set up date validation
        setupReservationDateValidation();
    }, 10);
}

// Close reservation modal
function closeReservationModal() {
    const overlay = document.getElementById('reservation-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

// Filter available rooms for reservation
function filterAvailableRoomsForReservation() {
    const category = document.getElementById('res-category')?.value || '';
    const type = document.getElementById('res-type')?.value || '';
    const roomSelect = document.getElementById('res-room');

    if (!roomSelect) return;

    const rooms = getAvailableRooms();
    let filteredRooms = rooms;

    if (category) {
        filteredRooms = filteredRooms.filter(r => r.category === category);
    }
    if (type) {
        filteredRooms = filteredRooms.filter(r => r.type === type);
    }

    roomSelect.innerHTML = '<option value="">Select available room</option>';
    filteredRooms.forEach(room => {
        const option = document.createElement('option');
        option.value = room.id;
        option.textContent = `${room.number} - ${formatRoomType(room.type)} - ${formatPHP(room.rate)}/night`;
        roomSelect.appendChild(option);
    });

    calculateReservationCostPreview();
}

// Setup reservation date validation
function setupReservationDateValidation() {
    const checkInInput = document.getElementById('res-checkin');
    const checkOutInput = document.getElementById('res-checkout');

    if (checkInInput && checkOutInput) {
        checkInInput.addEventListener('change', () => {
            checkOutInput.min = checkInInput.value;
            if (checkOutInput.value && checkOutInput.value <= checkInInput.value) {
                checkOutInput.value = getTomorrowDate();
            }
            calculateReservationCostPreview();
        });

        checkOutInput.addEventListener('change', () => {
            calculateReservationCostPreview();
        });
    }
}

// Calculate reservation cost preview
function calculateReservationCostPreview() {
    const roomId = document.getElementById('res-room')?.value;
    const checkIn = document.getElementById('res-checkin')?.value;
    const checkOut = document.getElementById('res-checkout')?.value;
    const guests = safeParseInt(document.getElementById('res-guests')?.value) || 1;
    const extraBeds = safeParseInt(document.getElementById('res-extra-beds')?.value) || 0;
    const discount = safeParseFloat(document.getElementById('res-discount')?.value) || 0;

    if (!roomId || !checkIn || !checkOut) {
        updateCostDisplay(0, 0, 0);
        return;
    }

    const totalCost = calculateReservationCost(roomId, checkIn, checkOut, guests, extraBeds);
    const downPayment = calculateDownPayment(totalCost);
    const balance = calculateBalance(totalCost, downPayment) - discount;

    updateCostDisplay(totalCost, downPayment, Math.max(0, balance));
}

// Update cost display
function updateCostDisplay(totalCost, downPayment, balance) {
    const totalEl = document.getElementById('res-total-cost');
    const downEl = document.getElementById('res-down-payment');
    const balanceEl = document.getElementById('res-balance');

    if (totalEl) totalEl.textContent = formatPHP(totalCost);
    if (downEl) downEl.textContent = formatPHP(downPayment);
    if (balanceEl) balanceEl.textContent = formatPHP(balance);
}

// Create reservation
function createReservation() {
    const form = document.getElementById('reservation-form');
    if (!form) return;

    const formData = new FormData(form);
    const guestId = formData.get('guestId');
    const newGuestName = formData.get('newGuestName');
    const newGuestEmail = formData.get('newGuestEmail');
    const newGuestPhone = formData.get('newGuestPhone');

    // Validate
    if (!guestId && !newGuestName) {
        showToast('Please select an existing guest or enter new guest details', 'error');
        return;
    }

    const roomId = formData.get('roomId');
    const checkIn = formData.get('checkIn');
    const checkOut = formData.get('checkOut');
    const guests = safeParseInt(formData.get('guests'));
    const extraBeds = safeParseInt(formData.get('extraBeds')) || 0;
    const discount = safeParseFloat(formData.get('discount')) || 0;

    if (!roomId || !checkIn || !checkOut) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    // Get room details
    const room = getRoom(roomId);
    if (!room) {
        showToast('Invalid room selected', 'error');
        return;
    }

    // Check room availability for dates
    if (!isRoomAvailableForDates(roomId, checkIn, checkOut)) {
        showToast('Room is not available for the selected dates', 'error');
        return;
    }

    // Calculate costs
    const totalCost = calculateReservationCost(roomId, checkIn, checkOut, guests, extraBeds);
    const downPayment = calculateDownPayment(totalCost);
    const balance = totalCost - downPayment - discount;

    // Determine guest
    let guestName, guestEmail, guestPhone;
    if (guestId) {
        const data = getData();
        const guest = data.guests.find(g => g.id === guestId);
        if (guest) {
            guestName = `${guest.firstName} ${guest.lastName}`;
            guestEmail = guest.email;
            guestPhone = guest.phone;
        }
    } else {
        guestName = newGuestName;
        guestEmail = newGuestEmail;
        guestPhone = newGuestPhone;
    }

    // Generate reference
    const ref = generateReservationRef();

    // Create reservation object
    const reservation = {
        ref,
        guestId: guestId || `GST-${Date.now()}`,
        guestName,
        email: guestEmail,
        phone: guestPhone,
        roomId,
        roomNumber: room.number,
        checkIn,
        checkOut,
        guests,
        extraBeds,
        bedCharges: extraBeds * getData().settings.bedRate * Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24)),
        totalCost,
        downPayment: 0, // Initially 0, updated when payment recorded
        balance: totalCost - discount,
        discount,
        status: 'pending',
        createdAt: getTodayDate()
    };

    // Save reservation
    const data = getData();
    data.reservations.push(reservation);
    saveData(data);

    // Create guest if new
    if (!guestId && newGuestName) {
        const [firstName, ...lastNameParts] = newGuestName.split(' ');
        const lastName = lastNameParts.join(' ');
        const newGuest = {
            id: `GST-${Date.now()}`,
            firstName,
            lastName,
            email: newGuestEmail,
            phone: newGuestPhone,
            idType: '',
            idNumber: '',
            totalStays: 0,
            lastStay: '',
            notes: ''
        };
        data.guests.push(newGuest);
        saveData(data);
    }

    // Add activity log
    saveActivityLog({
        id: `ACT-${Date.now()}`,
        time: new Date().toISOString(),
        user: getCurrentUser()?.name || 'User',
        action: 'Reservation',
        details: `Created reservation ${ref} for ${guestName}`,
        type: 'reservation'
    });

    // Add notification
    saveNotification({
        id: `NOT-${Date.now()}`,
        title: 'New Reservation',
        message: `${guestName} booked Room ${room.number} for ${formatDateShort(checkIn)} - ${formatDateShort(checkOut)}`,
        time: 'Just now',
        unread: true,
        type: 'reservation'
    });

    showToast(`Reservation ${ref} created successfully! Down payment required: ${formatPHP(downPayment)}`, 'success');
    closeReservationModal();
    loadReservations();
    updatePendingReservationsBadge();
}

// Save reservation from modal (for editing)
function saveReservationFromModal() {
    const form = document.getElementById('reservation-form');
    if (!form) return;

    const formData = new FormData(form);
    const ref = formData.get('ref');

    if (!ref) {
        showToast('Invalid reservation reference', 'error');
        return;
    }

    const data = getData();
    const reservationIndex = data.reservations.findIndex(r => r.ref === ref);
    if (reservationIndex === -1) {
        showToast('Reservation not found', 'error');
        return;
    }

    const reservation = data.reservations[reservationIndex];

    // Update fields
    const roomId = formData.get('roomId');
    const checkIn = formData.get('checkIn');
    const checkOut = formData.get('checkOut');
    const guests = safeParseInt(formData.get('guests'));
    const extraBeds = safeParseInt(formData.get('extraBeds')) || 0;
    const discount = safeParseFloat(formData.get('discount')) || 0;

    // Check room availability (excluding this reservation)
    if (roomId && roomId !== reservation.roomId) {
        if (!isRoomAvailableForDates(roomId, checkIn, checkOut, ref)) {
            showToast('Room is not available for the selected dates', 'error');
            return;
        }
    }

    // Recalculate costs
    const totalCost = calculateReservationCost(roomId, checkIn, checkOut, guests, extraBeds);

    // Update reservation
    const room = getRoom(roomId);
    if (room) {
        reservation.roomId = roomId;
        reservation.roomNumber = room.number;
    }
    reservation.checkIn = checkIn;
    reservation.checkOut = checkOut;
    reservation.guests = guests;
    reservation.extraBeds = extraBeds;
    reservation.bedCharges = extraBeds * data.settings.bedRate * Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));
    reservation.totalCost = totalCost;
    reservation.discount = discount;
    reservation.balance = totalCost - reservation.downPayment - discount;

    saveData(data);
    showToast('Reservation updated successfully', 'success');
    closeReservationModal();
    loadReservations();
}

// Check room availability for dates (excluding a reservation)
function isRoomAvailableForDates(roomId, checkIn, checkOut, excludeRef = null) {
    const data = getData();
    const existingReservations = data.reservations.filter(r =>
        r.roomId === roomId &&
        r.ref !== excludeRef &&
        r.status !== 'cancelled' &&
        r.status !== 'completed' &&
        !(new Date(r.checkOut) <= new Date(checkIn) || new Date(r.checkIn) >= new Date(checkOut))
    );

    return existingReservations.length === 0;
}

// View reservation details
function viewReservation(ref) {
    const data = getData();
    const reservation = data.reservations.find(r => r.ref === ref);
    if (!reservation) return;

    const room = getRoom(reservation.roomId);
    const payments = data.payments.filter(p => p.ref === ref);

    const modalHTML = `
        <div class="modal-overlay" id="reservation-view-modal">
            <div class="modal modal-lg">
                <div class="modal-header">
                    <h3><i class="fas fa-calendar-check"></i> Reservation ${reservation.ref}</h3>
                    <button class="modal-close" onclick="closeReservationViewModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Reference</label>
                            <div class="fw-600">${reservation.ref}</div>
                        </div>
                        <div class="form-group">
                            <label>Status</label>
                            <div><span class="status-badge status-${reservation.status}">${reservation.status.charAt(0).toUpperCase() + reservation.status.slice(1)}</span></div>
                        </div>
                        <div class="form-group">
                            <label>Guest</label>
                            <div class="fw-600">${reservation.guestName}</div>
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <div>${reservation.email}</div>
                        </div>
                        <div class="form-group">
                            <label>Phone</label>
                            <div>${reservation.phone}</div>
                        </div>
                        <div class="form-group">
                            <label>Room</label>
                            <div class="fw-600">${reservation.roomNumber} (${room ? formatRoomType(room.type) : ''})</div>
                        </div>
                        <div class="form-group">
                            <label>Check-in</label>
                            <div>${formatDateShort(reservation.checkIn)}</div>
                        </div>
                        <div class="form-group">
                            <label>Check-out</label>
                            <div>${formatDateShort(reservation.checkOut)}</div>
                        </div>
                        <div class="form-group">
                            <label>Nights</label>
                            <div>${Math.ceil((new Date(reservation.checkOut) - new Date(reservation.checkIn)) / (1000 * 60 * 60 * 24))}</div>
                        </div>
                        <div class="form-group">
                            <label>Guests</label>
                            <div>${reservation.guests}</div>
                        </div>
                        <div class="form-group">
                            <label>Additional Beds</label>
                            <div>${reservation.extraBeds}</div>
                        </div>
                    </div>

                    <div class="data-entry-section" style="margin-top: 20px;">
                        <h4 class="data-entry-section-title"><i class="fas fa-calculator"></i> Financial Summary</h4>
                        <div class="form-grid">
                            <div class="form-group">
                                <label>Total Room Cost</label>
                                <div class="fw-600 text-primary" style="font-size: 1.25rem;">${formatPHP(reservation.totalCost)}</div>
                            </div>
                            <div class="form-group">
                                <label>Additional Bed Charges</label>
                                <div class="fw-600">${formatPHP(reservation.bedCharges)}</div>
                            </div>
                            <div class="form-group">
                                <label>Discount</label>
                                <div class="fw-600 text-danger">-${formatPHP(reservation.discount)}</div>
                            </div>
                            <div class="form-group">
                                <label>Total Cost</label>
                                <div class="fw-600 text-primary" style="font-size: 1.25rem;">${formatPHP(reservation.totalCost - reservation.discount)}</div>
                            </div>
                            <div class="form-group">
                                <label>Down Payment (50%)</label>
                                <div class="fw-600 text-success" style="font-size: 1.25rem;">${formatPHP(calculateDownPayment(reservation.totalCost - reservation.discount))}</div>
                            </div>
                            <div class="form-group">
                                <label>Paid Amount</label>
                                <div class="fw-600 text-success" style="font-size: 1.25rem;">${formatPHP(reservation.downPayment)}</div>
                            </div>
                            <div class="form-group">
                                <label>Remaining Balance</label>
                                <div class="fw-600 text-warning" style="font-size: 1.25rem;">${formatPHP(reservation.balance)}</div>
                            </div>
                        </div>
                    </div>

                    <div class="data-entry-section" style="margin-top: 20px;">
                        <h4 class="data-entry-section-title"><i class="fas fa-credit-card"></i> Payment History</h4>
                        ${payments.length > 0 ? `
                            <div class="table-container">
                                <table class="data-table">
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Amount</th>
                                            <th>Method</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${payments.map(p => `
                                            <tr>
                                                <td>${formatDateTime(p.date)}</td>
                                                <td>${formatPHP(p.amount)}</td>
                                                <td><span class="status-badge status-${p.method}">${p.method}</span></td>
                                                <td><span class="status-badge status-${p.status}">${p.status}</span></td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        ` : '<p class="text-muted">No payments recorded yet.</p>'}
                    </div>
                </div>
                <div class="modal-footer">
                    ${reservation.status === 'pending' ? `
                        <button class="btn btn-primary" onclick="closeReservationViewModal(); openPaymentForReservation('${ref}')">
                            <i class="fas fa-credit-card"></i> Record Payment
                        </button>
                    ` : ''}
                    ${reservation.status === 'confirmed' ? `
                        <button class="btn btn-success" onclick="closeReservationViewModal(); navigateToCheckin('${ref}')">
                            <i class="fas fa-door-open"></i> Check-in Guest
                        </button>
                    ` : ''}
                    <button class="btn btn-outline" onclick="closeReservationViewModal()">Close</button>
                    <button class="btn btn-primary" onclick="closeReservationViewModal(); printReservationReceipt('${ref}')">
                        <i class="fas fa-print"></i> Print Receipt
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.insertAdjacentHTML('beforeend', modalHTML);

    setTimeout(() => {
        const overlay = document.getElementById('reservation-view-modal');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeReservationViewModal() {
    const overlay = document.getElementById('reservation-view-modal');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

// Open payment modal for reservation
function openPaymentForReservation(ref) {
    const data = getData();
    const reservation = data.reservations.find(r => r.ref === ref);
    if (!reservation) return;

    const requiredDownPayment = calculateDownPayment(reservation.totalCost - reservation.discount);
    const remainingDownPayment = requiredDownPayment - reservation.downPayment;
    const paymentMethods = (getData().settings.paymentMethods || []).filter(method => method.enabled !== false);
    const paymentOptions = paymentMethods.length
        ? paymentMethods.map(method => `<option value="${escapeHtml(method.id)}">${escapeHtml(method.name)}</option>`).join('')
        : '<option value="cash">Cash</option>';

    const modalHTML = `
        <div class="modal-overlay" id="payment-modal-overlay">
            <div class="modal modal-sm">
                <div class="modal-header">
                    <h3><i class="fas fa-credit-card"></i> Record Payment for ${ref}</h3>
                    <button class="modal-close" onclick="closePaymentModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle alert-icon"></i>
                        <div class="alert-content">
                            <div class="alert-title">Down Payment Required</div>
                            <div class="alert-message">
                                Total Cost: ${formatPHP(reservation.totalCost - reservation.discount)}<br>
                                50% Down Payment: ${formatPHP(requiredDownPayment)}<br>
                                Already Paid: ${formatPHP(reservation.downPayment)}<br>
                                <strong>Remaining: ${formatPHP(Math.max(0, remainingDownPayment))}</strong>
                            </div>
                        </div>
                    </div>

                    <form id="payment-form">
                        <div class="form-group">
                            <label for="payment-amount">Amount *</label>
                            <input type="number" id="payment-amount" name="amount" value="${Math.max(0, remainingDownPayment)}" required min="1" step="1">
                        </div>

                        <div class="form-group">
                            <label for="payment-method">Payment Method *</label>
                            <select id="payment-method" name="method" required>
                                ${paymentOptions}
                            </select>
                        </div>

                        <div class="form-group" id="payment-ref-group" style="display: none;">
                            <label for="payment-ref">Reference Number</label>
                            <input type="text" id="payment-ref" name="reference" placeholder="Transaction reference">
                        </div>

                        <input type="hidden" name="reservationRef" value="${ref}">
                        <input type="hidden" name="type" value="downpayment">
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closePaymentModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="recordReservationPayment()">
                        <i class="fas fa-save"></i> Record Payment
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.insertAdjacentHTML('beforeend', modalHTML);

    // Show reference field for digital payments
    document.getElementById('payment-method').addEventListener('change', (e) => {
        const refGroup = document.getElementById('payment-ref-group');
        if (refGroup) {
            refGroup.style.display = ['gcash', 'maya', 'bank'].includes(e.target.value) ? 'block' : 'none';
        }
    });

    setTimeout(() => {
        const overlay = document.getElementById('payment-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

// Record reservation payment
function recordReservationPayment() {
    const form = document.getElementById('payment-form');
    if (!form) return;

    const formData = new FormData(form);
    const reservationRef = formData.get('reservationRef');
    const amount = safeParseFloat(formData.get('amount'));
    const method = formData.get('method');
    const reference = formData.get('reference');

    if (!amount || amount <= 0) {
        showToast('Please enter a valid amount', 'error');
        return;
    }

    const data = getData();
    const reservation = data.reservations.find(r => r.ref === reservationRef);
    if (!reservation) {
        showToast('Reservation not found', 'error');
        return;
    }

    // Create payment record
    const payment = {
        id: `PAY-${Date.now()}`,
        date: new Date().toISOString(),
        ref: reservationRef,
        guestName: reservation.guestName,
        type: 'downpayment',
        method,
        amount,
        status: 'paid',
        reference
    };

    data.payments.push(payment);

    // Update reservation
    reservation.downPayment += amount;
    reservation.balance = reservation.totalCost - reservation.discount - reservation.downPayment;

    // Update status if down payment is complete
    const requiredDownPayment = calculateDownPayment(reservation.totalCost - reservation.discount);
    if (reservation.downPayment >= requiredDownPayment && reservation.status === 'pending') {
        reservation.status = 'confirmed';
    }

    saveData(data);

    // Add activity log
    saveActivityLog({
        id: `ACT-${Date.now()}`,
        time: new Date().toISOString(),
        user: getCurrentUser()?.name || 'User',
        action: 'Payment',
        details: `Recorded ${method} payment of ${formatPHP(amount)} for ${reservationRef}`,
        type: 'payment'
    });

    // Add notification
    saveNotification({
        id: `NOT-${Date.now()}`,
        title: 'Payment Received',
        message: `Received ${formatPHP(amount)} from ${reservation.guestName} for ${reservationRef}`,
        time: 'Just now',
        unread: true,
        type: 'payment'
    });

    showToast(`Payment of ${formatPHP(amount)} recorded successfully!`, 'success');
    closePaymentModal();
    loadReservations();
    loadPayments();
}

// Print reservation receipt
function printReservationReceipt(ref) {
    const data = getData();
    const reservation = data.reservations.find(r => r.ref === ref);
    if (!reservation) return;

    const printWindow = window.open('', '', 'height=600,width=400');
    printWindow.document.write(`
        <html>
        <head>
            <title>Reservation Receipt - ${ref}</title>
            <style>
                body { font-family: 'Courier New', monospace; margin: 0; padding: 20px; }
                .receipt { max-width: 300px; margin: 0 auto; }
                .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
                .footer { text-align: center; margin-top: 20px; font-size: 10px; border-top: 1px solid #000; padding-top: 10px; }
                .divider { border-top: 1px dashed #000; margin: 10px 0; }
                .center { text-align: center; }
                .right { text-align: right; }
                .bold { font-weight: bold; }
                .large { font-size: 14px; }
                .small { font-size: 10px; }
            </style>
        </head>
        <body>
            <div class="receipt">
                <div class="header">
                    <div class="large bold">${escapeHtml(getResortName())}</div>
                    <div class="small">Reservation Receipt</div>
                    <div>Reference: ${reservation.ref}</div>
                </div>
                <div class="divider"></div>
                <div>Guest: ${reservation.guestName}</div>
                <div>Room: ${reservation.roomNumber}</div>
                <div>Dates: ${formatDateShort(reservation.checkIn)} - ${formatDateShort(reservation.checkOut)}</div>
                <div>Guests: ${reservation.guests}</div>
                <div class="divider"></div>
                <div>Total Cost: <span class="right">${formatPHP(reservation.totalCost)}</span></div>
                <div>Discount: <span class="right">-${formatPHP(reservation.discount)}</span></div>
                <div class="bold">Net Total: <span class="right">${formatPHP(reservation.totalCost - reservation.discount)}</span></div>
                <div class="divider"></div>
                <div>50% Down Payment: <span class="right">${formatPHP(calculateDownPayment(reservation.totalCost - reservation.discount))}</span></div>
                <div>Amount Paid: <span class="right">${formatPHP(reservation.downPayment)}</span></div>
                <div class="bold">Balance Due: <span class="right">${formatPHP(reservation.balance)}</span></div>
                <div class="divider"></div>
                <div>Status: <span class="right">${reservation.status.charAt(0).toUpperCase() + reservation.status.slice(1)}</span></div>
                <div class="center small">Thank you for choosing ${escapeHtml(getResortName())}!</div>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// Navigate to check-in with reservation
function navigateToCheckin(ref) {
    navigateTo('checkin');
    // Pre-fill search
    setTimeout(() => {
        const searchInput = document.getElementById('checkin-ref-search');
        if (searchInput) {
            searchInput.value = ref;
            searchCheckinReservation();
        }
    }, 500);
}

// Filter reservations
function filterReservations() {
    currentReservationFilter = {
        status: document.getElementById('res-status-filter')?.value || '',
        dateFrom: document.getElementById('res-date-from')?.value || '',
        dateTo: document.getElementById('res-date-to')?.value || '',
        search: document.querySelector('#page-reservations .search-input')?.value || ''
    };
    loadReservations();
}

// Get reservations by guest
function getReservationsByGuest(guestId) {
    const data = getData();
    return data.reservations.filter(r => r.guestId === guestId);
}

