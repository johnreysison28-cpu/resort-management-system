/* ========================================
   ROOM MANAGEMENT MODULE
   ======================================== */

// Global state
let currentRoomFilter = {
    category: '',
    type: '',
    status: '',
    search: ''
};

// Initialize rooms page
function initRooms() {
    loadRooms();
    setupRoomFilters();
    setupRoomModal();
}

// Load rooms
function loadRooms() {
    const data = getData();
    const rooms = data.rooms;

    // Apply filters
    let filteredRooms = rooms.filter(room => {
        if (currentRoomFilter.category && room.category !== currentRoomFilter.category) return false;
        if (currentRoomFilter.type && room.type !== currentRoomFilter.type) return false;
        if (currentRoomFilter.status && room.status !== currentRoomFilter.status) return false;
        if (currentRoomFilter.search) {
            const search = currentRoomFilter.search.toLowerCase();
            if (!room.number.toLowerCase().includes(search) &&
                !room.type.toLowerCase().includes(search) &&
                !room.description.toLowerCase().includes(search)) {
                return false;
            }
        }
        return true;
    });

    const tbody = document.getElementById('rooms-tbody');
    if (!tbody) return;

    tbody.innerHTML = filteredRooms.map(room => `
        <tr>
            <td>${room.number}</td>
            <td>
                <span class="status-badge status-${room.category}">
                    ${room.category === 'ac' ? 'Air-Conditioned' : 'Non-AC'}
                </span>
            </td>
            <td>${formatRoomType(room.type)}</td>
            <td>${formatPHP(room.rate)}</td>
            <td>${room.maxOccupancy}</td>
            <td>
                <span class="status-badge status-${room.status}">
                    ${room.status.charAt(0).toUpperCase() + room.status.slice(1)}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" title="View" onclick="viewRoom('${room.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" title="Edit" onclick="openRoomModal('${room.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" title="Delete" onclick="deleteRoom('${room.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Format room type
function formatRoomType(type) {
    const types = {
        'single': 'Single (1 Person)',
        'double': 'Double / Couple (2 Persons)',
        'family': 'Family (3-5 Persons)',
        'company': 'Company / Group (6-12 Persons)'
    };
    return types[type] || type;
}

// Setup room filters
function setupRoomFilters() {
    const categoryFilter = document.getElementById('room-category-filter');
    const typeFilter = document.getElementById('room-type-filter');
    const statusFilter = document.getElementById('room-status-filter');
    const searchInput = document.querySelector('#page-rooms .search-input');

    if (categoryFilter) {
        categoryFilter.addEventListener('change', (e) => {
            currentRoomFilter.category = e.target.value;
            loadRooms();
        });
    }

    if (typeFilter) {
        typeFilter.addEventListener('change', (e) => {
            currentRoomFilter.type = e.target.value;
            loadRooms();
        });
    }

    if (statusFilter) {
        statusFilter.addEventListener('change', (e) => {
            currentRoomFilter.status = e.target.value;
            loadRooms();
        });
    }

    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentRoomFilter.search = e.target.value;
                loadRooms();
            }, 300);
        });
    }
}

// Setup room modal
function setupRoomModal() {
    const modalForm = document.getElementById('room-form');
    if (modalForm) {
        modalForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveRoomFromModal();
        });
    }
}

// Open room modal
function openRoomModal(roomId = null) {
    const isEdit = !!roomId;
    const data = getData();
    const room = isEdit ? data.rooms.find(r => r.id === roomId) : null;

    // Generate modal HTML
    const modalHTML = `
        <div class="modal-overlay" id="room-modal-overlay">
            <div class="modal modal-lg">
                <div class="modal-header">
                    <h3><i class="fas fa-bed"></i> ${isEdit ? 'Edit Room' : 'Add New Room'}</h3>
                    <button class="modal-close" onclick="closeRoomModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="room-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-info-circle"></i> Basic Information</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="room-number">Room Number *</label>
                                    <input type="text" id="room-number" name="number" value="${room?.number || ''}" required placeholder="e.g., 101">
                                </div>
                                <div class="form-group">
                                    <label for="room-category">Category *</label>
                                    <select id="room-category" name="category" required>
                                        <option value="non-ac" ${room?.category === 'non-ac' ? 'selected' : ''}>Non-Air-Conditioned</option>
                                        <option value="ac" ${room?.category === 'ac' ? 'selected' : ''}>Air-Conditioned</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="room-type">Room Type *</label>
                                    <select id="room-type" name="type" required>
                                        <option value="single" ${room?.type === 'single' ? 'selected' : ''}>Single (1 Person)</option>
                                        <option value="double" ${room?.type === 'double' ? 'selected' : ''}>Double / Couple (2 Persons)</option>
                                        <option value="family" ${room?.type === 'family' ? 'selected' : ''}>Family (3-5 Persons)</option>
                                        <option value="company" ${room?.type === 'company' ? 'selected' : ''}>Company / Group (6-12 Persons)</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="room-rate">Rate per Night (₱) *</label>
                                    <input type="number" id="room-rate" name="rate" value="${room?.rate || ''}" required min="0" step="1" placeholder="e.g., 2500">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-users"></i> Capacity & Features</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="room-max-occupancy">Maximum Occupancy *</label>
                                    <input type="number" id="room-max-occupancy" name="maxOccupancy" value="${room?.maxOccupancy || ''}" required min="1" max="20" placeholder="e.g., 2">
                                </div>
                                <div class="form-group">
                                    <label for="room-extra-bed">Additional Bed Available</label>
                                    <select id="room-extra-bed" name="extraBedAvailable">
                                        <option value="true" ${room?.extraBedAvailable !== false ? 'selected' : ''}>Yes</option>
                                        <option value="false" ${room?.extraBedAvailable === false ? 'selected' : ''}>No</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="room-status">Status *</label>
                                    <select id="room-status" name="status" required>
                                        <option value="available" ${room?.status === 'available' ? 'selected' : ''}>Available</option>
                                        <option value="reserved" ${room?.status === 'reserved' ? 'selected' : ''}>Reserved</option>
                                        <option value="occupied" ${room?.status === 'occupied' ? 'selected' : ''}>Occupied</option>
                                        <option value="maintenance" ${room?.status === 'maintenance' ? 'selected' : ''}>Under Maintenance</option>
                                        <option value="cleaning" ${room?.status === 'cleaning' ? 'selected' : ''}>Cleaning</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-image"></i> Room Image</h4>
                            ${imageUploadFieldHTML({ value: room?.image || '', icon: 'fa-bed', label: 'Room image' })}
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-align-left"></i> Description</h4>
                            <div class="form-group">
                                <textarea id="room-description" name="description" rows="3" placeholder="Enter room description...">${room?.description || ''}</textarea>
                            </div>
                        </div>

                        ${isEdit ? `<input type="hidden" name="id" value="${room.id}">` : ''}
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeRoomModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveRoomFromModal()">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update Room' : 'Add Room'}
                    </button>
                </div>
            </div>
        </div>
    `;

    // Add to modals container
    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    // Show modal
    setTimeout(() => {
        const overlay = document.getElementById('room-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

// Close room modal
function closeRoomModal() {
    const overlay = document.getElementById('room-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => {
            overlay.remove();
        }, 300);
    }
}

// Save room from modal
function saveRoomFromModal() {
    const form = document.getElementById('room-form');
    if (!form) return;

    const formData = new FormData(form);
    const roomData = {
        id: formData.get('id') || `RM-${Date.now()}`,
        number: formData.get('number'),
        category: formData.get('category'),
        type: formData.get('type'),
        rate: safeParseFloat(formData.get('rate')),
        maxOccupancy: safeParseInt(formData.get('maxOccupancy')),
        extraBedAvailable: formData.get('extraBedAvailable') === 'true',
        status: formData.get('status'),
        image: formData.get('image') || '',
        description: formData.get('description') || ''
    };

    // Validate
    if (!roomData.number) {
        showToast('Room number is required', 'error');
        return;
    }

    const data = getData();
    const existingIndex = data.rooms.findIndex(r => r.id === roomData.id);

    if (existingIndex >= 0) {
        // Check if room number already exists on another room
        const duplicate = data.rooms.find(r => r.number === roomData.number && r.id !== roomData.id);
        if (duplicate) {
            showToast('Room number already exists', 'error');
            return;
        }
        data.rooms[existingIndex] = { ...data.rooms[existingIndex], ...roomData };
        showToast('Room updated successfully', 'success');
    } else {
        // Check if room number already exists
        const duplicate = data.rooms.find(r => r.number === roomData.number);
        if (duplicate) {
            showToast('Room number already exists', 'error');
            return;
        }
        data.rooms.push(roomData);
        showToast('Room added successfully', 'success');
    }

    saveData(data);
    closeRoomModal();
    loadRooms();
    updateRoomStatusCounts();
}

// View room details
function viewRoom(roomId) {
    const data = getData();
    const room = data.rooms.find(r => r.id === roomId);
    if (!room) return;

    const modalHTML = `
        <div class="modal-overlay" id="room-view-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3><i class="fas fa-bed"></i> Room ${room.number} Details</h3>
                    <button class="modal-close" onclick="closeRoomViewModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="room-card-image" style="height: 200px;">
                        ${room.image ? `<img src="${room.image}" alt="Room" style="width: 100%; height: 100%; object-fit: cover;">` : '<i class="fas fa-bed" style="font-size: 4rem; color: var(--gray-300);"></i>'}
                    </div>
                    <div class="card-body">
                        <div class="room-card-number">Room ${room.number}</div>
                        <div class="room-card-type">
                            <span class="status-badge status-${room.category}">
                                ${room.category === 'ac' ? 'Air-Conditioned' : 'Non-AC'}
                            </span>
                            <span>${formatRoomType(room.type)}</span>
                        </div>
                        <div class="room-card-rate">${formatPHP(room.rate)} / night</div>

                        <div class="form-grid" style="margin-top: 20px;">
                            <div class="form-group">
                                <label>Max Occupancy</label>
                                <div class="fw-600">${room.maxOccupancy} persons</div>
                            </div>
                            <div class="form-group">
                                <label>Additional Bed</label>
                                <div class="fw-600">${room.extraBedAvailable ? 'Available' : 'Not Available'}</div>
                            </div>
                            <div class="form-group">
                                <label>Status</label>
                                <div>
                                    <span class="status-badge status-${room.status}">
                                        ${room.status.charAt(0).toUpperCase() + room.status.slice(1)}
                                    </span>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Description</label>
                                <div class="fw-500">${room.description || 'No description'}</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" onclick="closeRoomViewModal(); openRoomModal('${room.id}')">
                        <i class="fas fa-edit"></i> Edit Room
                    </button>
                    <button class="btn btn-outline" onclick="closeRoomViewModal()">Close</button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.insertAdjacentHTML('beforeend', modalHTML);

    setTimeout(() => {
        const overlay = document.getElementById('room-view-modal');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeRoomViewModal() {
    const overlay = document.getElementById('room-view-modal');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

// Delete room
function deleteRoom(roomId) {
    if (!confirm('Are you sure you want to delete this room?')) return;

    const data = getData();
    const room = data.rooms.find(r => r.id === roomId);
    if (!room) return;

    // Check if room is occupied or reserved
    if (room.status === 'occupied' || room.status === 'reserved') {
        showToast('Cannot delete room that is occupied or reserved', 'error');
        return;
    }

    data.rooms = data.rooms.filter(r => r.id !== roomId);
    saveData(data);

    showToast('Room deleted successfully', 'success');
    loadRooms();
    updateRoomStatusCounts();
}

// Update room status counts
function updateRoomStatusCounts() {
    const data = getData();
    const rooms = data.rooms;

    const counts = {
        total: rooms.length,
        available: rooms.filter(r => r.status === 'available').length,
        reserved: rooms.filter(r => r.status === 'reserved').length,
        occupied: rooms.filter(r => r.status === 'occupied').length,
        maintenance: rooms.filter(r => r.status === 'maintenance').length,
        cleaning: rooms.filter(r => r.status === 'cleaning').length
    };

    // Update dashboard stats if visible
    const statsElements = {
        total: document.getElementById('stat-total-rooms'),
        available: document.getElementById('stat-available-rooms'),
        reserved: document.getElementById('stat-reserved-rooms'),
        occupied: document.getElementById('stat-occupied-rooms'),
        maintenance: document.getElementById('stat-maintenance-rooms'),
        cleaning: document.getElementById('stat-cleaning-rooms')
    };

    Object.entries(statsElements).forEach(([key, element]) => {
        if (element) element.textContent = counts[key];
    });
}

// Filter rooms
function filterRooms() {
    currentRoomFilter = {
        category: document.getElementById('room-category-filter')?.value || '',
        type: document.getElementById('room-type-filter')?.value || '',
        status: document.getElementById('room-status-filter')?.value || '',
        search: document.querySelector('#page-rooms .search-input')?.value || ''
    };
    loadRooms();
}

// Get available rooms
function getAvailableRooms() {
    const data = getData();
    return data.rooms.filter(r => r.status === 'available');
}

// Get room by ID
function getRoom(roomId) {
    const data = getData();
    return data.rooms.find(r => r.id === roomId) || null;
}

