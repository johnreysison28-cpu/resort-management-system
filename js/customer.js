/* ========================================
   ONLINE SERVICES FOR NORMAL USERS
   ----------------------------------------
   Pages a self-registered "user" can open:
   - Online Reservation (book a room, see/cancel own bookings)
   - Restaurant, Bar and Souvenir Shop (browse + order online)
   - My Orders (own orders only)

   Online orders are saved in the same lists staff already use
   (restaurantOrders / barOrders / souvenirOrders) with status "pending".
   Staff complete or cancel them from the Restaurant, Bar and Souvenir pages.
   ======================================== */

const SHOPS = {
    restaurant: {
        title: 'Restaurant',
        chargeLabel: 'Restaurant',
        icon: 'fa-utensils',
        list: 'foodItems',
        orders: 'restaurantOrders',
        prefix: 'ORD-R',
        tracksStock: false,
        intro: 'Order your meals online. We prepare them fresh once your order is received.',
        orderTypes: [
            ['deliver', 'Deliver to my room / cottage'],
            ['dinein', 'Dine in (table)'],
            ['pickup', 'Pick up at the restaurant']
        ],
        reload: () => typeof loadRestaurantOrders === 'function' && loadRestaurantOrders()
    },
    bar: {
        title: 'Bar',
        chargeLabel: 'Bar',
        icon: 'fa-martini-glass-citrus',
        list: 'beverages',
        orders: 'barOrders',
        prefix: 'ORD-B',
        tracksStock: true,
        intro: 'Cold drinks and cocktails, served to your room or table.',
        orderTypes: [
            ['deliver', 'Deliver to my room / cottage'],
            ['dinein', 'Serve at my table'],
            ['pickup', 'Pick up at the bar']
        ],
        reload: () => typeof loadBarOrders === 'function' && loadBarOrders()
    },
    souvenir: {
        title: 'Souvenir Shop',
        chargeLabel: 'Souvenir',
        icon: 'fa-gift',
        list: 'souvenirs',
        orders: 'souvenirOrders',
        prefix: 'ORD-S',
        tracksStock: true,
        intro: 'Take a piece of the resort home with you.',
        orderTypes: [
            ['pickup', 'Pick up at the souvenir shop'],
            ['deliver', 'Deliver to my room / cottage']
        ],
        reload: () => typeof loadSouvenirOrders === 'function' && loadSouvenirOrders()
    }
};

const ORDER_TYPE_LABELS = { deliver: 'Delivery', dinein: 'Dine in', pickup: 'Pickup' };
const SHOP_PAGE_IDS = { restaurant: 'page-shop-restaurant', bar: 'page-shop-bar', souvenir: 'page-shop-souvenir' };

const shopCarts = { restaurant: {}, bar: {}, souvenir: {} };
const shopFilters = {
    restaurant: { category: '', search: '' },
    bar: { category: '', search: '' },
    souvenir: { category: '', search: '' }
};
const onlineSearch = { checkIn: '', checkOut: '', guests: 1 };

/* ---------- small helpers ---------- */

// Today's date in the visitor's own time zone (YYYY-MM-DD).
function localToday() {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 10);
}

function addDaysToDate(dateString, days) {
    const date = new Date(`${dateString}T00:00:00`);
    date.setDate(date.getDate() + days);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 10);
}

function nightsBetween(checkIn, checkOut) {
    return Math.round((new Date(`${checkOut}T00:00:00`) - new Date(`${checkIn}T00:00:00`)) / 86400000);
}

function normalizeEmail(value) {
    return String(value || '').trim().toLowerCase();
}

function currentCustomer() {
    const user = getCurrentUser();
    return user && user.role !== 'guest' ? user : null;
}

function isMyReservation(reservation, user) {
    return reservation.userId === user.id ||
        (!reservation.userId && normalizeEmail(reservation.email) === normalizeEmail(user.email) && !!user.email);
}

function findGuestByEmail(data, email) {
    const wanted = normalizeEmail(email);
    return wanted ? data.guests.find(g => normalizeEmail(g.email) === wanted) : null;
}

// The room the user is staying in right now (so they can charge orders to it).
function findMyActiveCheckin(data, user) {
    const guest = findGuestByEmail(data, user.email);
    if (!guest) return null;
    return data.checkins.find(c => c.status === 'active' && c.guestId === guest.id && data.roomAccounts[c.roomId]) || null;
}

function enabledOnlineMethods(data) {
    return (data.settings.paymentMethods || []).filter(m => m.enabled && m.id !== 'cash');
}

function paymentMethodName(data, id) {
    const method = (data.settings.paymentMethods || []).find(m => m.id === id);
    return method ? method.name : id;
}

function statusBadge(status) {
    return `<span class="status-badge status-${escapeHtml(status)}">${escapeHtml(status)}</span>`;
}

function mountModal(html, id) {
    const container = document.getElementById('modals-container');
    if (!container) return null;
    container.insertAdjacentHTML('beforeend', html);
    const overlay = document.getElementById(id);
    openModal(overlay);
    return overlay;
}

function closeCustomerModal(id) {
    closeModal(document.getElementById(id));
}

/* ========================================
   ONLINE RESERVATION
   ======================================== */

