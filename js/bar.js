/* ========================================
   BAR MANAGEMENT MODULE
   ======================================== */

// Global state
let currentBeverageFilter = {
    category: '',
    search: ''
};

// Initialize bar page
function initBar() {
    loadBeverages();
    loadBarOrders();
    setupBeverageFilters();
    setupBeverageModal();
}

// Load beverages
function loadBeverages() {
    const data = getData();
    let beverages = data.beverages;

    // Apply filters
    beverages = beverages.filter(bev => {
        if (currentBeverageFilter.category && bev.category !== currentBeverageFilter.category) return false;
        if (currentBeverageFilter.search) {
            const search = currentBeverageFilter.search.toLowerCase();
            if (!bev.name.toLowerCase().includes(search) &&
                !bev.category.toLowerCase().includes(search)) {
                return false;
            }
        }
        return true;
    });

    const tbody = document.getElementById('beverages-tbody');
    if (!tbody) return;

    tbody.innerHTML = beverages.map(bev => {
        const stockStatus = bev.stock <= bev.minStock && bev.stock > 0 ? 'low' : (bev.stock === 0 ? 'out' : 'ok');
        const statusClass = stockStatus === 'low' ? 'warning' : (stockStatus === 'out' ? 'danger' : 'success');

        return `
            <tr>
                <td>${bev.name}</td>
                <td>${bev.category}</td>
                <td>${formatPHP(bev.price)}</td>
                <td>
                    <span class="status-badge status-${statusClass}">${bev.stock}</span>
                    ${bev.stock <= bev.minStock && bev.stock > 0 ? ' <i class="fas fa-exclamation-triangle text-warning" title="Low stock"></i>' : ''}
                    ${bev.stock === 0 ? ' <i class="fas fa-times-circle text-danger" title="Out of stock"></i>' : ''}
                </td>
                <td><span class="status-badge status-${bev.status}">${bev.status}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn edit" title="Edit" onclick="openBeverageModal('${bev.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" title="Delete" onclick="deleteBeverage('${bev.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    // Update category filter dropdown
    updateBeverageCategoryFilter();
}

// Load bar orders
function loadBarOrders() {
    const data = getData();
    const orders = data.barOrders;

    const tbody = document.getElementById('bar-orders-tbody');
    if (!tbody) return;

    tbody.innerHTML = orders.map(order => `
        <tr>
            <td>${order.id}</td>
            <td>${orderGuestLabel(order)}</td>
            <td>
                ${order.items.map(item => `${item.name} ×${item.qty}`).join(', ')}
            </td>
            <td>${formatPHP(order.total)}</td>
            <td>${orderPaymentLabel(order)}</td>
            <td><span class="status-badge status-${order.status}">${order.status}</span></td>
            <td>${formatDateTime(order.time)}</td>
            <td>${staffOrderActions('bar', order)}</td>
        </tr>
    `).join('');
}

// Setup beverage filters
function setupBeverageFilters() {
    const categoryFilter = document.getElementById('beverage-category-filter');
    const searchInput = document.querySelector('#page-bar .search-input');

    if (categoryFilter) {
        categoryFilter.addEventListener('change', (e) => {
            currentBeverageFilter.category = e.target.value;
            loadBeverages();
        });
    }

    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentBeverageFilter.search = e.target.value;
                loadBeverages();
            }, 300);
        });
    }
}

// Update beverage category filter dropdown
function updateBeverageCategoryFilter() {
    const data = getData();
    const categoryFilter = document.getElementById('beverage-category-filter');
    if (!categoryFilter) return;

    const categories = [...new Set(data.beverages.map(bev => bev.category))].sort();
    const currentValue = categoryFilter.value;

    categoryFilter.innerHTML = '<option value="">All Categories</option>';
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categoryFilter.appendChild(option);
    });

    categoryFilter.value = currentValue;
}

// Setup beverage modal
function setupBeverageModal() {
    // Called when modal opens
}

// Open beverage modal
function openBeverageModal(bevId = null) {
    const isEdit = !!bevId;
    const data = getData();
    const bev = isEdit ? data.beverages.find(b => b.id === bevId) : null;
    const categories = [...new Set(data.beverages.map(b => b.category))].sort();

    const modalHTML = `
        <div class="modal-overlay" id="beverage-modal-overlay">
            <div class="modal modal-sm">
                <div class="modal-header">
                    <h3><i class="fas fa-wine-glass-alt"></i> ${isEdit ? 'Edit Beverage' : 'Add Beverage'}</h3>
                    <button class="modal-close" onclick="closeBeverageModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="beverage-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-info-circle"></i> Item Details</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="bev-name">Beverage Name *</label>
                                    <input type="text" id="bev-name" name="name" value="${bev?.name || ''}" required placeholder="e.g., San Miguel Pale Pilsen">
                                </div>
                                <div class="form-group">
                                    <label for="bev-category">Category *</label>
                                    <select id="bev-category" name="category" required>
                                        <option value="">Select category</option>
                                        ${categories.map(cat => `
                                            <option value="${cat}" ${bev?.category === cat ? 'selected' : ''}>${cat}</option>
                                        `).join('')}
                                        <option value="__new__">+ Add New Category</option>
                                    </select>
                                </div>
                                <div class="form-group" id="bev-new-category-group" style="display: none;">
                                    <label for="bev-new-category">New Category Name</label>
                                    <input type="text" id="bev-new-category" name="newCategory" placeholder="Enter new category">
                                </div>
                                <div class="form-group">
                                    <label for="bev-price">Price (₱) *</label>
                                    <input type="number" id="bev-price" name="price" value="${bev?.price || ''}" required min="0" step="1">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-boxes"></i> Inventory</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="bev-stock">Current Stock *</label>
                                    <input type="number" id="bev-stock" name="stock" value="${bev?.stock || 0}" required min="0">
                                </div>
                                <div class="form-group">
                                    <label for="bev-min-stock">Minimum Stock Level *</label>
                                    <input type="number" id="bev-min-stock" name="minStock" value="${bev?.minStock || 10}" required min="0">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-image"></i> Image</h4>
                            ${imageUploadFieldHTML({ value: bev?.image || '', icon: 'fa-wine-glass-alt', label: 'Beverage image' })}
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-toggle-on"></i> Status</h4>
                            <div class="form-group">
                                <label for="bev-status">Status</label>
                                <select id="bev-status" name="status">
                                    <option value="available" ${bev?.status === 'available' ? 'selected' : ''}>Available</option>
                                    <option value="unavailable" ${bev?.status === 'unavailable' ? 'selected' : ''}>Unavailable</option>
                                </select>
                            </div>
                        </div>

                        ${isEdit ? `<input type="hidden" name="id" value="${bev.id}">` : ''}
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeBeverageModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveBeverageFromModal()">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update Beverage' : 'Add Beverage'}
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    // Handle new category option
    document.getElementById('bev-category').addEventListener('change', (e) => {
        const newCategoryGroup = document.getElementById('bev-new-category-group');
        if (newCategoryGroup) {
            newCategoryGroup.style.display = e.target.value === '__new__' ? 'block' : 'none';
        }
    });

    setTimeout(() => {
        const overlay = document.getElementById('beverage-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeBeverageModal() {
    const overlay = document.getElementById('beverage-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function saveBeverageFromModal() {
    const form = document.getElementById('beverage-form');
    if (!form) return;

    const formData = new FormData(form);
    const bevId = formData.get('id');
    const name = formData.get('name');
    let category = formData.get('category');
    const newCategory = formData.get('newCategory');
    const price = safeParseFloat(formData.get('price'));
    const stock = safeParseInt(formData.get('stock'));
    const minStock = safeParseInt(formData.get('minStock'));
    const image = formData.get('image') || '';
    const status = formData.get('status');

    // Validate
    if (!name) {
        showToast('Beverage name is required', 'error');
        return;
    }

    if (category === '__new__') {
        if (!newCategory) {
            showToast('Please enter new category name', 'error');
            return;
        }
        category = newCategory;
    }

    if (!category) {
        showToast('Please select a category', 'error');
        return;
    }

    if (!price || price < 0) {
        showToast('Please enter a valid price', 'error');
        return;
    }

    const data = getData();

    if (bevId) {
        // Update existing
        const bevIndex = data.beverages.findIndex(b => b.id === bevId);
        if (bevIndex === -1) {
            showToast('Beverage not found', 'error');
            return;
        }
        data.beverages[bevIndex] = {
            ...data.beverages[bevIndex],
            name,
            category,
            price,
            stock,
            minStock,
            image,
            status
        };
        showToast('Beverage updated successfully', 'success');
    } else {
        // Add new
        data.beverages.push({
            id: `BV-${Date.now()}`,
            name,
            category,
            price,
            stock,
            minStock,
            image,
            status
        });
        showToast('Beverage added successfully', 'success');
    }

    saveData(data);
    closeBeverageModal();
    loadBeverages();
    updateBeverageCategoryFilter();
    updateLowStockBadge();
}

// Delete beverage
function deleteBeverage(bevId) {
    if (!confirm('Are you sure you want to delete this beverage?')) return;

    const data = getData();
    data.beverages = data.beverages.filter(b => b.id !== bevId);
    saveData(data);

    showToast('Beverage deleted', 'success');
    loadBeverages();
    updateBeverageCategoryFilter();
    updateLowStockBadge();
}

// Filter beverages
function filterBeverages() {
    currentBeverageFilter = {
        category: document.getElementById('beverage-category-filter')?.value || '',
        search: document.querySelector('#page-bar .search-input')?.value || ''
    };
    loadBeverages();
}

// Open bar order modal
function openBarOrderModal(roomId = null, guestName = null) {
    const data = getData();
    const beverages = data.beverages.filter(b => b.status === 'available' && b.stock > 0);
    const activeCheckins = data.checkins.filter(c => c.status === 'active');

    let selectedRoom = roomId;
    let selectedGuest = guestName;

    if (roomId) {
        const checkIn = activeCheckins.find(c => c.roomId === roomId);
        if (checkIn) {
            selectedGuest = checkIn.guestName;
        }
    }

    let orderItems = [];

    const modalHTML = `
        <div class="modal-overlay" id="bar-order-modal-overlay">
            <div class="modal modal-lg">
                <div class="modal-header">
                    <h3><i class="fas fa-wine-glass-alt"></i> New Bar Order</h3>
                    <button class="modal-close" onclick="closeBarOrderModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="bar-order-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-user"></i> Guest / Room</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="bar-order-room">Room Number *</label>
                                    <select id="bar-order-room" name="roomId" required onchange="prefillBarOrderGuest(this.value)">
                                        <option value="">Select room with active check-in</option>
                                        ${activeCheckins.map(c => `
                                            <option value="${c.roomId}" ${selectedRoom === c.roomId ? 'selected' : ''}>
                                                Room ${c.roomNumber} - ${c.guestName}
                                            </option>
                                        `).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="bar-order-guest">Guest Name</label>
                                    <input type="text" id="bar-order-guest" name="guestName" value="${selectedGuest || ''}" readonly>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-wine-glass-alt"></i> Order Items</h4>
                            <div id="bar-order-items-container">
                                <div class="order-item-row" style="display: flex; gap: 10px; align-items: flex-end;">
                                    <div class="form-group" style="flex: 3;">
                                        <label>Beverage *</label>
                                        <select class="order-item-select" name="itemId" required onchange="updateBarOrderItemPrice(this)">
                                            <option value="">Select beverage</option>
                                            ${beverages.map(b => `
                                                <option value="${b.id}" data-price="${b.price}" data-stock="${b.stock}">${b.name} - ${formatPHP(b.price)} (Stock: ${b.stock})</option>
                                            `).join('')}
                                        </select>
                                    </div>
                                    <div class="form-group" style="flex: 1;">
                                        <label>Qty *</label>
                                        <input type="number" class="order-item-qty" name="qty" value="1" min="1" max="50" onchange="updateBarOrderTotal()">
                                    </div>
                                    <div class="form-group" style="flex: 1;">
                                        <label>Price</label>
                                        <input type="text" class="order-item-price" name="price" readonly>
                                    </div>
                                    <div class="form-group" style="flex: 1;">
                                        <label>Subtotal</label>
                                        <input type="text" class="order-item-subtotal" name="subtotal" readonly>
                                    </div>
                                    <div class="form-group" style="flex: 0 0 50px;">
                                        <label>&nbsp;</label>
                                        <button type="button" class="btn btn-danger btn-sm" onclick="removeOrderItem(this)" title="Remove"><i class="fas fa-trash"></i></button>
                                    </div>
                                </div>
                            </div>
                            <button type="button" class="btn btn-outline" onclick="addBarOrderItem()" style="margin-top: 10px;">
                                <i class="fas fa-plus"></i> Add Item
                            </button>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-calculator"></i> Order Summary</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label>Subtotal</label>
                                    <div class="fw-600 text-primary" id="bar-order-subtotal" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label for="bar-order-discount">Discount (₱)</label>
                                    <input type="number" id="bar-order-discount" name="discount" value="0" min="0" step="1" onchange="updateBarOrderTotal()">
                                </div>
                                <div class="form-group">
                                    <label>Total</label>
                                    <div class="fw-600 text-success" id="bar-order-total" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-credit-card"></i> Payment</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="bar-order-payment-type">Payment Type *</label>
                                    <select id="bar-order-payment-type" name="paymentType" required>
                                        <option value="room">Charge to Room</option>
                                        <option value="immediate">Pay Immediately</option>
                                    </select>
                                </div>
                                <div class="form-group" id="bar-order-immediate-payment-group" style="display: none;">
                                    <label for="bar-order-payment-method">Payment Method</label>
                                    <select id="bar-order-payment-method" name="paymentMethod">
                                        <option value="cash">Cash</option>
                                        <option value="gcash">GCash</option>
                                        <option value="maya">Maya</option>
                                        <option value="bank">Bank Transfer</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div class="form-group" id="bar-order-payment-ref-group" style="display: none;">
                                    <label for="bar-order-payment-ref">Reference Number</label>
                                    <input type="text" id="bar-order-payment-ref" name="paymentRef" placeholder="Transaction reference">
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeBarOrderModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveBarOrder()">
                        <i class="fas fa-save"></i> Place Order
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    // Set up payment type change
    document.getElementById('bar-order-payment-type').addEventListener('change', (e) => {
        const immediateGroup = document.getElementById('bar-order-immediate-payment-group');
        const refGroup = document.getElementById('bar-order-payment-ref-group');
        if (immediateGroup) immediateGroup.style.display = e.target.value === 'immediate' ? 'block' : 'none';
        if (refGroup) refGroup.style.display = ['gcash', 'maya', 'bank'].includes(document.getElementById('bar-order-payment-method')?.value) ? 'block' : 'none';
    });

    // Set up payment method change
    document.getElementById('bar-order-payment-method').addEventListener('change', (e) => {
        const refGroup = document.getElementById('bar-order-payment-ref-group');
        if (refGroup) refGroup.style.display = ['gcash', 'maya', 'bank'].includes(e.target.value) ? 'block' : 'none';
    });

    setTimeout(() => {
        const overlay = document.getElementById('bar-order-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeBarOrderModal() {
    const overlay = document.getElementById('bar-order-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function prefillBarOrderGuest(roomId) {
    const data = getData();
    const checkIn = data.checkins.find(c => c.roomId === roomId && c.status === 'active');
    if (checkIn) {
        document.getElementById('bar-order-guest').value = checkIn.guestName;
    }
}

function addBarOrderItem() {
    const container = document.getElementById('bar-order-items-container');
    if (!container) return;

    const data = getData();
    const beverages = data.beverages.filter(b => b.status === 'available' && b.stock > 0);

    const itemRow = document.createElement('div');
    itemRow.className = 'order-item-row';
    itemRow.style.display = 'flex';
    itemRow.style.gap = '10px';
    itemRow.style.alignItems = 'flex-end';
    itemRow.innerHTML = `
        <div class="form-group" style="flex: 3;">
            <label>Beverage *</label>
            <select class="order-item-select" name="itemId" required onchange="updateBarOrderItemPrice(this)">
                <option value="">Select beverage</option>
                ${beverages.map(b => `
                    <option value="${b.id}" data-price="${b.price}" data-stock="${b.stock}">${b.name} - ${formatPHP(b.price)} (Stock: ${b.stock})</option>
                `).join('')}
            </select>
        </div>
        <div class="form-group" style="flex: 1;">
            <label>Qty *</label>
            <input type="number" class="order-item-qty" name="qty" value="1" min="1" max="50" onchange="updateBarOrderTotal()">
        </div>
        <div class="form-group" style="flex: 1;">
            <label>Price</label>
            <input type="text" class="order-item-price" name="price" readonly>
        </div>
        <div class="form-group" style="flex: 1;">
            <label>Subtotal</label>
            <input type="text" class="order-item-subtotal" name="subtotal" readonly>
        </div>
        <div class="form-group" style="flex: 0 0 50px;">
            <label>&nbsp;</label>
            <button type="button" class="btn btn-danger btn-sm" onclick="removeOrderItem(this)" title="Remove"><i class="fas fa-trash"></i></button>
        </div>
    `;

    container.appendChild(itemRow);
}

function updateBarOrderItemPrice(select) {
    const row = select.closest('.order-item-row');
    if (!row) return;

    const price = select.selectedOptions[0]?.dataset?.price || 0;
    const stock = select.selectedOptions[0]?.dataset?.stock || 0;
    const priceInput = row.querySelector('.order-item-price');
    const subtotalInput = row.querySelector('.order-item-subtotal');
    const qtyInput = row.querySelector('.order-item-qty');

    if (priceInput) priceInput.value = formatPHP(price);
    if (subtotalInput) subtotalInput.value = formatPHP(price * (qtyInput?.value || 1));

    // Check stock
    const qty = qtyInput?.value || 1;
    if (qty > stock) {
        showToast(`Warning: Only ${stock} units available in stock`, 'warning');
    }

    updateBarOrderTotal();
}

function updateBarOrderTotal() {
    const rows = document.querySelectorAll('#bar-order-items-container .order-item-row');
    let subtotal = 0;

    rows.forEach(row => {
        const subtotalInput = row.querySelector('.order-item-subtotal');
        if (subtotalInput && subtotalInput.value) {
            subtotal += parsePHP(subtotalInput.value);
        }
    });

    const discount = safeParseFloat(document.getElementById('bar-order-discount')?.value) || 0;
    const total = Math.max(0, subtotal - discount);

    document.getElementById('bar-order-subtotal').textContent = formatPHP(subtotal);
    document.getElementById('bar-order-total').textContent = formatPHP(total);
}

function saveBarOrder() {
    const form = document.getElementById('bar-order-form');
    if (!form) return;

    const formData = new FormData(form);
    const roomId = formData.get('roomId');
    const paymentType = formData.get('paymentType');
    const paymentMethod = formData.get('paymentMethod');
    const paymentRef = formData.get('paymentRef');
    const discount = safeParseFloat(formData.get('discount')) || 0;

    // Validate
    if (!roomId) {
        showToast('Please select a room', 'error');
        return;
    }

    // Collect order items
    const rows = document.querySelectorAll('#bar-order-items-container .order-item-row');
    const items = [];
    let subtotal = 0;

    rows.forEach(row => {
        const itemId = row.querySelector('.order-item-select')?.value;
        const qty = safeParseInt(row.querySelector('.order-item-qty')?.value) || 1;
        const price = safeParseFloat(row.querySelector('.order-item-price')?.value?.replace(/[₱,]/g, '')) || 0;
        const itemSubtotal = price * qty;

        if (!itemId) return;

        const data = getData();
        const item = data.beverages.find(b => b.id === itemId);
        if (!item) return;

        // Check stock
        if (qty > item.stock) {
            showToast(`Insufficient stock for ${item.name}. Available: ${item.stock}`, 'error');
            return;
        }

        items.push({
            name: item.name,
            qty,
            price
        });
        subtotal += itemSubtotal;
    });

    if (items.length === 0) {
        showToast('Please add at least one item', 'error');
        return;
    }

    const total = Math.max(0, subtotal - discount);

    // Get room info
    const room = getRoom(roomId);
    if (!room) {
        showToast('Invalid room', 'error');
        return;
    }

    const checkIn = getData().checkins.find(c => c.roomId === roomId && c.status === 'active');
    const guestName = checkIn?.guestName || 'Walk-in Guest';

    // Create order
    const order = {
        id: `ORD-B-${Date.now()}`,
        time: new Date().toISOString(),
        guestName,
        roomNumber: room.number,
        items,
        total,
        paymentType,
        status: 'completed'
    };

    const data = getData();
    data.barOrders.push(order);

    // Deduct stock
    items.forEach(item => {
        const beverage = data.beverages.find(b => b.name === item.name);
        if (beverage) {
            beverage.stock -= item.qty;
        }
    });

    // If charge to room, add to room account
    if (paymentType === 'room') {
        if (!data.roomAccounts[roomId]) {
            showToast('No active check-in for this room', 'error');
            return;
        }

        data.roomAccounts[roomId].charges.push({
            id: `CHG-${Date.now()}`,
            date: new Date().toISOString(),
            description: `Bar: ${items.map(i => `${i.name} ×${i.qty}`).join(', ')}`,
            amount: total,
            type: 'bar'
        });

        data.roomAccounts[roomId].outstandingBalance += total;
    } else {
        // Record immediate payment
        data.payments.push({
            id: `PAY-${Date.now()}`,
            date: new Date().toISOString(),
            ref: order.id,
            guestName,
            type: 'additional',
            method: paymentMethod,
            amount: total,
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
        action: 'Order',
        details: `Bar order for Room ${room.number} - ${formatPHP(total)}`,
        type: 'order'
    });

    showToast(`Bar order placed successfully! Total: ${formatPHP(total)}`, 'success');
    closeBarOrderModal();
    loadBarOrders();
    loadBeverages();
    if (paymentType === 'room') {
        loadDashboard();
    }
}

