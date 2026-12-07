/* ========================================
   UI HELPERS - Resort Management System
   Shared behaviour for the app shell: accessible modals, search,
   empty states, password strength and small interaction polish.
   ======================================== */

/* ---------- Small utilities ---------- */

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[character]));
}

function debounce(callback, wait = 200) {
    let timer;
    return function debounced(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => callback.apply(this, args), wait);
    };
}

function openModal(overlay) {
    if (!overlay) return;
    overlay.style.display = 'flex';
    requestAnimationFrame(() => overlay.classList.add('show'));
    document.body.classList.add('modal-open');
    const focusable = overlay.querySelector('input, select, textarea, button:not(.modal-close)');
    if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), 80);
}

function closeModal(overlay) {
    if (!overlay) return;
    overlay.classList.remove('show');
    document.body.classList.remove('modal-open');
    setTimeout(() => {
        overlay.remove();
    }, 220);
}

function closeTopModal() {
    const modals = [...document.querySelectorAll('.modal-overlay.show')];
    const top = modals[modals.length - 1];
    if (!top) return false;
    closeModal(top);
    return true;
}

/* ---------- Search ---------- */

const SEARCH_CATEGORIES = {
    room: { icon: 'fa-bed', label: 'Rooms' },
    guest: { icon: 'fa-user', label: 'Guests' },
    reservation: { icon: 'fa-calendar-check', label: 'Reservations' },
    payment: { icon: 'fa-credit-card', label: 'Payments' }
};

function buildSearchResults(term) {
    const query = term.toLowerCase();
    const data = getData();
    const results = [];

    data.reservations.forEach(reservation => {
        const haystack = `${reservation.ref} ${reservation.guestName} ${reservation.roomNumber} ${reservation.status}`.toLowerCase();
        if (!haystack.includes(query)) return;
        results.push({
            type: 'reservation',
            title: reservation.ref,
            subtitle: `${reservation.guestName} · Room ${reservation.roomNumber}`,
            action: () => {
                navigateTo('reservations');
                setTimeout(() => viewReservation(reservation.ref), 120);
            }
        });
    });

    data.guests.forEach(guest => {
        const name = `${guest.firstName || ''} ${guest.lastName || ''}`.trim();
        const haystack = `${name} ${guest.email} ${guest.phone}`.toLowerCase();
        if (!haystack.includes(query)) return;
        results.push({
            type: 'guest',
            title: name,
            subtitle: guest.email || guest.phone || 'Guest profile',
            action: () => {
                navigateTo('guests');
                setTimeout(() => openGuestModal(guest.id), 120);
            }
        });
    });

    data.rooms.forEach(room => {
        const haystack = `${room.number} ${room.type} ${room.category} ${room.description || ''}`.toLowerCase();
        if (!haystack.includes(query)) return;
        results.push({
            type: 'room',
            title: `Room ${room.number}`,
            subtitle: `${formatRoomType(room.type)} · ${formatPHP(room.rate)} / night · ${room.status}`,
            action: () => {
                navigateTo('rooms');
                setTimeout(() => viewRoom(room.id), 120);
            }
        });
    });

    data.payments.forEach(payment => {
        const haystack = `${payment.id} ${payment.ref || ''} ${payment.guestName} ${payment.method}`.toLowerCase();
        if (!haystack.includes(query)) return;
        results.push({
            type: 'payment',
            title: payment.id,
            subtitle: `${payment.guestName} · ${formatPHP(payment.amount)} · ${payment.method}`,
            action: () => {
                navigateTo('payments');
                setTimeout(() => viewPayment(payment.id), 120);
            }
        });
    });

    return results.slice(0, 9);
}

