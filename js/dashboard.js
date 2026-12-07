/* ========================================
   DASHBOARD MODULE
   ======================================== */

// Chart instances
let revenueChartInstance = null;
let occupancyChartInstance = null;
let reservationChartInstance = null;
let departmentSalesChartInstance = null;

// Initialize dashboard
function initDashboard() {
    loadDashboard();
}

// Load dashboard data
function loadDashboard() {
    const data = getData();
    const now = new Date();

    // Update stats cards
    updateStatsCards(data, now);

    // Update charts
    updateRevenueChart();
    updateOccupancyChart(data);
    updateReservationChart(data);
    updateDepartmentSalesChart(data);

    // Update recent activity
    updateRecentActivity(data, now);

    // Update notifications
    updateNotificationsDropdown();
}

// Update stats cards
function updateStatsCards(data, now) {
    const stats = calculateStats(data, now);

    // Update each stat card
    const statCards = document.querySelectorAll('#stats-grid .stat-card');
    statCards.forEach(card => {
        card.classList.remove('skeleton');
        card.removeAttribute('aria-hidden');
    });
    if (statCards.length >= 9) {
        // Total Rooms
        statCards[0].innerHTML = `
            <div class="stat-icon primary">
                <i class="fas fa-bed"></i>
            </div>
            <div class="stat-content">
                <div class="stat-value">${stats.totalRooms}</div>
                <div class="stat-label">Total Rooms</div>
            </div>
        `;

        // Available Rooms
        statCards[1].innerHTML = `
            <div class="stat-icon success">
                <i class="fas fa-check-circle"></i>
            </div>
            <div class="stat-content">
                <div class="stat-value">${stats.availableRooms}</div>
                <div class="stat-label">Available Rooms</div>
            </div>
        `;

        // Occupied Rooms
        statCards[2].innerHTML = `
            <div class="stat-icon info">
                <i class="fas fa-user-friends"></i>
            </div>
            <div class="stat-content">
                <div class="stat-value">${stats.occupiedRooms}</div>
                <div class="stat-label">Occupied Rooms</div>
            </div>
        `;

        // Today's Check-ins
        statCards[3].innerHTML = `
            <div class="stat-icon success">
                <i class="fas fa-door-open"></i>
            </div>
            <div class="stat-content">
                <div class="stat-value">${stats.checkinsToday}</div>
                <div class="stat-label">Today's Check-ins</div>
            </div>
        `;

        // Today's Check-outs
        statCards[4].innerHTML = `
            <div class="stat-icon warning">
                <i class="fas fa-door-closed"></i>
            </div>
            <div class="stat-content">
                <div class="stat-value">${stats.checkoutsToday}</div>
                <div class="stat-label">Today's Check-outs</div>
            </div>
        `;

        // Total Reservations
        statCards[5].innerHTML = `
            <div class="stat-icon primary">
                <i class="fas fa-calendar-check"></i>
            </div>
            <div class="stat-content">
                <div class="stat-value">${stats.totalReservations}</div>
                <div class="stat-label">Total Reservations</div>
            </div>
        `;

        // Total Revenue
        statCards[6].innerHTML = `
            <div class="stat-icon secondary">
                <i class="fas fa-money-bill-wave"></i>
            </div>
            <div class="stat-content">
                <div class="stat-value">${formatPHP(stats.totalRevenue)}</div>
                <div class="stat-label">Total Revenue</div>
            </div>
        `;

        // Pending Payments
        statCards[7].innerHTML = `
            <div class="stat-icon warning">
                <i class="fas fa-clock"></i>
            </div>
            <div class="stat-content">
                <div class="stat-value">${stats.pendingPayments}</div>
                <div class="stat-label">Pending Payments</div>
            </div>
        `;

        // Outstanding Balances
        statCards[8].innerHTML = `
            <div class="stat-icon danger">
                <i class="fas fa-exclamation-triangle"></i>
            </div>
            <div class="stat-content">
                <div class="stat-value">${formatPHP(stats.outstandingBalances)}</div>
                <div class="stat-label">Outstanding Balances</div>
            </div>
        `;
    }
}

