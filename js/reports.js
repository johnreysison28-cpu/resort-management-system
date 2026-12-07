/* ========================================
   REPORTS MODULE
   ======================================== */

// Current report data
let currentReportData = null;
let currentReportType = null;

// Initialize reports page
function initReports() {
    // Reports page is mostly static - buttons trigger report generation
}

// Generate report
function generateReport(reportType) {
    currentReportType = reportType;
    const dateRange = 'month'; // Default to monthly

    showToast(`Generating ${getReportTitle(reportType)}...`, 'info');

    // Simulate loading
    const reportPreview = document.getElementById('report-preview');
    const reportContent = document.getElementById('report-content');
    const reportTitle = document.getElementById('report-title');

    if (!reportPreview || !reportContent || !reportTitle) return;

    reportTitle.textContent = getReportTitle(reportType);
    reportContent.innerHTML = `
        <div class="card" style="padding: var(--space-10); text-align: center;">
            <div class="skeleton skeleton-title" style="margin: 0 auto var(--space-3); width: 40%;"></div>
            <p style="color: var(--gray-500);">Generating report...</p>
        </div>
    `;
    reportPreview.style.display = 'block';

    // Generate report data
    setTimeout(() => {
        const data = generateReportData(reportType, dateRange);
        currentReportData = data;
        renderReport(reportType, data);
    }, 500);
}

// Get report title
function getReportTitle(reportType) {
    const titles = {
        'daily-reservations': 'Daily Reservations Report',
        'weekly-reservations': 'Weekly Reservations Report',
        'monthly-reservations': 'Monthly Reservations Report',
        'cancelled-reservations': 'Cancelled Reservations Report',
        'confirmed-reservations': 'Confirmed Reservations Report',
        'room-availability': 'Room Availability Report',
        'room-occupancy': 'Room Occupancy Report',
        'room-usage': 'Room Usage History Report',
        'room-maintenance': 'Room Maintenance Report',
        'guest-info': 'Guest Information Report',
        'guest-checkin': 'Guest Check-in History Report',
        'guest-checkout': 'Guest Check-out History Report',
        'daily-revenue': 'Daily Revenue Report',
        'weekly-revenue': 'Weekly Revenue Report',
        'monthly-revenue': 'Monthly Revenue Report',
        'annual-revenue': 'Annual Revenue Report',
        'payment-history': 'Payment History Report',
        'outstanding-balances': 'Outstanding Balances Report',
        'down-payments': 'Down Payments Report',
        'refunds': 'Refunds Report',
        'restaurant-sales': 'Restaurant Sales Report',
        'bar-sales': 'Bar Sales Report',
        'souvenir-sales': 'Souvenir Shop Sales Report',
        'product-sales': 'Product Sales Summary Report',
        'inventory-report': 'Inventory Report'
    };
    return titles[reportType] || 'Report';
}

