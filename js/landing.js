/* ========================================
   LANDING PAGE - public home page, room search
   ======================================== */
(function () {
    const page = document.getElementById('landing-page');
    const form = document.getElementById('lp-search');
    const list = document.getElementById('lp-room-list');
    const result = document.getElementById('lp-result');
    const nav = page.querySelector('.lp-nav');
    const menu = page.querySelector('.lp-menu');

    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g,
        c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1);
    const isoDate = date => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    // Free for the dates = not under maintenance and no active booking that overlaps
    function isFree(room, data, from, to) {
        if (room.status === 'maintenance') return false;
        if (room.status === 'occupied' && from <= isoDate(new Date())) return false;
        return !data.reservations.some(r => r.roomId === room.id &&
            !['cancelled', 'completed', 'checked-out'].includes(r.status) &&
            from < r.checkOut && to > r.checkIn);
    }

    function render(rooms) {
        if (!rooms.length) {
            list.innerHTML = '<p class="lp-empty">No rooms have been added yet. Please check back soon.</p>';
            return;
        }
        list.innerHTML = rooms.map(room => `
            <article class="lp-room">
                ${room.image
                    ? `<img src="${escapeHtml(room.image)}" alt="${escapeHtml(capitalize(room.type))} room ${escapeHtml(room.number)}" loading="lazy">`
                    : '<div class="lp-room-noimg" aria-hidden="true"><i class="fas fa-bed"></i></div>'}
                <div>
                    <h3>${escapeHtml(capitalize(room.type))} room ${escapeHtml(room.number)}</h3>
                    <p>${escapeHtml(room.description)}</p>
                    <p class="lp-meta">${room.category === 'ac' ? 'Air-conditioned' : 'Non air-conditioned'} · Up to ${Number(room.maxOccupancy)} guest(s)</p>
                    <p class="lp-price"><strong>${formatCurrency(Number(room.rate))}</strong> / night</p>
                    <a href="#lp-contact" class="lp-btn lp-btn-light">Inquire</a>
                </div>
            </article>`).join('');
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        const { checkIn, checkOut, type, budget } = Object.fromEntries(new FormData(form));
        if ((checkIn || checkOut) && !(checkIn && checkOut && checkOut > checkIn)) {
            showToast('Choose a check-in date and a later check-out date.', 'warning');
            return;
        }
        const data = getData();
        const rooms = data.rooms.filter(room =>
            (!type || room.type === type) &&
            (!budget || room.rate <= Number(budget)) &&
            (!checkIn || isFree(room, data, checkIn, checkOut)));
        render(rooms);
        result.textContent = rooms.length
            ? `${rooms.length} room(s) match your search.`
            : 'No rooms match. Try other dates, another type or a higher budget.';
        document.getElementById('lp-rooms').scrollIntoView({ behavior: 'smooth' });
    });

    const today = isoDate(new Date());
    form.checkIn.min = today;
    form.checkOut.min = today;
    form.checkIn.addEventListener('change', () => {
        if (!form.checkIn.value) return;
        const next = new Date(form.checkIn.value + 'T00:00');
        next.setDate(next.getDate() + 1);
        form.checkOut.min = isoDate(next);
        if (form.checkOut.value && form.checkOut.value < form.checkOut.min) form.checkOut.value = '';
    });

    menu.addEventListener('click', () => menu.setAttribute('aria-expanded', nav.classList.toggle('open')));
    nav.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => {
        nav.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a === link));
        nav.classList.remove('open');
        menu.setAttribute('aria-expanded', 'false');
    }));

    async function applySettingsAndRooms() {
        if (window.resortDataReady) {
            try { await window.resortDataReady; } catch (error) { console.warn(error); }
        }
        const data = getData();
        render(data.rooms);
        page.querySelectorAll('[data-setting]').forEach(el => {
            const value = data.settings[el.dataset.setting] || '';
            el.textContent = value;
            if (el.dataset.scheme) el.href = el.dataset.scheme + value.replace(/[^\w@.+-]/g, '');
        });
    }

    applySettingsAndRooms();
    document.addEventListener('resort:datachange', event => {
        if (event.detail?.reason === 'sync' || event.detail?.reason === 'reset') applySettingsAndRooms();
    });
})();

function openLogin() {
    document.getElementById('landing-page').classList.remove('active');
    document.getElementById('login-page').classList.add('active');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: 'instant' });
}

function openLanding() {
    ['login-page', 'register-page', 'forgot-page', 'main-app'].forEach(id => document.getElementById(id).classList.remove('active'));
    document.getElementById('landing-page').classList.add('active');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: 'instant' });
}