// Calculate stats
function calculateStats(data, now) {
    const rooms = data.rooms;
    const reservations = data.reservations;
    const checkins = data.checkins;
    const payments = data.payments;

    const todayStr = now.toISOString().split('T')[0];

    return {
        totalRooms: rooms.length,
        availableRooms: rooms.filter(r => r.status === 'available').length,
        reservedRooms: rooms.filter(r => r.status === 'reserved').length,
        occupiedRooms: rooms.filter(r => r.status === 'occupied').length,
        maintenanceRooms: rooms.filter(r => r.status === 'maintenance').length,
        cleaningRooms: rooms.filter(r => r.status === 'cleaning').length,
        totalRevenue: Math.round(payments.reduce((sum, p) => sum + p.amount, 0) * 100) / 100,
        totalDownPayments: Math.round(reservations.filter(r => r.downPayment > 0).reduce((sum, r) => sum + r.downPayment, 0) * 100) / 100,
        checkinsToday: checkins.filter(c => new Date(c.checkInTime).toISOString().split('T')[0] === todayStr).length,
        checkoutsToday: reservations.filter(r => r.checkOut === formatDateShort(now) && r.status === 'completed').length,
        totalReservations: reservations.length,
        pendingPayments: payments.filter(p => p.status === 'pending').length,
        outstandingBalances: Math.round(Object.values(data.roomAccounts || {}).reduce((sum, account) => sum + (account.outstandingBalance || 0), 0) * 100) / 100
    };
}

