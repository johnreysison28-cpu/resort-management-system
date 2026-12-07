/* ========================================
   CHECK-OUT MANAGEMENT MODULE
   ======================================== */

// Global state
let currentCheckoutSearch = {
    type: 'room',
    query: ''
};

// Initialize check-out page
function initCheckOut() {
    loadCheckOutData();
    setupCheckoutSearch();
}

// Load check-out data
function loadCheckOutData() {
    const data = getData();
    const activeCheckins = data.checkins.filter(c => c.status === 'active');

    // Populate search type dropdown
    const searchType = document.getElementById('checkout-search-type');
    if (searchType && !searchType.dataset.bound) {
        searchType.dataset.bound = 'true';
        searchType.addEventListener('change', (e) => {
            currentCheckoutSearch.type = e.target.value;
            updateCheckoutSearchPlaceholder();
        });
    }

    // Keep the checkout payment list aligned with Settings.
    const methodSelect = document.getElementById('checkout-payment-method');
    if (methodSelect) {
        const methods = (data.settings.paymentMethods || []).filter(method => method.enabled !== false);
        if (methods.length) {
            methodSelect.innerHTML = methods
                .map(method => `<option value="${escapeHtml(method.id)}">${escapeHtml(method.name)}</option>`)
                .join('');
        }
    }

    // Show recent check-ins
    showRecentCheckinsForCheckout();
    setCheckoutEmptyState(true);
}

// Toggle the "search for a guest" placeholder in the billing column
function setCheckoutEmptyState(show) {
    const empty = document.getElementById('checkout-empty-state');
    if (empty) empty.style.display = show ? 'block' : 'none';
}

// Setup checkout search
function setupCheckoutSearch() {
    const searchInput = document.getElementById('checkout-search');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchCheckout();
            }
        });
    }
    updateCheckoutSearchPlaceholder();
}

// Update search placeholder
function updateCheckoutSearchPlaceholder() {
    const searchInput = document.getElementById('checkout-search');
    if (!searchInput) return;

    const placeholders = {
        room: 'Enter room number (e.g., 101)',
        guest: 'Enter guest name',
        ref: 'Enter reservation reference'
    };
    searchInput.placeholder = placeholders[currentCheckoutSearch.type] || 'Search...';
}

// Search for guest to check out
function searchCheckout() {
    const query = document.getElementById('checkout-search')?.value?.trim();
    if (!query) {
        showToast('Please enter search term', 'error');
        return;
    }

    const data = getData();
    const activeCheckins = data.checkins.filter(c => c.status === 'active');

    let checkIn = null;

    switch (currentCheckoutSearch.type) {
        case 'room':
            checkIn = activeCheckins.find(c => c.roomNumber === query);
            break;
        case 'guest':
            checkIn = activeCheckins.find(c =>
                c.guestName.toLowerCase().includes(query.toLowerCase())
            );
            break;
        case 'ref':
            checkIn = activeCheckins.find(c => c.ref === query);
            break;
    }

    if (!checkIn) {
        showToast('No active check-in found for this search', 'error');
        return;
    }

    // Show guest info and billing
    showCheckoutGuestInfo(checkIn);
    showCheckoutBilling(checkIn);
}

// Show recent check-ins for quick selection
function showRecentCheckinsForCheckout() {
    const data = getData();
    const activeCheckins = data.checkins.filter(c => c.status === 'active').slice(0, 10);

    const container = document.getElementById('checkout-recent-checkins');
    if (container) {
        container.innerHTML = activeCheckins.map(c => `
            <div class="recent-checkin-item" onclick="prefillCheckoutSearch('room', '${c.roomNumber}')" style="cursor: pointer; padding: 10px; border-bottom: 1px solid var(--gray-200);">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span><strong>Room ${c.roomNumber}</strong></span>
                    <span class="status-badge status-${c.status}">${c.status}</span>
                </div>
                <div style="font-size: 0.85rem; color: var(--gray-600); margin-top: 4px;">
                    ${c.guestName} | ${formatDateShort(c.checkInTime)} | ${formatPHP(c.accommodationBalance)} balance
                </div>
            </div>
        `).join('');
    }
}

// Prefill search
function prefillCheckoutSearch(type, query) {
    currentCheckoutSearch.type = type;
    const searchType = document.getElementById('checkout-search-type');
    if (searchType) searchType.value = type;
    updateCheckoutSearchPlaceholder();
    document.getElementById('checkout-search').value = query;
    searchCheckout();
}