// Render report
function renderReport(reportType, data) {
    const reportContent = document.getElementById('report-content');
    if (!reportContent) return;

    let html = '';

    const resortName = getResortName();
    const generatedAt = formatDateTime(new Date().toISOString());

    // Report header
    html += `
        <div class="report-header" style="text-align: center; margin-bottom: 20px; border-bottom: 2px solid var(--primary); padding-bottom: 15px;">
            <h2 style="color: var(--primary); margin: 0;">${resortName}</h2>
            <p style="margin: 5px 0; color: var(--gray-600);">${getReportTitle(reportType)}</p>
            <p style="margin: 0; font-size: 0.85rem; color: var(--gray-500);">Generated: ${generatedAt} | Prepared by: ${getCurrentUser()?.name || 'User'}</p>
        </div>
    `;

    // Report content based on type
    switch (reportType) {
        case 'daily-revenue':
        case 'weekly-revenue':
        case 'monthly-revenue':
            html += renderRevenueReport(data);
            break;
        case 'annual-revenue':
            html += renderAnnualRevenueReport(data);
            break;
        case 'daily-reservations':
        case 'weekly-reservations':
        case 'monthly-reservations':
            html += renderReservationsReport(data);
            break;
        case 'cancelled-reservations':
            html += renderCancelledReservationsReport(data);
            break;
        case 'confirmed-reservations':
            html += renderConfirmedReservationsReport(data);
            break;
        case 'room-availability':
            html += renderRoomAvailabilityReport(data);
            break;
        case 'room-occupancy':
            html += renderRoomOccupancyReport(data);
            break;
        case 'room-usage':
            html += renderRoomUsageReport(data);
            break;
        case 'room-maintenance':
            html += renderRoomMaintenanceReport(data);
            break;
        case 'guest-info':
            html += renderGuestInfoReport(data);
            break;
        case 'guest-checkin':
            html += renderGuestCheckInReport(data);
            break;
        case 'guest-checkout':
            html += renderGuestCheckOutReport(data);
            break;
        case 'payment-history':
            html += renderPaymentHistoryReport(data);
            break;
        case 'outstanding-balances':
            html += renderOutstandingBalancesReport(data);
            break;
        case 'down-payments':
            html += renderDownPaymentsReport(data);
            break;
        case 'refunds':
            html += renderRefundsReport(data);
            break;
        case 'restaurant-sales':
            html += renderRestaurantSalesReport(data);
            break;
        case 'bar-sales':
            html += renderBarSalesReport(data);
            break;
        case 'souvenir-sales':
            html += renderSouvenirSalesReport(data);
            break;
        case 'product-sales':
            html += renderProductSalesReport(data);
            break;
        case 'inventory-report':
            html += renderInventoryReport(data);
            break;
        default:
            html += '<p>Report type not implemented yet.</p>';
    }

    reportContent.innerHTML = html;
}