// Update revenue chart
function updateRevenueChart() {
    const periodSelect = document.getElementById('revenue-chart-period');
    const period = periodSelect?.value || 'monthly';

    const ctx = document.getElementById('revenue-chart');
    if (!ctx || typeof Chart === 'undefined') return;

    // Destroy existing chart
    if (revenueChartInstance) {
        revenueChartInstance.destroy();
    }

    const data = getData();
    const chartData = generateRevenueChartData(data, period);

    revenueChartInstance = new Chart(ctx, {
        type: 'line',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        usePointStyle: true,
                        boxWidth: 8,
                        padding: 16,
                        filter: item => !item.hidden
                    }
                },
                title: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₱' + value.toLocaleString('en-PH');
                        }
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// Generate revenue chart data
function generateRevenueChartData(data, period) {
    const now = new Date();
    let labels = [];
    let revenueData = [];
    let accommodationData = [];
    let restaurantData = [];
    let barData = [];
    let souvenirData = [];

    const reservations = data.reservations;
    const restaurantOrders = salesOrders(data.restaurantOrders);
    const barOrders = salesOrders(data.barOrders);
    const souvenirOrders = salesOrders(data.souvenirOrders);

    if (period === 'daily') {
        // Last 7 days
        for (let i = 6; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(now.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            labels.push(date.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' }));

            // Calculate daily revenue
            const dayReservations = reservations.filter(r => r.checkIn === dateStr);
            const dayRestaurant = restaurantOrders.filter(o => new Date(o.time).toISOString().split('T')[0] === dateStr);
            const dayBar = barOrders.filter(o => new Date(o.time).toISOString().split('T')[0] === dateStr);
            const daySouvenir = souvenirOrders.filter(o => new Date(o.time).toISOString().split('T')[0] === dateStr);

            const acc = dayReservations.reduce((sum, r) => sum + r.downPayment, 0);
            const rest = dayRestaurant.reduce((sum, o) => sum + o.total, 0);
            const bar = dayBar.reduce((sum, o) => sum + o.total, 0);
            const souv = daySouvenir.reduce((sum, o) => sum + o.total, 0);

            accommodationData.push(acc);
            restaurantData.push(rest);
            barData.push(bar);
            souvenirData.push(souv);
            revenueData.push(acc + rest + bar + souv);
        }
    } else if (period === 'weekly') {
        // Last 4 weeks
        for (let i = 3; i >= 0; i--) {
            const weekStart = new Date(now);
            weekStart.setDate(now.getDate() - (now.getDay() + 7 * i));
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);
            labels.push(`Week ${4 - i}`);

            const weekReservations = reservations.filter(r =>
                new Date(r.checkIn) >= weekStart && new Date(r.checkIn) <= weekEnd
            );
            const weekRestaurant = restaurantOrders.filter(o =>
                new Date(o.time) >= weekStart && new Date(o.time) <= weekEnd
            );
            const weekBar = barOrders.filter(o =>
                new Date(o.time) >= weekStart && new Date(o.time) <= weekEnd
            );
            const weekSouvenir = souvenirOrders.filter(o =>
                new Date(o.time) >= weekStart && new Date(o.time) <= weekEnd
            );

            const acc = weekReservations.reduce((sum, r) => sum + r.downPayment, 0);
            const rest = weekRestaurant.reduce((sum, o) => sum + o.total, 0);
            const bar = weekBar.reduce((sum, o) => sum + o.total, 0);
            const souv = weekSouvenir.reduce((sum, o) => sum + o.total, 0);

            accommodationData.push(acc);
            restaurantData.push(rest);
            barData.push(bar);
            souvenirData.push(souv);
            revenueData.push(acc + rest + bar + souv);
        }
    } else {
        // Monthly - last 6 months
        for (let i = 5; i >= 0; i--) {
            const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
            labels.push(month.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' }));

            const monthReservations = reservations.filter(r =>
                new Date(r.checkIn) >= month && new Date(r.checkIn) <= monthEnd
            );
            const monthRestaurant = restaurantOrders.filter(o =>
                new Date(o.time) >= month && new Date(o.time) <= monthEnd
            );
            const monthBar = barOrders.filter(o =>
                new Date(o.time) >= month && new Date(o.time) <= monthEnd
            );
            const monthSouvenir = souvenirOrders.filter(o =>
                new Date(o.time) >= month && new Date(o.time) <= monthEnd
            );

            const acc = monthReservations.reduce((sum, r) => sum + r.downPayment, 0);
            const rest = monthRestaurant.reduce((sum, o) => sum + o.total, 0);
            const bar = monthBar.reduce((sum, o) => sum + o.total, 0);
            const souv = monthSouvenir.reduce((sum, o) => sum + o.total, 0);

            accommodationData.push(acc);
            restaurantData.push(rest);
            barData.push(bar);
            souvenirData.push(souv);
            revenueData.push(acc + rest + bar + souv);
        }
    }

    return {
        labels,
        datasets: [
            {
                label: 'Total Revenue',
                data: revenueData,
                borderColor: 'rgba(30, 111, 92, 1)',
                backgroundColor: 'rgba(30, 111, 92, 0.1)',
                borderWidth: 2,
                tension: 0.1,
                fill: true
            },
            {
                label: 'Accommodation',
                data: accommodationData,
                borderColor: 'rgba(52, 152, 219, 1)',
                backgroundColor: 'rgba(52, 152, 219, 0.1)',
                borderWidth: 1,
                tension: 0.1,
                fill: false,
                hidden: true
            },
            {
                label: 'Restaurant',
                data: restaurantData,
                borderColor: 'rgba(39, 174, 96, 1)',
                backgroundColor: 'rgba(39, 174, 96, 0.1)',
                borderWidth: 1,
                tension: 0.1,
                fill: false,
                hidden: true
            },
            {
                label: 'Bar',
                data: barData,
                borderColor: 'rgba(233, 30, 99, 1)',
                backgroundColor: 'rgba(233, 30, 99, 0.1)',
                borderWidth: 1,
                tension: 0.1,
                fill: false,
                hidden: true
            },
            {
                label: 'Souvenir',
                data: souvenirData,
                borderColor: 'rgba(156, 39, 176, 1)',
                backgroundColor: 'rgba(156, 39, 176, 0.1)',
                borderWidth: 1,
                tension: 0.1,
                fill: false,
                hidden: true
            }
        ]
    };
}

// Update occupancy chart
function updateOccupancyChart(data) {
    const ctx = document.getElementById('occupancy-chart');
    if (!ctx || typeof Chart === 'undefined') return;

    const rooms = data.rooms;
    const statusCounts = {
        available: rooms.filter(r => r.status === 'available').length,
        reserved: rooms.filter(r => r.status === 'reserved').length,
        occupied: rooms.filter(r => r.status === 'occupied').length,
        maintenance: rooms.filter(r => r.status === 'maintenance').length,
        cleaning: rooms.filter(r => r.status === 'cleaning').length
    };

    if (occupancyChartInstance) {
        occupancyChartInstance.destroy();
    }

    occupancyChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Available', 'Reserved', 'Occupied', 'Maintenance', 'Cleaning'],
            datasets: [{
                data: [statusCounts.available, statusCounts.reserved, statusCounts.occupied, statusCounts.maintenance, statusCounts.cleaning],
                backgroundColor: [
                    'rgba(39, 174, 96, 0.7)',
                    'rgba(243, 156, 18, 0.7)',
                    'rgba(52, 152, 219, 0.7)',
                    'rgba(149, 165, 166, 0.7)',
                    'rgba(155, 89, 182, 0.7)'
                ],
                borderColor: [
                    'rgba(39, 174, 96, 1)',
                    'rgba(243, 156, 18, 1)',
                    'rgba(52, 152, 219, 1)',
                    'rgba(149, 165, 166, 1)',
                    'rgba(155, 89, 182, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '64%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { usePointStyle: true, boxWidth: 8, padding: 14 }
                },
                title: { display: false }
            }
        }
    });
}

