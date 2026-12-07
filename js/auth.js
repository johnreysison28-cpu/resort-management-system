/* ========================================
   AUTHENTICATION MODULE - Resort Management System
   ======================================== */

const USER_ROLES = {
    admin: {
        name: "Admin",
        color: "#1e6f5c",
        icon: "fa-user-tie",
        canEditUsers: true,
        canEditSettings: true,
        canManageRooms: true,
        canManageReservations: true,
        canCheckIn: true,
        canCheckOut: true,
        canManagePayments: true,
        canViewAll: true
    },
    receptionist: {
        name: "Receptionist",
        color: "#3498db",
        icon: "fa-user",
        canEditUsers: false,
        canEditSettings: false,
        canManageRooms: true,
        canManageReservations: true,
        canCheckIn: true,
        canCheckOut: true,
        canManagePayments: true,
        canViewAll: false
    },
    cashier: {
        name: "Cashier",
        color: "#27ae60",
        icon: "fa-money-bill-wave",
        canEditUsers: false,
        canEditSettings: false,
        canManageRooms: false,
        canManageReservations: true,
        canCheckIn: true,
        canCheckOut: true,
        canManagePayments: true,
        canViewAll: false
    },
    user: {
        name: "User",
        color: "#e67e22",
        icon: "fa-user",
        canEditUsers: false,
        canEditSettings: false,
        canManageRooms: false,
        canManageReservations: false,
        canCheckIn: false,
        canCheckOut: false,
        canManagePayments: false,
        canViewAll: false
    }
};

// Roles an administrator can assign. Self-registration never offers a role:
// everyone who registers is a normal "user" until an admin changes it.
const ASSIGNABLE_ROLES = ['user', 'receptionist', 'cashier', 'admin'];
const DEFAULT_REGISTER_ROLE = 'user';

// The page each role lands on after signing in.
function getHomePage(role = getCurrentRole()) {
    if (role === 'guest') return 'guest-portal';
    if (role === 'user') return 'my-reservations';
    return 'dashboard';
}

// Check if user is authenticated. "Remember me" sessions are restored into
// sessionStorage so the rest of the app can keep reading the session keys.
function isAuthenticated() {
    let role = sessionStorage.getItem('current_role');

    if (!role) {
        const rememberedRole = localStorage.getItem('resort_remember_role');
        if (rememberedRole) {
            sessionStorage.setItem('current_role', rememberedRole);
            const rememberedId = localStorage.getItem('resort_remember_id');
            const rememberedName = localStorage.getItem('resort_remember_name');
            if (rememberedId) sessionStorage.setItem('current_user_id', rememberedId);
            if (rememberedName) sessionStorage.setItem('current_user_name', rememberedName);
            role = rememberedRole;
        }
    }

    return !!role;
}

// Get current user
function getCurrentUser() {
    if (!isAuthenticated()) return null;

    const role = sessionStorage.getItem('current_role');
    const userId = sessionStorage.getItem('current_user_id');
    if (role === 'guest') {
        return { id: 'GUEST-GUEST', role: 'guest', firstName: 'Guest', lastName: 'User' };
    }

    const data = getData();
    if (userId) return data.users.find(u => u.id === userId) || null;
    return data.users.find(u => u.role === role) || null;
}

// Ask the server to check the credentials. The server is the only place that can
// verify passwords once they are hashed. Returns { status, user }:
// 'ok' (valid), 'denied' (wrong email/password) or 'offline' (no server reachable).
async function serverLogin(email, password) {
    if (location.protocol === 'file:') return { status: 'offline' };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
        const response = await fetch('api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
            signal: controller.signal
        });
        if (response.status === 401) return { status: 'denied' };
        if (!response.ok) return { status: 'offline' };
        const body = await response.json();
        return { status: 'ok', user: body.user };
    } catch {
        return { status: 'offline' };
    } finally {
        clearTimeout(timeout);
    }
}

// Check an email/password pair: against the server when it is running,
// otherwise against the accounts saved on this device.
async function verifyCredentials(email, password) {
    const wanted = String(email || '').trim().toLowerCase();
    const remote = await serverLogin(wanted, password);
    if (remote.status === 'ok') {
        const local = getData().users.find(u => u.id === remote.user.id);
        return { success: true, user: { ...local, ...remote.user } };
    }
    if (remote.status === 'denied') return { success: false };

    const user = getData().users.find(u => String(u.email).toLowerCase() === wanted && u.status === 'active');
    if (user && user.password && user.password === password) return { success: true, user };
    return { success: false };
}

