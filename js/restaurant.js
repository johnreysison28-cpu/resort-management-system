/* ========================================
   RESTAURANT MANAGEMENT MODULE
   ======================================== */

// Global state
let currentFoodFilter = {
    category: '',
    search: ''
};

// Initialize restaurant page
function initRestaurant() {
    loadFoodItems();
    loadRestaurantOrders();
    setupFoodFilters();
    setupFoodItemModal();
}

// Load food items
function loadFoodItems() {
    const data = getData();
    let foodItems = data.foodItems;

    // Apply filters
    foodItems = foodItems.filter(item => {
        if (currentFoodFilter.category && item.category !== currentFoodFilter.category) return false;
        if (currentFoodFilter.search) {
            const search = currentFoodFilter.search.toLowerCase();
            if (!item.name.toLowerCase().includes(search) &&
                !item.category.toLowerCase().includes(search)) {
                return false;
            }
        }
        return true;
    });

    const tbody = document.getElementById('food-items-tbody');
    if (!tbody) return;

    tbody.innerHTML = foodItems.map(item => `
        <tr>
            <td>${item.name}</td>
            <td>${item.category}</td>
            <td>${formatPHP(item.price)}</td>
            <td><span class="status-badge status-${item.status}">${item.status}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn edit" title="Edit" onclick="openFoodItemModal('${item.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" title="Delete" onclick="deleteFoodItem('${item.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');

    // Update category filter dropdown
    updateFoodCategoryFilter();
}

// Load restaurant orders
function loadRestaurantOrders() {
    const data = getData();
    const orders = data.restaurantOrders;

    const tbody = document.getElementById('restaurant-orders-tbody');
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
            <td>${staffOrderActions('restaurant', order)}</td>
        </tr>
    `).join('');
}

// Setup food filters
function setupFoodFilters() {
    const categoryFilter = document.getElementById('food-category-filter');
    const searchInput = document.querySelector('#page-restaurant .search-input');

    if (categoryFilter) {
        categoryFilter.addEventListener('change', (e) => {
            currentFoodFilter.category = e.target.value;
            loadFoodItems();
        });
    }

    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentFoodFilter.search = e.target.value;
                loadFoodItems();
            }, 300);
        });
    }
}

