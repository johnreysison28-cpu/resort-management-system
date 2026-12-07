/* ========================================
   SOUVENIR SHOP MANAGEMENT MODULE
   ======================================== */

// Global state
let currentSouvenirFilter = {
    category: '',
    search: ''
};

// Initialize souvenir shop page
function initSouvenir() {
    loadSouvenirs();
    loadSouvenirOrders();
    setupSouvenirFilters();
    setupSouvenirModal();
}

// Load souvenirs
function loadSouvenirs() {
    const data = getData();
    let souvenirs = data.souvenirs;

    // Apply filters
    souvenirs = souvenirs.filter(souvenir => {
        if (currentSouvenirFilter.category && souvenir.category !== currentSouvenirFilter.category) return false;
        if (currentSouvenirFilter.search) {
            const search = currentSouvenirFilter.search.toLowerCase();
            if (!souvenir.name.toLowerCase().includes(search) &&
                !souvenir.category.toLowerCase().includes(search)) {
                return false;
            }
        }
        return true;
    });

    const tbody = document.getElementById('souvenirs-tbody');
    if (!tbody) return;

    tbody.innerHTML = souvenirs.map(souvenir => {
        const stockStatus = souvenir.stock <= souvenir.minStock && souvenir.stock > 0 ? 'low' : (souvenir.stock === 0 ? 'out' : 'ok');
        const statusClass = stockStatus === 'low' ? 'warning' : (stockStatus === 'out' ? 'danger' : 'success');

        return `
            <tr>
                <td>${souvenir.name}</td>
                <td>${souvenir.category}</td>
                <td>${formatPHP(souvenir.price)}</td>
                <td>
                    <span class="status-badge status-${statusClass}">${souvenir.stock}</span>
                    ${souvenir.stock <= souvenir.minStock && souvenir.stock > 0 ? ' <i class="fas fa-exclamation-triangle text-warning" title="Low stock"></i>' : ''}
                    ${souvenir.stock === 0 ? ' <i class="fas fa-times-circle text-danger" title="Out of stock"></i>' : ''}
                </td>
                <td><span class="status-badge status-${souvenir.status}">${souvenir.status}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn edit" title="Edit" onclick="openSouvenirModal('${souvenir.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" title="Delete" onclick="deleteSouvenir('${souvenir.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    // Update category filter dropdown
    updateSouvenirCategoryFilter();
}

// Load souvenir orders
function loadSouvenirOrders() {
    const data = getData();
    const orders = data.souvenirOrders;

    const tbody = document.getElementById('souvenir-orders-tbody');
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
            <td>${staffOrderActions('souvenir', order)}</td>
        </tr>
    `).join('');
}

// Setup souvenir filters
function setupSouvenirFilters() {
    const categoryFilter = document.getElementById('souvenir-category-filter');
    const searchInput = document.querySelector('#page-souvenir .search-input');

    if (categoryFilter) {
        categoryFilter.addEventListener('change', (e) => {
            currentSouvenirFilter.category = e.target.value;
            loadSouvenirs();
        });
    }

    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentSouvenirFilter.search = e.target.value;
                loadSouvenirs();
            }, 300);
        });
    }
}