function renderSearchResults(results, term) {
    const container = document.getElementById('global-search-results');
    const wrapper = document.getElementById('global-search-wrap');
    if (!container || !wrapper) return;

    if (!term.trim()) {
        container.innerHTML = '';
        wrapper.classList.remove('search-open');
        return;
    }

    if (!results.length) {
        container.innerHTML = `
            <div class="search-empty">
                <i class="fas fa-magnifying-glass"></i>
                <span>No matches for “${escapeHtml(term)}”. Try a room number, guest or reference.</span>
            </div>`;
        wrapper.classList.add('search-open');
        return;
    }

    let lastType = '';
    container.innerHTML = results.map(result => {
        const category = SEARCH_CATEGORIES[result.type];
        const group = result.type !== lastType
            ? `<div class="search-group-label">${category.label}</div>`
            : '';
        lastType = result.type;
        return `${group}
            <button type="button" class="search-result" data-search-index="${results.indexOf(result)}" role="option">
                <span class="search-result-icon"><i class="fas ${category.icon}"></i></span>
                <span class="search-result-copy">
                    <strong>${escapeHtml(result.title)}</strong>
                    <small>${escapeHtml(result.subtitle)}</small>
                </span>
                <i class="fas fa-arrow-right search-result-arrow"></i>
            </button>`;
    }).join('');

    container.querySelectorAll('.search-result').forEach(button => {
        button.addEventListener('click', () => {
            const result = results[Number(button.dataset.searchIndex)];
            if (!result) return;
            result.action();
            clearGlobalSearch();
        });
    });

    wrapper.classList.add('search-open');
}

function clearGlobalSearch() {
    const input = document.getElementById('global-search');
    const wrapper = document.getElementById('global-search-wrap');
    if (input) input.value = '';
    if (wrapper) wrapper.classList.remove('search-open');
    const results = document.getElementById('global-search-results');
    if (results) results.innerHTML = '';
}

function globalSearch(value) {
    const term = String(value || '').trim();
    renderSearchResults(term ? buildSearchResults(term) : [], term);

    // Keep the original behaviour of filtering the visible table.
    document.querySelectorAll('.page-content.active .data-table tbody tr').forEach(row => {
        if (row.classList.contains('table-empty-row')) return;
        row.style.display = !term || row.textContent.toLowerCase().includes(term.toLowerCase()) ? '' : 'none';
    });
}

function focusGlobalSearch() {
    const input = document.getElementById('global-search');
    const wrapper = document.getElementById('global-search-wrap');
    if (!input) return;
    wrapper?.classList.add('mobile-search-open');
    input.focus();
    input.select();
}

/* ---------- App shell interactions ---------- */

function toggleUserMenu() {
    const dropdown = document.getElementById('user-dropdown');
    if (dropdown) dropdown.classList.toggle('show');
    const notifications = document.getElementById('notifications-dropdown');
    if (notifications) notifications.classList.remove('show');
}

function setupGlobalInteractions() {
    // Close menus when clicking outside.
    document.addEventListener('click', event => {
        if (!event.target.closest('.user-menu')) {
            document.querySelectorAll('.user-dropdown').forEach(dropdown => dropdown.classList.remove('show'));
        }
        if (!event.target.closest('#global-search-wrap')) {
            document.getElementById('global-search-wrap')?.classList.remove('search-open', 'mobile-search-open');
        }
        if (!event.target.closest('#notifications-dropdown') && !event.target.closest('.top-bar-icon')) {
            document.getElementById('notifications-dropdown')?.classList.remove('show');
        }
    });

    // Close overlays with Escape.
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            if (document.getElementById('global-search-wrap')?.classList.contains('search-open')) {
                clearGlobalSearch();
                return;
            }
            const notifications = document.getElementById('notifications-dropdown');
            if (notifications?.classList.contains('show')) {
                notifications.classList.remove('show');
                return;
            }
            const dropdown = document.getElementById('user-dropdown');
            if (dropdown?.classList.contains('show')) {
                dropdown.classList.remove('show');
                return;
            }
            if (closeTopModal()) return;
            const sidebar = document.getElementById('sidebar');
            if (sidebar?.classList.contains('open')) toggleSidebar(false);
        }

        // "/" focuses search unless the user is typing in a field.
        if (event.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) {
            event.preventDefault();
            focusGlobalSearch();
        }
    });

    // Close dynamically created modal cards when clicking the backdrop.
    document.addEventListener('click', event => {
        if (event.target.classList?.contains('modal-overlay')) closeModal(event.target);
    });

    // Escape user content in tables, then add labels to icon-only actions.
    const observer = new MutationObserver(debounce(() => {
        addEmptyTableStates();
        labelActionButtons();
    }, 80));
    observer.observe(document.body, { childList: true, subtree: true });
    addEmptyTableStates();
    labelActionButtons();
}

function labelActionButtons() {
    document.querySelectorAll('.action-btn, .top-bar-icon').forEach(button => {
        if (!button.getAttribute('aria-label') && button.title) {
            button.setAttribute('aria-label', button.title);
        }
    });
}

