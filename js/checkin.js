/* ========================================
   CHECK-IN MANAGEMENT MODULE
   ======================================== */

// Initialize check-in page
function initCheckIn() {
    loadCheckInData();
}

// Load check-in data
function loadCheckInData() {
    const data = getData();

    // Populate available rooms
    const rooms = getAvailableRooms();
    const checkInRoomsTbody = document.getElementById('checkin-rooms-tbody');
    if (checkInRoomsTbody) {
        checkInRoomsTbody.innerHTML = rooms.map(room => `
            <tr>
                <td>${room.number}</td>
                <td>${formatRoomType(room.type)}</td>
                <td>${formatPHP(room.rate)}</td>
                <td><span class="status-badge status-${room.status}">${room.status}</span></td>
            </tr>
        `).join('');
    }

    // Populate additional beds dropdown
    const bedsSelect = document.getElementById('checkin-additional-beds');
    if (bedsSelect) {
        bedsSelect.innerHTML = '<option value="0">None</option>';
        for (let i = 1; i <= 3; i++) {
            bedsSelect.innerHTML += `<option value="${i}">${i} Additional Bed(s)</option>`;
        }
    }

    // Populate room assignment dropdown
    const roomSelect = document.getElementById('checkin-room-assignment');
    if (roomSelect) {
        roomSelect.innerHTML = '<option value="">Auto-assign available room</option>';
        rooms.forEach(room => {
            const option = document.createElement('option');
            option.value = room.id;
            option.textContent = `${room.number} (${formatRoomType(room.type)} - ${formatPHP(room.rate)}/night)`;
            roomSelect.appendChild(option);
        });
    }

    // Show recent reservations for quick selection
    showRecentReservationsForCheckIn();
}

// Show recent pending/confirmed reservations
function showRecentReservationsForCheckIn() {
    const data = getData();
    const pendingReservations = data.reservations.filter(r =>
        r.status === 'confirmed' || r.status === 'pending'
    ).slice(0, 10);

    const container = document.getElementById('checkin-recent-reservations');
    if (container) {
        container.innerHTML = pendingReservations.map(r => `
            <div class="recent-reservation-item" onclick="prefillCheckInReservation('${r.ref}')" style="cursor: pointer; padding: 10px; border-bottom: 1px solid var(--gray-200);">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span><strong>${r.ref}</strong></span>
                    <span class="status-badge status-${r.status}">${r.status}</span>
                </div>
                <div style="font-size: 0.85rem; color: var(--gray-600); margin-top: 4px;">
                    ${r.guestName} | Room ${r.roomNumber} | ${formatDateShort(r.checkIn)} - ${formatDateShort(r.checkOut)}
                </div>
            </div>
        `).join('');
    }
}

// Search reservation for check-in
function searchCheckinReservation() {
    const ref = document.getElementById('checkin-ref-search')?.value?.trim();
    if (!ref) {
        showToast('Please enter a reservation reference', 'error');
        return;
    }

    const data = getData();
    const reservation = data.reservations.find(r => r.ref === ref);

    if (!reservation) {
        showToast('Reservation not found', 'error');
        return;
    }

    // Check if reservation is in valid status for check-in
    if (!['confirmed', 'pending'].includes(reservation.status)) {
        showToast(`Cannot check-in reservation with status: ${reservation.status}`, 'error');
        return;
    }

    // Show reservation details
    showCheckInReservationDetails(reservation);
}

// Prefill check-in from quick select
function prefillCheckInReservation(ref) {
    document.getElementById('checkin-ref-search').value = ref;
    searchCheckinReservation();
}