// Update reservation trends chart
function updateReservationChart(data) {
    const ctx = document.getElementById('reservation-chart');
    if (!ctx || typeof Chart === 'undefined') return;

    const reservations = data.reservations;

    // Group by month
    const monthlyData = {};
    reservations.forEach(r => {
        const month = new Date(r.checkIn).toLocaleDateString('en-PH', { month: 'short' });
        if (!monthlyData[month]) monthlyData[month] = { pending: 0, confirmed: 0, checkedIn: 0, completed: 0, cancelled: 0 };
        monthlyData[month][r.status]++;
    });

    const labels = Object.keys(monthlyData);
    const pendingData = labels.map(m => monthlyData[m].pending);
    const confirmedData = labels.map(m => monthlyData[m].confirmed);
    const checkedInData = labels.map(m => monthlyData[m].checkedIn);
    const completedData = labels.map(m => monthlyData[m].completed);
    const cancelledData = labels.map(m => monthlyData[m].cancelled);

    if (reservationChartInstance) {
        reservationChartInstance.destroy();
    }

    reservationChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Pending',
                    data: pendingData,
                    backgroundColor: 'rgba(243, 156, 18, 0.7)',
                    borderColor: 'rgba(243, 156, 18, 1)',
                    borderWidth: 1
                },
                {
                    label: 'Confirmed',
                    data: confirmedData,
                    backgroundColor: 'rgba(39, 174, 96, 0.7)',
                    borderColor: 'rgba(39, 174, 96, 1)',
                    borderWidth: 1
                },
                {
                    label: 'Checked In',
                    data: checkedInData,
                    backgroundColor: 'rgba(52, 152, 219, 0.7)',
                    borderColor: 'rgba(52, 152, 219, 1)',
                    borderWidth: 1
                },
                {
                    label: 'Completed',
                    data: completedData,
                    backgroundColor: 'rgba(149, 165, 166, 0.7)',
                    borderColor: 'rgba(149, 165, 166, 1)',
                    borderWidth: 1
                },
                {
                    label: 'Cancelled',
                    data: cancelledData,
                    backgroundColor: 'rgba(231, 76, 60, 0.7)',
                    borderColor: 'rgba(231, 76, 60, 1)',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { usePointStyle: true, boxWidth: 8, padding: 14 }
                },
                title: { display: false }
            },
            scales: {
                x: {
                    stacked: true
                },
                y: {
                    stacked: true,
                    beginAtZero: true
                }
            }
        }
    });
}

