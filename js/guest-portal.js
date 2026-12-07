/* ========================================
   GUEST PORTAL MODULE
   ======================================== */

// Initialize guest portal page
function initGuestPortal() {
    loadGuestPortalData();
}

// Load guest portal data
function loadGuestPortalData() {
    const ref = getURLParameter('ref');
    const roomNumber = getURLParameter('room');

    const data = getData();
    const roomAccounts = data.roomAccounts || {};

    // Try to find guest by room number or reservation reference
    let guestAccount = null;
    let roomId = null;

    // Search by room number
    if (roomNumber && roomAccounts[`RM-${roomNumber}`]) {
        guestAccount = roomAccounts[`RM-${roomNumber}`];
        roomId = `RM-${roomNumber}`;
    } else if (roomNumber && roomAccounts[roomNumber]) {
        guestAccount = roomAccounts[roomNumber];
        roomId = roomNumber;
    }

    // Search by reservation reference
    if (!guestAccount && ref) {
        const reservation = data.reservations.find(r => r.ref === ref);
        if (reservation) {
            roomId = reservation.roomId;
            if (roomAccounts[roomId]) {
                guestAccount = roomAccounts[roomId];
            }
        }
    }

    if (guestAccount) {
        displayGuestAccount(guestAccount, roomId);
    } else {
        document.getElementById('guest-portal-account').style.display = 'none';
        document.getElementById('guest-portal-empty').style.display = 'block';
    }
}

// Display guest account
function displayGuestAccount(account, roomId) {
    const gpRoomNumber = document.getElementById('gp-room-number');
    const gpRoomStatus = document.getElementById('gp-room-status');
    const gpGuestInfo = document.getElementById('gp-guest-info');
    const gpFolioTbody = document.getElementById('gp-folio-tbody');
    const gpOutstanding = document.getElementById('gp-outstanding');

    if (!gpRoomNumber || !gpRoomStatus || !gpGuestInfo || !gpFolioTbody || !gpOutstanding) return;

    // Get room info
    const room = getRoom(roomId);
    const roomNumber = room?.number || roomId?.replace('RM-', '') || 'N/A';

    // Set room number and status
    gpRoomNumber.textContent = roomNumber;
    gpRoomStatus.className = `status-badge status-${account.checkIn ? 'checked-in' : 'available'}`;
    gpRoomStatus.textContent = account.checkIn ? 'Checked In' : 'Available';

    // Set guest info
    gpGuestInfo.innerHTML = `
        <div class="info-row">
            <span class="label">Name</span>
            <span class="value">${account.guestName}</span>
        </div>
        <div class="info-row">
            <span class="label">Room</span>
            <span class="value">${roomNumber}</span>
        </div>
        <div class="info-row">
            <span class="label">Check-in Date</span>
            <span class="value">${account.checkIn ? formatDateShort(account.checkIn) : 'N/A'}</span>
        </div>
        <div class="info-row">
            <span class="label">Reservation</span>
            <span class="value">${account.ref}</span>
        </div>
    `;

    // Populate folio table
    gpFolioTbody.innerHTML = '';

    if (account.charges && account.charges.length > 0) {
        let runningBalance = 0;

        account.charges.forEach(charge => {
            runningBalance += charge.amount;

            // Find payments for this charge
            const chargePayments = account.payments?.filter(p => p.chargeId === charge.id) || [];
            const chargePaid = chargePayments.reduce((sum, p) => sum + (p.amount || 0), 0);

            gpFolioTbody.innerHTML += `
                <tr>
                    <td>${formatDate(charge.date)}</td>
                    <td>${charge.description}</td>
                    <td class="charge">${formatPHP(charge.amount)}</td>
                    <td class="payment">${formatPHP(chargePaid)}</td>
                    <td>
                        <span class="balance ${chargePaid >= charge.amount ? 'positive' : 'negative'}">
                            ${formatPHP(charge.amount - chargePaid)}
                        </span>
                    </td>
                </tr>
            `;
        });

        // Add payments that aren't linked to specific charges
        const unlinkedPayments = account.payments?.filter(p => !p.chargeId) || [];
        unlinkedPayments.forEach(payment => {
            runningBalance -= payment.amount;
            gpFolioTbody.innerHTML += `
                <tr>
                    <td>${formatDate(payment.date)}</td>
                    <td>${payment.description}</td>
                    <td class="charge">—</td>
                    <td class="payment">${formatPHP(payment.amount)}</td>
                    <td>
                        <span class="balance positive">${formatPHP(payment.amount)}</span>
                    </td>
                </tr>
            `;
        });
    }

    // Set outstanding balance
    const outstanding = account.outstandingBalance || 0;
    gpOutstanding.textContent = formatPHP(outstanding);

    // Show the guest portal account
    document.getElementById('guest-portal-account').style.display = 'block';
    document.getElementById('guest-portal-empty').style.display = 'none';
    document.getElementById('guest-portal-search').value = '';
}