// Show checkout guest info
function showCheckoutGuestInfo(checkIn) {
    const guestInfoDiv = document.getElementById('checkout-guest-info');
    const guestDetailsDiv = document.getElementById('checkout-guest-details');

    if (!guestInfoDiv || !guestDetailsDiv) return;

    const data = getData();
    const roomAccount = data.roomAccounts?.[checkIn.roomId];
    const reservation = data.reservations.find(r => r.ref === checkIn.ref);

    guestDetailsDiv.innerHTML = `
        <div class="form-grid">
            <div class="form-group">
                <label>Guest</label>
                <div class="fw-600">${checkIn.guestName}</div>
            </div>
            <div class="form-group">
                <label>Room</label>
                <div class="fw-600">${checkIn.roomNumber}</div>
            </div>
            <div class="form-group">
                <label>Check-in Date</label>
                <div>${formatDateShort(checkIn.checkInTime)}</div>
            </div>
            <div class="form-group">
                <label>Reservation</label>
                <div>${checkIn.ref}</div>
            </div>
            <div class="form-group">
                <label>Guests</label>
                <div>${checkIn.actualGuests}</div>
            </div>
            <div class="form-group">
                <label>Additional Beds</label>
                <div>${checkIn.extraBeds}</div>
            </div>
            <div class="form-group">
                <label>Nights Stayed</label>
                <div>${Math.ceil((new Date() - new Date(checkIn.checkInTime)) / (1000 * 60 * 60 * 24))}</div>
            </div>
            <div class="form-group">
                <label>Accommodation Balance</label>
                <div class="fw-600 text-warning">${formatPHP(checkIn.accommodationBalance)}</div>
            </div>
            ${roomAccount ? `
                <div class="form-group">
                    <label>Outstanding Balance</label>
                    <div class="fw-600 text-danger">${formatPHP(roomAccount.outstandingBalance)}</div>
                </div>
                <div class="form-group">
                    <label>Total Charges</label>
                    <div>${formatPHP(roomAccount.charges?.reduce((sum, c) => sum + c.amount, 0) || 0)}</div>
                </div>
                <div class="form-group">
                    <label>Total Payments</label>
                    <div class="text-success">${formatPHP(roomAccount.payments?.reduce((sum, p) => sum + p.amount, 0) || 0)}</div>
                </div>
            ` : ''}
        </div>
    `;

    guestInfoDiv.style.display = 'block';
    setCheckoutEmptyState(false);
}