// Render revenue report
function renderRevenueReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${formatPHP(data.totalRevenue)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Revenue</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--success);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${formatPHP(data.byDepartment.accommodation)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Accommodation</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--info);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--info);">${formatPHP(data.byDepartment.restaurant)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Restaurant</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--accent);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${formatPHP(data.byDepartment.bar)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Bar</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--secondary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--secondary);">${formatPHP(data.byDepartment.souvenir)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Souvenir Shop</div>
            </div>
        </div>
    `;

    html += `
        <div class="report-section">
            <h3 style="margin-bottom: 10px; color: var(--gray-800);">Transaction Counts</h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">
                <div class="card" style="padding: 10px; text-align: center;">
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--primary);">${data.reservationCount}</div>
                    <div style="font-size: 0.8rem; color: var(--gray-500);">Reservations</div>
                </div>
                <div class="card" style="padding: 10px; text-align: center;">
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--success);">${data.restaurantCount}</div>
                    <div style="font-size: 0.8rem; color: var(--gray-500);">Restaurant Orders</div>
                </div>
                <div class="card" style="padding: 10px; text-align: center;">
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--info);">${data.barCount}</div>
                    <div style="font-size: 0.8rem; color: var(--gray-500);">Bar Orders</div>
                </div>
                <div class="card" style="padding: 10px; text-align: center;">
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--warning);">${data.souvenirCount}</div>
                    <div style="font-size: 0.8rem; color: var(--gray-500);">Souvenir Sales</div>
                </div>
            </div>
        </div>
    `;

    html += `<div style="margin-top: 20px; padding: 10px; background: var(--gray-50); border-radius: 8px; font-size: 0.85rem; color: var(--gray-600);">
        Period: ${data.dateRange}
    </div>`;

    return html;
}

// Render annual revenue report
function renderAnnualRevenueReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="margin-bottom: 20px; text-align: center;">
            <h3 style="color: var(--gray-800);">${data.year} Annual Revenue: ${formatPHP(data.totalRevenue)}</h3>
        </div>
    `;

    if (data.data && data.data.length > 0) {
        html += `
            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Month</th>
                            <th>Total Revenue</th>
                            <th>Accommodation</th>
                            <th>Restaurant</th>
                            <th>Bar</th>
                            <th>Souvenir</th>
                            <th>Reservations</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        data.data.forEach(month => {
            html += `
                <tr>
                    <td>${month.month}</td>
                    <td>${formatPHP(month.totalRevenue)}</td>
                    <td>${formatPHP(month.accommodation)}</td>
                    <td>${formatPHP(month.restaurant)}</td>
                    <td>${formatPHP(month.bar)}</td>
                    <td>${formatPHP(month.souvenir)}</td>
                    <td>${month.reservationCount}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>
        `;
    }

    return html;
}

// Render reservations report
function renderReservationsReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.totalReservations}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Reservations</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--success);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${formatPHP(data.totalDownPayments)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Down Payments</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--warning);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--warning);">${formatPHP(data.averageDownPayment)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Avg Down Payment</div>
            </div>
        </div>
    `;

    html += `
        <div class="report-section" style="margin-bottom: 20px;">
            <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Status</h3>
            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Status</th>
                            <th>Count</th>
                        </tr>
                    </thead>
                    <tbody>
    `;

    Object.entries(data.byStatus).forEach(([status, count]) => {
        html += `
            <tr>
                <td><span class="status-badge status-${status}">${status.charAt(0).toUpperCase() + status.slice(1)}</span></td>
                <td>${count}</td>
            </tr>
        `;
    });

    html += `
                    </tbody>
                </table>
            </div>
        </div>
    `;

    if (data.byRoomType) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Room Type</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Room Type</th>
                                <th>Count</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byRoomType).forEach(([type, count]) => {
            html += `
                <tr>
                    <td>${formatRoomType(type)}</td>
                    <td>${count}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>
        </div>
        `;
    }

    if (data.byCategory) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Category</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Category</th>
                                <th>Count</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byCategory).forEach(([cat, count]) => {
            html += `
                <tr>
                    <td>${cat === 'ac' ? 'Air-Conditioned' : 'Non-AC'}</td>
                    <td>${count}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>
        </div>
        `;
    }

    if (data.byDayOfWeek) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Day of Week</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Day</th>
                                <th>Reservations</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${Object.entries(data.byDayOfWeek).map(([day, count]) => `
                                <tr><td>${day}</td><td>${count}</td></tr>
                            `).join('') || '<tr><td colspan="2">No reservations in this period.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.byWeek) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Week</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Week</th>
                                <th>Reservations</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${Object.entries(data.byWeek).map(([week, count]) => `
                                <tr><td>${week}</td><td>${count}</td></tr>
                            `).join('') || '<tr><td colspan="2">No reservations in this period.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    html += `<div style="margin-top: 20px; padding: 10px; background: var(--gray-50); border-radius: 8px; font-size: 0.85rem; color: var(--gray-600);">
        Period: ${data.dateRange}
    </div>`;

    return html;
}

// Render cancelled reservations report
function renderCancelledReservationsReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--danger);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--danger);">${data.totalCancelled}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Cancelled</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--warning);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--warning);">${formatPHP(data.totalDepositsLost)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Deposits Lost</div>
            </div>
        </div>
    `;

    if (data.byReason) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Cancellation Reasons</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Reason</th>
                                <th>Count</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byReason).forEach(([reason, count]) => {
            html += `
                <tr>
                    <td>${reason}</td>
                    <td>${count}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.byRoomType) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Room Type</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Room Type</th>
                                <th>Count</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byRoomType).forEach(([type, count]) => {
            html += `
                <tr>
                    <td>${formatRoomType(type)}</td>
                    <td>${count}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    html += `<div style="margin-top: 20px; padding: 10px; background: var(--gray-50); border-radius: 8px; font-size: 0.85rem; color: var(--gray-600);">
        Period: ${data.dateRange}
    </div>`;

    return html;
}

// Render confirmed reservations report
function renderConfirmedReservationsReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--success);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${data.totalConfirmed}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Confirmed</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${formatPHP(data.totalEstimatedCost)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Estimated Cost</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--success);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${formatPHP(data.totalDeposits)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Deposits</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--warning);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--warning);">${formatPHP(data.remainingBalance)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Remaining Balance</div>
            </div>
        </div>
    `;

    if (data.byRoomType) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Room Type</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Room Type</th>
                                <th>Count</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byRoomType).forEach(([type, count]) => {
            html += `
                <tr>
                    <td>${formatRoomType(type)}</td>
                    <td>${count}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    html += `<div style="margin-top: 20px; padding: 10px; background: var(--gray-50); border-radius: 8px; font-size: 0.85rem; color: var(--gray-600);">
        Period: ${data.dateRange}
    </div>`;

    return html;
}

