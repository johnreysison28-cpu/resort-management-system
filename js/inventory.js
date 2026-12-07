/* ========================================
   INVENTORY MANAGEMENT MODULE
   ======================================== */

// Global state
let currentInventoryFilter = {
    department: '',
    stockStatus: '',
    search: ''
};

// Initialize inventory page
function initInventory() {
    loadInventoryData();
    setupInventoryFilters();
    setupInventoryModal();
}

// Load inventory data
function loadInventoryData() {
    const data = getData();
    let inventory = data.inventory;

    // Apply filters
    inventory = inventory.filter(item => {
        if (currentInventoryFilter.department && item.department !== currentInventoryFilter.department) return false;
        if (currentInventoryFilter.stockStatus) {
            const status = item.stock <= item.minStock && item.stock > 0 ? 'low' : (item.stock === 0 ? 'out' : 'ok');
            if (status !== currentInventoryFilter.stockStatus) return false;
        }
        if (currentInventoryFilter.search) {
            const search = currentInventoryFilter.search.toLowerCase();
            if (!item.name.toLowerCase().includes(search) &&
                !item.category.toLowerCase().includes(search) &&
                !item.department.toLowerCase().includes(search)) {
                return false;
            }
        }
        return true;
    });

    const tbody = document.getElementById('inventory-tbody');
    if (!tbody) return;

    tbody.innerHTML = inventory.map(item => {
        const stockStatus = item.stock <= item.minStock && item.stock > 0 ? 'low' : (item.stock === 0 ? 'out' : 'ok');
        const statusClass = stockStatus === 'low' ? 'warning' : (stockStatus === 'out' ? 'danger' : 'success');
        const value = item.stock * item.unitCost;

        return `
            <tr>
                <td>${item.name}</td>
                <td><span class="status-badge status-${item.department}">${item.department.charAt(0).toUpperCase() + item.department.slice(1)}</span></td>
                <td>${item.category}</td>
                <td>
                    <span class="status-badge status-${statusClass}">${item.stock}</span>
                    ${item.stock <= item.minStock && item.stock > 0 ? ' <i class="fas fa-exclamation-triangle text-warning" title="Low stock"></i>' : ''}
                    ${item.stock === 0 ? ' <i class="fas fa-times-circle text-danger" title="Out of stock"></i>' : ''}
                </td>
                <td>${item.minStock}</td>
                <td>${formatPHP(item.unitCost)}</td>
                <td>${formatPHP(value)}</td>
                <td>
                    <span class="status-badge status-${statusClass}">
                        ${stockStatus.charAt(0).toUpperCase() + stockStatus.slice(1)}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn edit" title="Edit" onclick="openInventoryModal('${item.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" title="Delete" onclick="deleteInventoryItem('${item.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    // Update low stock badge
    updateLowStockBadge();
}

// Setup inventory filters
function setupInventoryFilters() {
    const departmentFilter = document.getElementById('inventory-dept-filter');
    const stockFilter = document.getElementById('inventory-stock-filter');
    const searchInput = document.querySelector('#page-inventory .search-input');

    if (departmentFilter) {
        departmentFilter.addEventListener('change', (e) => {
            currentInventoryFilter.department = e.target.value;
            loadInventoryData();
        });
    }

    if (stockFilter) {
        stockFilter.addEventListener('change', (e) => {
            currentInventoryFilter.stockStatus = e.target.value;
            loadInventoryData();
        });
    }

    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentInventoryFilter.search = e.target.value;
                loadInventoryData();
            }, 300);
        });
    }
}

// Setup inventory modal
function setupInventoryModal() {
    // Called when modal opens
}

// Open inventory modal
function openInventoryModal(itemId = null) {
    const isEdit = !!itemId;
    const data = getData();
    const item = isEdit ? data.inventory.find(i => i.id === itemId) : null;
    const categories = {
        restaurant: [...new Set(data.foodItems.map(f => f.category))].sort(),
        bar: [...new Set(data.beverages.map(b => b.category))].sort(),
        souvenir: [...new Set(data.souvenirs.map(s => s.category))].sort()
    };

    const modalHTML = `
        <div class="modal-overlay" id="inventory-modal-overlay">
            <div class="modal modal-sm">
                <div class="modal-header">
                    <h3><i class="fas fa-boxes"></i> ${isEdit ? 'Edit Inventory Item' : 'Add Inventory Item'}</h3>
                    <button class="modal-close" onclick="closeInventoryModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="inventory-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-info-circle"></i> Item Details</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="inv-name">Item Name *</label>
                                    <input type="text" id="inv-name" name="name" value="${item?.name || ''}" required placeholder="e.g., Sinigang Ingredients">
                                </div>
                                <div class="form-group">
                                    <label for="inv-department">Department *</label>
                                    <select id="inv-department" name="department" required onchange="updateInventoryCategories()">
                                        <option value="restaurant" ${item?.department === 'restaurant' ? 'selected' : ''}>Restaurant</option>
                                        <option value="bar" ${item?.department === 'bar' ? 'selected' : ''}>Bar</option>
                                        <option value="souvenir" ${item?.department === 'souvenir' ? 'selected' : ''}>Souvenir Shop</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="inv-category">Category *</label>
                                    <select id="inv-category" name="category" required>
                                        <option value="">Select department first</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-boxes"></i> Stock Levels</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="inv-stock">Current Stock *</label>
                                    <input type="number" id="inv-stock" name="stock" value="${item?.stock || 0}" required min="0">
                                </div>
                                <div class="form-group">
                                    <label for="inv-min-stock">Minimum Stock Level *</label>
                                    <input type="number" id="inv-min-stock" name="minStock" value="${item?.minStock || 5}" required min="0">
                                </div>
                                <div class="form-group">
                                    <label for="inv-unit-cost">Unit Cost (₱) *</label>
                                    <input type="number" id="inv-unit-cost" name="unitCost" value="${item?.unitCost || 0}" required min="0" step="1">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-calculator"></i> Value</h4>
                            <div class="form-group">
                                <label>Total Value</label>
                                <div class="fw-600 text-primary" id="inv-total-value" style="font-size: 1.25rem;">₱0.00</div>
                            </div>
                        </div>

                        ${isEdit ? `<input type="hidden" name="id" value="${item.id}">` : ''}
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeInventoryModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveInventoryFromModal()">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update Item' : 'Add Item'}
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    // Set up department change handler
    document.getElementById('inv-department').addEventListener('change', updateInventoryCategories);

    // Set up stock and cost change handlers
    document.getElementById('inv-stock').addEventListener('input', updateInventoryValue);
    document.getElementById('inv-unit-cost').addEventListener('input', updateInventoryValue);

    // Initialize categories
    setTimeout(() => {
        const overlay = document.getElementById('inventory-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
        updateInventoryCategories();
        updateInventoryValue();
    }, 10);
}

function closeInventoryModal() {
    const overlay = document.getElementById('inventory-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function updateInventoryCategories() {
    const department = document.getElementById('inv-department')?.value;
    const categorySelect = document.getElementById('inv-category');
    const data = getData();

    if (!categorySelect) return;

    let categories = [];
    if (department === 'restaurant') {
        categories = [...new Set(data.foodItems.map(f => f.category))].sort();
    } else if (department === 'bar') {
        categories = [...new Set(data.beverages.map(b => b.category))].sort();
    } else if (department === 'souvenir') {
        categories = [...new Set(data.souvenirs.map(s => s.category))].sort();
    }

    const currentValue = categorySelect.value;
    categorySelect.innerHTML = '<option value="">Select category</option>';
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categorySelect.appendChild(option);
    });

    categorySelect.value = currentValue;
}

function updateInventoryValue() {
    const stock = safeParseInt(document.getElementById('inv-stock')?.value) || 0;
    const unitCost = safeParseFloat(document.getElementById('inv-unit-cost')?.value) || 0;
    const value = stock * unitCost;

    const valueEl = document.getElementById('inv-total-value');
    if (valueEl) valueEl.textContent = formatPHP(value);
}

function saveInventoryFromModal() {
    const form = document.getElementById('inventory-form');
    if (!form) return;

    const formData = new FormData(form);
    const itemId = formData.get('id');
    const name = formData.get('name');
    const department = formData.get('department');
    const category = formData.get('category');
    const stock = safeParseInt(formData.get('stock'));
    const minStock = safeParseInt(formData.get('minStock'));
    const unitCost = safeParseFloat(formData.get('unitCost'));

    // Validate
    if (!name) {
        showToast('Item name is required', 'error');
        return;
    }

    if (!department) {
        showToast('Please select a department', 'error');
        return;
    }

    if (!category) {
        showToast('Please select a category', 'error');
        return;
    }

    const data = getData();

    if (itemId) {
        // Update existing
        const itemIndex = data.inventory.findIndex(i => i.id === itemId);
        if (itemIndex === -1) {
            showToast('Item not found', 'error');
            return;
        }
        data.inventory[itemIndex] = {
            ...data.inventory[itemIndex],
            name,
            department,
            category,
            stock,
            minStock,
            unitCost
        };
        showToast('Inventory item updated successfully', 'success');
    } else {
        // Add new
        data.inventory.push({
            id: `INV-${Date.now()}`,
            name,
            department,
            category,
            stock,
            minStock,
            unitCost
        });
        showToast('Inventory item added successfully', 'success');
    }

    saveData(data);
    closeInventoryModal();
    loadInventoryData();
}

// Delete inventory item
function deleteInventoryItem(itemId) {
    if (!confirm('Are you sure you want to delete this inventory item?')) return;

    const data = getData();
    data.inventory = data.inventory.filter(i => i.id !== itemId);
    saveData(data);

    showToast('Inventory item deleted', 'success');
    loadInventoryData();
}

// Filter inventory
function filterInventory() {
    currentInventoryFilter = {
        department: document.getElementById('inventory-dept-filter')?.value || '',
        stockStatus: document.getElementById('inventory-stock-filter')?.value || '',
        search: document.querySelector('#page-inventory .search-input')?.value || ''
    };
    loadInventoryData();
}