// Show check-in reservation details
function showCheckInReservationDetails(reservation) {
    const detailsDiv = document.getElementById('checkin-reservation-details');
    const infoDiv = document.getElementById('checkin-res-info');
    const paymentDiv = document.getElementById('checkin-payment-info');

    if (!detailsDiv || !infoDiv || !paymentDiv) return;

    // Calculate remaining balance
    const totalCost = reservation.totalCost - reservation.discount;
    const requiredDownPayment = calculateDownPayment(totalCost);
    const remainingDownPayment = Math.max(0, requiredDownPayment - reservation.downPayment);
    const room = getRoom(reservation.roomId);

    infoDiv.innerHTML = `
        <div class="form-grid">
            <div class="form-group">
                <label>Reference</label>
                <div class="fw-600">${reservation.ref}</div>
            </div>
            <div class="form-group">
                <label>Guest</label>
                <div class="fw-600">${reservation.guestName}</div>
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
                <label>Booked Guests</label>
                <div>${reservation.guests}</div>
            </div>
            <div class="form-group">
                <label>Additional Beds</label>
                <div>${reservation.extraBeds}</div>
            </div>
        </div>
    `;

    // Update payment info
    paymentDiv.innerHTML = `
        <div class="payment-info">
            <div class="info-row">
                <span>Total Cost</span>
                <span>${formatPHP(totalCost)}</span>
            </div>
            <div class="info-row">
                <span>50% Down Payment Required</span>
                <span>${formatPHP(requiredDownPayment)}</span>
            </div>
            <div class="info-row">
                <span>Already Paid</span>
                <span class="text-success">${formatPHP(reservation.downPayment)}</span>
            </div>
            <div class="info-row total">
                <span>Remaining Down Payment</span>
                <span class="text-warning">${formatPHP(remainingDownPayment)}</span>
            </div>
        </div>
    `;

    // Set actual guests to booked guests by default
    const actualGuestsInput = document.getElementById('checkin-actual-guests');
    if (actualGuestsInput) {
        actualGuestsInput.value = reservation.guests;
    }

    // Set additional beds dropdown
    const bedsSelect = document.getElementById('checkin-additional-beds');
    if (bedsSelect) {
        bedsSelect.value = reservation.extraBeds || 0;
    }

    // Show the details section
    detailsDiv.style.display = 'block';

    // Check if down payment is complete
    if (remainingDownPayment > 0) {
        showToast(`Warning: Down payment of ${formatPHP(remainingDownPayment)} still required`, 'warning');
    }
}

