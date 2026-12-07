/* ========================================
   MAIN APPLICATION - Resort Management System
   ======================================== */

document.addEventListener('DOMContentLoaded', async () => {
    // Wait for the optional backend handshake before deciding what to show.
    if (window.resortDataReady) {
        try { await window.resortDataReady; } catch (error) { console.warn(error); }
    }
    initApp();
});

function initApp() {
    // Always open the app at the top instead of restoring an old scroll offset.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

    // Check authentication status
    const isLoggedIn = isAuthenticated();

    if (!isLoggedIn) {
        // Show the public landing page, hide the app
        document.getElementById('landing-page').classList.add('active');
        document.getElementById('main-app').classList.remove('active');
        return;
    }

    // User is logged in, set up the app
    document.getElementById('landing-page').classList.remove('active');
    document.getElementById('login-page').classList.remove('active');
    document.getElementById('register-page').classList.remove('active');
    document.getElementById('forgot-page').classList.remove('active');
    document.getElementById('main-app').classList.add('active');

    // Set up user info
    setupUserInfo();
    applyRoleNavigation();

    // Initialize tooltips and other UI components
    initUIComponents();

    // Each role lands on its own home page (guest portal, online reservation or dashboard).
    showPage(getHomePage());
}

function setupUserInfo() {
    const user = getCurrentUser();
    if (!user) {
        logout();
        return;
    }

    // Set sidebar user info
    document.getElementById('sidebar-user-name').textContent = getUserDisplayName(user);
    document.getElementById('sidebar-user-role').textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);

    const avatarLetter = getUserDisplayName(user).charAt(0).toUpperCase();
    document.getElementById('sidebar-user-avatar').textContent = avatarLetter;

    // Top-bar profile: initial + name of the signed-in user
    const topbarAvatar = document.getElementById('topbar-user-avatar');
    const topbarName = document.getElementById('topbar-user-name');
    if (topbarAvatar) topbarAvatar.textContent = avatarLetter;
    if (topbarName) topbarName.textContent = getUserDisplayName(user);

    // Set dropdown user info
    document.getElementById('dropdown-user-name').textContent = getUserDisplayName(user);
    document.getElementById('dropdown-user-role').className = `role-badge ${getRoleColorClass(user.role)}`;
    document.getElementById('dropdown-user-role').textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);

    // Update badges
    updatePendingReservationsBadge();
    updateLowStockBadge();
}

// Open one page and run its initializer. Single source of truth for navigation.
function showPage(pageId) {
    // Re-check the sidebar each time so a role change by the admin shows up straight away.
    if (typeof applyRoleNavigation === 'function') applyRoleNavigation();

    // Keep guests and limited staff inside the pages their role allows.
    if (typeof canAccessPage === 'function' && !canAccessPage(pageId)) {
        showToast('You do not have access to that page.', 'warning');
        pageId = getHomePage();
    }

    const selectedPage = document.getElementById(`page-${pageId}`);
    if (!selectedPage) return;

    document.querySelectorAll('.page-content').forEach(page => page.classList.remove('active'));
    selectedPage.classList.add('active');

    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.dataset.page === pageId);
    });

    const titleElement = document.getElementById('page-title');
    if (titleElement) titleElement.textContent = getPageTitle(pageId);

    initPage(pageId);

    // Close the mobile drawer after navigating
    const sidebar = document.getElementById('sidebar');
    if (sidebar && sidebar.classList.contains('open')) toggleSidebar(false);

    // Drop any landing-page anchor so the app always opens at the top.
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

function getPageTitle(pageId) {
    const titles = {
        dashboard: 'Dashboard',
        rooms: 'Room Management',
        reservations: 'Reservations',
        checkin: 'Check-in Management',
        checkout: 'Check-out Management',
        guests: 'Guest Management',
        payments: 'Payments & Billing',
        restaurant: 'Restaurant Management',
        bar: 'Bar Management',
        souvenir: 'Souvenir Shop Management',
        inventory: 'Inventory Management',
        housekeeping: 'Housekeeping Management',
        reports: 'Reports & Analytics',
        users: 'User Management',
        settings: 'Settings',
        'guest-portal': 'Guest Portal',
        'my-reservations': 'Online Reservation',
        'shop-restaurant': 'Restaurant',
        'shop-bar': 'Bar',
        'shop-souvenir': 'Souvenir Shop',
        'my-orders': 'My Orders'
    };
    return titles[pageId] || 'Dashboard';
}

function initPage(pageId) {
    // Initialize page-specific functionality
    switch (pageId) {
        case 'dashboard':
            initDashboard();
            break;
        case 'rooms':
            initRooms();
            break;
        case 'reservations':
            initReservations();
            break;
        case 'checkin':
            initCheckIn();
            break;
        case 'checkout':
            initCheckOut();
            break;
        case 'guests':
            initGuests();
            break;
        case 'payments':
            initPayments();
            break;
        case 'restaurant':
            initRestaurant();
            break;
        case 'bar':
            initBar();
            break;
        case 'souvenir':
            initSouvenir();
            break;
        case 'inventory':
            initInventory();
            break;
        case 'housekeeping':
            initHousekeeping();
            break;
        case 'reports':
            initReports();
            break;
        case 'users':
            initUsers();
            break;
        case 'settings':
            initSettings();
            break;
        case 'guest-portal':
            initGuestPortal();
            break;
        case 'my-reservations':
            initMyReservations();
            break;
        case 'shop-restaurant':
            initCustomerShop('restaurant');
            break;
        case 'shop-bar':
            initCustomerShop('bar');
            break;
        case 'shop-souvenir':
            initCustomerShop('souvenir');
            break;
        case 'my-orders':
            initMyOrders();
            break;
    }
}