// Update department sales chart
function updateDepartmentSalesChart(data) {
    const ctx = document.getElementById('department-sales-chart');
    if (!ctx || typeof Chart === 'undefined') return;

    const restaurantSales = salesOrders(data.restaurantOrders).reduce((sum, o) => sum + o.total, 0);
    const barSales = salesOrders(data.barOrders).reduce((sum, o) => sum + o.total, 0);
    const souvenirSales = salesOrders(data.souvenirOrders).reduce((sum, o) => sum + o.total, 0);

    if (departmentSalesChartInstance) {
        departmentSalesChartInstance.destroy();
    }

    departmentSalesChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Restaurant', 'Bar', 'Souvenir Shop'],
            datasets: [{
                data: [restaurantSales, barSales, souvenirSales],
                backgroundColor: [
                    'rgba(52, 152, 219, 0.7)',
                    'rgba(233, 30, 99, 0.7)',
                    'rgba(156, 39, 176, 0.7)'
                ],
                borderColor: [
                    'rgba(52, 152, 219, 1)',
                    'rgba(233, 30, 99, 1)',
                    'rgba(156, 39, 176, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '62%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { usePointStyle: true, boxWidth: 8, padding: 14 }
                },
                title: { display: false }
            }
        }
    });
}

// Update recent activity
function updateRecentActivity(data, now) {
    const activityList = document.getElementById('recent-activity');
    if (!activityList) return;

    const activities = [];

    // Recent check-ins
    data.checkins.slice(0, 3).forEach(c => {
        activities.push({
            icon: 'checkin',
            title: `Check-in: ${c.guestName}`,
            meta: `Room ${c.roomNumber}, ${c.actualGuests} guests`,
            time: formatTimeAgo(c.checkInTime)
        });
    });

    // Recent reservations
    data.reservations.slice(0, 2).forEach(r => {
        activities.push({
            icon: 'reservation',
            title: `Reservation: ${r.ref}`,
            meta: `${r.guests} guests, ${formatDateShort(r.checkIn)} - ${formatDateShort(r.checkOut)}`,
            time: formatDate(r.createdAt)
        });
    });

    // Recent payments
    data.payments.slice(0, 2).forEach(p => {
        activities.push({
            icon: 'payment',
            title: `Payment: ${formatPHP(p.amount)}`,
            meta: `${p.method}, ${p.guestName}`,
            time: formatTimeAgo(p.date)
        });
    });

    // Recent orders
    [...data.restaurantOrders, ...data.barOrders, ...data.souvenirOrders]
        .sort((a, b) => new Date(b.time) - new Date(a.time))
        .slice(0, 2)
        .forEach(o => {
            activities.push({
                icon: 'order',
                title: `Order: ${o.id}`,
                meta: `${o.guestName} (Room ${o.roomNumber}) - ${formatPHP(o.total)}`,
                time: formatTimeAgo(o.time)
            });
        });

    activityList.innerHTML = activities.map(activity => `
        <div class="activity-item">
            <div class="activity-icon ${activity.icon}"></div>
            <div class="activity-details">
                <div class="activity-title">${activity.title}</div>
                <div class="activity-meta">${activity.meta}</div>
                <div class="activity-time">${activity.time}</div>
            </div>
        </div>
    `).join('');
}

// Update notifications dropdown
function updateNotificationsDropdown() {
    const notificationsList = document.getElementById('notifications-list');
    const notificationCount = document.getElementById('notification-count');
    if (!notificationsList) return;

    const data = getData();
    const notifications = data.notifications || [];

    notificationsList.innerHTML = notifications.slice(0, 10).map(notif => `
        <div class="notification-item ${notif.unread ? 'unread' : ''}">
            <div class="notification-icon ${notif.type}"></div>
            <div class="notification-content">
                <div class="notification-title">${notif.title}</div>
                <div class="notification-message">${notif.message}</div>
            </div>
            <div class="notification-time">${notif.time}</div>
        </div>
    `).join('');

    const unreadCount = notifications.filter(n => n.unread).length;
    if (notificationCount) {
        notificationCount.textContent = unreadCount;
        notificationCount.style.display = unreadCount > 0 ? 'flex' : 'none';
    }
}

// Toggle notifications dropdown
function toggleNotifications() {
    const dropdown = document.getElementById('notifications-dropdown');
    const trigger = document.querySelector('[aria-label="Notifications"]');
    if (!dropdown) return;

    const open = dropdown.classList.toggle('show');
    if (trigger) trigger.setAttribute('aria-expanded', String(open));

    // Notifications stay unread until the user chooses "Mark all read".
    if (open) updateNotificationsDropdown();
}