// Render room availability report
function renderRoomAvailabilityReport(data) {
    let html = '';

    const occupancyRate = data.occupancyRate || 0;

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.totalRooms}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Rooms</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--success);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${data.available}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Available</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--warning);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--warning);">${data.reserved}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Reserved</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--info);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--info);">${data.occupied}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Occupied</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--gray-400);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--gray-400);">${data.maintenance}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Maintenance</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--accent);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${data.cleaning}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Cleaning</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--accent);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${occupancyRate}%</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Occupancy Rate</div>
            </div>
        </div>
    `;

    return html;
}

// Render room occupancy report
function renderRoomOccupancyReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="margin-bottom: 20px; text-align: center;">
            <h3 style="color: var(--gray-800);">Overall Occupancy Rate: ${data.overallOccupancy}%</h3>
        </div>
    `;

    if (data.byCategory) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Occupancy by Category</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Category</th>
                                <th>Total Rooms</th>
                                <th>Occupied</th>
                                <th>Occupancy Rate</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byCategory).forEach(([cat, stats]) => {
            const occupancy = stats.total > 0 ? Math.round((stats.available / stats.total) * 100) : 0;
            html += `
                <tr>
                    <td>${cat === 'ac' ? 'Air-Conditioned' : 'Non-AC'}</td>
                    <td>${stats.total}</td>
                    <td>${stats.available}</td>
                    <td>${occupancy}%</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.byType) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Occupancy by Room Type</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Room Type</th>
                                <th>Total Rooms</th>
                                <th>Occupied</th>
                                <th>Occupancy Rate</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byType).forEach(([type, stats]) => {
            const occupancy = stats.total > 0 ? Math.round((stats.occupied / stats.total) * 100) : 0;
            html += `
                <tr>
                    <td>${formatRoomType(type)}</td>
                    <td>${stats.total}</td>
                    <td>${stats.occupied}</td>
                    <td>${occupancy}%</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render room usage report
function renderRoomUsageReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.totalCheckIns}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Check-ins</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--success);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${data.averageNightsPerRoom}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Avg Nights/Room</div>
            </div>
        </div>
    `;

    if (data.byRoom) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Room Usage Details</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Room</th>
                                <th>Total Nights</th>
                                <th>Total Guests</th>
                                <th>Check-in Count</th>
                                <th>Last Check-in</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byRoom).forEach(([room, stats]) => {
            html += `
                <tr>
                    <td>${room}</td>
                    <td>${stats.totalNights}</td>
                    <td>${stats.totalGuests}</td>
                    <td>${stats.checkInCount}</td>
                    <td>${stats.lastCheckIn ? formatDateTime(stats.lastCheckIn) : '—'}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render room maintenance report
function renderRoomMaintenanceReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.totalRooms}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Rooms</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--success);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${data.maintenanceByType.available}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Available</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--warning);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--warning);">${data.maintenanceByType.reserved}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Reserved</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--info);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--info);">${data.maintenanceByType.occupied}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Occupied</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--gray-400);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--gray-400);">${data.maintenanceByType.maintenance}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Maintenance</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--accent);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${data.maintenanceByType.cleaning}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Cleaning</div>
            </div>
        </div>
    `;

    html += `
        <div class="report-section" style="margin-bottom: 20px;">
            <h3 style="margin-bottom: 10px; color: var(--gray-800);">Housekeeping Statistics</h3>
            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Metric</th>
                            <th>Count</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr><td>Total Tasks</td><td>${data.housekeepingStats.totalTasks}</td></tr>
                        <tr><td>Completed</td><td>${data.housekeepingStats.completed}</td></tr>
                        <tr><td>In Progress</td><td>${data.housekeepingStats.inProgress}</td></tr>
                        <tr><td>Pending</td><td>${data.housekeepingStats.pending}</td></tr>
                        <tr><td>Inspected</td><td>${data.housekeepingStats.inspected}</td></tr>
                        <tr><td style="color: var(--danger);">Overdue Tasks</td><td style="color: var(--danger);">${data.overdueTasks}</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    return html;
}