// Load guest portal by search
function loadGuestPortal() {
    const searchTerm = document.getElementById('guest-portal-search')?.value?.trim();
    if (!searchTerm) {
        showToast('Please enter a room number or reservation reference', 'error');
        return;
    }

    const data = getData();
    const roomAccounts = data.roomAccounts || {};
    const reservations = data.reservations;

    let guestAccount = null;
    let roomId = null;

    // Search by room number
    if (roomAccounts[`RM-${searchTerm}`]) {
        guestAccount = roomAccounts[`RM-${searchTerm}`];
        roomId = `RM-${searchTerm}`;
    } else if (roomAccounts[searchTerm]) {
        guestAccount = roomAccounts[searchTerm];
        roomId = searchTerm;
    }

    // Search by reservation reference
    if (!guestAccount) {
        const reservation = reservations.find(r => r.ref === searchTerm);
        if (reservation) {
            roomId = reservation.roomId;
            if (roomAccounts[roomId]) {
                guestAccount = roomAccounts[roomId];
            }
        }
    }

    if (guestAccount) {
        displayGuestAccount(guestAccount, roomId);
    } else {
        showToast('Guest account not found. Please check the room number or reservation reference.', 'warning');
        document.getElementById('guest-portal-account').style.display = 'none';
        document.getElementById('guest-portal-empty').style.display = 'block';
    }
}