function initUIComponents() {
    // Initialize tooltips
    initTooltips();

    // Initialize dropdowns
    initDropdowns();

    // Initialize date pickers behavior
    initDatePickers();

    // Initialize modal close on outside click
    initModalClickOutside();

    // Initialize form validations
    initFormValidations();

    // Initialize toast close buttons
    initToastClose();

}

function initTooltips() {
    // Tool tips are handled by CSS and data attributes
    // This can be extended if needed
}

function initDropdowns() {
    // Dropdown for user menu
    const userMenu = document.querySelector('.user-menu');
    if (userMenu) {
        userMenu.addEventListener('click', (e) => {
            if (e.target.classList.contains('user-avatar')) {
                document.querySelector('.user-dropdown').classList.toggle('show');
            } else if (!e.target.closest('.user-dropdown')) {
                document.querySelectorAll('.user-dropdown').forEach(dropdown => {
                    dropdown.classList.remove('show');
                });
            }
        });
    }

    // Close dropdowns on outside click
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.user-menu')) {
            document.querySelectorAll('.user-dropdown').forEach(dropdown => {
                dropdown.classList.remove('show');
            });
        }
    });
}

function initDatePickers() {
    // Date picker enhancement - focus management
    const dateInputs = document.querySelectorAll('input[type="date"]');
    dateInputs.forEach(input => {
        input.addEventListener('focus', () => {
            // Minimal enhancement - just ensure proper formatting
        });
    });
}

function initModalClickOutside() {
    // Close modals when clicking outside
    const modals = document.querySelectorAll('.modal-overlay');
    modals.forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('show');
                modal.classList.add('hide');
                setTimeout(() => {
                    modal.style.display = 'none';
                    modal.classList.remove('hide');
                }, 300);
            }
        });
    });
}

function initFormValidations() {
    // Add validation classes on blur
    const forms = document.querySelectorAll('.login-form, .settings-form');
    forms.forEach(form => {
        const inputs = form.querySelectorAll('input[required], select[required]');
        inputs.forEach(input => {
            input.addEventListener('blur', () => {
                if (input.validity.valueMissing) {
                    input.classList.add('input-error');
                } else {
                    input.classList.remove('input-error');
                }
            });
        });
    });
}

function initToastClose() {
    // Close toast on close button click
    document.querySelectorAll('.toast-close').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.parentElement.remove();
        });
    });
}

// Helper functions

// Toggle sidebar. On mobile it opens a drawer; on desktop it collapses to icons.
function toggleSidebar(forceOpen) {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const isMobile = window.matchMedia('(max-width: 1024px)').matches;

    if (!sidebar) return;

    if (isMobile) {
        sidebar.classList.remove('collapsed');
        document.querySelector('.top-bar')?.classList.remove('collapsed');
        document.querySelector('.main-content')?.classList.remove('collapsed');
        const open = typeof forceOpen === 'boolean' ? forceOpen : !sidebar.classList.contains('open');
        sidebar.classList.toggle('open', open);
        if (backdrop) backdrop.classList.toggle('show', open);
        document.body.classList.toggle('sidebar-open', open);
        return;
    }

    sidebar.classList.toggle('collapsed');
    document.querySelector('.top-bar')?.classList.toggle('collapsed');
    document.querySelector('.main-content')?.classList.toggle('collapsed');
}

// Navigate to a page
function navigateTo(pageId) {
    // Programmatically click the nav link
    const link = document.querySelector(`.nav-link[data-page="${pageId}"]`);
    if (link) {
        link.click();
    }
}

// Deep clone object (for data operations)
function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj);
    const copy = obj instanceof Array ? [] : {};
    for (const key in obj) {
        copy[key] = deepClone(obj[key]);
    }
    return copy;
}

// Parse URL parameters
function getURLParameter(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

// Safe parse int
function safeParseInt(value, defaultValue = 0) {
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
}

// Safe parse float
function safeParseFloat(value, defaultValue = 0.0) {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? defaultValue : parsed;
}

// Format time ago
function formatTimeAgo(dateString) {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffDays > 0) {
        return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    }
    if (diffHours > 0) {
        return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    }
    if (diffMins > 0) {
        return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    }
    return 'Just now';
}

// Deep compare two objects
function deepEqual(obj1, obj2) {
    if (obj1 === obj2) return true;

    if (obj1 === null || obj2 === null || typeof obj1 !== 'object' || typeof obj2 !== 'object') {
        return obj1 === obj2;
    }

    const keys1 = Object.keys(obj1).sort();
    const keys2 = Object.keys(obj2).sort();

    if (keys1.length !== keys2.length) return false;

    return keys1.every(key => {
        const val1 = obj1[key];
        const val2 = obj2[key];

        if (typeof val1 === 'object' && typeof val2 === 'object') {
            return deepEqual(val1, val2);
        }
        return val1 === val2 || (isNaN(val1) && isNaN(val2));
    });
}

// Get today's date in YYYY-MM-DD format
function getTodayDate() {
    return new Date().toISOString().split('T')[0];
}

// Get tomorrow's date in YYYY-MM-DD format
function getTomorrowDate() {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return date.toISOString().split('T')[0];
}

// Get week number
function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayOfYear = (d - new Date(Date.UTC(date.getFullYear(), 0, 1))) / 86400000;
    return Math.ceil((dayOfYear + 1) / 7);
}