// Mark all notifications read
function markAllNotificationsRead() {
    const data = getData();
    let changed = false;
    data.notifications.forEach(n => {
        if (n.unread) {
            n.unread = false;
            changed = true;
        }
    });
    if (changed) {
        saveData(data);
        updateNotificationsDropdown();
    }
}

// Show profile modal
function showProfile() {
    const user = getCurrentUser();
    if (!user) return;

    const modalHTML = `
        <div class="modal-overlay" id="profile-modal-overlay">
            <div class="modal modal-sm">
                <div class="modal-header">
                    <h3><i class="fas fa-user"></i> My Profile</h3>
                    <button class="modal-close" onclick="closeProfileModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Name</label>
                            <div class="fw-600">${escapeHtml(getUserDisplayName(user))}</div>
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <div>${escapeHtml(user.email || '—')}</div>
                        </div>
                        <div class="form-group">
                            <label>Role</label>
                            <div><span class="role-badge ${getRoleColorClass(user.role)}">${user.role}</span></div>
                        </div>
                        <div class="form-group">
                            <label>Last Login</label>
                            <div>${user.lastLogin || 'Current session'}</div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" onclick="closeProfileModal(); showChangePassword()">
                        <i class="fas fa-key"></i> Change Password
                    </button>
                    <button class="btn btn-outline" onclick="closeProfileModal()">Close</button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.insertAdjacentHTML('beforeend', modalHTML);

    setTimeout(() => {
        const overlay = document.getElementById('profile-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeProfileModal() {
    const overlay = document.getElementById('profile-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

// Show change password modal
function showChangePassword() {
    const modalHTML = `
        <div class="modal-overlay" id="change-password-modal-overlay">
            <div class="modal modal-sm">
                <div class="modal-header">
                    <h3><i class="fas fa-key"></i> Change Password</h3>
                    <button class="modal-close" onclick="closeChangePasswordModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="change-password-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-lock"></i> Update Password</h4>
                            <div class="form-group">
                                <label for="current-password">Current Password</label>
                                <input type="password" id="current-password" name="currentPassword" required placeholder="Enter current password">
                            </div>
                            <div class="form-group">
                                <label for="new-password">New Password</label>
                                <input type="password" id="new-password" name="newPassword" required minlength="6" placeholder="Enter new password">
                            </div>
                            <div class="form-group">
                                <label for="confirm-password">Confirm New Password</label>
                                <input type="password" id="confirm-password" name="confirmPassword" required minlength="6" placeholder="Confirm new password">
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeChangePasswordModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="savePasswordChange()">
                        <i class="fas fa-save"></i> Update Password
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.insertAdjacentHTML('beforeend', modalHTML);

    setTimeout(() => {
        const overlay = document.getElementById('change-password-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeChangePasswordModal() {
    const overlay = document.getElementById('change-password-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

async function savePasswordChange() {
    const currentPassword = document.getElementById('current-password')?.value;
    const newPassword = document.getElementById('new-password')?.value;
    const confirmPassword = document.getElementById('confirm-password')?.value;
    const user = getCurrentUser();

    if (!currentPassword || !newPassword || !confirmPassword) {
        showToast('Please fill in all fields', 'error');
        return;
    }

    if (!user || user.role === 'guest') {
        showToast('Guest accounts cannot change their password.', 'error');
        return;
    }

    const data = getData();
    const storedUser = data.users.find(item => item.id === user.id);
    if (!storedUser) {
        showToast('Your account could not be loaded. Sign in again.', 'error');
        return;
    }

    const check = await verifyCredentials(storedUser.email, currentPassword);
    if (!check.success) {
        showToast('Your current password is incorrect.', 'error');
        return;
    }

    if (newPassword !== confirmPassword) {
        showToast('New passwords do not match', 'error');
        return;
    }

    if (newPassword.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }

    if (newPassword === currentPassword) {
        showToast('Choose a password that is different from the current one.', 'error');
        return;
    }

    storedUser.password = newPassword;
    saveData(data);
    showToast('Password changed successfully', 'success');
    closeChangePasswordModal();
}