function addEmptyTableStates() {
    document.querySelectorAll('.data-table tbody').forEach(tbody => {
        if (tbody.children.length > 0) return;
        const table = tbody.closest('table');
        const columns = table?.querySelectorAll('thead th').length || 1;
        const row = document.createElement('tr');
        row.className = 'table-empty-row';
        row.innerHTML = `<td colspan="${columns}">
            <div class="table-empty">
                <i class="fas fa-inbox"></i>
                <span>No records yet</span>
            </div>
        </td>`;
        tbody.appendChild(row);
    });
}

/* ---------- Role-aware navigation ---------- */

// Pages that only exist for normal (self-registered) users.
const CUSTOMER_PAGES = ['my-reservations', 'shop-restaurant', 'shop-bar', 'shop-souvenir', 'my-orders'];

// Every back-office page. Only the admin gets all of them; other staff roles get a subset.
const STAFF_PAGES = ['dashboard', 'rooms', 'reservations', 'checkin', 'checkout', 'guests', 'payments', 'restaurant', 'bar', 'souvenir', 'inventory', 'housekeeping', 'reports', 'users', 'settings', 'guest-portal'];

// What each role can see. The administrator assigns the role (Users page),
// and the sidebar and page access follow from it.
const ROLE_PAGE_ACCESS = {
    admin: STAFF_PAGES,
    user: CUSTOMER_PAGES,
    receptionist: ['dashboard', 'rooms', 'reservations', 'checkin', 'checkout', 'guests', 'payments', 'restaurant', 'bar', 'souvenir', 'inventory', 'housekeeping', 'reports', 'guest-portal'],
    cashier: ['dashboard', 'reservations', 'checkin', 'checkout', 'guests', 'payments', 'restaurant', 'bar', 'souvenir', 'inventory', 'guest-portal'],
    guest: ['guest-portal']
};

function getAccessiblePages() {
    const role = typeof getCurrentRole === 'function' ? getCurrentRole() : 'admin';
    // Unknown roles get the least access (guest portal), never the admin pages.
    return ROLE_PAGE_ACCESS[role] || ROLE_PAGE_ACCESS.guest;
}

function canAccessPage(pageId) {
    const allowed = getAccessiblePages();
    return !allowed || allowed.includes(pageId);
}

function applyRoleNavigation() {
    const allowed = getAccessiblePages();
    // Lets CSS hide staff-only chrome (search, notifications) from normal users.
    document.body.dataset.role = typeof getCurrentRole === 'function' ? getCurrentRole() : '';
    document.querySelectorAll('.nav-link').forEach(link => {
        const visible = !allowed || allowed.includes(link.dataset.page);
        link.closest('.nav-item').style.display = visible ? '' : 'none';
    });

    // Hide section headings that no longer have visible links beneath them.
    document.querySelectorAll('.nav-section').forEach(section => {
        let sibling = section.nextElementSibling;
        let hasVisibleItem = false;
        while (sibling && !sibling.classList.contains('nav-section')) {
            if (sibling.classList.contains('nav-item') && sibling.style.display !== 'none') {
                hasVisibleItem = true;
                break;
            }
            sibling = sibling.nextElementSibling;
        }
        section.style.display = hasVisibleItem ? '' : 'none';
    });
}

/* ---------- Forms ---------- */

function setupPasswordStrength() {
    const password = document.getElementById('reg-password');
    const meter = document.getElementById('reg-password-strength');
    if (!password || !meter) return;

    const update = () => {
        const value = password.value;
        let score = 0;
        if (value.length >= 6) score++;
        if (value.length >= 10) score++;
        if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
        if (/\d/.test(value)) score++;
        if (/[^A-Za-z0-9]/.test(value)) score++;

        const level = value.length === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil(score * 0.8)));
        const labels = ['Use 6+ characters', 'Weak', 'Fair', 'Good', 'Strong'];
        meter.dataset.level = String(level);
        const text = meter.querySelector('.password-strength-text');
        if (text) text.textContent = labels[level] || labels[0];
    };

    password.addEventListener('input', update);
    update();
}

function showLegal(title) {
    const isTerms = /terms/i.test(title);
    const html = `
        <div class="modal-overlay" id="legal-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3>${escapeHtml(title)}</h3>
                    <button class="modal-close" onclick="closeModal(document.getElementById('legal-modal'))" aria-label="Close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <p>Resort records are stored on this device and, when the Node server is running, on the server (a JSON file or MySQL database).</p>
                    <p>${isTerms
                        ? 'Use this system only for resort operations and keep your sign-in details private.'
                        : 'Guest and payment details are used only to run the resort and are not shared outside the system.'}</p>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" onclick="closeModal(document.getElementById('legal-modal'))">Understood</button>
                </div>
            </div>
        </div>`;
    const container = document.getElementById('modals-container');
    if (container) container.insertAdjacentHTML('beforeend', html);
    openModal(document.getElementById('legal-modal'));
}