// Format currency with PHP locale
function formatPHP(amount) {
    return '₱' + Number(amount).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Parse currency string to number
function parsePHP(amountStr) {
    if (!amountStr) return 0;
    const cleaned = amountStr.replace(/[₱,]/g, '').trim();
    return parseFloat(cleaned) || 0;
}

// Generate sample report data
function generateReportData(reportType, dateRange = 'month') {
    const data = getData();

    const now = new Date();
    const startDate = new Date();
    let endDate = new Date();

    switch (dateRange) {
        case 'today':
            startDate.setHours(0, 0, 0, 0);
            endDate.setHours(23, 59, 59, 0);
            break;
        case 'week':
            startDate.setDate(now.getDate() - 7);
            endDate = now;
            break;
        case 'month':
            startDate.setDate(1);
            endDate = now;
            break;
        case 'year':
            startDate.setDate(1);
            startDate.setMonth(0);
            endDate = now;
            break;
    }

    // Generate summary based on report type
    let summary = {};

    switch (reportType) {
        case 'daily-revenue':
            summary = generateDailyRevenueData(data, startDate, endDate);
            break;
        case 'weekly-revenue':
            summary = generateWeeklyRevenueData(data, startDate, endDate);
            break;
        case 'monthly-revenue':
            summary = generateMonthlyRevenueData(data, startDate, endDate);
            break;
        case 'annual-revenue':
            summary = generateAnnualRevenueData(data, startDate, endDate);
            break;
        case 'daily-reservations':
            summary = generateDailyReservationsData(data, startDate, endDate);
            break;
        case 'weekly-reservations':
            summary = generateWeeklyReservationsData(data, startDate, endDate);
            break;
        case 'monthly-reservations':
            summary = generateMonthlyReservationsData(data, startDate, endDate);
            break;
        case 'cancelled-reservations':
            summary = generateCancelledReservationsData(data, startDate, endDate);
            break;
        case 'confirmed-reservations':
            summary = generateConfirmedReservationsData(data, startDate, endDate);
            break;
        case 'room-availability':
            summary = generateRoomAvailabilityData(data);
            break;
        case 'room-occupancy':
            summary = generateRoomOccupancyData(data);
            break;
        case 'room-usage':
            summary = generateRoomUsageData(data);
            break;
        case 'room-maintenance':
            summary = generateRoomMaintenanceData(data);
            break;
        case 'guest-info':
            summary = generateGuestInfoData(data);
            break;
        case 'guest-checkin':
            summary = generateGuestCheckInData(data);
            break;
        case 'guest-checkout':
            summary = generateGuestCheckOutData(data);
            break;
        case 'payment-history':
            summary = generatePaymentHistoryData(data);
            break;
        case 'outstanding-balances':
            summary = generateOutstandingBalancesData(data);
            break;
        case 'down-payments':
            summary = generateDownPaymentsData(data);
            break;
        case 'refunds':
            summary = generateRefundsData(data);
            break;
        case 'restaurant-sales':
            summary = generateRestaurantSalesData(data);
            break;
        case 'bar-sales':
            summary = generateBarSalesData(data);
            break;
        case 'souvenir-sales':
            summary = generateSouvenirSalesData(data);
            break;
        case 'product-sales':
            summary = generateProductSalesData(data);
            break;
        case 'inventory-report':
            summary = generateInventoryReportData(data);
            break;
        default:
            summary = {};
    }

    return summary;
}

// ========================================
// DATA GENERATION HELPERS
// ========================================

function generateDailyRevenueData(data, startDate, endDate) {
    const reservations = data.reservations.filter(r =>
        new Date(r.checkIn) >= startDate && new Date(r.checkIn) <= endDate
    );

    const restaurantOrders = salesOrders(data.restaurantOrders).filter(o =>
        new Date(o.time) >= startDate && new Date(o.time) <= endDate
    );

    const barOrders = salesOrders(data.barOrders).filter(o =>
        new Date(o.time) >= startDate && new Date(o.time) <= endDate
    );

    const souvenirOrders = salesOrders(data.souvenirOrders).filter(o =>
        new Date(o.time) >= startDate && new Date(o.time) <= endDate
    );

    const totalRevenue = reservations.reduce((sum, r) => sum + r.downPayment, 0) +
        restaurantOrders.reduce((sum, o) => sum + o.total, 0) +
        barOrders.reduce((sum, o) => sum + o.total, 0) +
        souvenirOrders.reduce((sum, o) => sum + o.total, 0);

    const byDepartment = {
        accommodation: reservations.reduce((sum, r) => sum + r.downPayment, 0),
        restaurant: restaurantOrders.reduce((sum, o) => sum + o.total, 0),
        bar: barOrders.reduce((sum, o) => sum + o.total, 0),
        souvenir: souvenirOrders.reduce((sum, o) => sum + o.total, 0)
    };

    const byStatus = {
        paid: reservations.filter(r => r.status === 'checked-in' || r.status === 'completed')
            .reduce((sum, r) => sum + r.downPayment, 0),
        pending: reservations.filter(r => r.status === 'pending')
            .reduce((sum, r) => sum + r.downPayment, 0)
    };

    return {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        byDepartment: {
            accommodation: Math.round(byDepartment.accommodation * 100) / 100,
            restaurant: Math.round(byDepartment.restaurant * 100) / 100,
            bar: Math.round(byDepartment.bar * 100) / 100,
            souvenir: Math.round(byDepartment.souvenir * 100) / 100
        },
        byStatus: {
            paid: Math.round(byStatus.paid * 100) / 100,
            pending: Math.round(byStatus.pending * 100) / 100
        },
        reservationCount: reservations.length,
        restaurantCount: restaurantOrders.length,
        barCount: barOrders.length,
        souvenirCount: souvenirOrders.length,
        dateRange: `${formatDateShort(startDate)}-${formatDateShort(endDate)}`
    };
}

function generateWeeklyRevenueData(data, startDate, endDate) {
    // Similar structure to daily but for weekly
    const dailyData = generateDailyRevenueData(data, startDate, endDate);

    // Add weekly aggregation
    dailyData.byStatus.total = dailyData.byStatus.paid + dailyData.byStatus.pending;

    return {
        ...dailyData,
        period: 'Weekly',
        dateRange: `${formatDateShort(startDate)}-${formatDateShort(endDate)}`
    };
}

function generateMonthlyRevenueData(data, startDate, endDate) {
    const dailyData = generateDailyRevenueData(data, startDate, endDate);

    dailyData.byStatus.total = dailyData.byStatus.paid + dailyData.byStatus.pending;
    dailyData.byDepartment.total =
        dailyData.byDepartment.accommodation +
        dailyData.byDepartment.restaurant +
        dailyData.byDepartment.bar +
        dailyData.byDepartment.souvenir;

    return {
        ...dailyData,
        period: 'Monthly',
        dateRange: `${formatDateShort(startDate)}-${formatDateShort(endDate)}`
    };
}

function generateAnnualRevenueData(data, startDate, endDate) {
    const monthlyData = [];

    for (let month = 0; month < 12; month++) {
        const monthStart = new Date(startDate.getFullYear(), month, 1);
        const monthEnd = new Date(startDate.getFullYear(), month + 1, 0);

        const monthlyRev = generateDailyRevenueData(data, monthStart, monthEnd);

        monthlyData.push({
            month: monthStart.toLocaleString('en-PH', { month: 'short' }),
            totalRevenue: monthlyRev.totalRevenue,
            accommodation: monthlyRev.byDepartment.accommodation,
            restaurant: monthlyRev.byDepartment.restaurant,
            bar: monthlyRev.byDepartment.bar,
            souvenir: monthlyRev.byDepartment.souvenir,
            reservationCount: monthlyRev.reservationCount
        });
    }

    const totalRevenue = monthlyData.reduce((sum, m) => sum + m.totalRevenue, 0);

    return {
        data: monthlyData,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        period: 'Annual',
        year: startDate.getFullYear()
    };
}

function generateDailyReservationsData(data, startDate, endDate) {
    const reservations = data.reservations.filter(r =>
        new Date(r.checkIn) >= startDate && new Date(r.checkIn) <= endDate
    );

    const byStatus = {
        pending: reservations.filter(r => r.status === 'pending').length,
        confirmed: reservations.filter(r => r.status === 'confirmed').length,
        checkedIn: reservations.filter(r => r.status === 'checked-in').length,
        completed: reservations.filter(r => r.status === 'completed').length,
        cancelled: reservations.filter(r => r.status === 'cancelled').length
    };

    const byRoomType = {};
    reservations.forEach(r => {
        const room = data.rooms.find(rm => rm.id === r.roomId);
        if (room) {
            const type = room.type;
            byRoomType[type] = (byRoomType[type] || 0) + 1;
        }
    });

    const byCategory = {};
    reservations.forEach(r => {
        const room = data.rooms.find(rm => rm.id === r.roomId);
        if (room) {
            const cat = room.category;
            byCategory[cat] = (byCategory[cat] || 0) + 1;
        }
    });

    const totalPayments = reservations
        .filter(r => r.downPayment > 0)
        .reduce((sum, r) => sum + r.downPayment, 0);

    return {
        totalReservations: reservations.length,
        byStatus,
        byRoomType,
        byCategory,
        reservations,
        totalDownPayments: Math.round(totalPayments * 100) / 100,
        averageDownPayment: reservations.length > 0
            ? Math.round((totalPayments / reservations.length) * 100) / 100
            : 0,
        dateRange: `${formatDateShort(startDate)}-${formatDateShort(endDate)}`
    };
}

function generateWeeklyReservationsData(data, startDate, endDate) {
    const dailyData = generateDailyReservationsData(data, startDate, endDate);

    // Aggregate by day of week
    const byDayOfWeek = {};
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    dailyData.reservations.forEach(r => {
        const checkInDate = new Date(r.checkIn);
        const dayIndex = checkInDate.getDay();
        byDayOfWeek[dayNames[dayIndex]] = (byDayOfWeek[dayNames[dayIndex]] || 0) + 1;
    });

    return {
        totalReservations: dailyData.totalReservations,
        byStatus: dailyData.byStatus,
        byDayOfWeek,
        totalDownPayments: dailyData.totalDownPayments,
        dateRange: dailyData.dateRange,
        period: 'Weekly'
    };
}

function generateMonthlyReservationsData(data, startDate, endDate) {
    const dailyData = generateDailyReservationsData(data, startDate, endDate);

    // Aggregate by week within month
    const byWeek = {};
    const reservations = data.reservations.filter(r =>
        new Date(r.checkIn) >= startDate && new Date(r.checkIn) <= endDate
    );

    reservations.forEach(r => {
        const checkInDate = new Date(r.checkIn);
        const weekNum = getWeekNumber(checkInDate);
        byWeek[`Week ${weekNum}`] = (byWeek[`Week ${weekNum}`] || 0) + 1;
    });

    return {
        totalReservations: dailyData.totalReservations,
        byStatus: dailyData.byStatus,
        byWeek,
        totalDownPayments: dailyData.totalDownPayments,
        dateRange: dailyData.dateRange,
        period: 'Monthly'
    };
}

function generateCancelledReservationsData(data, startDate, endDate) {
    const reservations = data.reservations.filter(r =>
        new Date(r.checkIn) >= startDate && new Date(r.checkIn) <= endDate &&
        r.status === 'cancelled'
    );

    const byReason = {};
    reservations.forEach(r => {
        // Default reason if not specified
        const reason = r.notes || 'Guest cancelled';
        byReason[reason] = (byReason[reason] || 0) + 1;
    });

    const byRoomType = {};
    reservations.forEach(r => {
        const room = data.rooms.find(rm => rm.id === r.roomId);
        if (room) {
            const type = room.type;
            byRoomType[type] = (byRoomType[type] || 0) + 1;
        }
    });

    const totalDepositsLost = reservations
        .filter(r => r.downPayment > 0)
        .reduce((sum, r) => sum + r.downPayment, 0);

    return {
        totalCancelled: reservations.length,
        byReason,
        byRoomType,
        totalDepositsLost: Math.round(totalDepositsLost * 100) / 100,
        dateRange: `${formatDateShort(startDate)}-${formatDateShort(endDate)}`
    };
}

function generateConfirmedReservationsData(data, startDate, endDate) {
    const reservations = data.reservations.filter(r =>
        new Date(r.checkIn) >= startDate && new Date(r.checkIn) <= endDate &&
        (r.status === 'confirmed' || r.status === 'checked-in' || r.status === 'completed')
    );

    const totalEstimated = reservations.reduce((sum, r) => sum + r.totalCost, 0);
    const totalDeposits = reservations
        .filter(r => r.downPayment > 0)
        .reduce((sum, r) => sum + r.downPayment, 0);

    const byRoomType = {};
    reservations.forEach(r => {
        const room = data.rooms.find(rm => rm.id === r.roomId);
        if (room) {
            const type = room.type;
            byRoomType[type] = (byRoomType[type] || 0) + 1;
        }
    });

    return {
        totalConfirmed: reservations.length,
        totalEstimatedCost: Math.round(totalEstimated * 100) / 100,
        totalDeposits: Math.round(totalDeposits * 100) / 100,
        remainingBalance: Math.round((totalEstimated - totalDeposits) * 100) / 100,
        byRoomType,
        dateRange: `${formatDateShort(startDate)}-${formatDateShort(endDate)}`
    };
}

function generateRoomAvailabilityData(data) {
    const rooms = data.rooms;

    return {
        totalRooms: rooms.length,
        available: rooms.filter(r => r.status === 'available').length,
        reserved: rooms.filter(r => r.status === 'reserved').length,
        occupied: rooms.filter(r => r.status === 'occupied').length,
        maintenance: rooms.filter(r => r.status === 'maintenance').length,
        cleaning: rooms.filter(r => r.status === 'cleaning').length,
        occupancyRate: rooms.length > 0
            ? Math.round((rooms.filter(r => r.status !== 'available').length / rooms.length) * 100 * 100) / 100
            : 0,
        byCategory: {},
        byType: {}
    };
}

function generateRoomOccupancyData(data) {
    const rooms = data.rooms;

    const byCategory = {};
    rooms.forEach(room => {
        const cat = room.category;
        if (!byCategory[cat]) byCategory[cat] = { total: 0, available: 0 };
        byCategory[cat].total++;
        if (room.status !== 'available') byCategory[cat].available++;
    });

    const byType = {};
    rooms.forEach(room => {
        const type = room.type;
        if (!byType[type]) byType[type] = { total: 0, occupied: 0 };
        byType[type].total++;
        if (room.status === 'occupied') byType[type].occupied++;
    });

    const overallOccupancy = rooms.length > 0
        ? Math.round((rooms.filter(r => r.status === 'occupied').length / rooms.length) * 100 * 100) / 100
        : 0;

    return {
        totalRooms: rooms.length,
        overallOccupancy,
        byCategory,
        byType,
        occupancyByCategory: Object.fromEntries(
            Object.entries(byCategory).map(([cat, stats]) => [
                cat,
                Math.round((stats.available / stats.total) * 100 * 100) / 100
            ])
        )
    };
}

function generateRoomUsageData(data) {
    const rooms = data.rooms;
    const checkins = data.checkins;

    const usage = {};
    rooms.forEach(room => {
        usage[room.number] = {
            totalNights: 0,
            totalGuests: 0,
            checkInCount: 0,
            lastCheckIn: null
        };
    });

    checkins.forEach(checkin => {
        const roomNum = checkin.roomNumber;
        if (usage[roomNum]) {
            usage[roomNum].totalNights += Math.ceil(
                (new Date(checkin.checkInTime).getTime() - new Date(checkin.checkIn).getTime()) /
                (1000 * 60 * 60 * 24)
            );
            usage[roomNum].totalGuests += checkin.actualGuests;
            usage[roomNum].checkInCount++;
            if (!usage[roomNum].lastCheckIn || new Date(checkin.checkInTime) > new Date(usage[roomNum].lastCheckIn)) {
                usage[roomNum].lastCheckIn = checkin.checkInTime;
            }
        }
    });

    return {
        byRoom: usage,
        totalCheckIns: checkins.length,
        averageNightsPerRoom: rooms.length > 0
            ? Math.round((Object.values(usage).reduce((sum, u) => sum + u.totalNights, 0) / rooms.length) * 100) / 100
            : 0
    };
}

function generateRoomMaintenanceData(data) {
    const rooms = data.rooms;
    const housekeeping = data.housekeeping;

    const maintenanceByType = {
        available: rooms.filter(r => r.status === 'available').length,
        reserved: rooms.filter(r => r.status === 'reserved').length,
        occupied: rooms.filter(r => r.status === 'occupied').length,
        maintenance: rooms.filter(r => r.status === 'maintenance').length,
        cleaning: rooms.filter(r => r.status === 'cleaning').length
    };

    const housekeepingStats = {
        totalTasks: housekeeping.length,
        completed: housekeeping.filter(h => h.status === 'completed').length,
        inProgress: housekeeping.filter(h => h.status === 'in-progress').length,
        pending: housekeeping.filter(h => h.status === 'pending').length,
        inspected: housekeeping.filter(h => h.status === 'inspected').length
    };

    const overdue = housekeeping.filter(h => {
        if (!h.endTime) return true;
        return new Date() > new Date(h.endTime);
    });

    return {
        maintenanceByType,
        housekeepingStats,
        overdueTasks: overdue.length,
        totalRooms: rooms.length
    };
}

function generateGuestInfoData(data) {
    const guests = data.guests;

    return {
        totalGuests: guests.length,
        guests: guests.map(g => ({
            id: g.id,
            name: `${g.firstName} ${g.lastName}`,
            email: g.email,
            phone: g.phone,
            idType: g.idType,
            idNumber: g.idNumber,
            totalStays: g.totalStays,
            lastStay: g.lastStay
        }))
    };
}

function generateGuestCheckInData(data) {
    const checkins = data.checkins;

    const byRoom = {};
    checkins.forEach(checkin => {
        if (!byRoom[checkin.roomNumber]) byRoom[checkin.roomNumber] = [];
        byRoom[checkin.roomNumber].push({
            guest: checkin.guestName,
            checkIn: checkin.checkInTime,
            guests: checkin.actualGuests,
            status: checkin.status
        });
    });

    return {
        totalCheckIns: checkins.length,
        byRoom,
        dateRange: 'All Time'
    };
}

function generateGuestCheckOutData(data) {
    // Check-out history would come from completed reservations
    const completedReservations = data.reservations.filter(r => r.status === 'completed');

    const byGuest = {};
    completedReservations.forEach(r => {
        const guestName = r.guestName;
        if (!byGuest[guestName]) byGuest[guestName] = [];
        byGuest[guestName].push({
            ref: r.ref,
            checkIn: r.checkIn,
            checkOut: r.checkOut,
            totalCost: r.totalCost,
            downPayment: r.downPayment,
            status: r.status
        });
    });

    return {
        totalCheckOuts: completedReservations.length,
        byGuest,
        dateRange: 'All Time'
    };
}

function generatePaymentHistoryData(data) {
    const payments = data.payments;

    const byType = {};
    payments.forEach(p => {
        const type = p.type;
        if (!byType[type]) byType[type] = [];
        byType[type].push({
            id: p.id,
            date: p.date,
            ref: p.ref,
            guest: p.guestName,
            amount: p.amount,
            method: p.method,
            status: p.status
        });
    });

    const byMethod = {};
    payments.forEach(p => {
        const method = p.method;
        if (!byMethod[method]) byMethod[method] = 0;
        byMethod[method] += p.amount;
    });

    const totalCollected = payments.reduce((sum, p) => sum + p.amount, 0);

    return {
        totalPayments: payments.length,
        totalCollected: Math.round(totalCollected * 100) / 100,
        byType,
        byMethod: Object.fromEntries(
            Object.entries(byMethod).map(([method, amount]) => [method, Math.round(amount * 100) / 100])
        ),
        dateRange: 'All Time'
    };
}

function generateOutstandingBalancesData(data) {
    const roomAccounts = data.roomAccounts || {};

    const outstanding = [];
    let totalOutstanding = 0;

    Object.entries(roomAccounts).forEach(([roomId, account]) => {
        const balance = account.outstandingBalance || 0;
        totalOutstanding += balance;

        outstanding.push({
            roomId,
            guestName: account.guestName,
            outstandingBalance: Math.round(balance * 100) / 100,
            totalCharges: Math.round((account.charges?.reduce((sum, c) => sum + c.amount, 0) || 0) * 100) / 100,
            totalPayments: Math.round((account.payments?.reduce((sum, p) => sum + p.amount, 0) || 0) * 100) / 100,
            status: balance > 0 ? 'unpaid' : 'paid'
        });
    });

    // Sort by balance descending
    outstanding.sort((a, b) => b.outstandingBalance - a.outstandingBalance);

    return {
        totalGuestsWithBalance: outstanding.length,
        totalOutstanding: Math.round(totalOutstanding * 100) / 100,
        byRoom: outstanding,
        dateRange: 'All Time'
    };
}

function generateDownPaymentsData(data) {
    const reservations = data.reservations;

    const downPayments = reservations
        .filter(r => r.downPayment > 0)
        .map(r => ({
            ref: r.ref,
            guest: r.guestName,
            totalCost: r.totalCost,
            downPayment: r.downPayment,
            remainingBalance: r.balance,
            status: r.status,
            checkIn: r.checkIn
        }));

    const totalDownPayments = downPayments.reduce((sum, d) => sum + d.downPayment, 0);
    const averageDownPayment = downPayments.length > 0
        ? Math.round((totalDownPayments / downPayments.length) * 100) / 100
        : 0;

    const byStatus = {};
    downPayments.forEach(d => {
        const status = d.status;
        if (!byStatus[status]) byStatus[status] = 0;
        byStatus[status] += d.downPayment;
    });

    return {
        totalDownPayments: Math.round(totalDownPayments * 100) / 100,
        averageDownPayment,
        totalReservations: reservations.length,
        byStatus: Object.fromEntries(
            Object.entries(byStatus).map(([status, amount]) => [status, Math.round(amount * 100) / 100])
        ),
        dateRange: 'All Time'
    };
}

function generateRefundsData(data) {
    // Refunds would typically be tracked in payments with refund type
    const refunds = data.payments.filter(p => p.type === 'refund' || (p.description && p.description.toLowerCase().includes('refund')));

    const byGuest = {};
    refunds.forEach(r => {
        const guest = r.guestName;
        if (!byGuest[guest]) byGuest[guest] = 0;
        byGuest[guest] += r.amount;
    });

    const totalRefunded = refunds.reduce((sum, r) => sum + r.amount, 0);

    return {
        totalRefunds: refunds.length,
        totalRefunded: Math.round(totalRefunded * 100) / 100,
        byGuest: Object.fromEntries(
            Object.entries(byGuest).map(([guest, amount]) => [guest, Math.round(amount * 100) / 100])
        ),
        dateRange: 'All Time'
    };
}

function generateRestaurantSalesData(data) {
    const orders = salesOrders(data.restaurantOrders);

    const byDay = {};
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    orders.forEach(order => {
        const date = new Date(order.time);
        const day = dayNames[date.getDay()];
        if (!byDay[day]) byDay[day] = 0;
        byDay[day] += order.total;
    });

    const byPayment = {};
    orders.forEach(order => {
        const payType = order.paymentType;
        if (!byPayment[payType]) byPayment[payType] = 0;
        byPayment[payType] += order.total;
    });

    const totalSales = orders.reduce((sum, o) => sum + o.total, 0);

    const byItem = {};
    orders.forEach(order => {
        order.items.forEach(item => {
            const name = item.name;
            if (!byItem[name]) byItem[name] = 0;
            byItem[name] += item.qty * item.price;
        });
    });

    // Sort items by sales
    const sortedItems = Object.entries(byItem)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    return {
        totalSales: Math.round(totalSales * 100) / 100,
        byDay: Object.fromEntries(
            Object.entries(byDay).map(([day, sales]) => [day, Math.round(sales * 100) / 100])
        ),
        byPayment: Object.fromEntries(
            Object.entries(byPayment).map(([method, sales]) => [method, Math.round(sales * 100) / 100])
        ),
        topItems: sortedItems.map(([name, sales]) => ({ name, sales: Math.round(sales * 100) / 100 })),
        orderCount: orders.length,
        dateRange: 'All Time'
    };
}

function generateBarSalesData(data) {
    const orders = salesOrders(data.barOrders);

    const byDay = {};
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    orders.forEach(order => {
        const date = new Date(order.time);
        const day = dayNames[date.getDay()];
        if (!byDay[day]) byDay[day] = 0;
        byDay[day] += order.total;
    });

    const byPayment = {};
    orders.forEach(order => {
        const payType = order.paymentType;
        if (!byPayment[payType]) byPayment[payType] = 0;
        byPayment[payType] += order.total;
    });

    const totalSales = orders.reduce((sum, o) => sum + o.total, 0);

    const byDrink = {};
    orders.forEach(order => {
        order.items.forEach(item => {
            const name = item.name;
            if (!byDrink[name]) byDrink[name] = 0;
            byDrink[name] += item.qty * item.price;
        });
    });

    // Sort drinks by sales
    const sortedDrinks = Object.entries(byDrink)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    return {
        totalSales: Math.round(totalSales * 100) / 100,
        byDay: Object.fromEntries(
            Object.entries(byDay).map(([day, sales]) => [day, Math.round(sales * 100) / 100])
        ),
        byPayment: Object.fromEntries(
            Object.entries(byPayment).map(([method, sales]) => [method, Math.round(sales * 100) / 100])
        ),
        topDrinks: sortedDrinks.map(([name, sales]) => ({ name, sales: Math.round(sales * 100) / 100 })),
        orderCount: orders.length,
        dateRange: 'All Time'
    };
}

function generateSouvenirSalesData(data) {
    const orders = salesOrders(data.souvenirOrders);

    const byDay = {};
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    orders.forEach(order => {
        const date = new Date(order.time);
        const day = dayNames[date.getDay()];
        if (!byDay[day]) byDay[day] = 0;
        byDay[day] += order.total;
    });

    const byPayment = {};
    orders.forEach(order => {
        const payType = order.paymentType;
        if (!byPayment[payType]) byPayment[payType] = 0;
        byPayment[payType] += order.total;
    });

    const totalSales = orders.reduce((sum, o) => sum + o.total, 0);

    const byProduct = {};
    orders.forEach(order => {
        order.items.forEach(item => {
            const name = item.name;
            if (!byProduct[name]) byProduct[name] = 0;
            byProduct[name] += item.qty * item.price;
        });
    });

    // Sort products by sales
    const sortedProducts = Object.entries(byProduct)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    return {
        totalSales: Math.round(totalSales * 100) / 100,
        byDay: Object.fromEntries(
            Object.entries(byDay).map(([day, sales]) => [day, Math.round(sales * 100) / 100])
        ),
        byPayment: Object.fromEntries(
            Object.entries(byPayment).map(([method, sales]) => [method, Math.round(sales * 100) / 100])
        ),
        topProducts: sortedProducts.map(([name, sales]) => ({ name, sales: Math.round(sales * 100) / 100 })),
        orderCount: orders.length,
        dateRange: 'All Time'
    };
}

function generateProductSalesData(data) {
    // Combined product sales from all departments
    const allSales = {
        restaurant: generateRestaurantSalesData(data),
        bar: generateBarSalesData(data),
        souvenir: generateSouvenirSalesData(data)
    };

    const totalCombined = allSales.restaurant.totalSales +
        allSales.bar.totalSales +
        allSales.souvenir.totalSales;

    const byDepartment = {
        restaurant: allSales.restaurant.totalSales,
        bar: allSales.bar.totalSales,
        souvenir: allSales.souvenir.totalSales
    };

    return {
        totalSales: Math.round(totalCombined * 100) / 100,
        byDepartment,
        departmentDetails: allSales,
        dateRange: 'All Time'
    };
}

function generateInventoryReportData(data) {
    const inventory = data.inventory;

    const byDepartment = {};
    inventory.forEach(item => {
        const dept = item.department;
        if (!byDepartment[dept]) byDepartment[dept] = [];
        byDepartment[dept].push(item);
    });

    const lowStockItems = inventory.filter(i => i.stock <= i.minStock && i.stock > 0);
    const outOfStockItems = inventory.filter(i => i.stock === 0);

    const totalValue = inventory.reduce((sum, item) => sum + (item.stock * item.unitCost), 0);

    return {
        totalItems: inventory.length,
        totalValue: Math.round(totalValue * 100) / 100,
        byDepartment,
        lowStockCount: lowStockItems.length,
        outOfStockCount: outOfStockItems.length,
        lowStockItems: lowStockItems.map(i => ({
            id: i.id,
            name: i.name,
            department: i.department,
            currentStock: i.stock,
            minStock: i.minStock,
            unitCost: i.unitCost,
            value: Math.round((i.stock * i.unitCost) * 100) / 100
        })),
        outOfStockItems: outOfStockItems.map(i => ({
            id: i.id,
            name: i.name,
            department: i.department,
            currentStock: i.stock,
            minStock: i.minStock,
            unitCost: i.unitCost,
            value: 0
        }))
    };
}

// Initialize global event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Form submissions (login, register and forgot-password share .login-form)
    const forms = document.querySelectorAll('#login-form, #register-form, #forgot-form');
    forms.forEach(form => {
        form.addEventListener('submit', async (e) => {
            const type = form.id;
            if (type === 'login-form') {
                e.preventDefault();
                const email = document.getElementById('login-email').value.trim();
                const password = document.getElementById('login-password').value;
                const remember = !!form.querySelector('[name="remember"]')?.checked;

                const submitButton = form.querySelector('[type="submit"]');
                if (submitButton) submitButton.disabled = true;
                const result = await loginWithCredentials(email, password, remember);
                if (submitButton) submitButton.disabled = false;
                if (result.success) {
                    showLoginPage(false);
                    setupUserInfo();
                    applyRoleNavigation();
                    showPage(getHomePage(result.user.role));
                    showToast(`Welcome back, ${getUserDisplayName(result.user)}!`, 'success');
                } else {
                    showToast(result.message || 'Login failed', 'error');
                }
            } else if (type === 'register-form') {
                e.preventDefault();
                if (validateRegisterForm()) {
                    // Create new user
                    const data = getData();
                    const nextNumber = data.users.reduce((highest, user) => {
                        const number = Number(String(user.id).replace(/\D/g, ''));
                        return Number.isFinite(number) ? Math.max(highest, number) : highest;
                    }, 0) + 1;

                    const newUser = {
                        id: `USR-${String(nextNumber).padStart(3, '0')}`,
                        firstName: document.getElementById('reg-firstname').value.trim(),
                        lastName: document.getElementById('reg-lastname').value.trim(),
                        email: document.getElementById('reg-email').value.trim(),
                        phone: document.getElementById('reg-phone').value.trim(),
                        // Never taken from the form: the first account is the admin,
                        // everyone else is a normal user until an admin assigns a role.
                        role: getRegistrationRole(),
                        password: document.getElementById('reg-password').value,
                        status: 'active',
                        createdAt: new Date().toISOString(),
                        lastLogin: 'Never'
                    };
                    data.users.push(newUser);
                    saveData(data);

                    showToast(newUser.role === 'admin'
                        ? 'Administrator account created. You can sign in now.'
                        : 'Account created successfully. You can sign in now.', 'success');
                    const newEmail = newUser.email;
                    form.reset();
                    showLogin();
                    document.getElementById('login-email').value = newEmail;
                    document.getElementById('login-password').focus();
                }
            } else if (type === 'forgot-form') {
                e.preventDefault();
                handleForgotPasswordSubmit(form);
            }
        });
    });

    // Logout button
    const logoutBtn = document.getElementById('logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }

    // Modal close buttons
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', () => {
            const overlay = btn.closest('.modal-overlay');
            if (overlay) {
                overlay.classList.remove('show');
                setTimeout(() => {
                    overlay.style.display = 'none';
                }, 300);
            }
        });
    });

    // Toast close buttons
    document.querySelectorAll('.toast-close').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.parentElement.remove();
        });
    });

    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            showPage(link.dataset.page);
        });
    });

    // Initialize dropdowns
    initDropdowns();

    // Initialize date pickers
    initDatePickers();
});

// Helper function to show/hide pages
function showLoginPage(show = true) {
    const landing = document.getElementById('landing-page');
    const login = document.getElementById('login-page');
    const main = document.getElementById('main-app');

    // The landing page must never stay above the login screen or the app.
    landing.classList.remove('active');
    login.classList.toggle('active', show);
    main.classList.toggle('active', !show);

    if (show) {
        updateFirstRunState();
        document.getElementById('register-page').classList.remove('active');
        document.getElementById('forgot-page').classList.remove('active');
    }

    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

// Export all data
function exportAllData() {
    const data = getData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'resort_data_backup.json';
    link.click();
    URL.revokeObjectURL(url);
    showToast('Data exported successfully', 'success');
}