// Start a session for a verified user.
function startSession(user, remember = false) {
    const fullName = `${user.firstName} ${user.lastName}`;
    sessionStorage.setItem('current_role', user.role);
    sessionStorage.setItem('current_user_id', user.id);
    sessionStorage.setItem('current_user_name', fullName);

    if (remember) {
        localStorage.setItem('resort_logged_in', 'true');
        localStorage.setItem('resort_remember_role', user.role);
        localStorage.setItem('resort_remember_id', user.id);
        localStorage.setItem('resort_remember_name', fullName);
    } else {
        localStorage.removeItem('resort_logged_in');
        localStorage.removeItem('resort_remember_role');
        localStorage.removeItem('resort_remember_id');
        localStorage.removeItem('resort_remember_name');
    }
}

// Sign in with the email/password typed on the login form
async function loginWithCredentials(email, password, remember = false) {
    const result = await verifyCredentials(email, password);
    if (!result.success) return { success: false, message: 'Invalid email or password.' };
    startSession(result.user, remember);
    return { success: true, user: result.user };
}

// Login as guest
function loginAsGuest() {
    sessionStorage.setItem('current_role', 'guest');
    sessionStorage.setItem('current_user_id', 'GUEST-GUEST');
    sessionStorage.setItem('current_user_name', 'Guest User');
    localStorage.setItem('resort_logged_in', 'true');
    return { success: true, user: { role: 'guest', name: 'Guest' } };
}

// Open the read-only guest portal without a staff account.
function continueAsGuest() {
    loginAsGuest();
    document.getElementById('landing-page').classList.remove('active');
    document.getElementById('login-page').classList.remove('active');
    document.getElementById('register-page').classList.remove('active');
    document.getElementById('forgot-page').classList.remove('active');
    document.getElementById('main-app').classList.add('active');
    setupUserInfo();
    applyRoleNavigation();
    showPage(getHomePage('guest'));
    showToast('Guest view: enter your room number or booking reference to see your bill.', 'info');
}

// Logout function
function logout() {
    sessionStorage.removeItem('current_role');
    sessionStorage.removeItem('current_user_id');
    sessionStorage.removeItem('current_user_name');
    localStorage.removeItem('resort_logged_in');
    localStorage.removeItem('resort_remember_role');
    localStorage.removeItem('resort_remember_id');
    localStorage.removeItem('resort_remember_name');
    window.location.href = 'index.html';
}

// Check password visibility
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
    input.setAttribute('type', type);
}

// With no staff accounts yet, the first account is the administrator.
// The Admin role is offered on the register form only in that case.
function isFirstRun() {
    return getData().users.length === 0;
}

// The role a new self-registered account receives. Only the very first account
// (no users yet) becomes the administrator; everyone else is a normal user.
function getRegistrationRole() {
    return isFirstRun() ? 'admin' : DEFAULT_REGISTER_ROLE;
}

function updateFirstRunState() {
    const firstRun = isFirstRun();
    const hint = document.getElementById('first-run-hint');
    if (hint) hint.hidden = !firstRun;
    const note = document.getElementById('register-first-run-note');
    if (note) note.hidden = !firstRun;
    const title = document.getElementById('register-title');
    if (title) title.textContent = firstRun ? 'Create Administrator Account' : 'Create Account';
    const subtitle = document.getElementById('register-subtitle');
    if (subtitle) {
        subtitle.textContent = firstRun
            ? 'Set up the first account to start managing the resort.'
            : 'Register to book rooms online and order from our restaurant, bar and souvenir shop.';
    }
}

// Show register form
function showRegister() {
    updateFirstRunState();
    document.getElementById('landing-page').classList.remove('active');
    document.getElementById('login-page').classList.remove('active');
    document.getElementById('forgot-page').classList.remove('active');
    document.getElementById('register-page').classList.add('active');
    window.scrollTo({ top: 0, behavior: 'instant' });
}

