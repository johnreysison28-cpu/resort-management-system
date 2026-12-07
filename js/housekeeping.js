/* ========================================
   HOUSEKEEPING MANAGEMENT MODULE
   ======================================== */

// Global state
let currentHKFilter = {
    status: '',
    date: ''
};

// Initialize housekeeping page
function initHousekeeping() {
    loadHousekeepingData();
    setupHousekeepingFilters();
    setupHousekeepingModal();
}

// Load housekeeping data
function loadHousekeepingData() {
    const data = getData();
    let housekeeping = data.housekeeping;

    // Apply filters
    housekeeping = housekeeping.filter(hk => {
        if (currentHKFilter.status && hk.status !== currentHKFilter.status) return false;
        if (currentHKFilter.date && hk.startTime && hk.startTime.split('T')[0] !== currentHKFilter.date) return false;
        return true;
    });

    // Sort by date (newest first)
    housekeeping.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));

    const tbody = document.getElementById('housekeeping-tbody');
    if (!tbody) return;

    tbody.innerHTML = housekeeping.map(hk => `
        <tr>
            <td>${hk.roomNumber}</td>
            <td><span class="status-badge status-${hk.status}">${hk.status.charAt(0).toUpperCase() + hk.status.slice(1).replace('-', ' ')}</span></td>
            <td>${hk.assignedTo}</td>
            <td>${formatDateTime(hk.startTime)}</td>
            <td>${hk.endTime ? formatDateTime(hk.endTime) : '—'}</td>
            <td><span class="status-badge status-${hk.inspection}">${hk.inspection}</span></td>
            <td>${hk.notes || '—'}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn edit" title="Edit" onclick="openHousekeepingModal('${hk.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn" title="Mark Complete" onclick="markHousekeepingComplete('${hk.id}')" style="color: var(--success);">
                        <i class="fas fa-check"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Setup housekeeping filters
function setupHousekeepingFilters() {
    const statusFilter = document.getElementById('hk-status-filter');
    const dateFilter = document.getElementById('hk-date');

    if (statusFilter) {
        statusFilter.addEventListener('change', (e) => {
            currentHKFilter.status = e.target.value;
            loadHousekeepingData();
        });
    }

    if (dateFilter) {
        dateFilter.addEventListener('change', (e) => {
            currentHKFilter.date = e.target.value;
            loadHousekeepingData();
        });
    }
}

// Setup housekeeping modal
function setupHousekeepingModal() {
    // Called when modal opens
}

// Open housekeeping modal
function openHousekeepingModal(hkId = null) {
    const isEdit = !!hkId;
    const data = getData();
    const hk = isEdit ? data.housekeeping.find(h => h.id === hkId) : null;
    const rooms = data.rooms;

    const modalHTML = `
        <div class="modal-overlay" id="housekeeping-modal-overlay">
            <div class="modal modal-sm">
                <div class="modal-header">
                    <h3><i class="fas fa-broom"></i> ${isEdit ? 'Edit Task' : 'Add Housekeeping Task'}</h3>
                    <button class="modal-close" onclick="closeHousekeepingModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="housekeeping-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-info-circle"></i> Task Details</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="hk-room">Room Number *</label>
                                    <select id="hk-room" name="roomNumber" required>
                                        <option value="">Select room</option>
                                        ${rooms.map(r => `
                                            <option value="${r.number}" ${hk?.roomNumber === r.number ? 'selected' : ''}>
                                                ${r.number} (${formatRoomType(r.type)}) - ${r.status}
                                            </option>
                                        `).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="hk-assigned">Assigned To *</label>
                                    <input type="text" id="hk-assigned" name="assignedTo" value="${hk?.assignedTo || ''}" required placeholder="Staff name">
                                </div>
                                <div class="form-group">
                                    <label for="hk-status">Status *</label>
                                    <select id="hk-status" name="status" required>
                                        <option value="pending" ${hk?.status === 'pending' ? 'selected' : ''}>Pending</option>
                                        <option value="in-progress" ${hk?.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                                        <option value="completed" ${hk?.status === 'completed' ? 'selected' : ''}>Completed</option>
                                        <option value="inspected" ${hk?.status === 'inspected' ? 'selected' : ''}>Inspected</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-clock"></i> Schedule</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="hk-start">Start Time *</label>
                                    <input type="datetime-local" id="hk-start" name="startTime" value="${hk?.startTime ? hk.startTime.split('T')[0] + 'T' + hk.startTime.split('T')[1].slice(0,5) : ''}" required>
                                </div>
                                <div class="form-group">
                                    <label for="hk-end">End Time</label>
                                    <input type="datetime-local" id="hk-end" name="endTime" value="${hk?.endTime ? hk.endTime.split('T')[0] + 'T' + hk.endTime.split('T')[1].slice(0,5) : ''}">
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-clipboard-check"></i> Inspection</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="hk-inspection">Inspection Result</label>
                                    <select id="hk-inspection" name="inspection">
                                        <option value="pending" ${hk?.inspection === 'pending' ? 'selected' : ''}>Pending</option>
                                        <option value="passed" ${hk?.inspection === 'passed' ? 'selected' : ''}>Passed</option>
                                        <option value="failed" ${hk?.inspection === 'failed' ? 'selected' : ''}>Failed</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-sticky-note"></i> Notes</h4>
                            <div class="form-group">
                                <textarea id="hk-notes" name="notes" rows="3" placeholder="Additional notes...">${hk?.notes || ''}</textarea>
                            </div>
                        </div>

                        ${isEdit ? `<input type="hidden" name="id" value="${hk.id}">` : ''}
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeHousekeepingModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveHousekeepingFromModal()">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update Task' : 'Add Task'}
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    setTimeout(() => {
        const overlay = document.getElementById('housekeeping-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeHousekeepingModal() {
    const overlay = document.getElementById('housekeeping-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function saveHousekeepingFromModal() {
    const form = document.getElementById('housekeeping-form');
    if (!form) return;

    const formData = new FormData(form);
    const hkId = formData.get('id');
    const roomNumber = formData.get('roomNumber');
    const assignedTo = formData.get('assignedTo');
    const status = formData.get('status');
    const startTime = formData.get('startTime');
    const endTime = formData.get('endTime');
    const inspection = formData.get('inspection');
    const notes = formData.get('notes');

    // Validate
    if (!roomNumber || !assignedTo || !startTime) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    const data = getData();

    if (hkId) {
        // Update existing
        const hkIndex = data.housekeeping.findIndex(h => h.id === hkId);
        if (hkIndex === -1) {
            showToast('Task not found', 'error');
            return;
        }
        data.housekeeping[hkIndex] = {
            ...data.housekeeping[hkIndex],
            roomNumber,
            assignedTo,
            status,
            startTime,
            endTime,
            inspection,
            notes
        };
        showToast('Housekeeping task updated successfully', 'success');
    } else {
        // Add new
        data.housekeeping.push({
            id: `HK-${Date.now()}`,
            roomNumber,
            assignedTo,
            status,
            startTime,
            endTime,
            inspection,
            notes
        });
        showToast('Housekeeping task added successfully', 'success');
    }

    saveData(data);
    closeHousekeepingModal();
    loadHousekeepingData();
}

// Mark housekeeping complete
function markHousekeepingComplete(hkId) {
    const data = getData();
    const hk = data.housekeeping.find(h => h.id === hkId);
    if (!hk) return;

    hk.status = 'completed';
    hk.endTime = new Date().toISOString();
    saveData(data);

    showToast('Task marked as completed', 'success');
    loadHousekeepingData();
}

// Filter housekeeping
function filterHousekeeping() {
    currentHKFilter = {
        status: document.getElementById('hk-status-filter')?.value || '',
        date: document.getElementById('hk-date')?.value || ''
    };
    loadHousekeepingData();
}