// Process check-in
function processCheckin() {
    const ref = document.getElementById('checkin-ref-search')?.value?.trim();
    if (!ref) {
        showToast('Please search for a reservation first', 'error');
        return;
    }

    const data = getData();
    const reservation = data.reservations.find(r => r.ref === ref);
    if (!reservation) {
        showToast('Reservation not found', 'error');
        return;
    }

    // Check down payment
    const totalCost = reservation.totalCost - reservation.discount;
    const requiredDownPayment = calculateDownPayment(totalCost);
    if (reservation.downPayment < requiredDownPayment) {
        if (!confirm(`Down payment is incomplete (${formatPHP(requiredDownPayment - reservation.downPayment)} remaining). Proceed with check-in anyway?`)) {
            return;
        }
    }

    // Get room assignment
    let roomId = document.getElementById('checkin-room-assignment')?.value;
    if (!roomId) {
        // Auto-assign available room
        const availableRooms = getAvailableRooms();
        const bookedRoom = getRoom(reservation.roomId);
        const roomTypeRooms = availableRooms.filter(r => bookedRoom && r.type === bookedRoom.type);
        if (roomTypeRooms.length > 0) {
            roomId = roomTypeRooms[0].id;
        } else if (availableRooms.length > 0) {
            roomId = availableRooms[0].id;
        } else {
            showToast('No available rooms', 'error');
            return;
        }
    }

    // Get actual guests
    const room = data.rooms.find(r => r.id === roomId);
    if (!room || room.status !== 'available') {
        showToast('Selected room is not available', 'error');
        return;
    }
    const actualGuests = safeParseInt(document.getElementById('checkin-actual-guests')?.value) || 1;
    const extraBeds = safeParseInt(document.getElementById('checkin-additional-beds')?.value) || 0;
    const bedCharges = extraBeds * data.settings.bedRate * Math.ceil((new Date(reservation.checkOut) - new Date(reservation.checkIn)) / (1000 * 60 * 60 * 24));

    // Create check-in record
    const checkIn = {
        id: `CHK-${Date.now()}`,
        ref: ref,
        guestId: reservation.guestId,
        guestName: reservation.guestName,
        roomId,
        roomNumber: room.number,
        checkInTime: new Date().toISOString(),
        actualGuests,
        extraBeds,
        bedCharges,
        accommodationBalance: reservation.balance + bedCharges,
        status: 'active'
    };

    data.checkins.push(checkIn);

    // Update room status
    room.status = 'occupied';
    room.availability = false;

    // Update reservation status
    reservation.status = 'checked-in';

    // Initialize room account (folio)
    if (!data.roomAccounts) data.roomAccounts = {};

    const roomKey = roomId;
    data.roomAccounts[roomKey] = {
        guestId: reservation.guestId,
        guestName: reservation.guestName,
        ref: ref,
        checkIn: reservation.checkIn,
        charges: [
            {
                id: `CHG-${Date.now()}`,
                date: new Date().toISOString(),
                description: `Accommodation (${Math.ceil((new Date(reservation.checkOut) - new Date(reservation.checkIn)) / (1000 * 60 * 60 * 24))} nights)`,
                amount: totalCost,
                type: 'accommodation'
            }
        ],
        payments: reservation.downPayment > 0 ? [
            {
                id: `PAY-${Date.now()}`,
                date: new Date().toISOString(),
                description: 'Reservation Down Payment (50%)',
                amount: reservation.downPayment,
                method: 'reservation'
            }
        ] : [],
        discounts: 0,
        outstandingBalance: totalCost - reservation.downPayment + bedCharges
    };

    // Add bed charges if any
    if (bedCharges > 0) {
        data.roomAccounts[roomKey].charges.push({
            id: `CHG-${Date.now() + 1}`,
            date: new Date().toISOString(),
            description: `${extraBeds} Additional Bed(s)`,
            amount: bedCharges,
            type: 'bedding'
        });
    }

    saveData(data);

    // Add activity log
    saveActivityLog({
        id: `ACT-${Date.now()}`,
        time: new Date().toISOString(),
        user: getCurrentUser()?.name || 'User',
        action: 'Check-in',
        details: `Checked in ${reservation.guestName} to Room ${room.number}`,
        type: 'checkin'
    });

    // Add notification
    saveNotification({
        id: `NOT-${Date.now()}`,
        title: 'Check-in Complete',
        message: `${reservation.guestName} checked into Room ${room.number}`,
        time: 'Just now',
        unread: true,
        type: 'checkin'
    });

    showToast(`Check-in successful! ${reservation.guestName} assigned to Room ${room.number}`, 'success');

    // Reset form
    document.getElementById('checkin-ref-search').value = '';
    document.getElementById('checkin-reservation-details').style.display = 'none';

    // Reload data
    loadCheckInData();
    loadRooms();
    loadDashboard();
}

