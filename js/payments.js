/* ========================================
   PAYMENT MANAGEMENT MODULE
   ======================================== */

// Global state
let currentPaymentFilter = {
    type: '',
    method: '',
    dateFrom: '',
    dateTo: '',
    search: ''
};

// Initialize payments page
function initPayments() {
    loadPayments();
    setupPaymentFilters();
    setupPaymentModal();
}

// Load payments
function loadPayments() {
    const data = getData();
    let payments = data.payments;

    // Apply filters
    payments = payments.filter(p => {
        if (currentPaymentFilter.type && p.type !== currentPaymentFilter.type) return false;
        if (currentPaymentFilter.method && p.method !== currentPaymentFilter.method) return false;
        if (currentPaymentFilter.dateFrom && p.date < currentPaymentFilter.dateFrom) return false;
        if (currentPaymentFilter.dateTo && p.date > currentPaymentFilter.dateTo) return false;
        if (currentPaymentFilter.search) {
            const search = currentPaymentFilter.search.toLowerCase();
            if (!p.id.toLowerCase().includes(search) &&
                !p.ref.toLowerCase().includes(search) &&
                !p.guestName.toLowerCase().includes(search)) {
                return false;
            }
        }
        return true;
    });

    // Sort by date (newest first)
    payments.sort((a, b) => new Date(b.date) - new Date(a.date));

    const tbody = document.getElementById('payments-tbody');
    if (!tbody) return;

    tbody.innerHTML = payments.map(p => `
        <tr>
            <td>${formatDateTime(p.date)}</td>
            <td>${p.ref || 'N/A'}</td>
            <td>${p.guestName}</td>
            <td>
                <span class="status-badge status-${p.type}">
                    ${p.type.charAt(0).toUpperCase() + p.type.slice(1)}
                </span>
            </td>
            <td>
                <span class="status-badge status-${p.method}">
                    ${p.method.charAt(0).toUpperCase() + p.method.slice(1)}
                </span>
            </td>
            <td>${formatPHP(p.amount)}</td>
            <td><span class="status-badge status-${p.status}">${p.status}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" title="View" onclick="viewPayment('${p.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn" title="Print Receipt" onclick="printPaymentReceipt('${p.id}')" style="color: var(--primary);">
                        <i class="fas fa-print"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Setup payment filters
function setupPaymentFilters() {
    const typeFilter = document.getElementById('payment-type-filter');
    const methodFilter = document.getElementById('payment-method-filter');
    const dateFromFilter = document.getElementById('payment-date-from');
    const dateToFilter = document.getElementById('payment-date-to');
    const searchInput = document.querySelector('#page-payments .search-input');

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

    if (typeFilter) {
        typeFilter.addEventListener('change', (e) => {
            currentPaymentFilter.type = e.target.value;
            loadPayments();
        });
    }

    if (methodFilter) {
        methodFilter.addEventListener('change', (e) => {
            currentPaymentFilter.method = e.target.value;
            loadPayments();
        });
    }

    if (dateFromFilter) {
        dateFromFilter.addEventListener('change', (e) => {
            currentPaymentFilter.dateFrom = e.target.value;
            loadPayments();
        });
    }

    if (dateToFilter) {
        dateToFilter.addEventListener('change', (e) => {
            currentPaymentFilter.dateTo = e.target.value;
            loadPayments();
        });
    }

    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentPaymentFilter.search = e.target.value;
                loadPayments();
            }, 300);
        });
    }
}

// Setup payment modal
function setupPaymentModal() {
    // Called when modal opens
}

// Open payment modal
function openPaymentModal(paymentId = null) {
    const isEdit = !!paymentId;
    const data = getData();
    const payment = isEdit ? data.payments.find(p => p.id === paymentId) : null;
    const reservations = data.reservations.filter(r => r.status !== 'cancelled' && r.status !== 'completed');
    const guests = data.guests;

    const modalHTML = `
        <div class="modal-overlay" id="payment-modal-overlay">
            <div class="modal">
                <div class="modal-header">
                    <h3><i class="fas fa-credit-card"></i> ${isEdit ? 'Edit Payment' : 'Record New Payment'}</h3>
                    <button class="modal-close" onclick="closePaymentModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="payment-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-info-circle"></i> Payment Details</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="payment-guest">Guest / Reservation *</label>
                                    <select id="payment-guest" name="reservationRef" required onchange="updatePaymentAmountPreview()">
                                        <option value="">Select reservation</option>
                                        ${reservations.map(r => `
                                            <option value="${r.ref}" ${payment?.ref === r.ref ? 'selected' : ''}>
                                                ${r.ref} - ${r.guestName} (Room ${r.roomNumber})
                                            </option>
                                        `).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="payment-type">Payment Type *</label>
                                    <select id="payment-type" name="type" required>
                                        <option value="downpayment" ${payment?.type === 'downpayment' ? 'selected' : ''}>Down Payment</option>
                                        <option value="partial" ${payment?.type === 'partial' ? 'selected' : ''}>Partial Payment</option>
                                        <option value="full" ${payment?.type === 'full' ? 'selected' : ''}>Full Payment</option>
                                        <option value="additional" ${payment?.type === 'additional' ? 'selected' : ''}>Additional Payment</option>
                                        <option value="refund" ${payment?.type === 'refund' ? 'selected' : ''}>Refund</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="payment-method">Payment Method *</label>
                                    <select id="payment-method" name="method" required>
                                        <option value="cash" ${payment?.method === 'cash' ? 'selected' : ''}>Cash</option>
                                        <option value="gcash" ${payment?.method === 'gcash' ? 'selected' : ''}>GCash</option>
                                        <option value="maya" ${payment?.method === 'maya' ? 'selected' : ''}>Maya</option>
                                        <option value="bank" ${payment?.method === 'bank' ? 'selected' : ''}>Bank Transfer</option>
                                        <option value="other" ${payment?.method === 'other' ? 'selected' : ''}>Other</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="payment-amount">Amount (₱) *</label>
                                    <input type="number" id="payment-amount" name="amount" value="${payment?.amount || ''}" required min="0" step="1">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section" id="payment-preview-section" style="display: none;">
                            <h4 class="data-entry-section-title"><i class="fas fa-calculator"></i> Payment Preview</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label>Reservation Total</label>
                                    <div class="fw-600" id="payment-preview-total">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label>Already Paid</label>
                                    <div class="fw-600 text-success" id="payment-preview-paid">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label>Required Down Payment</label>
                                    <div class="fw-600 text-warning" id="payment-preview-downpayment">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label>Remaining Balance</label>
                                    <div class="fw-600 text-danger" id="payment-preview-balance">₱0.00</div>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-hashtag"></i> Reference & Notes</h4>
                            <div class="form-grid">
                                <div class="form-group" id="payment-ref-group" style="display: none;">
                                    <label for="payment-ref">Reference Number</label>
                                    <input type="text" id="payment-ref" name="reference" value="${payment?.reference || ''}" placeholder="Transaction reference">
                                </div>
                                <div class="form-group">
                                    <label for="payment-notes">Notes</label>
                                    <textarea id="payment-notes" name="notes" rows="2" placeholder="Additional notes...">${payment?.notes || ''}</textarea>
                                </div>
                            </div>
                        </div>

                        ${isEdit ? `<input type="hidden" name="id" value="${payment.id}">` : ''}
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closePaymentModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="savePaymentFromModal()">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update Payment' : 'Record Payment'}
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    // Set up event listeners
    document.getElementById('payment-method').addEventListener('change', (e) => {
        const refGroup = document.getElementById('payment-ref-group');
        if (refGroup) {
            refGroup.style.display = ['gcash', 'maya', 'bank'].includes(e.target.value) ? 'block' : 'none';
        }
    });

    // Show preview when reservation selected
    document.getElementById('payment-guest').addEventListener('change', updatePaymentAmountPreview);

    setTimeout(() => {
        const overlay = document.getElementById('payment-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');

        if (isEdit && payment) {
            updatePaymentAmountPreview();
        }
    }, 10);
}

function closePaymentModal() {
    const overlay = document.getElementById('payment-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function updatePaymentAmountPreview() {
    const reservationRef = document.getElementById('payment-guest')?.value;
    const previewSection = document.getElementById('payment-preview-section');

    if (!reservationRef) {
        if (previewSection) previewSection.style.display = 'none';
        return;
    }

    const data = getData();
    const reservation = data.reservations.find(r => r.ref === reservationRef);
    if (!reservation) {
        if (previewSection) previewSection.style.display = 'none';
        return;
    }

    const totalCost = reservation.totalCost - reservation.discount;
    const requiredDownPayment = calculateDownPayment(totalCost);

    if (previewSection) previewSection.style.display = 'block';

    document.getElementById('payment-preview-total').textContent = formatPHP(totalCost);
    document.getElementById('payment-preview-paid').textContent = formatPHP(reservation.downPayment);
    document.getElementById('payment-preview-downpayment').textContent = formatPHP(requiredDownPayment);
    document.getElementById('payment-preview-balance').textContent = formatPHP(reservation.balance);
}

function savePaymentFromModal() {
    const form = document.getElementById('payment-form');
    if (!form) return;

    const formData = new FormData(form);
    const paymentId = formData.get('id');
    const reservationRef = formData.get('reservationRef');
    const type = formData.get('type');
    const method = formData.get('method');
    const amount = safeParseFloat(formData.get('amount'));
    const reference = formData.get('reference');
    const notes = formData.get('notes');

    // Validate
    if (!reservationRef) {
        showToast('Please select a reservation', 'error');
        return;
    }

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

    if (isEdit) {
        // Update existing payment
        const paymentIndex = data.payments.findIndex(p => p.id === paymentId);
        if (paymentIndex === -1) {
            showToast('Payment not found', 'error');
            return;
        }

        const oldPayment = data.payments[paymentIndex];
        const oldAmount = oldPayment.amount;

        // Update payment
        data.payments[paymentIndex] = {
            ...oldPayment,
            type,
            method,
            amount,
            reference,
            notes
        };

        // Update reservation balances if needed
        if (oldPayment.ref === reservationRef) {
            const diff = amount - oldAmount;
            if (type === 'downpayment') {
                reservation.downPayment += diff;
                reservation.balance -= diff;
            }
        }

        showToast('Payment updated successfully', 'success');
    } else {
        // Create new payment
        const payment = {
            id: `PAY-${Date.now()}`,
            date: new Date().toISOString(),
            ref: reservationRef,
            guestName: reservation.guestName,
            type,
            method,
            amount,
            status: 'paid',
            reference,
            notes
        };

        data.payments.push(payment);

        // Update reservation
        if (type === 'downpayment') {
            reservation.downPayment += amount;
            reservation.balance -= amount;

            // Check if down payment complete
            const requiredDownPayment = calculateDownPayment(reservation.totalCost - reservation.discount);
            if (reservation.downPayment >= requiredDownPayment && reservation.status === 'pending') {
                reservation.status = 'confirmed';
            }
        }

        // Update room account if checked in
        if (data.roomAccounts[reservation.roomId]) {
            const roomAccount = data.roomAccounts[reservation.roomId];
            roomAccount.payments.push({
                id: `PAY-${Date.now()}`,
                date: new Date().toISOString(),
                description: `${type.charAt(0).toUpperCase() + type.slice(1)} Payment`,
                amount,
                method
            });
            roomAccount.outstandingBalance -= amount;
        }

        showToast(`Payment of ${formatPHP(amount)} recorded successfully!`, 'success');
    }

    saveData(data);

    // Add activity log
    saveActivityLog({
        id: `ACT-${Date.now()}`,
        time: new Date().toISOString(),
        user: getCurrentUser()?.name || 'User',
        action: 'Payment',
        details: `Recorded ${method} ${type} of ${formatPHP(amount)} for ${reservationRef}`,
        type: 'payment'
    });

    closePaymentModal();
    loadPayments();
    loadReservations();
    loadDashboard();
}

// View payment
function viewPayment(paymentId) {
    const data = getData();
    const payment = data.payments.find(p => p.id === paymentId);
    if (!payment) return;

    const reservation = data.reservations.find(r => r.ref === payment.ref);

    const modalHTML = `
        <div class="modal-overlay" id="payment-view-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3><i class="fas fa-credit-card"></i> Payment ${payment.id}</h3>
                    <button class="modal-close" onclick="closePaymentViewModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Payment ID</label>
                            <div class="fw-600">${payment.id}</div>
                        </div>
                        <div class="form-group">
                            <label>Date</label>
                            <div>${formatDateTime(payment.date)}</div>
                        </div>
                        <div class="form-group">
                            <label>Reservation</label>
                            <div>${payment.ref || 'N/A'}</div>
                        </div>
                        <div class="form-group">
                            <label>Guest</label>
                            <div class="fw-600">${payment.guestName}</div>
                        </div>
                        <div class="form-group">
                            <label>Type</label>
                            <div><span class="status-badge status-${payment.type}">${payment.type}</span></div>
                        </div>
                        <div class="form-group">
                            <label>Method</label>
                            <div><span class="status-badge status-${payment.method}">${payment.method}</span></div>
                        </div>
                        <div class="form-group">
                            <label>Amount</label>
                            <div class="fw-600 text-primary" style="font-size: 1.5rem;">${formatPHP(payment.amount)}</div>
                        </div>
                        <div class="form-group">
                            <label>Status</label>
                            <div><span class="status-badge status-${payment.status}">${payment.status}</span></div>
                        </div>
                        <div class="form-group">
                            <label>Reference</label>
                            <div>${payment.reference || 'N/A'}</div>
                        </div>
                        <div class="form-group">
                            <label>Notes</label>
                            <div>${payment.notes || '—'}</div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" onclick="closePaymentViewModal(); printPaymentReceipt('${payment.id}')">
                        <i class="fas fa-print"></i> Print Receipt
                    </button>
                    <button class="btn btn-outline" onclick="closePaymentViewModal()">Close</button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.insertAdjacentHTML('beforeend', modalHTML);

    setTimeout(() => {
        const overlay = document.getElementById('payment-view-modal');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closePaymentViewModal() {
    const overlay = document.getElementById('payment-view-modal');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

// Print payment receipt
function printPaymentReceipt(paymentId) {
    const data = getData();
    const payment = data.payments.find(p => p.id === paymentId);
    if (!payment) return;

    const printWindow = window.open('', '', 'height=600,width=400');
    printWindow.document.write(`
        <html>
        <head>
            <title>Payment Receipt - ${payment.id}</title>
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
                    <div class="small">Payment Receipt</div>
                    <div>${formatDateTime(payment.date)}</div>
                </div>
                <div class="divider"></div>
                <div>Payment ID: ${payment.id}</div>
                <div>Reservation: ${payment.ref || 'N/A'}</div>
                <div>Guest: ${payment.guestName}</div>
                <div>Type: ${payment.type.charAt(0).toUpperCase() + payment.type.slice(1)}</div>
                <div>Method: ${payment.method.charAt(0).toUpperCase() + payment.method.slice(1)}</div>
                <div class="divider"></div>
                <div class="bold large">Amount: ${formatPHP(payment.amount)}</div>
                <div class="divider"></div>
                <div>Reference: ${payment.reference || 'N/A'}</div>
                <div>Notes: ${payment.notes || '—'}</div>
                <div class="divider"></div>
                <div class="center small">Thank you for your payment!</div>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// Filter payments
function filterPayments() {
    currentPaymentFilter = {
        type: document.getElementById('payment-type-filter')?.value || '',
        method: document.getElementById('payment-method-filter')?.value || '',
        dateFrom: document.getElementById('payment-date-from')?.value || '',
        dateTo: document.getElementById('payment-date-to')?.value || '',
        search: document.querySelector('#page-payments .search-input')?.value || ''
    };
    loadPayments();
}

// Get payments by guest
function getPaymentsByGuest(guestId) {
    const data = getData();
    const guest = data.guests.find(g => g.id === guestId);
    if (!guest) return [];

    return data.payments.filter(p => p.guestName === `${guest.firstName} ${guest.lastName}`);
}