// Show checkout billing
function showCheckoutBilling(checkIn) {
    const billingCard = document.getElementById('checkout-billing-card');
    const billingDetails = document.getElementById('checkout-billing-details');

    if (!billingCard || !billingDetails) return;

    const data = getData();
    const roomAccount = data.roomAccounts?.[checkIn.roomId];

    if (!roomAccount) {
        showToast('No room account found for this guest', 'error');
        return;
    }

    // Build billing details
    let html = '';

    // Accommodation
    const accommodationCharge = roomAccount.charges?.find(c => c.type === 'accommodation');
    if (accommodationCharge) {
        html += `
            <div class="billing-section">
                <h4>Accommodation</h4>
                <div class="billing-item">
                    <span>${accommodationCharge.description}</span>
                    <span>${formatPHP(accommodationCharge.amount)}</span>
                </div>
            </div>
        `;
    }

    // Additional bedding
    const beddingCharge = roomAccount.charges?.find(c => c.type === 'bedding');
    if (beddingCharge) {
        html += `
            <div class="billing-section">
                <h4>Additional Bedding</h4>
                <div class="billing-item">
                    <span>${beddingCharge.description}</span>
                    <span>${formatPHP(beddingCharge.amount)}</span>
                </div>
            </div>
        `;
    }

    // Restaurant charges
    const restaurantCharges = roomAccount.charges?.filter(c => c.type === 'restaurant');
    if (restaurantCharges && restaurantCharges.length > 0) {
        html += `
            <div class="billing-section">
                <h4>Restaurant</h4>
                ${restaurantCharges.map(c => `
                    <div class="billing-item">
                        <span>${c.description}</span>
                        <span>${formatPHP(c.amount)}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Bar charges
    const barCharges = roomAccount.charges?.filter(c => c.type === 'bar');
    if (barCharges && barCharges.length > 0) {
        html += `
            <div class="billing-section">
                <h4>Bar</h4>
                ${barCharges.map(c => `
                    <div class="billing-item">
                        <span>${c.description}</span>
                        <span>${formatPHP(c.amount)}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Souvenir charges
    const souvenirCharges = roomAccount.charges?.filter(c => c.type === 'souvenir');
    if (souvenirCharges && souvenirCharges.length > 0) {
        html += `
            <div class="billing-section">
                <h4>Souvenir Shop</h4>
                ${souvenirCharges.map(c => `
                    <div class="billing-item">
                        <span>${c.description}</span>
                        <span>${formatPHP(c.amount)}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Other charges
    const otherCharges = roomAccount.charges?.filter(c =>
        !['accommodation', 'bedding', 'restaurant', 'bar', 'souvenir'].includes(c.type)
    );
    if (otherCharges && otherCharges.length > 0) {
        html += `
            <div class="billing-section">
                <h4>Other Charges</h4>
                ${otherCharges.map(c => `
                    <div class="billing-item">
                        <span>${c.description}</span>
                        <span>${formatPHP(c.amount)}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    billingDetails.innerHTML = html;

    // Calculate and update summary
    calculateCheckoutTotal();

    // Show billing card
    billingCard.style.display = 'block';
    setCheckoutEmptyState(false);

    // Set default payment method
    const paymentMethod = document.getElementById('checkout-payment-method');
    if (paymentMethod) {
        paymentMethod.addEventListener('change', (e) => {
            const refGroup = document.getElementById('checkout-payment-ref-group');
            if (refGroup) {
                refGroup.style.display = ['gcash', 'maya', 'bank'].includes(e.target.value) ? 'block' : 'none';
            }
        });
    }
}

// Calculate checkout total
function calculateCheckoutTotal() {
    const data = getData();
    const searchQuery = document.getElementById('checkout-search')?.value?.trim();
    const searchType = currentCheckoutSearch.type;

    let checkIn = null;
    const activeCheckins = data.checkins.filter(c => c.status === 'active');

    switch (searchType) {
        case 'room':
            checkIn = activeCheckins.find(c => c.roomNumber === searchQuery);
            break;
        case 'guest':
            checkIn = activeCheckins.find(c =>
                c.guestName.toLowerCase().includes(searchQuery.toLowerCase())
            );
            break;
        case 'ref':
            checkIn = activeCheckins.find(c => c.ref === searchQuery);
            break;
    }

    if (!checkIn) return;

    const roomAccount = data.roomAccounts?.[checkIn.roomId];
    if (!roomAccount) return;

    const subtotal = roomAccount.outstandingBalance || 0;
    const discount = safeParseFloat(document.getElementById('checkout-discount')?.value) || 0;
    const total = Math.max(0, subtotal - discount);

    const subtotalEl = document.getElementById('checkout-subtotal');
    const totalEl = document.getElementById('checkout-total');

    if (subtotalEl) subtotalEl.textContent = formatPHP(subtotal);
    if (totalEl) totalEl.textContent = formatPHP(total);
}

// Process checkout
function processCheckout() {
    const searchQuery = document.getElementById('checkout-search')?.value?.trim();
    const searchType = currentCheckoutSearch.type;

    if (!searchQuery) {
        showToast('Please search for a guest first', 'error');
        return;
    }

    const data = getData();
    const activeCheckins = data.checkins.filter(c => c.status === 'active');

    let checkIn = null;
    switch (searchType) {
        case 'room':
            checkIn = activeCheckins.find(c => c.roomNumber === searchQuery);
            break;
        case 'guest':
            checkIn = activeCheckins.find(c =>
                c.guestName.toLowerCase().includes(searchQuery.toLowerCase())
            );
            break;
        case 'ref':
            checkIn = activeCheckins.find(c => c.ref === searchQuery);
            break;
    }

    if (!checkIn) {
        showToast('No active check-in found', 'error');
        return;
    }

    const roomAccount = data.roomAccounts?.[checkIn.roomId];
    if (!roomAccount) {
        showToast('Room account not found', 'error');
        return;
    }

    const subtotal = roomAccount.outstandingBalance || 0;
    const discount = safeParseFloat(document.getElementById('checkout-discount')?.value) || 0;
    const total = Math.max(0, subtotal - discount);

    const paymentMethod = document.getElementById('checkout-payment-method')?.value;
    const paymentRef = document.getElementById('checkout-payment-ref')?.value;

    if (total > 0 && !paymentMethod) {
        showToast('Please select a payment method', 'error');
        return;
    }

    // Process payment
    if (total > 0) {
        const payment = {
            id: `PAY-${Date.now()}`,
            date: new Date().toISOString(),
            ref: checkIn.ref,
            guestName: checkIn.guestName,
            type: 'full',
            method: paymentMethod,
            amount: total,
            status: 'paid',
            reference: paymentRef
        };

        data.payments.push(payment);

        // Update room account
        roomAccount.payments.push({
            id: `PAY-${Date.now()}`,
            date: new Date().toISOString(),
            description: 'Check-out Payment',
            amount: total,
            method: paymentMethod
        });

        roomAccount.outstandingBalance = 0;
    }

    // Apply discount if any
    if (discount > 0) {
        roomAccount.discounts = (roomAccount.discounts || 0) + discount;
    }

    // Update check-in status
    checkIn.status = 'completed';

    // Update room status to cleaning
    const room = data.rooms.find(r => r.id === checkIn.roomId);
    if (room) {
        room.status = 'cleaning';
    }

    // Update reservation status
    const reservation = data.reservations.find(r => r.ref === checkIn.ref);
    if (reservation) {
        reservation.status = 'completed';
    }

    saveData(data);

    // Add activity log
    saveActivityLog({
        id: `ACT-${Date.now()}`,
        time: new Date().toISOString(),
        user: getCurrentUser()?.name || 'User',
        action: 'Check-out',
        details: `Checked out ${checkIn.guestName} from Room ${checkIn.roomNumber}. Total: ${formatPHP(total)}`,
        type: 'checkout'
    });

    // Add notification
    saveNotification({
        id: `NOT-${Date.now()}`,
        title: 'Check-out Complete',
        message: `${checkIn.guestName} checked out from Room ${checkIn.roomNumber}`,
        time: 'Just now',
        unread: true,
        type: 'checkout'
    });

    showToast(`Check-out successful! Total paid: ${formatPHP(total)}`, 'success');

    // Reset form
    document.getElementById('checkout-search').value = '';
    document.getElementById('checkout-guest-info').style.display = 'none';
    document.getElementById('checkout-billing-card').style.display = 'none';
    document.getElementById('checkout-discount').value = 0;
    setCheckoutEmptyState(true);

    // Reload data
    loadCheckOutData();
    loadRooms();
    loadDashboard();
    loadPayments();
}

// Print billing statement
function printBillingStatement() {
    const searchQuery = document.getElementById('checkout-search')?.value?.trim();
    const searchType = currentCheckoutSearch.type;

    if (!searchQuery) {
        showToast('Please search for a guest first', 'error');
        return;
    }

    const data = getData();
    const activeCheckins = data.checkins.filter(c => c.status === 'active');

    let checkIn = null;
    switch (searchType) {
        case 'room':
            checkIn = activeCheckins.find(c => c.roomNumber === searchQuery);
            break;
        case 'guest':
            checkIn = activeCheckins.find(c =>
                c.guestName.toLowerCase().includes(searchQuery.toLowerCase())
            );
            break;
        case 'ref':
            checkIn = activeCheckins.find(c => c.ref === searchQuery);
            break;
    }

    if (!checkIn) {
        showToast('No active check-in found', 'error');
        return;
    }

    const roomAccount = data.roomAccounts?.[checkIn.roomId];
    if (!roomAccount) {
        showToast('Room account not found', 'error');
        return;
    }

    // Generate billing statement HTML
    const subtotal = roomAccount.outstandingBalance || 0;
    const discount = safeParseFloat(document.getElementById('checkout-discount')?.value) || 0;
    const total = Math.max(0, subtotal - discount);
    const methodId = document.getElementById('checkout-payment-method')?.value;
    const paymentMethod = (data.settings.paymentMethods || []).find(method => method.id === methodId)?.name || methodId;
    const paymentRef = document.getElementById('checkout-payment-ref')?.value;

    const printWindow = window.open('', '', 'height=800,width=600');
    printWindow.document.write(`
        <html>
        <head>
            <title>Billing Statement - Room ${checkIn.roomNumber}</title>
            <style>
                body { font-family: 'Courier New', monospace; margin: 0; padding: 20px; }
                .statement { max-width: 500px; margin: 0 auto; }
                .header { text-align: center; margin-bottom: 20px; }
                .header h1 { font-size: 16px; margin: 0; }
                .header p { margin: 4px 0; font-size: 11px; }
                .divider { border-top: 2px solid #000; margin: 15px 0; }
                .thin-divider { border-top: 1px dashed #000; margin: 8px 0; }
                .section { margin-bottom: 15px; }
                .section h4 { font-size: 12px; margin-bottom: 8px; border-bottom: 1px solid #000; padding-bottom: 4px; }
                .item { display: flex; justify-content: space-between; font-size: 11px; margin: 4px 0; }
                .item .desc { flex: 1; }
                .item .amount { text-align: right; white-space: nowrap; margin-left: 10px; }
                .summary { margin-top: 15px; }
                .summary-row { display: flex; justify-content: space-between; font-size: 11px; margin: 4px 0; }
                .summary-row.total { font-weight: bold; font-size: 13px; border-top: 2px solid #000; padding-top: 8px; margin-top: 8px; }
                .center { text-align: center; }
                .small { font-size: 10px; }
                .guest-info { background: #f8f8f8; padding: 10px; margin-bottom: 15px; border: 1px solid #ddd; }
                .guest-info .row { display: flex; justify-content: space-between; margin: 4px 0; font-size: 11px; }
            </style>
        </head>
        <body>
            <div class="statement">
                <div class="header">
                    ${getResortHeaderHtml()}
                </div>
                <div class="thin-divider"></div>
                <div class="center" style="font-size: 14px; font-weight: bold;">BILLING STATEMENT</div>
                <div class="thin-divider"></div>

                <div class="guest-info">
                    <div class="row"><span>Guest:</span><span>${checkIn.guestName}</span></div>
                    <div class="row"><span>Room:</span><span>${checkIn.roomNumber}</span></div>
                    <div class="row"><span>Check-in:</span><span>${formatDateTime(checkIn.checkInTime)}</span></div>
                    <div class="row"><span>Check-out:</span><span>${formatDateTime(new Date().toISOString())}</span></div>
                    <div class="row"><span>Reservation:</span><span>${checkIn.ref}</span></div>
                    <div class="row"><span>Nights Stayed:</span><span>${Math.ceil((new Date() - new Date(checkIn.checkInTime)) / (1000 * 60 * 60 * 24))}</span></div>
                </div>

                <div class="divider"></div>

                ${buildBillingStatementCharges(roomAccount)}

                <div class="divider"></div>

                <div class="summary">
                    <div class="summary-row">
                        <span>Subtotal</span>
                        <span>${formatPHP(subtotal)}</span>
                    </div>
                    ${discount > 0 ? `
                        <div class="summary-row">
                            <span>Discount</span>
                            <span>-${formatPHP(discount)}</span>
                        </div>
                    ` : ''}
                    <div class="summary-row total">
                        <span>TOTAL DUE</span>
                        <span>${formatPHP(total)}</span>
                    </div>
                </div>

                <div class="divider"></div>

                <div class="center small" style="margin-top: 15px;">
                    <p>Payment Method: ${escapeHtml(paymentMethod || 'N/A')}</p>
                    <p>Reference: ${escapeHtml(paymentRef || 'N/A')}</p>
                    <p>Date: ${formatDateTime(new Date().toISOString())}</p>
                </div>

                <div class="divider"></div>

                <div class="center small">
                    <p>Thank you for staying at ${escapeHtml(getResortName())}!</p>
                    <p>We hope to see you again soon.</p>
                </div>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// Build billing statement charges HTML
function buildBillingStatementCharges(roomAccount) {
    let html = '';

    const chargeTypes = [
        { type: 'accommodation', title: 'Accommodation' },
        { type: 'bedding', title: 'Additional Bedding' },
        { type: 'restaurant', title: 'Restaurant' },
        { type: 'bar', title: 'Bar' },
        { type: 'souvenir', title: 'Souvenir Shop' }
    ];

    chargeTypes.forEach(({ type, title }) => {
        const charges = roomAccount.charges?.filter(c => c.type === type);
        if (charges && charges.length > 0) {
            html += `
                <div class="section">
                    <h4>${title}</h4>
                    ${charges.map(c => `
                        <div class="item">
                            <span class="desc">${c.description}</span>
                            <span class="amount">${formatPHP(c.amount)}</span>
                        </div>
                    `).join('')}
                </div>
            `;
        }
    });

    // Other charges
    const otherCharges = roomAccount.charges?.filter(c =>
        !['accommodation', 'bedding', 'restaurant', 'bar', 'souvenir'].includes(c.type)
    );
    if (otherCharges && otherCharges.length > 0) {
        html += `
            <div class="section">
                <h4>Other Charges</h4>
                ${otherCharges.map(c => `
                    <div class="item">
                        <span class="desc">${c.description}</span>
                        <span class="amount">${formatPHP(c.amount)}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    return html;
}