// Render guest info report
function renderGuestInfoReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="margin-bottom: 20px; text-align: center;">
            <h3 style="color: var(--gray-800);">Total Guests: ${data.totalGuests}</h3>
        </div>
    `;

    if (data.guests && data.guests.length > 0) {
        html += `
            <div class="report-section">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Guest List</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>ID Type</th>
                                <th>ID Number</th>
                                <th>Total Stays</th>
                                <th>Last Stay</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        data.guests.forEach(guest => {
            html += `
                <tr>
                    <td>${guest.id}</td>
                    <td>${guest.name}</td>
                    <td>${guest.email}</td>
                    <td>${guest.phone}</td>
                    <td>${guest.idType}</td>
                    <td>${guest.idNumber}</td>
                    <td>${guest.totalStays}</td>
                    <td>${guest.lastStay ? formatDateShort(guest.lastStay) : '—'}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render guest check-in report
function renderGuestCheckInReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="margin-bottom: 20px; text-align: center;">
            <h3 style="color: var(--gray-800);">Total Check-ins: ${data.totalCheckIns}</h3>
        </div>
    `;

    if (data.byRoom) {
        html += `
            <div class="report-section">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Check-ins by Room</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Room</th>
                                <th>Guest</th>
                                <th>Check-in</th>
                                <th>Guests</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byRoom).forEach(([room, checkins]) => {
            checkins.forEach(c => {
                html += `
                    <tr>
                        <td>${room}</td>
                        <td>${c.guest}</td>
                        <td>${formatDateTime(c.checkIn)}</td>
                        <td>${c.guests}</td>
                        <td><span class="status-badge status-${c.status}">${c.status}</span></td>
                    </tr>
                `;
            });
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render guest check-out report
function renderGuestCheckOutReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="margin-bottom: 20px; text-align: center;">
            <h3 style="color: var(--gray-800);">Total Check-outs: ${data.totalCheckOuts}</h3>
        </div>
    `;

    if (data.byGuest) {
        html += `
            <div class="report-section">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Check-outs by Guest</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Guest</th>
                                <th>Reference</th>
                                <th>Check-in</th>
                                <th>Check-out</th>
                                <th>Total Cost</th>
                                <th>Down Payment</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byGuest).forEach(([guest, checkouts]) => {
            checkouts.forEach(c => {
                html += `
                    <tr>
                        <td>${guest}</td>
                        <td>${c.ref}</td>
                        <td>${formatDateShort(c.checkIn)}</td>
                        <td>${formatDateShort(c.checkOut)}</td>
                        <td>${formatPHP(c.totalCost)}</td>
                        <td>${formatPHP(c.downPayment)}</td>
                        <td><span class="status-badge status-${c.status}">${c.status}</span></td>
                    </tr>
                `;
            });
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render payment history report
function renderPaymentHistoryReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.totalPayments}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Payments</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--success);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${formatPHP(data.totalCollected)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Collected</div>
            </div>
        </div>
    `;

    if (data.byMethod) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Payment Method</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Method</th>
                                <th>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byMethod).forEach(([method, amount]) => {
            html += `
                <tr>
                    <td>${method.charAt(0).toUpperCase() + method.slice(1)}</td>
                    <td>${formatPHP(amount)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.byType) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Payment Type</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Type</th>
                                <th>Count</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byType).forEach(([type, payments]) => {
            html += `
                <tr>
                    <td>${type.charAt(0).toUpperCase() + type.slice(1)}</td>
                    <td>${payments.length}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render outstanding balances report
function renderOutstandingBalancesReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--danger);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--danger);">${formatPHP(data.totalOutstanding)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Outstanding</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.totalGuestsWithBalance}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Guests with Balance</div>
            </div>
        </div>
    `;

    if (data.byRoom && data.byRoom.length > 0) {
        html += `
            <div class="report-section">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Outstanding Balances by Room</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Room</th>
                                <th>Guest</th>
                                <th>Outstanding</th>
                                <th>Total Charges</th>
                                <th>Total Payments</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        data.byRoom.forEach(room => {
            html += `
                <tr>
                    <td>${room.roomId}</td>
                    <td>${room.guestName}</td>
                    <td class="text-danger fw-600">${formatPHP(room.outstandingBalance)}</td>
                    <td>${formatPHP(room.totalCharges)}</td>
                    <td class="text-success">${formatPHP(room.totalPayments)}</td>
                    <td><span class="status-badge status-${room.status}">${room.status}</span></td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render down payments report
function renderDownPaymentsReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${formatPHP(data.totalDownPayments)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Down Payments</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--success);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${formatPHP(data.averageDownPayment)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Avg Down Payment</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--info);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--info);">${data.totalReservations}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Reservations</div>
            </div>
        </div>
    `;

    if (data.byStatus) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Down Payments by Status</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Status</th>
                                <th>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byStatus).forEach(([status, amount]) => {
            html += `
                <tr>
                    <td><span class="status-badge status-${status}">${status.charAt(0).toUpperCase() + status.slice(1)}</span></td>
                    <td>${formatPHP(amount)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render refunds report
function renderRefundsReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--danger);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--danger);">${formatPHP(data.totalRefunded)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Refunded</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--warning);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--warning);">${data.totalRefunds}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Refund Count</div>
            </div>
        </div>
    `;

    if (data.byGuest) {
        html += `
            <div class="report-section">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Refunds by Guest</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Guest</th>
                                <th>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byGuest).forEach(([guest, amount]) => {
            html += `
                <tr>
                    <td>${guest}</td>
                    <td>${formatPHP(amount)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render restaurant sales report
function renderRestaurantSalesReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--info);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--info);">${formatPHP(data.totalSales)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Sales</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.orderCount}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Orders</div>
            </div>
        </div>
    `;

    if (data.byDay) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Sales by Day</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Day</th>
                                <th>Sales</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        dayOrder.forEach(day => {
            if (data.byDay[day] !== undefined) {
                html += `
                    <tr>
                        <td>${day}</td>
                        <td>${formatPHP(data.byDay[day])}</td>
                    </tr>
                `;
            }
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.byPayment) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Payment Type</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Payment Type</th>
                                <th>Sales</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byPayment).forEach(([type, sales]) => {
            html += `
                <tr>
                    <td>${type === 'room' ? 'Charge to Room' : 'Immediate'}</td>
                    <td>${formatPHP(sales)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.topItems && data.topItems.length > 0) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Top Selling Items</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th>Sales</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        data.topItems.forEach(item => {
            html += `
                <tr>
                    <td>${item.name}</td>
                    <td>${formatPHP(item.sales)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render bar sales report
function renderBarSalesReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--accent);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${formatPHP(data.totalSales)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Sales</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.orderCount}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Orders</div>
            </div>
        </div>
    `;

    if (data.byDay) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Sales by Day</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Day</th>
                                <th>Sales</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        dayOrder.forEach(day => {
            if (data.byDay[day] !== undefined) {
                html += `
                    <tr>
                        <td>${day}</td>
                        <td>${formatPHP(data.byDay[day])}</td>
                    </tr>
                `;
            }
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.byPayment) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Payment Type</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Payment Type</th>
                                <th>Sales</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byPayment).forEach(([type, sales]) => {
            html += `
                <tr>
                    <td>${type === 'room' ? 'Charge to Room' : 'Immediate'}</td>
                    <td>${formatPHP(sales)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.topDrinks && data.topDrinks.length > 0) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Top Selling Drinks</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Drink</th>
                                <th>Sales</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        data.topDrinks.forEach(item => {
            html += `
                <tr>
                    <td>${item.name}</td>
                    <td>${formatPHP(item.sales)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render souvenir sales report
function renderSouvenirSalesReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--secondary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--secondary);">${formatPHP(data.totalSales)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Sales</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.orderCount}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Orders</div>
            </div>
        </div>
    `;

    if (data.byDay) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Sales by Day</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Day</th>
                                <th>Sales</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        dayOrder.forEach(day => {
            if (data.byDay[day] !== undefined) {
                html += `
                    <tr>
                        <td>${day}</td>
                        <td>${formatPHP(data.byDay[day])}</td>
                    </tr>
                `;
            }
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.byPayment) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">By Payment Type</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Payment Type</th>
                                <th>Sales</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byPayment).forEach(([type, sales]) => {
            html += `
                <tr>
                    <td>${type === 'room' ? 'Charge to Room' : 'Immediate'}</td>
                    <td>${formatPHP(sales)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.topProducts && data.topProducts.length > 0) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Top Selling Products</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Sales</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        data.topProducts.forEach(item => {
            html += `
                <tr>
                    <td>${item.name}</td>
                    <td>${formatPHP(item.sales)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render product sales report
function renderProductSalesReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${formatPHP(data.totalSales)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Combined Sales</div>
            </div>
        </div>
    `;

    if (data.byDepartment) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Sales by Department</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Department</th>
                                <th>Sales</th>
                                <th>Percentage</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.entries(data.byDepartment).forEach(([dept, sales]) => {
            const percentage = data.totalSales > 0 ? ((sales / data.totalSales) * 100).toFixed(1) : 0;
            html += `
                <tr>
                    <td>${dept.charAt(0).toUpperCase() + dept.slice(1)}</td>
                    <td>${formatPHP(sales)}</td>
                    <td>${percentage}%</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Render inventory report
function renderInventoryReport(data) {
    let html = '';

    html += `
        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--primary);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.totalItems}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Items</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--success);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${formatPHP(data.totalValue)}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Total Value</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--warning);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--warning);">${data.lowStockCount}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Low Stock Items</div>
            </div>
            <div class="card" style="padding: 15px; text-align: center; border-left: 4px solid var(--danger);">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--danger);">${data.outOfStockCount}</div>
                <div style="font-size: 0.85rem; color: var(--gray-500);">Out of Stock</div>
            </div>
        </div>
    `;

    if (data.lowStockItems && data.lowStockItems.length > 0) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Low Stock Items</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th>Department</th>
                                <th>Current Stock</th>
                                <th>Min Stock</th>
                                <th>Unit Cost</th>
                                <th>Value</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        data.lowStockItems.forEach(item => {
            html += `
                <tr>
                    <td>${item.name}</td>
                    <td>${item.department.charAt(0).toUpperCase() + item.department.slice(1)}</td>
                    <td class="text-warning fw-600">${item.currentStock}</td>
                    <td>${item.minStock}</td>
                    <td>${formatPHP(item.unitCost)}</td>
                    <td>${formatPHP(item.value)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    if (data.outOfStockItems && data.outOfStockItems.length > 0) {
        html += `
            <div class="report-section" style="margin-bottom: 20px;">
                <h3 style="margin-bottom: 10px; color: var(--gray-800);">Out of Stock Items</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th>Department</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        data.outOfStockItems.forEach(item => {
            html += `
                <tr>
                    <td>${item.name}</td>
                    <td>${item.department.charAt(0).toUpperCase() + item.department.slice(1)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    return html;
}

// Export report as CSV
function exportReportCSV() {
    if (!currentReportData || !currentReportType) {
        showToast('No report data to export', 'warning');
        return;
    }

    const reportContent = document.getElementById('report-content');
    const reportTitle = document.getElementById('report-title')?.textContent || getReportTitle(currentReportType);
    if (!reportContent) return;

    const rows = [[reportTitle], ['Generated', formatDateTime(new Date().toISOString())], []];

    // Summary cards are the only content in some reports.
    const summaryCards = [...reportContent.querySelectorAll('.report-summary .card')];
    if (summaryCards.length) {
        rows.push(['Summary', 'Value']);
        summaryCards.forEach(card => {
            const value = card.querySelector('div')?.textContent.trim() || '';
            const label = card.querySelectorAll('div')[1]?.textContent.trim() || '';
            rows.push([label, value]);
        });
    }

    // Each section heading followed by its table rows.
    reportContent.querySelectorAll('.report-section').forEach(section => {
        const heading = section.querySelector('h3')?.textContent.trim();
        if (heading) rows.push([], [heading]);
        section.querySelectorAll('table').forEach(table => {
            table.querySelectorAll('tr').forEach(tr => {
                const cells = [...tr.children].map(cell =>
                    cell.textContent.trim().replace(/\s+/g, ' ')
                );
                if (cells.length) rows.push(cells);
            });
        });
    });

    // Fallback for reports without cards or tables.
    if (rows.length <= 3) {
        reportContent.innerText.split('\n')
            .map(line => line.trim())
            .filter(Boolean)
            .forEach(line => rows.push([line]));
    }

    const csv = rows.map(row => row
        .map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ).join('\r\n');

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `${reportTitle.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '')}_${new Date().toISOString().split('T')[0]}.csv`;
    link.href = url;
    link.download = filename;
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast('Report exported as CSV', 'success');
}

// Export report as PDF
async function exportReportPDF() {
    if (!currentReportData || !currentReportType) {
        showToast('No report data to export', 'warning');
        return;
    }
    try { await loadLibrary('jspdf'); } catch (e) { showToast(e.message, 'error'); return; }

    const reportContent = document.getElementById('report-content');
    const reportTitle = document.getElementById('report-title')?.textContent || 'Report';

    if (!reportContent) return;

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Add title
    doc.setFontSize(18);
    doc.setTextColor(30, 111, 92);
    doc.text(getResortName(), 14, 20);
    doc.setFontSize(14);
    doc.text(reportTitle, 14, 30);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${formatDateTime(new Date().toISOString())}`, 14, 38);

    // Add content - simple text extraction
    const text = reportContent.innerText || reportContent.textContent;
    const lines = doc.splitTextToSize(text, 180);
    doc.text(lines, 14, 50);

    doc.save(`${reportTitle.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);
    showToast('Report exported as PDF', 'success');
}

// Print report
function printReport() {
    const reportContent = document.getElementById('report-content');
    const reportTitle = document.getElementById('report-title')?.textContent || 'Report';

    if (!reportContent) return;

    const printWindow = window.open('', '', 'height=800,width=900');
    printWindow.document.write(`
        <html>
        <head>
            <title>${reportTitle}</title>
            <style>
                body { font-family: 'Inter', sans-serif; padding: 20px; }
                .report-header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid var(--primary); padding-bottom: 15px; }
                .report-header h2 { color: var(--primary); margin: 0; }
                .report-section { margin-bottom: 30px; }
                .report-section h3 { color: var(--gray-800); margin-bottom: 10px; }
                table { width: 100%; border-collapse: collapse; margin: 15px 0; }
                th, td { padding: 8px; border: 1px solid #ddd; text-align: left; }
                th { background: var(--gray-50); font-weight: 600; }
                .text-right { text-align: right; }
                .text-center { text-align: center; }
                .status-badge { display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 0.7rem; font-weight: 600; }
                .fw-600 { font-weight: 600; }
                .text-primary { color: var(--primary); }
                .text-success { color: var(--success); }
                .text-warning { color: var(--warning); }
                .text-danger { color: var(--danger); }
                .fw-bold { font-weight: bold; }
            </style>
        </head>
        <body>
            <div class="report-header">
                <h2>${escapeHtml(getResortName())}</h2>
                <p>${reportTitle}</p>
                <p style="font-size: 12px; color: #666;">Generated: ${formatDateTime(new Date().toISOString())} | Prepared by: ${getCurrentUser()?.name || 'User'}</p>
            </div>
            ${reportContent.innerHTML}
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}