// Open walk-in check-in modal
function openWalkinCheckin() {
    const data = getData();
    const availableRooms = getAvailableRooms();
    const guests = data.guests;
    const walkinMethods = (data.settings.paymentMethods || []).filter(method => method.enabled !== false);
    const walkinPaymentOptions = walkinMethods.length
        ? walkinMethods.map(method => `<option value="${escapeHtml(method.id)}">${escapeHtml(method.name)}</option>`).join('')
        : '<option value="cash">Cash</option>';

    if (availableRooms.length === 0) {
        showToast('No available rooms for walk-in', 'error');
        return;
    }

    const modalHTML = `
        <div class="modal-overlay" id="walkin-modal-overlay">
            <div class="modal modal-lg">
                <div class="modal-header">
                    <h3><i class="fas fa-user-plus"></i> Walk-in Check-in</h3>
                    <button class="modal-close" onclick="closeWalkinModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="walkin-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-user"></i> Guest Information</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="walkin-guest">Existing Guest</label>
                                    <select id="walkin-guest" name="guestId" onchange="prefillWalkinGuest(this.value)">
                                        <option value="">Select existing guest</option>
                                        ${guests.map(g => `
                                            <option value="${g.id}">${g.firstName} ${g.lastName} (${g.phone})</option>
                                        `).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="walkin-firstname">First Name *</label>
                                    <input type="text" id="walkin-firstname" name="firstName" required>
                                </div>
                                <div class="form-group">
                                    <label for="walkin-lastname">Last Name *</label>
                                    <input type="text" id="walkin-lastname" name="lastName" required>
                                </div>
                                <div class="form-group">
                                    <label for="walkin-email">Email</label>
                                    <input type="email" id="walkin-email" name="email">
                                </div>
                                <div class="form-group">
                                    <label for="walkin-phone">Phone *</label>
                                    <input type="tel" id="walkin-phone" name="phone" required>
                                </div>
                                <div class="form-group">
                                    <label for="walkin-id-type">ID Type</label>
                                    <select id="walkin-id-type" name="idType">
                                        <option value="">Select ID type</option>
                                        <option value="passport">Passport</option>
                                        <option value="drivers_license">Driver's License</option>
                                        <option value="national_id">National ID</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="walkin-id-number">ID Number</label>
                                    <input type="text" id="walkin-id-number" name="idNumber">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-bed"></i> Room & Dates</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="walkin-room">Available Room *</label>
                                    <select id="walkin-room" name="roomId" required>
                                        <option value="">Select room</option>
                                        ${availableRooms.map(r => `
                                            <option value="${r.id}">${r.number} - ${formatRoomType(r.type)} - ${formatPHP(r.rate)}/night</option>
                                        `).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="walkin-checkin">Check-in Date *</label>
                                    <input type="date" id="walkin-checkin" name="checkIn" value="${getTodayDate()}" required>
                                </div>
                                <div class="form-group">
                                    <label for="walkin-checkout">Check-out Date *</label>
                                    <input type="date" id="walkin-checkout" name="checkOut" value="${getTomorrowDate()}" required min="${getTomorrowDate()}">
                                </div>
                                <div class="form-group">
                                    <label for="walkin-guests">Number of Guests *</label>
                                    <input type="number" id="walkin-guests" name="guests" value="1" required min="1" max="20">
                                </div>
                                <div class="form-group">
                                    <label for="walkin-extra-beds">Additional Beds/Mattresses</label>
                                    <select id="walkin-extra-beds" name="extraBeds" onchange="calculateWalkinCostPreview()">
                                        <option value="0">None</option>
                                        <option value="1">1 Additional Bed</option>
                                        <option value="2">2 Additional Beds</option>
                                        <option value="3">3 Additional Beds</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-calculator"></i> Cost & Payment</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label>Total Room Cost</label>
                                    <div class="fw-600 text-primary" id="walkin-total-cost" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label>Down Payment (50%)</label>
                                    <div class="fw-600 text-success" id="walkin-down-payment" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label for="walkin-payment-amount">Payment Amount *</label>
                                    <input type="number" id="walkin-payment-amount" name="paymentAmount" value="0" required min="0" step="1">
                                </div>
                                <div class="form-group">
                                    <label for="walkin-payment-method">Payment Method *</label>
                                    <select id="walkin-payment-method" name="paymentMethod" required>
                                        ${walkinPaymentOptions}
                                    </select>
                                </div>
                                <div class="form-group" id="walkin-payment-ref-group" style="display: none;">
                                    <label for="walkin-payment-ref">Reference Number</label>
                                    <input type="text" id="walkin-payment-ref" name="paymentRef" placeholder="Transaction reference">
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeWalkinModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="processWalkinCheckin()">
                        <i class="fas fa-door-open"></i> Process Walk-in Check-in
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.insertAdjacentHTML('beforeend', modalHTML);

    // Set up payment method change handler
    document.getElementById('walkin-payment-method').addEventListener('change', (e) => {
        const refGroup = document.getElementById('walkin-payment-ref-group');
        if (refGroup) {
            refGroup.style.display = ['gcash', 'maya', 'bank'].includes(e.target.value) ? 'block' : 'none';
        }
    });

    // Set up date validation
    document.getElementById('walkin-checkin').addEventListener('change', () => {
        const checkOut = document.getElementById('walkin-checkout');
        if (checkOut) {
            checkOut.min = document.getElementById('walkin-checkin').value;
            calculateWalkinCostPreview();
        }
    });
    document.getElementById('walkin-checkout').addEventListener('change', calculateWalkinCostPreview);
    document.getElementById('walkin-extra-beds').addEventListener('change', calculateWalkinCostPreview);

    setTimeout(() => {
        const overlay = document.getElementById('walkin-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
        calculateWalkinCostPreview();
    }, 10);
}

function closeWalkinModal() {
    const overlay = document.getElementById('walkin-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function prefillWalkinGuest(guestId) {
    if (!guestId) return;

    const data = getData();
    const guest = data.guests.find(g => g.id === guestId);
    if (!guest) return;

    document.getElementById('walkin-firstname').value = guest.firstName;
    document.getElementById('walkin-lastname').value = guest.lastName;
    document.getElementById('walkin-email').value = guest.email;
    document.getElementById('walkin-phone').value = guest.phone;
}

function calculateWalkinCostPreview() {
    const roomId = document.getElementById('walkin-room')?.value;
    const checkIn = document.getElementById('walkin-checkin')?.value;
    const checkOut = document.getElementById('walkin-checkout')?.value;
    const guests = safeParseInt(document.getElementById('walkin-guests')?.value) || 1;
    const extraBeds = safeParseInt(document.getElementById('walkin-extra-beds')?.value) || 0;

    if (!roomId || !checkIn || !checkOut) {
        updateWalkinCostDisplay(0, 0);
        return;
    }

    const totalCost = calculateReservationCost(roomId, checkIn, checkOut, guests, extraBeds);
    const downPayment = calculateDownPayment(totalCost);

    // Update payment amount to default to down payment
    const paymentAmountInput = document.getElementById('walkin-payment-amount');
    if (paymentAmountInput) {
        paymentAmountInput.value = downPayment;
    }

    updateWalkinCostDisplay(totalCost, downPayment);
}

function updateWalkinCostDisplay(totalCost, downPayment) {
    const totalEl = document.getElementById('walkin-total-cost');
    const downEl = document.getElementById('walkin-down-payment');

    if (totalEl) totalEl.textContent = formatPHP(totalCost);
    if (downEl) downEl.textContent = formatPHP(downPayment);
}

function processWalkinCheckin() {
    const form = document.getElementById('walkin-form');
    if (!form) return;

    const formData = new FormData(form);
    const guestId = formData.get('guestId');
    const firstName = formData.get('firstName');
    const lastName = formData.get('lastName');
    const email = formData.get('email');
    const phone = formData.get('phone');
    const idType = formData.get('idType');
    const idNumber = formData.get('idNumber');
    const roomId = formData.get('roomId');
    const checkIn = formData.get('checkIn');
    const checkOut = formData.get('checkOut');
    const guests = safeParseInt(formData.get('guests'));
    const extraBeds = safeParseInt(formData.get('extraBeds')) || 0;
    const paymentAmount = safeParseFloat(formData.get('paymentAmount')) || 0;
    const paymentMethod = formData.get('paymentMethod');
    const paymentRef = formData.get('paymentRef');

    // Validate
    if (!roomId) {
        showToast('Please select a room', 'error');
        return;
    }

    const data = getData();
    const room = data.rooms.find(r => r.id === roomId);
    if (!room || room.status !== 'available') {
        showToast('Selected room is not available', 'error');
        return;
    }

    if (!firstName || !lastName || !phone) {
        showToast('Please fill in guest name and phone', 'error');
        return;
    }

    // Create guest if new
    let finalGuestId;
    let finalGuestName;
    if (guestId) {
        const guest = data.guests.find(g => g.id === guestId);
        if (guest) {
            finalGuestId = guest.id;
            finalGuestName = `${guest.firstName} ${guest.lastName}`;
        }
    }

    if (!finalGuestId) {
        finalGuestId = `GST-${Date.now()}`;
        finalGuestName = `${firstName} ${lastName}`;
        data.guests.push({
            id: finalGuestId,
            firstName,
            lastName,
            email,
            phone,
            idType,
            idNumber,
            totalStays: 1,
            lastStay: checkIn,
            notes: ''
        });
    } else {
        // Update existing guest
        const guest = data.guests.find(g => g.id === finalGuestId);
        if (guest) {
            guest.totalStays++;
            guest.lastStay = checkIn;
        }
    }

    // Calculate costs
    const totalCost = calculateReservationCost(roomId, checkIn, checkOut, guests, extraBeds);
    const downPayment = calculateDownPayment(totalCost);
    const bedCharges = extraBeds * data.settings.bedRate * Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));

    // Create check-in record
    const checkInRecord = {
        id: `CHK-${Date.now()}`,
        ref: `WALKIN-${Date.now()}`,
        guestId: finalGuestId,
        guestName: finalGuestName,
        roomId,
        roomNumber: room.number,
        checkInTime: new Date().toISOString(),
        actualGuests: guests,
        extraBeds,
        bedCharges,
        accommodationBalance: totalCost - paymentAmount + bedCharges,
        status: 'active'
    };

    data.checkins.push(checkInRecord);

    // Update room
    room.status = 'occupied';
    room.availability = false;

    // Initialize room account
    if (!data.roomAccounts) data.roomAccounts = {};

    const roomKey = roomId;
    const charges = [
        {
            id: `CHG-${Date.now()}`,
            date: new Date().toISOString(),
            description: `Accommodation (${Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24))} nights)`,
            amount: totalCost,
            type: 'accommodation'
        }
    ];

    const payments = [];
    if (paymentAmount > 0) {
        payments.push({
            id: `PAY-${Date.now()}`,
            date: new Date().toISOString(),
            description: 'Walk-in Payment',
            amount: paymentAmount,
            method: paymentMethod,
            reference: paymentRef
        });
    }

    if (bedCharges > 0) {
        charges.push({
            id: `CHG-${Date.now() + 1}`,
            date: new Date().toISOString(),
            description: `${extraBeds} Additional Bed(s)`,
            amount: bedCharges,
            type: 'bedding'
        });
    }

    data.roomAccounts[roomKey] = {
        guestId: finalGuestId,
        guestName: finalGuestName,
        ref: checkInRecord.ref,
        checkIn,
        charges,
        payments,
        discounts: 0,
        outstandingBalance: totalCost - paymentAmount + bedCharges
    };

    // Record payment in payments table
    if (paymentAmount > 0) {
        data.payments.push({
            id: `PAY-${Date.now() + 2}`,
            date: new Date().toISOString(),
            ref: checkInRecord.ref,
            guestName: finalGuestName,
            type: 'full',
            method: paymentMethod,
            amount: paymentAmount,
            status: 'paid',
            reference: paymentRef
        });
    }

    saveData(data);

    // Add activity log
    saveActivityLog({
        id: `ACT-${Date.now()}`,
        time: new Date().toISOString(),
        user: getCurrentUser()?.name || 'User',
        action: 'Check-in',
        details: `Walk-in check-in: ${finalGuestName} to Room ${room.number}`,
        type: 'checkin'
    });

    showToast(`Walk-in check-in successful! ${finalGuestName} assigned to Room ${room.number}`, 'success');
    closeWalkinModal();
    loadCheckInData();
    loadRooms();
    loadDashboard();
}