async function resetData() {
    if (!confirm('Delete all guests, reservations, payments and sales, and restore the default rooms, menus and settings? Staff accounts are kept. This cannot be undone.')) return;
    try {
        await resetResortData();
    } catch (error) {
        showToast(error.message, 'error');
        return;
    }
    showToast('Data reset', 'success');
    setTimeout(() => location.reload(), 700);
}

/* ---------- Boot ---------- */

document.addEventListener('DOMContentLoaded', () => {
    setupGlobalInteractions();
    setupPasswordStrength();
});

/* ---------- Image upload field ----------
   Used by the Room, Restaurant, Bar and Souvenir forms. The chosen picture is
   resized in the browser and stored as a small data URL in the hidden "image"
   input, so it is saved with the item and no file server is needed. */

const IMAGE_UPLOAD_MAX_FILE_BYTES = 10 * 1024 * 1024;
const IMAGE_UPLOAD_MAX_SIDE = 900;

function imageUploadFieldHTML({ value = '', icon = 'fa-image', label = 'Image' } = {}) {
    const src = String(value || '');
    return `
        <div class="image-upload" data-image-upload data-icon="${escapeHtml(icon)}">
            <input type="hidden" name="image" value="${escapeHtml(src)}">
            <input type="file" class="image-upload-input" accept="image/png,image/jpeg,image/webp,image/gif" onchange="handleImageUpload(this)">
            <div class="image-upload-preview ${src ? 'has-image' : ''}" role="button" tabindex="0" aria-label="Upload ${escapeHtml(label)}"
                 onclick="this.parentElement.querySelector('input[type=file]').click()"
                 onkeydown="if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.click(); }">
                ${imageUploadPreviewInner(src, icon)}
            </div>
            <small class="form-hint">Click the box to upload a picture (JPG, PNG, WEBP). It is resized automatically.</small>
        </div>`;
}

function imageUploadPreviewInner(src, icon) {
    if (!src) {
        return `<div class="image-upload-placeholder"><i class="fas ${escapeHtml(icon)}"></i><span>Click to upload image</span></div>`;
    }
    return `<img src="${escapeHtml(src)}" alt="Preview">
        <button type="button" class="image-upload-remove" title="Remove image" aria-label="Remove image" onclick="removeUploadedImage(event, this)"><i class="fas fa-times"></i></button>`;
}

function setImageUploadValue(field, src) {
    const hidden = field.querySelector('input[type=hidden][name="image"]');
    const preview = field.querySelector('.image-upload-preview');
    if (hidden) hidden.value = src || '';
    if (preview) {
        preview.classList.toggle('has-image', !!src);
        preview.innerHTML = imageUploadPreviewInner(src, field.dataset.icon || 'fa-image');
    }
}

function removeUploadedImage(event, button) {
    event.stopPropagation();
    const field = button.closest('[data-image-upload]');
    if (!field) return;
    const fileInput = field.querySelector('input[type=file]');
    if (fileInput) fileInput.value = '';
    setImageUploadValue(field, '');
}

function readImageFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            URL.revokeObjectURL(url);
            const scale = Math.min(1, IMAGE_UPLOAD_MAX_SIDE / Math.max(image.width, image.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));
            const context = canvas.getContext('2d');
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('That file could not be read as a picture.'));
        };
        image.src = url;
    });
}

async function handleImageUpload(input) {
    const file = input.files && input.files[0];
    const field = input.closest('[data-image-upload]');
    if (!file || !field) return;

    if (!/^image\//.test(file.type)) {
        showToast('Please choose an image file (JPG, PNG or WEBP).', 'error');
        input.value = '';
        return;
    }
    if (file.size > IMAGE_UPLOAD_MAX_FILE_BYTES) {
        showToast('That picture is too large. Please choose one under 10 MB.', 'error');
        input.value = '';
        return;
    }

    try {
        setImageUploadValue(field, await readImageFileAsDataUrl(file));
    } catch (error) {
        showToast(error.message, 'error');
        input.value = '';
    }
}