async function initMyReservations() {
    const page = document.getElementById('page-my-reservations');
    if (!page) return;
    page.innerHTML = `
        <div class="page-header">
            <h2>Online Reservation</h2>
        </div>
        <p class="customer-intro">Pick your dates, choose a room and reserve it online. Your booking stays <strong>pending</strong> until our staff confirm your 50% down payment.</p>

        <div class="card customer-search-card">
            <div class="customer-search-grid">
                <div class="form-group">
                    <label for="online-checkin">Check-in</label>
                    <input type="date" id="online-checkin" min="${localToday()}" value="${escapeHtml(onlineSearch.checkIn)}" onchange="onlineSearchChanged()">
                </div>
                <div class="form-group">
                    <label for="online-checkout">Check-out</label>
                    <input type="date" id="online-checkout" min="${localToday()}" value="${escapeHtml(onlineSearch.checkOut)}" onchange="onlineSearchChanged()">
                </div>
                <div class="form-group">
                    <label for="online-guests">Guests</label>
                    <input type="number" id="online-guests" min="1" max="12" value="${Number(onlineSearch.guests) || 1}" onchange="onlineSearchChanged()">
                </div>
            </div>
            <p class="customer-hint" id="online-search-hint"></p>
        </div>

        <h3 class="customer-section-title">Rooms</h3>
        <div class="customer-room-grid" id="online-room-grid"></div>

        <h3 class="customer-section-title">My Reservations</h3>
        <div class="table-container">
            <table class="data-table" id="my-reservations-table">
                <thead>
                    <tr>
                        <th>Ref #</th>
                        <th>Room</th>
                        <th>Check-in</th>
                        <th>Check-out</th>
                        <th>Guests</th>
                        <th>Total</th>
                        <th>50% Down payment</th>
                        <th>Paid</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="my-reservations-tbody"></tbody>
            </table>
        </div>

        <div class="card customer-payment-info" id="online-payment-info"></div>
    `;
    renderOnlineRooms();
    renderMyReservations();
    renderOnlinePaymentInfo();

    // Pick up changes staff made (confirmations, new bookings) before showing availability.
    if (await refreshFromServer()) {
        renderOnlineRooms();
        renderMyReservations();
        renderOnlinePaymentInfo();
    }
}

function onlineSearchChanged() {
    onlineSearch.checkIn = document.getElementById('online-checkin')?.value || '';
    onlineSearch.checkOut = document.getElementById('online-checkout')?.value || '';
    onlineSearch.guests = Math.max(1, parseInt(document.getElementById('online-guests')?.value, 10) || 1);
    renderOnlineRooms();
}

function roomCapacity(room) {
    return (Number(room.maxOccupancy) || 1) + (room.extraBedAvailable ? 2 : 0);
}

function isRoomBookable(room) {
    return room.availability !== false && room.status !== 'maintenance';
}

function renderOnlineRooms() {
    const grid = document.getElementById('online-room-grid');
    if (!grid) return;
    const hint = document.getElementById('online-search-hint');
    const data = getData();
    const { checkIn, checkOut, guests } = onlineSearch;
    const hasDates = !!(checkIn && checkOut);

    if (hasDates && nightsBetween(checkIn, checkOut) < 1) {
        if (hint) hint.textContent = 'Check-out must be after check-in.';
        grid.innerHTML = '';
        return;
    }
    const nights = hasDates ? nightsBetween(checkIn, checkOut) : 0;
    if (hint) {
        hint.textContent = hasDates
            ? `Showing rooms free for ${nights} night${nights === 1 ? '' : 's'} (${formatDate(checkIn)} – ${formatDate(checkOut)}) for ${guests} guest${guests === 1 ? '' : 's'}.`
            : 'Choose your dates to see which rooms are free. You can also pick a room first.';
    }

    const rooms = data.rooms.filter(room => {
        if (!isRoomBookable(room)) return false;
        if (!hasDates) return true;
        return roomCapacity(room) >= guests && isRoomAvailableForDates(room.id, checkIn, checkOut);
    });

    if (!rooms.length) {
        grid.innerHTML = `<div class="card customer-empty"><i class="fas fa-bed"></i><p>${hasDates ? 'No rooms are free for those dates. Try different dates or fewer guests.' : 'No rooms are open for booking right now.'}</p></div>`;
        return;
    }

    grid.innerHTML = rooms.map(room => {
        const total = hasDates ? room.rate * nights : null;
        return `
        <article class="customer-room-card">
            <div class="customer-room-img">
                ${room.image ? `<img src="${escapeHtml(room.image)}" alt="Room ${escapeHtml(room.number)}" loading="lazy" onerror="this.style.display='none'">` : '<i class="fas fa-bed customer-noimg"></i>'}
            </div>
            <div class="customer-room-body">
                <h4>Room ${escapeHtml(room.number)} <span class="customer-chip">${escapeHtml(room.type)}</span> <span class="customer-chip">${room.category === 'ac' ? 'Air-conditioned' : 'Fan room'}</span></h4>
                <p>${escapeHtml(room.description || '')}</p>
                <ul class="customer-room-facts">
                    <li><i class="fas fa-user-group"></i> Up to ${Number(room.maxOccupancy) || 1} guest${(Number(room.maxOccupancy) || 1) === 1 ? '' : 's'}${room.extraBedAvailable ? ' (extra bed available)' : ''}</li>
                </ul>
                <div class="customer-room-foot">
                    <div>
                        <strong>${formatPHP(room.rate)}</strong> <small>/ night</small>
                        ${total !== null ? `<div class="customer-room-total">${formatPHP(total)} for ${nights} night${nights === 1 ? '' : 's'}</div>` : ''}
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" onclick="openOnlineBooking('${escapeHtml(room.id)}')">
                        <i class="fas fa-calendar-plus"></i> Reserve
                    </button>
                </div>
            </div>
        </article>`;
    }).join('');
}

function renderMyReservations() {
    const tbody = document.getElementById('my-reservations-tbody');
    if (!tbody) return;
    const user = currentCustomer();
    const data = getData();
    const mine = user
        ? data.reservations.filter(r => isMyReservation(r, user)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || String(b.ref).localeCompare(String(a.ref)))
        : [];

    if (!mine.length) {
        tbody.innerHTML = `<tr><td colspan="10" class="table-empty-cell">You have no reservations yet. Choose a room above to book one.</td></tr>`;
        return;
    }

    tbody.innerHTML = mine.map(r => {
        const required = calculateDownPayment(r.totalCost);
        const canCancel = r.status === 'pending';
        return `
        <tr>
            <td>${escapeHtml(r.ref)}</td>
            <td>Room ${escapeHtml(r.roomNumber)}</td>
            <td>${formatDate(r.checkIn)}</td>
            <td>${formatDate(r.checkOut)}</td>
            <td>${escapeHtml(r.guests)}</td>
            <td>${formatPHP(r.totalCost)}</td>
            <td>${formatPHP(required)}</td>
            <td>${formatPHP(r.downPayment || 0)}</td>
            <td>${statusBadge(r.status)}</td>
            <td>${canCancel
                ? `<button type="button" class="btn btn-outline btn-sm" onclick="cancelMyReservation('${escapeHtml(r.ref)}')">Cancel</button>`
                : '<span class="customer-muted">—</span>'}</td>
        </tr>`;
    }).join('');
}

