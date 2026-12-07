/* ========================================
   USER MANAGEMENT MODULE
   ======================================== */

// Initialize users page
function initUsers() {
    loadUsers();
    setupUserModal();
}

// Load users
function loadUsers() {
    const data = getData();
    const users = data.users;

    const tbody = document.getElementById('users-tbody');
    if (!tbody) return;

    tbody.innerHTML = users.map(user => `
        <tr>
            <td>${user.firstName} ${user.lastName}</td>
            <td>${user.email}</td>
            <td>${user.phone}</td>
            <td><span class="role-badge ${getRoleColorClass(user.role)}">${escapeHtml(getRoleLabel(user.role))}</span></td>
            <td><span class="status-badge status-${user.status}">${user.status}</span></td>
            <td>${user.lastLogin || 'Never'}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn edit" title="Edit" onclick="openUserModal('${user.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" title="Delete" onclick="deleteUser('${user.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Human-readable role name ("user" shows as "User").
function getRoleLabel(role) {
    return (USER_ROLES[role] && USER_ROLES[role].name) || (role ? role.charAt(0).toUpperCase() + role.slice(1) : 'User');
}

// What each role can see, shown under the Role dropdown.
const ROLE_DESCRIPTIONS = {
    user: 'Normal customer: online reservation, Restaurant, Bar, Souvenir Shop and My Orders only.',
    receptionist: 'Front desk: dashboard, rooms, reservations, check-in/out, guests, payments, restaurant, bar, souvenir, inventory, housekeeping and reports.',
    cashier: 'Cashier: dashboard, reservations, check-in/out, guests, payments, restaurant, bar, souvenir and inventory.',
    admin: 'Administrator: every feature, including Users and Settings.'
};

function updateRoleDescription() {
    const select = document.getElementById('user-role');
    const note = document.getElementById('user-role-description');
    if (select && note) note.textContent = ROLE_DESCRIPTIONS[select.value] || '';
}

// Setup user modal
function setupUserModal() {
    // Called when modal opens
}

// Open user modal
function openUserModal(userId = null) {
    const isEdit = !!userId;
    const data = getData();
    const user = isEdit ? data.users.find(u => u.id === userId) : null;

    const modalHTML = `
        <div class="modal-overlay" id="user-modal-overlay">
            <div class="modal modal-sm">
                <div class="modal-header">
                    <h3><i class="fas fa-user-cog"></i> ${isEdit ? 'Edit User' : 'Add New User'}</h3>
                    <button class="modal-close" onclick="closeUserModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="user-form" class="data-entry-form">
                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-user"></i> Personal Information</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="user-firstname">First Name *</label>
                                    <input type="text" id="user-firstname" name="firstName" value="${user?.firstName || ''}" required>
                                </div>
                                <div class="form-group">
                                    <label for="user-lastname">Last Name *</label>
                                    <input type="text" id="user-lastname" name="lastName" value="${user?.lastName || ''}" required>
                                </div>
                                <div class="form-group">
                                    <label for="user-email">Email *</label>
                                    <input type="email" id="user-email" name="email" value="${user?.email || ''}" required>
                                </div>
                                <div class="form-group">
                                    <label for="user-phone">Phone *</label>
                                    <input type="tel" id="user-phone" name="phone" value="${user?.phone || ''}" required>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section">
                            <h4 class="data-entry-section-title"><i class="fas fa-user-tag"></i> Role & Status</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="user-role">Role *</label>
                                    <select id="user-role" name="role" required onchange="updateRoleDescription()">
                                        ${ASSIGNABLE_ROLES.map(r => `<option value="${r}" ${(user ? user.role : DEFAULT_REGISTER_ROLE) === r ? 'selected' : ''}>${getRoleLabel(r)}</option>`).join('')}
                                    </select>
                                    <small id="user-role-description" class="form-hint">${escapeHtml(ROLE_DESCRIPTIONS[user ? user.role : DEFAULT_REGISTER_ROLE] || '')}</small>
                                </div>
                                <div class="form-group">
                                    <label for="user-status">Status *</label>
                                    <select id="user-status" name="status" required>
                                        <option value="active" ${user?.status === 'active' ? 'selected' : ''}>Active</option>
                                        <option value="inactive" ${user?.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="data-entry-section" ${!isEdit ? '' : 'style="display: none;"'}>
                            <h4 class="data-entry-section-title"><i class="fas fa-lock"></i> Password</h4>
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="user-password">Password *</label>
                                    <input type="password" id="user-password" name="password" ${!isEdit ? 'required' : ''} minlength="6" placeholder="${isEdit ? 'Leave blank to keep current' : 'Minimum 6 characters'}">
                                </div>
                                <div class="form-group">
                                    <label for="user-confirm">Confirm Password *</label>
                                    <input type="password" id="user-confirm" name="confirmPassword" ${!isEdit ? 'required' : ''} minlength="6" placeholder="Confirm password">
                                </div>
                            </div>
                        </div>

                        ${isEdit ? `<input type="hidden" name="id" value="${user.id}">` : ''}
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeUserModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="saveUserFromModal()">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update User' : 'Add User'}
                    </button>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('modals-container');
    container.innerHTML = modalHTML;

    setTimeout(() => {
        const overlay = document.getElementById('user-modal-overlay');
        overlay.style.display = 'flex';
        overlay.classList.add('show');
    }, 10);
}

function closeUserModal() {
    const overlay = document.getElementById('user-modal-overlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 300);
    }
}

function saveUserFromModal() {
    const form = document.getElementById('user-form');
    if (!form) return;

    const formData = new FormData(form);
    const userId = formData.get('id');
    const firstName = formData.get('firstName');
    const lastName = formData.get('lastName');
    const email = formData.get('email');
    const phone = formData.get('phone');
    const role = formData.get('role');
    const status = formData.get('status');
    const password = formData.get('password');
    const confirmPassword = formData.get('confirmPassword');

    // Validate
    if (!firstName || !lastName || !email || !phone || !role || !status) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    if (!userId && (!password || password.length < 6)) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }

    if (!userId && password !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
    }

    const data = getData();

    if (userId) {
        // Update existing
        const userIndex = data.users.findIndex(u => u.id === userId);
        if (userIndex === -1) {
            showToast('User not found', 'error');
            return;
        }
        if (!ASSIGNABLE_ROLES.includes(role)) {
            showToast('Please choose a valid role', 'error');
            return;
        }
        const previous = data.users[userIndex];
        const isSelf = userId === sessionStorage.getItem('current_user_id');
        const otherActiveAdmins = data.users.filter(u => u.id !== userId && u.role === 'admin' && u.status === 'active').length;
        if (previous.role === 'admin' && (role !== 'admin' || status !== 'active') && (isSelf || otherActiveAdmins === 0)) {
            showToast(isSelf
                ? 'You cannot remove your own administrator access.'
                : 'There must be at least one active administrator.', 'error');
            return;
        }
        data.users[userIndex] = {
            ...data.users[userIndex],
            firstName,
            lastName,
            email,
            phone,
            role,
            status
        };
        showToast('User updated successfully', 'success');
    } else {
        if (!ASSIGNABLE_ROLES.includes(role)) {
            showToast('Please choose a valid role', 'error');
            return;
        }
        // Check if email already exists
        if (data.users.some(u => String(u.email).toLowerCase() === String(email).toLowerCase())) {
            showToast('Email already exists', 'error');
            return;
        }
        // Add new (ids follow the highest existing number so they never repeat after a delete)
        const nextNumber = data.users.reduce((highest, u) => {
            const number = Number(String(u.id).replace(/\D/g, ''));
            return Number.isFinite(number) ? Math.max(highest, number) : highest;
        }, 0) + 1;
        data.users.push({
            id: `USR-${String(nextNumber).padStart(3, '0')}`,
            firstName,
            lastName,
            email,
            phone,
            role,
            status,
            password,
            createdAt: new Date().toISOString(),
            lastLogin: ''
        });
        showToast('User added successfully', 'success');
    }

    saveData(data);
    closeUserModal();
    loadUsers();
}

// Delete user
function deleteUser(userId) {
    // Prevent deleting self
    const currentUserId = sessionStorage.getItem('current_user_id');
    if (userId === currentUserId) {
        showToast('You cannot delete your own account', 'error');
        return;
    }

    const target = getData().users.find(u => u.id === userId);
    if (target && target.role === 'admin' &&
        !getData().users.some(u => u.id !== userId && u.role === 'admin' && u.status === 'active')) {
        showToast('There must be at least one active administrator.', 'error');
        return;
    }

    if (!confirm('Are you sure you want to delete this user?')) return;

    const data = getData();
    data.users = data.users.filter(u => u.id !== userId);
    saveData(data);

    showToast('User deleted', 'success');
    loadUsers();
}