// Show login form
function showLogin() {
    updateFirstRunState();
    document.getElementById('landing-page').classList.remove('active');
    document.getElementById('register-page').classList.remove('active');
    document.getElementById('forgot-page').classList.remove('active');
    document.getElementById('login-page').classList.add('active');
    window.scrollTo({ top: 0, behavior: 'instant' });
}

// Show forgot password
function showForgotPassword() {
    document.getElementById('landing-page').classList.remove('active');
    document.getElementById('login-page').classList.remove('active');
    document.getElementById('register-page').classList.remove('active');
    document.getElementById('forgot-page').classList.add('active');

    // Always start from the email step.
    const form = document.getElementById('forgot-form');
    if (form) {
        form.reset();
        delete form.dataset.verified;
        delete form.dataset.email;
    }
    const step2 = document.getElementById('forgot-step-2');
    if (step2) step2.hidden = true;
    const submit = document.getElementById('forgot-submit');
    if (submit) submit.textContent = 'Verify Email';
    const hint = document.getElementById('forgot-hint');
    if (hint) hint.textContent = "We'll verify the account on this device, then let you set a new password.";

    window.scrollTo({ top: 0, behavior: 'instant' });
}

// Two-step local password reset: verify the email, then set a new password.
function handleForgotPasswordSubmit(form) {
    if (!form) return;
    const step2 = document.getElementById('forgot-step-2');
    const submit = document.getElementById('forgot-submit');
    const hint = document.getElementById('forgot-hint');

    if (!form.dataset.verified) {
        const email = document.getElementById('forgot-email').value.trim();
        const data = getData();
        const user = data.users.find(u => u.email.toLowerCase() === email.toLowerCase());

        if (!user) {
            showToast('No account was found with that email address.', 'error');
            return;
        }

        form.dataset.verified = 'true';
        form.dataset.email = user.email;
        if (step2) step2.hidden = false;
        if (submit) submit.textContent = 'Reset Password';
        if (hint) hint.textContent = `Account verified for ${user.email}. Choose a new password below.`;
        document.getElementById('forgot-new-password')?.focus();
        showToast('Account verified. Set a new password.', 'success');
        return;
    }

    const newPassword = document.getElementById('forgot-new-password').value;
    const confirmPassword = document.getElementById('forgot-confirm-password').value;

    if (newPassword.length < 6) {
        showToast('Password must be at least 6 characters.', 'error');
        return;
    }
    if (newPassword !== confirmPassword) {
        showToast('The new passwords do not match.', 'error');
        return;
    }

    const data = getData();
    const user = data.users.find(u => u.email.toLowerCase() === String(form.dataset.email).toLowerCase());
    if (!user) {
        showToast('That account no longer exists.', 'error');
        return;
    }

    user.password = newPassword;
    saveData(data);

    if (step2) step2.hidden = true;
    delete form.dataset.verified;
    delete form.dataset.email;
    form.reset();
    if (submit) submit.textContent = 'Verify Email';
    if (hint) hint.textContent = "We'll verify the account on this device, then let you set a new password.";

    showToast('Password updated. Sign in with your new password.', 'success');
    showLogin();
    document.getElementById('login-email').value = user.email;
    document.getElementById('login-password').focus();
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validateRegisterForm() {
    const firstname = document.getElementById('reg-firstname').value.trim();
    const lastname = document.getElementById('reg-lastname').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm').value;

    if (!firstname) {
        showToast('Please enter your first name', 'error');
        return false;
    }

    if (!lastname) {
        showToast('Please enter your last name', 'error');
        return false;
    }

    if (!email) {
        showToast('Please enter your email', 'error');
        return false;
    }

    if (!validateEmail(email)) {
        showToast('Please enter a valid email address', 'error');
        return false;
    }

    if (!phone) {
        showToast('Please enter your phone number', 'error');
        return false;
    }

    if (phone.length < 10) {
        showToast('Phone number must be at least 10 digits', 'error');
        return false;
    }

    if (!password) {
        showToast('Please enter a password', 'error');
        return false;
    }

    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return false;
    }

    if (password !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return false;
    }

    const terms = document.getElementById('reg-terms');
    if (!terms || !terms.checked) {
        showToast('Please agree to the Terms of Service and Privacy Policy', 'error');
        return false;
    }

    const existing = getData().users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
        showToast('An account with this email already exists', 'error');
        return false;
    }

    return true;
}