// Update souvenir category filter dropdown
function updateSouvenirCategoryFilter() {
    const data = getData();
    const categoryFilter = document.getElementById('souvenir-category-filter');
    if (!categoryFilter) return;

    const categories = [...new Set(data.souvenirs.map(s => s.category))].sort();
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

// Setup souvenir modal
function setupSouvenirModal() {
    // Called when modal opens
}

// Open souvenir modal
function openSouvenirModal(souvenirId = null) {
    const isEdit = !!souvenirId;
    const data = getData();
    const souvenir = isEdit ? data.souvenirs.find(s => s.id === souvenirId) : null;
    const categories = [...new Set(data.souvenirs.map(s => s.category))].sort();

    const modalHTML = `
        <div class="modal-overlay" id="souvenir-modal-overlay">
            <div class="modal modal-sm">
                <div class="modal-header">
                    <h3><i class="fas fa-store"></i> ${isEdit ? 'Edit Product' : 'Add Product'}</h3>
                    <button class="modal-close" onclick="closeSouvenirModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="souvenir-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-info-circle"></i> Product Details</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="souvenir-name">Product Name *</label>
                                    <input type="text" id="souvenir-name" name="name" value="${souvenir?.name || ''}" required placeholder="e.g., Resort Beach Towel">
                                </div>
                                <div class="form-group">
                                    <label for="souvenir-category">Category *</label>
                                    <select id="souvenir-category" name="category" required>
                                        <option value="">Select category</option>
                                        ${categories.map(cat => `
                                            <option value="${cat}" ${souvenir?.category === cat ? 'selected' : ''}>${cat}</option>
                                        `).join('')}
                                        <option value="__new__">+ Add New Category</option>
                                    </select>
                                </div>
                                <div class="form-group" id="souvenir-new-category-group" style="display: none;">
                                    <label for="souvenir-new-category">New Category Name</label>
                                    <input type="text" id="souvenir-new-category" name="newCategory" placeholder="Enter new category">
                                </div>
                                <div class="form-group">
                                    <label for="souvenir-price">Price (₱) *</label>
                                    <input type="number" id="souvenir-price" name="price" value="${souvenir?.price || ''}" required min="0" step="1">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-boxes"></i> Inventory</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="souvenir-stock">Current Stock *</label>
                                    <input type="number" id="souvenir-stock" name="stock" value="${souvenir?.stock || 0}" required min="0">
                                </div>
                                <div class="form-group">
                                    <label for="souvenir-min-stock">Minimum Stock Level *</label>
                                    <input type="number" id="souvenir-min-stock" name="minStock" value="${souvenir?.minStock || 5}" required min="0">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-image"></i> Image</h4>
                            ${imageUploadFieldHTML({ value: souvenir?.image || '', icon: 'fa-store', label: 'Product image' })}
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-toggle-on"></i> Status</h4>
                            <div class="form-group">
                                <label for="souvenir-status">Status</label>
                                <select id="souvenir-status" name="status">
                                    <option value="available" ${souvenir?.status === 'available' ? 'selected' : ''}>Available</option>
                                    <option value="unavailable" ${souvenir?.status === 'unavailable' ? 'selected' : ''}>Unavailable</option>
                                </select>
                            </div>
                        </div>

                        ${isEdit ? `<input type="hidden" name="id" value="${souvenir.id}">` : ''}
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeSouvenirModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveSouvenirFromModal()">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update Product' : 'Add Product'}
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    // Handle new category option
    document.getElementById('souvenir-category').addEventListener('change', (e) => {
        const newCategoryGroup = document.getElementById('souvenir-new-category-group');
        if (newCategoryGroup) {
            newCategoryGroup.style.display = e.target.value === '__new__' ? 'block' : 'none';
        }
    });

    setTimeout(() => {
        const overlay = document.getElementById('souvenir-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeSouvenirModal() {
    const overlay = document.getElementById('souvenir-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function saveSouvenirFromModal() {
    const form = document.getElementById('souvenir-form');
    if (!form) return;

    const formData = new FormData(form);
    const souvenirId = formData.get('id');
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
        showToast('Product name is required', 'error');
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

    if (souvenirId) {
        // Update existing
        const souvenirIndex = data.souvenirs.findIndex(s => s.id === souvenirId);
        if (souvenirIndex === -1) {
            showToast('Product not found', 'error');
            return;
        }
        data.souvenirs[souvenirIndex] = {
            ...data.souvenirs[souvenirIndex],
            name,
            category,
            price,
            stock,
            minStock,
            image,
            status
        };
        showToast('Product updated successfully', 'success');
    } else {
        // Add new
        data.souvenirs.push({
            id: `SV-${Date.now()}`,
            name,
            category,
            price,
            stock,
            minStock,
            image,
            status
        });
        showToast('Product added successfully', 'success');
    }

    saveData(data);
    closeSouvenirModal();
    loadSouvenirs();
    updateSouvenirCategoryFilter();
    updateLowStockBadge();
}

// Delete souvenir
function deleteSouvenir(souvenirId) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    const data = getData();
    data.souvenirs = data.souvenirs.filter(s => s.id !== souvenirId);
    saveData(data);

    showToast('Product deleted', 'success');
    loadSouvenirs();
    updateSouvenirCategoryFilter();
    updateLowStockBadge();
}

// Filter souvenirs
function filterSouvenirs() {
    currentSouvenirFilter = {
        category: document.getElementById('souvenir-category-filter')?.value || '',
        search: document.querySelector('#page-souvenir .search-input')?.value || ''
    };
    loadSouvenirs();
}

// Open souvenir order modal
function openSouvenirOrderModal(roomId = null, guestName = null) {
    const data = getData();
    const souvenirs = data.souvenirs.filter(s => s.status === 'available' && s.stock > 0);
    const activeCheckins = data.checkins.filter(c => c.status === 'active');

    let selectedRoom = roomId;
    let selectedGuest = guestName;

    if (roomId) {
        const checkIn = activeCheckins.find(c => c.roomId === roomId);
        if (checkIn) {
            selectedGuest = checkIn.guestName;
        }
    }

    const modalHTML = `
        <div class="modal-overlay" id="souvenir-order-modal-overlay">
            <div class="modal modal-lg">
                <div class="modal-header">
                    <h3><i class="fas fa-store"></i> New Souvenir Sale</h3>
                    <button class="modal-close" onclick="closeSouvenirOrderModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="souvenir-order-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-user"></i> Guest / Room</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="souvenir-order-room">Room Number *</label>
                                    <select id="souvenir-order-room" name="roomId" required onchange="prefillSouvenirOrderGuest(this.value)">
                                        <option value="">Select room with active check-in</option>
                                        ${activeCheckins.map(c => `
                                            <option value="${c.roomId}" ${selectedRoom === c.roomId ? 'selected' : ''}>
                                                Room ${c.roomNumber} - ${c.guestName}
                                            </option>
                                        `).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="souvenir-order-guest">Guest Name</label>
                                    <input type="text" id="souvenir-order-guest" name="guestName" value="${selectedGuest || ''}" readonly>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-shopping-bag"></i> Sale Items</h4>
                            <div id="souvenir-order-items-container">
                                <div class="order-item-row" style="display: flex; gap: 10px; align-items: flex-end;">
                                    <div class="form-group" style="flex: 3;">
                                        <label>Product *</label>
                                        <select class="order-item-select" name="itemId" required onchange="updateSouvenirOrderItemPrice(this)">
                                            <option value="">Select product</option>
                                            ${souvenirs.map(s => `
                                                <option value="${s.id}" data-price="${s.price}" data-stock="${s.stock}">${s.name} - ${formatPHP(s.price)} (Stock: ${s.stock})</option>
                                            `).join('')}
                                        </select>
                                    </div>
                                    <div class="form-group" style="flex: 1;">
                                        <label>Qty *</label>
                                        <input type="number" class="order-item-qty" name="qty" value="1" min="1" max="50" onchange="updateSouvenirOrderTotal()">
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
                            <button type="button" class="btn btn-outline" onclick="addSouvenirOrderItem()" style="margin-top: 10px;">
                                <i class="fas fa-plus"></i> Add Item
                            </button>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-calculator"></i> Sale Summary</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label>Subtotal</label>
                                    <div class="fw-600 text-primary" id="souvenir-order-subtotal" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                                <div class="form-group">
                                    <label for="souvenir-order-discount">Discount (₱)</label>
                                    <input type="number" id="souvenir-order-discount" name="discount" value="0" min="0" step="1" onchange="updateSouvenirOrderTotal()">
                                </div>
                                <div class="form-group">
                                    <label>Total</label>
                                    <div class="fw-600 text-success" id="souvenir-order-total" style="font-size: 1.25rem;">₱0.00</div>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-credit-card"></i> Payment</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="souvenir-order-payment-type">Payment Type *</label>
                                    <select id="souvenir-order-payment-type" name="paymentType" required>
                                        <option value="room">Charge to Room</option>
                                        <option value="immediate">Pay Immediately</option>
                                    </select>
                                </div>
                                <div class="form-group" id="souvenir-order-immediate-payment-group" style="display: none;">
                                    <label for="souvenir-order-payment-method">Payment Method</label>
                                    <select id="souvenir-order-payment-method" name="paymentMethod">
                                        <option value="cash">Cash</option>
                                        <option value="gcash">GCash</option>
                                        <option value="maya">Maya</option>
                                        <option value="bank">Bank Transfer</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div class="form-group" id="souvenir-order-payment-ref-group" style="display: none;">
                                    <label for="souvenir-order-payment-ref">Reference Number</label>
                                    <input type="text" id="souvenir-order-payment-ref" name="paymentRef" placeholder="Transaction reference">
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeSouvenirOrderModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveSouvenirOrder()">
                        <i class="fas fa-save"></i> Complete Sale
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    // Set up payment type change
    document.getElementById('souvenir-order-payment-type').addEventListener('change', (e) => {
        const immediateGroup = document.getElementById('souvenir-order-immediate-payment-group');
        const refGroup = document.getElementById('souvenir-order-payment-ref-group');
        if (immediateGroup) immediateGroup.style.display = e.target.value === 'immediate' ? 'block' : 'none';
        if (refGroup) refGroup.style.display = ['gcash', 'maya', 'bank'].includes(document.getElementById('souvenir-order-payment-method')?.value) ? 'block' : 'none';
    });

    // Set up payment method change
    document.getElementById('souvenir-order-payment-method').addEventListener('change', (e) => {
        const refGroup = document.getElementById('souvenir-order-payment-ref-group');
        if (refGroup) refGroup.style.display = ['gcash', 'maya', 'bank'].includes(e.target.value) ? 'block' : 'none';
    });

    setTimeout(() => {
        const overlay = document.getElementById('souvenir-order-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeSouvenirOrderModal() {
    const overlay = document.getElementById('souvenir-order-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function prefillSouvenirOrderGuest(roomId) {
    const data = getData();
    const checkIn = data.checkins.find(c => c.roomId === roomId && c.status === 'active');
    if (checkIn) {
        document.getElementById('souvenir-order-guest').value = checkIn.guestName;
    }
}

function addSouvenirOrderItem() {
    const container = document.getElementById('souvenir-order-items-container');
    if (!container) return;

    const data = getData();
    const souvenirs = data.souvenirs.filter(s => s.status === 'available' && s.stock > 0);

    const itemRow = document.createElement('div');
    itemRow.className = 'order-item-row';
    itemRow.style.display = 'flex';
    itemRow.style.gap = '10px';
    itemRow.style.alignItems = 'flex-end';
    itemRow.innerHTML = `
        <div class="form-group" style="flex: 3;">
            <label>Product *</label>
            <select class="order-item-select" name="itemId" required onchange="updateSouvenirOrderItemPrice(this)">
                <option value="">Select product</option>
                ${souvenirs.map(s => `
                    <option value="${s.id}" data-price="${s.price}" data-stock="${s.stock}">${s.name} - ${formatPHP(s.price)} (Stock: ${s.stock})</option>
                `).join('')}
            </select>
        </div>
        <div class="form-group" style="flex: 1;">
            <label>Qty *</label>
            <input type="number" class="order-item-qty" name="qty" value="1" min="1" max="50" onchange="updateSouvenirOrderTotal()">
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

function updateSouvenirOrderItemPrice(select) {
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

    updateSouvenirOrderTotal();
}

function updateSouvenirOrderTotal() {
    const rows = document.querySelectorAll('#souvenir-order-items-container .order-item-row');
    let subtotal = 0;

    rows.forEach(row => {
        const subtotalInput = row.querySelector('.order-item-subtotal');
        if (subtotalInput && subtotalInput.value) {
            subtotal += parsePHP(subtotalInput.value);
        }
    });

    const discount = safeParseFloat(document.getElementById('souvenir-order-discount')?.value) || 0;
    const total = Math.max(0, subtotal - discount);

    document.getElementById('souvenir-order-subtotal').textContent = formatPHP(subtotal);
    document.getElementById('souvenir-order-total').textContent = formatPHP(total);
}

function saveSouvenirOrder() {
    const form = document.getElementById('souvenir-order-form');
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

    // Collect sale items
    const rows = document.querySelectorAll('#souvenir-order-items-container .order-item-row');
    const items = [];
    let subtotal = 0;

    rows.forEach(row => {
        const itemId = row.querySelector('.order-item-select')?.value;
        const qty = safeParseInt(row.querySelector('.order-item-qty')?.value) || 1;
        const price = safeParseFloat(row.querySelector('.order-item-price')?.value?.replace(/[₱,]/g, '')) || 0;
        const itemSubtotal = price * qty;

        if (!itemId) return;

        const data = getData();
        const item = data.souvenirs.find(s => s.id === itemId);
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
        id: `ORD-S-${Date.now()}`,
        time: new Date().toISOString(),
        guestName,
        roomNumber: room.number,
        items,
        total,
        paymentType,
        status: 'completed'
    };

    const data = getData();
    data.souvenirOrders.push(order);

    // Deduct stock
    items.forEach(item => {
        const souvenir = data.souvenirs.find(s => s.name === item.name);
        if (souvenir) {
            souvenir.stock -= item.qty;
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
            description: `Souvenir: ${items.map(i => `${i.name} ×${i.qty}`).join(', ')}`,
            amount: total,
            type: 'souvenir'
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
        details: `Souvenir sale for Room ${room.number} - ${formatPHP(total)}`,
        type: 'order'
    });

    showToast(`Souvenir sale completed! Total: ${formatPHP(total)}`, 'success');
    closeSouvenirOrderModal();
    loadSouvenirOrders();
    loadSouvenirs();
    if (paymentType === 'room') {
        loadDashboard();
    }
}