function renderOnlinePaymentInfo() {
    const box = document.getElementById('online-payment-info');
    if (!box) return;
    const data = getData();
    const methods = enabledOnlineMethods(data);
    const phone = data.settings.resortPhone;
    box.innerHTML = `
        <h4><i class="fas fa-circle-info"></i> How to pay your down payment</h4>
        <p>Pay 50% of your total to confirm the booking. Use your reservation number as the payment reference, then our staff will confirm it.</p>
        ${methods.length ? `<ul class="customer-method-list">${methods.map(m => `<li><strong>${escapeHtml(m.name)}</strong>${m.details ? ` — ${escapeHtml(m.details)}` : ''}</li>`).join('')}</ul>` : ''}
        <p class="customer-muted">You can also pay at the front desk${phone ? `, or call us at ${escapeHtml(phone)}` : ''}.</p>
    `;
}

function openOnlineBooking(roomId) {
    const data = getData();
    const rooms = data.rooms.filter(isRoomBookable);
    const room = rooms.find(r => r.id === roomId) || rooms[0];
    if (!room) {
        showToast('No rooms are open for booking right now.', 'warning');
        return;
    }
    const methods = enabledOnlineMethods(data);
    const checkIn = onlineSearch.checkIn || localToday();
    const checkOut = onlineSearch.checkOut && nightsBetween(checkIn, onlineSearch.checkOut) > 0
        ? onlineSearch.checkOut
        : addDaysToDate(checkIn, 1);

    document.getElementById('online-booking-modal')?.remove();
    mountModal(`
    <div class="modal-overlay" id="online-booking-modal">
        <div class="modal modal-lg">
            <div class="modal-header">
                <h3><i class="fas fa-calendar-plus"></i> Reserve a Room</h3>
                <button type="button" class="modal-close" onclick="closeCustomerModal('online-booking-modal')" aria-label="Close"><i class="fas fa-times"></i></button>
            </div>
            <div class="modal-body">
                <form id="online-booking-form" class="data-entry-form" onsubmit="return false">
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="ob-room">Room *</label>
                            <select id="ob-room" onchange="updateOnlineBookingSummary()">
                                ${rooms.map(r => `<option value="${escapeHtml(r.id)}" ${r.id === room.id ? 'selected' : ''}>Room ${escapeHtml(r.number)} · ${escapeHtml(r.type)} · ${formatPHP(r.rate)}/night</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="ob-guests">Guests *</label>
                            <input type="number" id="ob-guests" min="1" value="${Number(onlineSearch.guests) || 1}" oninput="updateOnlineBookingSummary()">
                        </div>
                        <div class="form-group">
                            <label for="ob-checkin">Check-in *</label>
                            <input type="date" id="ob-checkin" min="${localToday()}" value="${escapeHtml(checkIn)}" onchange="updateOnlineBookingSummary()">
                        </div>
                        <div class="form-group">
                            <label for="ob-checkout">Check-out *</label>
                            <input type="date" id="ob-checkout" min="${localToday()}" value="${escapeHtml(checkOut)}" onchange="updateOnlineBookingSummary()">
                        </div>
                        <div class="form-group">
                            <label for="ob-beds">Extra beds</label>
                            <select id="ob-beds" onchange="updateOnlineBookingSummary()"></select>
                        </div>
                        <div class="form-group">
                            <label for="ob-method">Down payment</label>
                            <select id="ob-method" onchange="updateOnlineBookingSummary()">
                                <option value="frontdesk">I will pay at the front desk</option>
                                ${methods.map(m => `<option value="${escapeHtml(m.id)}">Paid / will pay via ${escapeHtml(m.name)}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group" id="ob-reference-group" hidden>
                            <label for="ob-reference">Payment reference no.</label>
                            <input type="text" id="ob-reference" maxlength="60" placeholder="Reference number (if already paid)">
                        </div>
                        <div class="form-group form-group-wide">
                            <label for="ob-notes">Special requests</label>
                            <textarea id="ob-notes" rows="2" maxlength="300" placeholder="Arrival time, celebration, allergies…"></textarea>
                        </div>
                    </div>
                    <div class="customer-summary" id="ob-summary" aria-live="polite"></div>
                </form>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-outline" onclick="closeCustomerModal('online-booking-modal')">Cancel</button>
                <button type="button" class="btn btn-primary" id="ob-submit" onclick="submitOnlineBooking()"><i class="fas fa-check"></i> Reserve Now</button>
            </div>
        </div>
    </div>`, 'online-booking-modal');
    updateOnlineBookingSummary();
}

function readOnlineBookingForm() {
    const data = getData();
    const room = data.rooms.find(r => r.id === document.getElementById('ob-room')?.value);
    return {
        data,
        room,
        checkIn: document.getElementById('ob-checkin')?.value || '',
        checkOut: document.getElementById('ob-checkout')?.value || '',
        guests: Math.max(1, parseInt(document.getElementById('ob-guests')?.value, 10) || 1),
        extraBeds: parseInt(document.getElementById('ob-beds')?.value, 10) || 0,
        method: document.getElementById('ob-method')?.value || 'frontdesk',
        reference: (document.getElementById('ob-reference')?.value || '').trim(),
        notes: (document.getElementById('ob-notes')?.value || '').trim()
    };
}

function updateOnlineBookingSummary() {
    const form = readOnlineBookingForm();
    const { room, data } = form;
    const summary = document.getElementById('ob-summary');
    const beds = document.getElementById('ob-beds');
    if (!summary || !beds || !room) return;

    // Extra bed choices follow the selected room.
    const maxBeds = room.extraBedAvailable ? 2 : 0;
    const previous = Math.min(form.extraBeds, maxBeds);
    beds.innerHTML = Array.from({ length: maxBeds + 1 }, (_, n) => `<option value="${n}" ${n === previous ? 'selected' : ''}>${n}</option>`).join('');
    beds.disabled = maxBeds === 0;
    const extraBeds = previous;

    const refGroup = document.getElementById('ob-reference-group');
    if (refGroup) refGroup.hidden = form.method === 'frontdesk';

    const nights = form.checkIn && form.checkOut ? nightsBetween(form.checkIn, form.checkOut) : 0;
    if (nights < 1) {
        summary.innerHTML = '<p class="customer-warning"><i class="fas fa-triangle-exclamation"></i> Check-out must be after check-in.</p>';
        return;
    }
    const capacity = (Number(room.maxOccupancy) || 1) + extraBeds;
    const total = room.rate * nights + extraBeds * data.settings.bedRate * nights;
    const down = calculateDownPayment(total);
    const available = isRoomAvailableForDates(room.id, form.checkIn, form.checkOut);

    summary.innerHTML = `
        ${available ? '' : '<p class="customer-warning"><i class="fas fa-triangle-exclamation"></i> This room is already reserved for those dates. Pick other dates or another room.</p>'}
        ${form.guests > capacity ? `<p class="customer-warning"><i class="fas fa-triangle-exclamation"></i> This room fits ${capacity} guest${capacity === 1 ? '' : 's'}${room.extraBedAvailable ? ' with extra beds' : ''}.</p>` : ''}
        <div class="customer-summary-row"><span>${formatPHP(room.rate)} × ${nights} night${nights === 1 ? '' : 's'}</span><span>${formatPHP(room.rate * nights)}</span></div>
        ${extraBeds ? `<div class="customer-summary-row"><span>${extraBeds} extra bed${extraBeds === 1 ? '' : 's'} × ${nights} night${nights === 1 ? '' : 's'}</span><span>${formatPHP(extraBeds * data.settings.bedRate * nights)}</span></div>` : ''}
        <div class="customer-summary-row total"><span>Total</span><span>${formatPHP(total)}</span></div>
        <div class="customer-summary-row"><span>Down payment (50%)</span><span>${formatPHP(down)}</span></div>
        <div class="customer-summary-row"><span>Balance on arrival</span><span>${formatPHP(total - down)}</span></div>`;
}

async function submitOnlineBooking() {
    const user = currentCustomer();
    if (!user) {
        showToast('Please sign in to reserve a room.', 'error');
        return;
    }
    const form = readOnlineBookingForm();
    if (!form.room || !form.checkIn || !form.checkOut) {
        showToast('Please choose a room and your dates.', 'error');
        return;
    }
    const nights = nightsBetween(form.checkIn, form.checkOut);
    if (form.checkIn < localToday()) {
        showToast('Check-in cannot be in the past.', 'error');
        return;
    }
    if (nights < 1) {
        showToast('Check-out must be after check-in.', 'error');
        return;
    }
    const capacity = (Number(form.room.maxOccupancy) || 1) + form.extraBeds;
    if (form.guests > capacity) {
        showToast(`This room fits ${capacity} guest${capacity === 1 ? '' : 's'}. Add an extra bed or choose a bigger room.`, 'error');
        return;
    }

    const button = document.getElementById('ob-submit');
    if (button) button.disabled = true;
    try {
        // Re-check against the latest server data so two people cannot book the same room.
        await refreshFromServer();
        const data = getData();
        const room = data.rooms.find(r => r.id === form.room.id);
        if (!room || !isRoomBookable(room)) {
            showToast('That room is no longer open for booking.', 'error');
            return;
        }
        if (!isRoomAvailableForDates(room.id, form.checkIn, form.checkOut)) {
            showToast('Sorry, that room was just reserved for those dates. Please pick other dates.', 'error');
            updateOnlineBookingSummary();
            return;
        }

        let guest = findGuestByEmail(data, user.email);
        if (!guest) {
            guest = {
                id: `GST-${Date.now()}`,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone || '',
                idType: '',
                idNumber: '',
                totalStays: 0,
                lastStay: '',
                notes: 'Registered online user'
            };
            data.guests.push(guest);
        }

        const bedCharges = form.extraBeds * data.settings.bedRate * nights;
        const totalCost = room.rate * nights + bedCharges;
        const ref = generateReservationRef();
        const guestName = `${user.firstName} ${user.lastName}`.trim();
        const reservation = {
            ref,
            guestId: guest.id,
            guestName,
            email: user.email,
            phone: user.phone || guest.phone || '',
            roomId: room.id,
            roomNumber: room.number,
            checkIn: form.checkIn,
            checkOut: form.checkOut,
            guests: form.guests,
            extraBeds: form.extraBeds,
            bedCharges,
            totalCost,
            downPayment: 0,
            balance: totalCost,
            discount: 0,
            status: 'pending',
            createdAt: localToday(),
            source: 'online',
            userId: user.id,
            requiredDownPayment: calculateDownPayment(totalCost),
            paymentMethod: form.method,
            paymentMethodName: form.method === 'frontdesk' ? 'Front desk' : paymentMethodName(data, form.method),
            paymentReference: form.method === 'frontdesk' ? '' : form.reference,
            notes: form.notes
        };
        data.reservations.push(reservation);
        await saveDataNow(data);

        saveActivityLog({
            id: `ACT-${Date.now()}`,
            time: new Date().toISOString(),
            user: getUserDisplayName(user),
            action: 'Online Reservation',
            details: `Online reservation ${ref} for ${guestName}`,
            type: 'reservation'
        });
        saveNotification({
            id: `NOT-${Date.now()}`,
            title: 'New Online Reservation',
            message: `${guestName} reserved Room ${room.number} for ${formatDateShort(form.checkIn)} - ${formatDateShort(form.checkOut)}`,
            time: 'Just now',
            unread: true,
            type: 'reservation'
        });

        closeCustomerModal('online-booking-modal');
        showToast(`Reservation ${ref} received. Please pay the ${formatPHP(reservation.requiredDownPayment)} down payment to confirm it.`, 'success');
        renderOnlineRooms();
        renderMyReservations();
    } finally {
        if (button) button.disabled = false;
    }
}

async function cancelMyReservation(ref) {
    const user = currentCustomer();
    if (!user) return;
    if (!confirm(`Cancel reservation ${ref}?`)) return;
    await refreshFromServer();
    const data = getData();
    const reservation = data.reservations.find(r => r.ref === ref);
    if (!reservation || !isMyReservation(reservation, user)) {
        showToast('Reservation not found.', 'error');
        return;
    }
    if (reservation.status !== 'pending') {
        showToast('This reservation can no longer be cancelled online. Please contact the resort.', 'warning');
        renderMyReservations();
        return;
    }
    reservation.status = 'cancelled';
    await saveDataNow(data);
    saveNotification({
        id: `NOT-${Date.now()}`,
        title: 'Reservation Cancelled',
        message: `${reservation.guestName} cancelled online reservation ${ref}`,
        time: 'Just now',
        unread: true,
        type: 'reservation'
    });
    showToast(`Reservation ${ref} cancelled.`, 'success');
    renderOnlineRooms();
    renderMyReservations();
}

/* ========================================
   RESTAURANT / BAR / SOUVENIR SHOP
   ======================================== */

async function initCustomerShop(kind) {
    const shop = SHOPS[kind];
    const page = document.getElementById(SHOP_PAGE_IDS[kind]);
    if (!shop || !page) return;

    page.innerHTML = `
        <div class="page-header">
            <h2><i class="fas ${shop.icon}"></i> ${shop.title}</h2>
        </div>
        <p class="customer-intro">${shop.intro}</p>
        <div class="customer-shop-layout">
            <div class="customer-shop-main">
                <div class="filters-bar">
                    <select id="shop-category-${kind}" onchange="setShopFilter('${kind}')" aria-label="Category"></select>
                    <input type="text" id="shop-search-${kind}" class="search-input" placeholder="Search ${shop.title.toLowerCase()}…" value="${escapeHtml(shopFilters[kind].search)}" oninput="setShopFilter('${kind}')">
                </div>
                <div class="customer-shop-grid" id="shop-grid-${kind}"></div>
            </div>
            <aside class="card customer-cart" id="shop-cart-${kind}" aria-label="Your order"></aside>
        </div>
    `;
    renderShopCategories(kind);
    renderShopGrid(kind);
    renderShopCart(kind);

    if (await refreshFromServer()) {
        renderShopCategories(kind);
        renderShopGrid(kind);
        renderShopCart(kind);
    }
}

function renderShopCategories(kind) {
    const select = document.getElementById(`shop-category-${kind}`);
    if (!select) return;
    const items = getData()[SHOPS[kind].list] || [];
    const categories = [...new Set(items.map(item => item.category).filter(Boolean))].sort();
    if (!categories.includes(shopFilters[kind].category)) shopFilters[kind].category = '';
    select.innerHTML = `<option value="">All Categories</option>` +
        categories.map(c => `<option value="${escapeHtml(c)}" ${c === shopFilters[kind].category ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
}

function setShopFilter(kind) {
    shopFilters[kind].category = document.getElementById(`shop-category-${kind}`)?.value || '';
    shopFilters[kind].search = (document.getElementById(`shop-search-${kind}`)?.value || '').trim().toLowerCase();
    renderShopGrid(kind);
}

function shopItemAvailable(kind, item) {
    if (item.status && item.status !== 'available') return false;
    return SHOPS[kind].tracksStock ? Number(item.stock) > 0 : true;
}

function renderShopGrid(kind) {
    const grid = document.getElementById(`shop-grid-${kind}`);
    if (!grid) return;
    const shop = SHOPS[kind];
    const { category, search } = shopFilters[kind];
    const items = (getData()[shop.list] || []).filter(item => {
        if (category && item.category !== category) return false;
        if (search && !`${item.name} ${item.category}`.toLowerCase().includes(search)) return false;
        return true;
    });

    if (!items.length) {
        grid.innerHTML = `<div class="card customer-empty"><i class="fas ${shop.icon}"></i><p>Nothing to show yet.</p></div>`;
        return;
    }

    grid.innerHTML = items.map(item => {
        const available = shopItemAvailable(kind, item);
        const qty = shopCarts[kind][item.id] || 0;
        const stockNote = shop.tracksStock
            ? (Number(item.stock) > 0 ? (Number(item.stock) <= (Number(item.minStock) || 0) ? `Only ${item.stock} left` : '') : 'Out of stock')
            : (available ? '' : 'Unavailable');
        const id = escapeHtml(item.id);
        return `
        <article class="customer-shop-card ${available ? '' : 'is-unavailable'}">
            <div class="customer-shop-img">${item.image ? `<img src="${escapeHtml(item.image)}" alt="" loading="lazy" onerror="this.style.display='none'">` : `<i class="fas ${shop.icon} customer-noimg"></i>`}</div>
            <div class="customer-shop-body">
                <span class="customer-chip">${escapeHtml(item.category || '')}</span>
                <h4>${escapeHtml(item.name)}</h4>
                <div class="customer-shop-price">${formatPHP(item.price)} ${stockNote ? `<small class="customer-stock-note">${escapeHtml(stockNote)}</small>` : ''}</div>
                ${available ? (qty > 0
                    ? `<div class="customer-qty">
                           <button type="button" aria-label="Remove one" onclick="shopAdjust('${kind}','${id}',-1)"><i class="fas fa-minus"></i></button>
                           <span>${qty}</span>
                           <button type="button" aria-label="Add one" onclick="shopAdjust('${kind}','${id}',1)"><i class="fas fa-plus"></i></button>
                       </div>`
                    : `<button type="button" class="btn btn-primary btn-sm btn-full" onclick="shopAdjust('${kind}','${id}',1)"><i class="fas fa-cart-plus"></i> Add</button>`)
                    : `<button type="button" class="btn btn-outline btn-sm btn-full" disabled>${shop.tracksStock ? 'Out of stock' : 'Unavailable'}</button>`}
            </div>
        </article>`;
    }).join('');
}

function shopAdjust(kind, itemId, delta) {
    const shop = SHOPS[kind];
    const item = (getData()[shop.list] || []).find(i => i.id === itemId);
    if (!item) return;
    const cart = shopCarts[kind];
    const next = (cart[itemId] || 0) + delta;
    if (next <= 0) {
        delete cart[itemId];
    } else {
        if (shop.tracksStock && next > Number(item.stock)) {
            showToast(`Only ${item.stock} of ${item.name} available.`, 'warning');
            return;
        }
        cart[itemId] = Math.min(next, 99);
    }
    renderShopGrid(kind);
    renderShopCart(kind);
}

function shopCartLines(kind, data = getData()) {
    return Object.entries(shopCarts[kind]).map(([id, qty]) => {
        const item = (data[SHOPS[kind].list] || []).find(i => i.id === id);
        return item ? { item, qty, subtotal: item.price * qty } : null;
    }).filter(Boolean);
}

function renderShopCart(kind) {
    const box = document.getElementById(`shop-cart-${kind}`);
    if (!box) return;
    const lines = shopCartLines(kind);
    const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
    box.innerHTML = `
        <h3><i class="fas fa-basket-shopping"></i> Your Order</h3>
        ${lines.length ? `
            <ul class="customer-cart-list">
                ${lines.map(line => `
                    <li>
                        <div><strong>${escapeHtml(line.item.name)}</strong><small>${line.qty} × ${formatPHP(line.item.price)}</small></div>
                        <span>${formatPHP(line.subtotal)}</span>
                    </li>`).join('')}
            </ul>
            <div class="customer-cart-total"><span>Total</span><strong>${formatPHP(total)}</strong></div>
            <button type="button" class="btn btn-primary btn-full" onclick="openShopCheckout('${kind}')"><i class="fas fa-check"></i> Place Order</button>
            <button type="button" class="btn btn-outline btn-full" onclick="clearShopCart('${kind}')">Clear</button>`
        : `<p class="customer-muted">Your order is empty. Add items from the menu.</p>`}
    `;
}

function clearShopCart(kind) {
    shopCarts[kind] = {};
    renderShopGrid(kind);
    renderShopCart(kind);
}

function openShopCheckout(kind) {
    const user = currentCustomer();
    if (!user) {
        showToast('Please sign in to place an order.', 'error');
        return;
    }
    const shop = SHOPS[kind];
    const data = getData();
    const lines = shopCartLines(kind, data);
    if (!lines.length) {
        showToast('Your order is empty.', 'warning');
        return;
    }
    const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
    const methods = enabledOnlineMethods(data);
    const stay = findMyActiveCheckin(data, user);

    document.getElementById('shop-checkout-modal')?.remove();
    mountModal(`
    <div class="modal-overlay" id="shop-checkout-modal">
        <div class="modal modal-md">
            <div class="modal-header">
                <h3><i class="fas ${shop.icon}"></i> Confirm ${shop.title} Order</h3>
                <button type="button" class="modal-close" onclick="closeCustomerModal('shop-checkout-modal')" aria-label="Close"><i class="fas fa-times"></i></button>
            </div>
            <div class="modal-body">
                <form id="shop-checkout-form" class="data-entry-form" onsubmit="return false">
                    <ul class="customer-cart-list">
                        ${lines.map(line => `<li><div><strong>${escapeHtml(line.item.name)}</strong><small>${line.qty} × ${formatPHP(line.item.price)}</small></div><span>${formatPHP(line.subtotal)}</span></li>`).join('')}
                    </ul>
                    <div class="customer-cart-total"><span>Total</span><strong>${formatPHP(total)}</strong></div>

                    <div class="form-grid">
                        <div class="form-group">
                            <label for="sc-type">How would you like it? *</label>
                            <select id="sc-type" onchange="updateShopCheckoutFields()">
                                ${shop.orderTypes.map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group" id="sc-location-group">
                            <label for="sc-location" id="sc-location-label">Room / cottage / table no. *</label>
                            <input type="text" id="sc-location" maxlength="20" placeholder="e.g. Room 101">
                        </div>
                        <div class="form-group">
                            <label for="sc-payment">Payment *</label>
                            <select id="sc-payment" onchange="updateShopCheckoutFields()">
                                <option value="cash">Pay with cash when served / picked up</option>
                                ${methods.map(m => `<option value="online:${escapeHtml(m.id)}">${escapeHtml(m.name)}${m.details ? ` — ${escapeHtml(m.details)}` : ''}</option>`).join('')}
                                ${stay ? `<option value="room">Charge to my room (Room ${escapeHtml(stay.roomNumber)})</option>` : ''}
                            </select>
                        </div>
                        <div class="form-group" id="sc-reference-group" hidden>
                            <label for="sc-reference">Payment reference no.</label>
                            <input type="text" id="sc-reference" maxlength="60" placeholder="Reference number">
                        </div>
                        <div class="form-group form-group-wide">
                            <label for="sc-notes">Notes</label>
                            <textarea id="sc-notes" rows="2" maxlength="200" placeholder="Allergies, ice, no onions…"></textarea>
                        </div>
                    </div>
                </form>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-outline" onclick="closeCustomerModal('shop-checkout-modal')">Back</button>
                <button type="button" class="btn btn-primary" id="sc-submit" onclick="submitShopOrder('${kind}')"><i class="fas fa-check"></i> Place Order</button>
            </div>
        </div>
    </div>`, 'shop-checkout-modal');
    updateShopCheckoutFields();
}

function updateShopCheckoutFields() {
    const type = document.getElementById('sc-type')?.value;
    const payment = document.getElementById('sc-payment')?.value || 'cash';
    const locationGroup = document.getElementById('sc-location-group');
    const label = document.getElementById('sc-location-label');
    if (locationGroup) locationGroup.hidden = type === 'pickup' || payment === 'room';
    if (label) label.textContent = type === 'dinein' ? 'Table no. *' : 'Room / cottage no. *';
    const refGroup = document.getElementById('sc-reference-group');
    if (refGroup) refGroup.hidden = !payment.startsWith('online:');
}

async function submitShopOrder(kind) {
    const user = currentCustomer();
    if (!user) return;
    const shop = SHOPS[kind];
    const orderType = document.getElementById('sc-type')?.value || 'pickup';
    const payment = document.getElementById('sc-payment')?.value || 'cash';
    const location = (document.getElementById('sc-location')?.value || '').trim();
    const reference = (document.getElementById('sc-reference')?.value || '').trim();
    const notes = (document.getElementById('sc-notes')?.value || '').trim();

    if (payment !== 'room' && orderType !== 'pickup' && !location) {
        showToast(orderType === 'dinein' ? 'Please enter your table number.' : 'Please enter your room or cottage number.', 'error');
        return;
    }

    const button = document.getElementById('sc-submit');
    if (button) button.disabled = true;
    try {
        await refreshFromServer();
        const data = getData();

        // Rebuild the lines from the latest prices and stock.
        const lines = shopCartLines(kind, data);
        if (!lines.length) {
            showToast('Your order is empty.', 'warning');
            return;
        }
        for (const line of lines) {
            if (!shopItemAvailable(kind, line.item)) {
                showToast(`${line.item.name} is no longer available. Please update your order.`, 'error');
                closeCustomerModal('shop-checkout-modal');
                renderShopGrid(kind);
                renderShopCart(kind);
                return;
            }
            if (shop.tracksStock && line.qty > Number(line.item.stock)) {
                showToast(`Only ${line.item.stock} of ${line.item.name} left. Please update your order.`, 'error');
                closeCustomerModal('shop-checkout-modal');
                renderShopGrid(kind);
                renderShopCart(kind);
                return;
            }
        }

        let paymentType = 'cash';
        let paymentMethod = 'cash';
        let roomId = '';
        let roomNumber = '';
        if (payment === 'room') {
            const stay = findMyActiveCheckin(data, user);
            if (!stay) {
                showToast('You do not have an active room stay to charge this to.', 'error');
                return;
            }
            paymentType = 'room';
            paymentMethod = 'room';
            roomId = stay.roomId;
            roomNumber = String(stay.roomNumber);
        } else if (payment.startsWith('online:')) {
            paymentType = 'online';
            paymentMethod = payment.slice('online:'.length);
        }

        const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
        const where = payment === 'room' ? `Room ${roomNumber}` : (orderType === 'pickup' ? 'Pickup' : location);
        const order = {
            id: `${shop.prefix}-${Date.now()}`,
            time: new Date().toISOString(),
            guestName: `${user.firstName} ${user.lastName}`.trim(),
            roomNumber: String(payment === 'room' ? roomNumber : (orderType === 'pickup' ? 'Pickup' : location)).slice(0, 20),
            items: lines.map(line => ({ name: line.item.name, qty: line.qty, price: line.item.price })),
            total,
            paymentType,
            status: 'pending',
            source: 'online',
            userId: user.id,
            userEmail: user.email,
            orderType,
            location: where,
            roomId,
            paymentMethod,
            paymentMethodName: paymentType === 'cash' ? 'Cash' : (paymentType === 'room' ? 'Room charge' : paymentMethodName(data, paymentMethod)),
            paymentRef: paymentType === 'online' ? reference : '',
            notes
        };

        if (shop.tracksStock) {
            lines.forEach(line => {
                const stored = data[shop.list].find(i => i.id === line.item.id);
                if (stored) stored.stock = Math.max(0, Number(stored.stock) - line.qty);
            });
        }
        data[shop.orders].push(order);
        await saveDataNow(data);

        saveActivityLog({
            id: `ACT-${Date.now()}`,
            time: new Date().toISOString(),
            user: getUserDisplayName(user),
            action: 'Online Order',
            details: `Online ${shop.title.toLowerCase()} order ${order.id} - ${formatPHP(total)}`,
            type: 'order'
        });
        saveNotification({
            id: `NOT-${Date.now()}`,
            title: `New Online ${shop.title} Order`,
            message: `${order.guestName} ordered ${formatPHP(total)} (${ORDER_TYPE_LABELS[orderType]}: ${where})`,
            time: 'Just now',
            unread: true,
            type: 'order'
        });

        shopCarts[kind] = {};
        closeCustomerModal('shop-checkout-modal');
        renderShopGrid(kind);
        renderShopCart(kind);
        showToast(`Order ${order.id} placed. You can follow it under My Orders.`, 'success');
    } finally {
        if (button) button.disabled = false;
    }
}

/* ========================================
   MY ORDERS
   ======================================== */

async function initMyOrders() {
    const page = document.getElementById('page-my-orders');
    if (!page) return;
    page.innerHTML = `
        <div class="page-header"><h2>My Orders</h2></div>
        <p class="customer-intro">Orders you placed online. You can cancel an order while it is still pending.</p>
        <div class="table-container">
            <table class="data-table" id="my-orders-table">
                <thead>
                    <tr>
                        <th>Order #</th>
                        <th>From</th>
                        <th>Items</th>
                        <th>How</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th>Placed</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="my-orders-tbody"></tbody>
            </table>
        </div>`;
    renderMyOrders();
    if (await refreshFromServer()) renderMyOrders();
}

function renderMyOrders() {
    const tbody = document.getElementById('my-orders-tbody');
    if (!tbody) return;
    const user = currentCustomer();
    const data = getData();
    const rows = [];
    Object.entries(SHOPS).forEach(([kind, shop]) => {
        (data[shop.orders] || []).forEach(order => {
            if (user && order.userId === user.id) rows.push({ kind, shop, order });
        });
    });
    rows.sort((a, b) => new Date(b.order.time) - new Date(a.order.time));

    if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="9" class="table-empty-cell">You have not placed any orders yet.</td></tr>`;
        return;
    }
    tbody.innerHTML = rows.map(({ kind, shop, order }) => `
        <tr>
            <td>${escapeHtml(order.id)}</td>
            <td>${shop.title}</td>
            <td>${order.items.map(item => `${escapeHtml(item.name)} ×${item.qty}`).join(', ')}</td>
            <td>${escapeHtml(ORDER_TYPE_LABELS[order.orderType] || '')}${order.location ? `: ${escapeHtml(order.location)}` : ''}</td>
            <td>${formatPHP(order.total)}</td>
            <td>${escapeHtml(orderPaymentLabel(order))}</td>
            <td>${statusBadge(order.status)}</td>
            <td>${formatDateTime(order.time)}</td>
            <td>${order.status === 'pending'
                ? `<button type="button" class="btn btn-outline btn-sm" onclick="cancelOnlineOrder('${kind}','${escapeHtml(order.id)}')">Cancel</button>`
                : '<span class="customer-muted">—</span>'}</td>
        </tr>`).join('');
}

/* ========================================
   STAFF SIDE: online orders in the Restaurant / Bar / Souvenir tables
   ======================================== */

function orderGuestLabel(order) {
    if (order.source === 'online') {
        const how = ORDER_TYPE_LABELS[order.orderType] || 'Online';
        return `${escapeHtml(order.guestName)} <small class="customer-muted">(Online · ${how}${order.location ? `: ${escapeHtml(order.location)}` : ''})</small>`;
    }
    return `${escapeHtml(order.guestName)} (Room ${escapeHtml(order.roomNumber)})`;
}

function orderPaymentLabel(order) {
    if (order.paymentType === 'room') return 'Charge to Room';
    if (order.source === 'online') {
        if (order.paymentType === 'online') {
            return `${order.paymentMethodName || 'Online payment'}${order.paymentRef ? ` (Ref: ${order.paymentRef})` : ''}`;
        }
        return 'Cash on delivery / pickup';
    }
    return 'Pay Immediately';
}

function staffOrderActions(kind, order) {
    if (order.source !== 'online' || order.status !== 'pending') return '';
    const id = escapeHtml(order.id);
    return `
        <div class="action-buttons">
            <button type="button" class="action-btn edit" title="Mark completed" onclick="completeOnlineOrder('${kind}','${id}')"><i class="fas fa-check"></i></button>
            <button type="button" class="action-btn delete" title="Cancel order" onclick="cancelOnlineOrder('${kind}','${id}')"><i class="fas fa-ban"></i></button>
        </div>`;
}

function refreshOrderViews(kind) {
    SHOPS[kind].reload();
    if (document.getElementById('my-orders-tbody')?.closest('.page-content')?.classList.contains('active')) renderMyOrders();
}

async function completeOnlineOrder(kind, orderId) {
    const shop = SHOPS[kind];
    if (!confirm('Mark this online order as completed? Payment will be recorded.')) return;
    await refreshFromServer();
    const data = getData();
    const order = (data[shop.orders] || []).find(o => o.id === orderId);
    if (!order || order.status !== 'pending') {
        showToast('That order is no longer pending.', 'warning');
        refreshOrderViews(kind);
        return;
    }

    const stamp = Date.now();
    if (order.paymentType === 'room') {
        const account = data.roomAccounts[order.roomId];
        if (!account) {
            showToast('The guest has no active room account to charge. Cancel the order or collect payment another way.', 'error');
            return;
        }
        account.charges.push({
            id: `CHG-${stamp}`,
            date: new Date().toISOString(),
            description: `${shop.chargeLabel}: ${order.items.map(i => `${i.name} ×${i.qty}`).join(', ')}`,
            amount: order.total,
            type: kind
        });
        account.outstandingBalance += order.total;
    } else {
        data.payments.push({
            id: `PAY-${stamp}`,
            date: new Date().toISOString(),
            ref: order.id,
            guestName: order.guestName,
            type: 'additional',
            method: order.paymentMethod || 'cash',
            amount: order.total,
            status: 'paid',
            reference: order.paymentRef || ''
        });
    }
    order.status = 'completed';
    await saveDataNow(data);

    saveActivityLog({
        id: `ACT-${stamp}`,
        time: new Date().toISOString(),
        user: getUserDisplayName(getCurrentUser()),
        action: 'Order',
        details: `Completed online ${shop.title.toLowerCase()} order ${order.id} - ${formatPHP(order.total)}`,
        type: 'order'
    });
    showToast(`Order ${order.id} completed.`, 'success');
    refreshOrderViews(kind);
}

// Used by the owner (My Orders) and by staff. Puts stock back for stock-tracked items.
async function cancelOnlineOrder(kind, orderId) {
    const shop = SHOPS[kind];
    const actor = getCurrentUser();
    if (!actor) return;
    if (!confirm('Cancel this order?')) return;
    await refreshFromServer();
    const data = getData();
    const order = (data[shop.orders] || []).find(o => o.id === orderId);
    if (!order || order.source !== 'online') {
        showToast('Order not found.', 'error');
        return;
    }
    const isOwner = order.userId === actor.id;
    const isStaff = actor.role !== 'user' && actor.role !== 'guest';
    if (!isOwner && !isStaff) {
        showToast('You can only cancel your own orders.', 'error');
        return;
    }
    if (order.status !== 'pending') {
        showToast('Only pending orders can be cancelled.', 'warning');
        refreshOrderViews(kind);
        return;
    }

    if (shop.tracksStock) {
        order.items.forEach(item => {
            const stored = data[shop.list].find(i => i.name === item.name);
            if (stored) stored.stock = Number(stored.stock) + Number(item.qty);
        });
    }
    order.status = 'cancelled';
    await saveDataNow(data);
    showToast(`Order ${order.id} cancelled.`, 'success');
    refreshOrderViews(kind);
    // Cart grids show stock, so redraw them if one is open.
    if (document.getElementById(`shop-grid-${kind}`)) renderShopGrid(kind);
}