// Show toast notification
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: 'fa-circle-check',
        error: 'fa-circle-xmark',
        warning: 'fa-circle-exclamation',
        info: 'fa-circle-info'
    };

    toast.innerHTML = `
        <i class="fas ${icons[type] || icons.info}" style="color: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : type === 'warning' ? '#f39c12' : '#3498db'}"></i>
        <div class="toast-content">
            <div class="toast-title">${type.charAt(0).toUpperCase() + type.slice(1)}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;

    container.appendChild(toast);

    // Auto remove after 5 seconds
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 5000);
}

// Initial page state is handled by initApp() in js/main.js so the app boots once.

// Update pending reservations badge
function updatePendingReservationsBadge() {
    const data = getData();
    const pending = data.reservations.filter(r => r.status === 'pending').length;
    const badge = document.getElementById('pending-reservations-badge');
    if (badge) {
        badge.textContent = pending;
        badge.style.display = pending > 0 ? 'inline' : 'none';
    }
}

// Update low stock badge
function updateLowStockBadge() {
    const data = getData();
    const lowStock = data.inventory.filter(i => i.stock <= i.minStock && i.stock > 0).length;
    const badge = document.getElementById('low-stock-badge');
    if (badge) {
        badge.textContent = lowStock;
        badge.style.display = lowStock > 0 ? 'inline' : 'none';
    }
}

// Get role color class
function getRoleColorClass(role) {
    const colors = {
        admin: 'primary',
        receptionist: 'info',
        cashier: 'success',
        user: 'warning',
        guest: 'warning'
    };
    return colors[role] || 'secondary';
}

// Display name for a user record (seed data stores firstName/lastName)
function getUserDisplayName(user) {
    if (!user) return 'User';
    return user.name || [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email || 'User';
}

// Get current user role
// The role comes from the saved account, so when an administrator changes a
// user's role it applies on their next page change without signing in again.
function getCurrentRole() {
    const stored = sessionStorage.getItem('current_role')
        || localStorage.getItem('resort_remember_role')
        || 'guest';
    if (stored === 'guest') return 'guest';
    const userId = sessionStorage.getItem('current_user_id') || localStorage.getItem('resort_remember_id');
    const live = userId ? getData().users.find(u => u.id === userId) : null;
    return (live && live.role) || stored;
}

// Format Philippine Peso
function formatCurrency(amount) {
    return '₱' + amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Format date time
function formatDateTime(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Format date short
function formatDateShort(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PH', {
        month: 'short',
        day: 'numeric'
    });
}

// Calculate reservation cost
function calculateReservationCost(roomId, checkIn, checkOut, guests, extraBeds) {
    const data = getData();
    const room = data.rooms.find(r => r.id === roomId);
    if (!room) return 0;

    const nights = Math.max(1, (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24));
    const baseRate = room.rate;
    const total = baseRate * nights;
    const extraBedCharges = extraBeds * data.settings.bedRate * nights;

    return total + extraBedCharges;
}

// Calculate 50% down payment
function calculateDownPayment(totalCost) {
    return Math.round(totalCost * 0.5);
}

// Calculate remaining balance
function calculateBalance(totalCost, downPayment) {
    return totalCost - downPayment;
}

// Generate reservation reference number
function generateReservationRef() {
    const data = getData();
    const existingRefs = data.reservations.map(r => r.ref);
    const lastNum = existingRefs.length > 0
        ? parseInt(existingRefs[existingRefs.length - 1].split('-')[2])
        : 0;
    const newNum = lastNum + 1;
    const year = new Date().getFullYear();
    return `RES-${year}-${newNum.toString().padStart(3, '0')}`;
}

// Save notification
function saveNotification(notificationData) {
    const data = getData();
    data.notifications.unshift(notificationData);
    if (data.notifications.length > 50) {
        data.notifications = data.notifications.slice(0, 50);
    }
    saveData(data);
}

// Save activity log
function saveActivityLog(activityData) {
    const data = getData();
    data.activityLogs.unshift(activityData);
    if (data.activityLogs.length > 100) {
        data.activityLogs = data.activityLogs.slice(0, 100);
    }
    saveData(data);
}