// Open guest payment modal
function openGuestPaymentModal() {
    const roomNumber = document.getElementById('gp-room-number')?.textContent;
    const outstandingText = document.getElementById('gp-outstanding')?.textContent;
    const outstanding = parsePHP(outstandingText);

    if (!roomNumber || outstanding <= 0) {
        showToast('No outstanding balance to pay', 'info');
        return;
    }

    const paymentMethods = (getData().settings.paymentMethods || []).filter(method => method.enabled !== false);
    const paymentOptions = paymentMethods.length
        ? paymentMethods.map(method => `<option value="${escapeHtml(method.id)}">${escapeHtml(method.name)}</option>`).join('')
        : '<option value="cash">Cash</option>';

    const modalHTML = `
        <div class="modal-overlay" id="guest-payment-modal-overlay">
            <div class="modal modal-sm">
                <div class="modal-header">
                    <h3><i class="fas fa-credit-card"></i> Make Payment</h3>
                    <button class="modal-close" onclick="closeGuestPaymentModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle alert-icon"></i>
                        <div class="alert-content">
                            <div class="alert-title">Outstanding Balance</div>
                            <div class="alert-message">
                                Room: ${roomNumber}<br>
                                Amount Due: <strong>${formatPHP(outstanding)}</strong>
                            </div>
                        </div>
                    </div>

                    <form id="guest-payment-form">
                        <div class="form-group">
                            <label for="guest-payment-amount">Amount (₱) *</label>
                            <input type="number" id="guest-payment-amount" name="amount" value="${outstanding}" required min="1" max="${outstanding}" step="1">
                        </div>

                        <div class="form-group">
                            <label for="guest-payment-method">Payment Method *</label>
                            <select id="guest-payment-method" name="method" required>
                                ${paymentOptions}
                            </select>
                        </div>

                        <div class="form-group" id="guest-payment-ref-group" style="display: none;">
                            <label for="guest-payment-ref">Reference Number</label>
                            <input type="text" id="guest-payment-ref" name="reference" placeholder="Transaction reference">
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeGuestPaymentModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="processGuestPayment('${roomNumber}')">
                        <i class="fas fa-credit-card"></i> Pay ${formatPHP(outstanding)}
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.insertAdjacentHTML('beforeend', modalHTML);

    // Set up payment method change handler
    document.getElementById('guest-payment-method').addEventListener('change', (e) => {
        const refGroup = document.getElementById('guest-payment-ref-group');
        if (refGroup) {
            refGroup.style.display = ['gcash', 'maya', 'bank'].includes(e.target.value) ? 'block' : 'none';
        }
    });

    setTimeout(() => {
        const overlay = document.getElementById('guest-payment-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeGuestPaymentModal() {
    const overlay = document.getElementById('guest-payment-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function processGuestPayment(roomNumber) {
    const form = document.getElementById('guest-payment-form');
    if (!form) return;

    const formData = new FormData(form);
    const amount = safeParseFloat(formData.get('amount'));
    const method = formData.get('method');
    const reference = formData.get('reference');

    if (!amount || amount <= 0) {
        showToast('Please enter a valid amount', 'error');
        return;
    }

    const data = getData();
    const roomId = `RM-${roomNumber}`;
    const roomAccount = data.roomAccounts?.[roomId];

    if (!roomAccount) {
        showToast('Room account not found', 'error');
        return;
    }

    if (amount > roomAccount.outstandingBalance) {
        showToast('Payment amount exceeds outstanding balance', 'error');
        return;
    }

    // Record payment
    const payment = {
        id: `PAY-${Date.now()}`,
        date: new Date().toISOString(),
        ref: roomAccount.ref,
        guestName: roomAccount.guestName,
        type: 'additional',
        method,
        amount,
        status: 'paid',
        reference
    };

    data.payments.push(payment);

    // Update room account
    roomAccount.payments.push({
        id: `PAY-${Date.now()}`,
        date: new Date().toISOString(),
        description: 'Guest Payment',
        amount,
        method
    });

    roomAccount.outstandingBalance -= amount;

    saveData(data);

    // Add activity log
    saveActivityLog({
        id: `ACT-${Date.now()}`,
        time: new Date().toISOString(),
        user: getCurrentUser()?.name || 'User',
        action: 'Payment',
        details: `Guest payment of ${formatPHP(amount)} for Room ${roomNumber}`,
        type: 'payment'
    });

    showToast(`Payment of ${formatPHP(amount)} processed successfully!`, 'success');
    closeGuestPaymentModal();

    // Refresh the folio that is currently on screen.
    displayGuestAccount(roomAccount, roomId);
    loadDashboard();
    loadPayments();
}

// Print guest statement
function printGuestStatement() {
    const roomNumber = document.getElementById('gp-room-number')?.textContent;
    const guestName = document.querySelector('#gp-guest-info .info-row:nth-child(1) .value')?.textContent;
    const checkInDate = document.querySelector('#gp-guest-info .info-row:nth-child(3) .value')?.textContent;
    const ref = document.querySelector('#gp-guest-info .info-row:nth-child(4) .value')?.textContent;
    const outstandingText = document.getElementById('gp-outstanding')?.textContent;
    const outstanding = parsePHP(outstandingText);

    const data = getData();
    const roomId = `RM-${roomNumber}`;
    const roomAccount = data.roomAccounts?.[roomId];

    if (!roomAccount) return;

    const printWindow = window.open('', '', 'height=800,width=600');
    printWindow.document.write(`
        <html>
        <head>
            <title>Guest Statement - Room ${roomNumber}</title>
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
                <div class="center" style="font-size: 14px; font-weight: bold;">GUEST STATEMENT</div>
                <div class="thin-divider"></div>

                <div class="guest-info">
                    <div class="row"><span>Guest:</span><span>${guestName}</span></div>
                    <div class="row"><span>Room:</span><span>${roomNumber}</span></div>
                    <div class="row"><span>Check-in:</span><span>${checkInDate}</span></div>
                    <div class="row"><span>Reservation:</span><span>${ref}</span></div>
                    <div class="row"><span>Statement Date:</span><span>${formatDate(new Date().toISOString())}</span></div>
                </div>

                <div class="divider"></div>

                ${buildGuestStatementCharges(roomAccount)}

                <div class="divider"></div>

                <div class="summary">
                    <div class="summary-row total">
                        <span>OUTSTANDING BALANCE</span>
                        <span>${formatPHP(outstanding)}</span>
                    </div>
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

// Build guest statement charges HTML
function buildGuestStatementCharges(roomAccount) {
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

    // Payments
    if (roomAccount.payments && roomAccount.payments.length > 0) {
        html += `
            <div class="section">
                <h4>Payments Received</h4>
                ${roomAccount.payments.map(p => `
                    <div class="item">
                        <span class="desc">${p.description}</span>
                        <span class="amount" style="color: green;">-${formatPHP(p.amount)}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    return html;
}