// Update food category filter dropdown
function updateFoodCategoryFilter() {
    const data = getData();
    const categoryFilter = document.getElementById('food-category-filter');
    if (!categoryFilter) return;

    const categories = [...new Set(data.foodItems.map(item => item.category))].sort();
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

// Setup food item modal
function setupFoodItemModal() {
    // Called when modal opens
}

// Open food item modal
function openFoodItemModal(itemId = null) {
    const isEdit = !!itemId;
    const data = getData();
    const item = isEdit ? data.foodItems.find(f => f.id === itemId) : null;
    const categories = [...new Set(data.foodItems.map(f => f.category))].sort();

    const modalHTML = `
        <div class="modal-overlay" id="food-item-modal-overlay">
            <div class="modal modal-sm">
                <div class="modal-header">
                    <h3><i class="fas fa-utensils"></i> ${isEdit ? 'Edit Menu Item' : 'Add Menu Item'}</h3>
                    <button class="modal-close" onclick="closeFoodItemModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="food-item-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-info-circle"></i> Item Details</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="food-name">Item Name *</label>
                                    <input type="text" id="food-name" name="name" value="${item?.name || ''}" required placeholder="e.g., Grilled Bangus">
                                </div>
                                <div class="form-group">
                                    <label for="food-category">Category *</label>
                                    <select id="food-category" name="category" required>
                                        <option value="">Select category</option>
                                        ${categories.map(cat => `
                                            <option value="${cat}" ${item?.category === cat ? 'selected' : ''}>${cat}</option>
                                        `).join('')}
                                        <option value="__new__">+ Add New Category</option>
                                    </select>
                                </div>
                                <div class="form-group" id="food-new-category-group" style="display: none;">
                                    <label for="food-new-category">New Category Name</label>
                                    <input type="text" id="food-new-category" name="newCategory" placeholder="Enter new category">
                                </div>
                                <div class="form-group">
                                    <label for="food-price">Price (₱) *</label>
                                    <input type="number" id="food-price" name="price" value="${item?.price || ''}" required min="0" step="1">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-image"></i> Image</h4>
                            ${imageUploadFieldHTML({ value: item?.image || '', icon: 'fa-utensils', label: 'Food image' })}
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-toggle-on"></i> Status</h4>
                            <div class="form-group">
                                <label for="food-status">Status</label>
                                <select id="food-status" name="status">
                                    <option value="available" ${item?.status === 'available' ? 'selected' : ''}>Available</option>
                                    <option value="unavailable" ${item?.status === 'unavailable' ? 'selected' : ''}>Unavailable</option>
                                </select>
                            </div>
                        </div>

                        ${isEdit ? `<input type="hidden" name="id" value="${item.id}">` : ''}
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeFoodItemModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveFoodItemFromModal()">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update Item' : 'Add Item'}
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    // Handle new category option
    document.getElementById('food-category').addEventListener('change', (e) => {
        const newCategoryGroup = document.getElementById('food-new-category-group');
        if (newCategoryGroup) {
            newCategoryGroup.style.display = e.target.value === '__new__' ? 'block' : 'none';
        }
    });

    setTimeout(() => {
        const overlay = document.getElementById('food-item-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeFoodItemModal() {
    const overlay = document.getElementById('food-item-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function saveFoodItemFromModal() {
    const form = document.getElementById('food-item-form');
    if (!form) return;

    const formData = new FormData(form);
    const itemId = formData.get('id');
    const name = formData.get('name');
    let category = formData.get('category');
    const newCategory = formData.get('newCategory');
    const price = safeParseFloat(formData.get('price'));
    const image = formData.get('image') || '';
    const status = formData.get('status');

    // Validate
    if (!name) {
        showToast('Item name is required', 'error');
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

    if (itemId) {
        // Update existing
        const itemIndex = data.foodItems.findIndex(f => f.id === itemId);
        if (itemIndex === -1) {
            showToast('Item not found', 'error');
            return;
        }
        data.foodItems[itemIndex] = {
            ...data.foodItems[itemIndex],
            name,
            category,
            price,
            image,
            status
        };
        showToast('Menu item updated successfully', 'success');
    } else {
        // Add new
        data.foodItems.push({
            id: `FD-${Date.now()}`,
            name,
            category,
            price,
            image,
            status
        });
        showToast('Menu item added successfully', 'success');
    }

    saveData(data);
    closeFoodItemModal();
    loadFoodItems();
    updateFoodCategoryFilter();
}

// Delete food item
function deleteFoodItem(itemId) {
    if (!confirm('Are you sure you want to delete this menu item?')) return;

    const data = getData();
    data.foodItems = data.foodItems.filter(f => f.id !== itemId);
    saveData(data);

    showToast('Menu item deleted', 'success');
    loadFoodItems();
    updateFoodCategoryFilter();
}

// Filter food items
function filterFoodItems() {
    currentFoodFilter = {
        category: document.getElementById('food-category-filter')?.value || '',
        search: document.querySelector('#page-restaurant .search-input')?.value || ''
    };
    loadFoodItems();
}

// Open restaurant order modal
function openRestaurantOrderModal(roomId = null, guestName = null) {
    const data = getData();
    const foodItems = data.foodItems.filter(f => f.status === 'available');
    const activeCheckins = data.checkins.filter(c => c.status === 'active');
    const rooms = getAvailableRooms();

    // If roomId provided, find the check-in for that room
    let selectedRoom = roomId;
    let selectedGuest = guestName;

    if (roomId) {
        const checkIn = activeCheckins.find(c => c.roomId === roomId);
        if (checkIn) {
            selectedGuest = checkIn.guestName;
        }
    }

    // Build order items array in modal
    let orderItems = [];

    const modalHTML = `
        <div class="modal-overlay" id="restaurant-order-modal-overlay">
            <div class="modal modal-lg">
                <div class="modal-header">
                    <h3><i class="fas fa-utensils"></i> New Restaurant Order</h3>
                    <button class="modal-close" onclick="closeRestaurantOrderModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="restaurant-order-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-user"></i> Guest / Room</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="order-room">Room Number *</label>
                                    <select id="order-room" name="roomId" required onchange="prefillOrderGuest(this.value)">
                                        <option value="">Select room with active check-in</option>
                                        ${activeCheckins.map(c => `
                                            <option value="${c.roomId}" ${selectedRoom === c.roomId ? 'selected' : ''}>
                                                Room ${c.roomNumber} - ${c.guestName}
                                            </option>
                                        `).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="order-guest">Guest Name</label>
                                    <input type="text" id="order-guest" name="guestName" value="${selectedGuest || ''}" readonly>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-utensils"></i> Order Items</h4>
                            <div id="order-items-container">
                                <div class="order-item-row">
                                    <div class="form-group" style="flex: 3;">
                                        <label>Food Item *</label>
                                        <select class="order-item-select" name="itemId" required onchange="updateOrderItemPrice(this)">
                                            <option value="">Select food item</option>
                                            ${foodItems.map(item => `
                                                <option value="${item.id}" data-price="${item.price}">${item.name} - ${formatPHP(item.price)}</option>
                                            `).join('')}
                                        </select>
                                    </div>
                                    <div class="form-group" style="flex: 1;">
                                        <label>Qty *</label>
                                        <input type="number" class="order-item-qty" name="qty" value="1" min="1" max="50" onchange="updateOrderTotal()">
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
                            <button type="button" class="btn btn-outline" onclick="addOrderItem()" style="margin-top: 10px;">
                                <i class="fas fa-plus"></i> Add Item
                            </button>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-calculator"></i> Order Summary</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label>Subtotal</label>
                                    <div class="fw-600 text-primary" id="order-subtotal" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label for="order-discount">Discount (₱)</label>
                                    <input type="number" id="order-discount" name="discount" value="0" min="0" step="1" onchange="updateOrderTotal()">
                                </div>
                                <div class="form-group">
                                    <label>Total</label>
                                    <div class="fw-600 text-success" id="order-total" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-credit-card"></i> Payment</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="order-payment-type">Payment Type *</label>
                                    <select id="order-payment-type" name="paymentType" required>
                                        <option value="room">Charge to Room</option>
                                        <option value="immediate">Pay Immediately</option>
                                    </select>
                                </div>
                                <div class="form-group" id="order-immediate-payment-group" style="display: none;">
                                    <label for="order-payment-method">Payment Method</label>
                                    <select id="order-payment-method" name="paymentMethod">
                                        <option value="cash">Cash</option>
                                        <option value="gcash">GCash</option>
                                        <option value="maya">Maya</option>
                                        <option value="bank">Bank Transfer</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div class="form-group" id="order-payment-ref-group" style="display: none;">
                                    <label for="order-payment-ref">Reference Number</label>
                                    <input type="text" id="order-payment-ref" name="paymentRef" placeholder="Transaction reference">
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeRestaurantOrderModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveRestaurantOrder()">
                        <i class="fas fa-save"></i> Place Order
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    // Set up payment type change
    document.getElementById('order-payment-type').addEventListener('change', (e) => {
        const immediateGroup = document.getElementById('order-immediate-payment-group');
        const refGroup = document.getElementById('order-payment-ref-group');
        if (immediateGroup) immediateGroup.style.display = e.target.value === 'immediate' ? 'block' : 'none';
        if (refGroup) refGroup.style.display = ['gcash', 'maya', 'bank'].includes(document.getElementById('order-payment-method')?.value) ? 'block' : 'none';
    });

    // Set up payment method change
    document.getElementById('order-payment-method').addEventListener('change', (e) => {
        const refGroup = document.getElementById('order-payment-ref-group');
        if (refGroup) refGroup.style.display = ['gcash', 'maya', 'bank'].includes(e.target.value) ? 'block' : 'none';
    });

    setTimeout(() => {
        const overlay = document.getElementById('restaurant-order-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeRestaurantOrderModal() {
    const overlay = document.getElementById('restaurant-order-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function prefillOrderGuest(roomId) {
    const data = getData();
    const checkIn = data.checkins.find(c => c.roomId === roomId && c.status === 'active');
    if (checkIn) {
        document.getElementById('order-guest').value = checkIn.guestName;
    }
}

function addOrderItem() {
    const container = document.getElementById('order-items-container');
    if (!container) return;

    const data = getData();
    const foodItems = data.foodItems.filter(f => f.status === 'available');

    const itemRow = document.createElement('div');
    itemRow.className = 'order-item-row';
    itemRow.style.display = 'flex';
    itemRow.style.gap = '10px';
    itemRow.style.alignItems = 'flex-end';
    itemRow.innerHTML = `
        <div class="form-group" style="flex: 3;">
            <label>Food Item *</label>
            <select class="order-item-select" name="itemId" required onchange="updateOrderItemPrice(this)">
                <option value="">Select food item</option>
                ${foodItems.map(item => `
                    <option value="${item.id}" data-price="${item.price}">${item.name} - ${formatPHP(item.price)}</option>
                `).join('')}
            </select>
        </div>
        <div class="form-group" style="flex: 1;">
            <label>Qty *</label>
            <input type="number" class="order-item-qty" name="qty" value="1" min="1" max="50" onchange="updateOrderTotal()">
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

function removeOrderItem(button) {
    const row = button.closest('.order-item-row');
    if (row) {
        row.remove();
        updateOrderTotal();
    }
}

function updateOrderItemPrice(select) {
    const row = select.closest('.order-item-row');
    if (!row) return;

    const price = select.selectedOptions[0]?.dataset?.price || 0;
    const priceInput = row.querySelector('.order-item-price');
    const subtotalInput = row.querySelector('.order-item-subtotal');
    const qtyInput = row.querySelector('.order-item-qty');

    if (priceInput) priceInput.value = formatPHP(price);
    if (subtotalInput) subtotalInput.value = formatPHP(price * (qtyInput?.value || 1));

    updateOrderTotal();
}

function updateOrderTotal() {
    const rows = document.querySelectorAll('.order-item-row');
    let subtotal = 0;

    rows.forEach(row => {
        const subtotalInput = row.querySelector('.order-item-subtotal');
        if (subtotalInput && subtotalInput.value) {
            subtotal += parsePHP(subtotalInput.value);
        }
    });

    const discount = safeParseFloat(document.getElementById('order-discount')?.value) || 0;
    const total = Math.max(0, subtotal - discount);

    document.getElementById('order-subtotal').textContent = formatPHP(subtotal);
    document.getElementById('order-total').textContent = formatPHP(total);
}

function saveRestaurantOrder() {
    const form = document.getElementById('restaurant-order-form');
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
    const rows = document.querySelectorAll('.order-item-row');
    const items = [];
    let subtotal = 0;

    rows.forEach(row => {
        const itemId = row.querySelector('.order-item-select')?.value;
        const qty = safeParseInt(row.querySelector('.order-item-qty')?.value) || 1;
        const price = safeParseFloat(row.querySelector('.order-item-price')?.value?.replace(/[₱,]/g, '')) || 0;
        const itemSubtotal = price * qty;

        if (!itemId) return;

        const data = getData();
        const item = data.foodItems.find(f => f.id === itemId);
        if (!item) return;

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
        id: `ORD-R-${Date.now()}`,
        time: new Date().toISOString(),
        guestName,
        roomNumber: room.number,
        items,
        total,
        paymentType,
        status: 'completed'
    };

    const data = getData();
    data.restaurantOrders.push(order);

    // If charge to room, add to room account
    if (paymentType === 'room') {
        if (!data.roomAccounts[roomId]) {
            showToast('No active check-in for this room', 'error');
            return;
        }

        data.roomAccounts[roomId].charges.push({
            id: `CHG-${Date.now()}`,
            date: new Date().toISOString(),
            description: `Restaurant: ${items.map(i => `${i.name} ×${i.qty}`).join(', ')}`,
            amount: total,
            type: 'restaurant'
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

    // Update inventory (deduct stock for ingredients)
    // This is simplified - in a real system, you'd have recipes

    saveData(data);

    // Add activity log
    saveActivityLog({
        id: `ACT-${Date.now()}`,
        time: new Date().toISOString(),
        user: getCurrentUser()?.name || 'User',
        action: 'Order',
        details: `Restaurant order for Room ${room.number} - ${formatPHP(total)}`,
        type: 'order'
    });

    showToast(`Restaurant order placed successfully! Total: ${formatPHP(total)}`, 'success');
    closeRestaurantOrderModal();
    loadRestaurantOrders();
    if (paymentType === 'room') {
        loadDashboard(); // Update room account balance
    }
}

