/**
 * Authentication System JavaScript
 * Handles user registration, login, logout, and session management
 */

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeAuth();
    setupAuthEventListeners();
    updateNavbar();
});

/**
 * Initialize authentication system
 */
function initializeAuth() {
    // Check if user is already logged in
    const currentUser = getCurrentUser();
    if (currentUser) {
        updateNavbar();
    }
    
    // Redirect if already logged in and on login/register page
    if (currentUser && (window.location.pathname.includes('login.html') || window.location.pathname.includes('register.html'))) {
        window.location.href = 'index.html';
    }
}

/**
 * Setup authentication event listeners
 */
function setupAuthEventListeners() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
        setupRegisterValidation();
    }
    
    // Password toggle buttons
    setupPasswordToggle('togglePassword', 'password');
    setupPasswordToggle('toggleConfirmPassword', 'confirmPassword');
    
    // Phone formatting
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', formatPhoneNumber);
    }
}

/**
 * Handle user login
 */
function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe').checked;
    
    if (!validateLoginForm(email, password)) {
        return;
    }
    
    const users = getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (!user) {
        showToast('E-mail não encontrado. Verifique seus dados ou cadastre-se.', 'error');
        return;
    }
    
    const passwordHash = hashPassword(password);
    if (user.passwordHash !== passwordHash) {
        showToast('Senha incorreta. Tente novamente.', 'error');
        return;
    }
    
    // Create session
    const sessionData = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        loginTime: new Date().toISOString(),
        rememberMe: rememberMe
    };
    
    setCurrentUser(sessionData);
    showToast(`Bem-vindo(a), ${user.firstName}!`, 'success');
    
    // Redirect to intended page or home
    const redirectUrl = sessionStorage.getItem('redirectAfterLogin') || 'index.html';
    sessionStorage.removeItem('redirectAfterLogin');
    
    setTimeout(() => {
        window.location.href = redirectUrl;
    }, 1500);
}

/**
 * Handle user registration
 */
function handleRegister(e) {
    e.preventDefault();
    
    const formData = {
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        birthDate: document.getElementById('birthDate').value,
        password: document.getElementById('password').value,
        confirmPassword: document.getElementById('confirmPassword').value,
        acceptTerms: document.getElementById('acceptTerms').checked,
        newsletter: document.getElementById('newsletter').checked
    };
    
    if (!validateRegisterForm(formData)) {
        return;
    }
    
    const users = getUsers();
    
    // Check if email already exists
    if (users.find(u => u.email.toLowerCase() === formData.email.toLowerCase())) {
        showToast('Este e-mail já está cadastrado. Tente fazer login.', 'error');
        return;
    }
    
    // Create new user
    const newUser = {
        id: generateUserId(),
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        birthDate: formData.birthDate,
        passwordHash: hashPassword(formData.password),
        newsletter: formData.newsletter,
        createdAt: new Date().toISOString(),
        isActive: true
    };
    
    // Save user
    users.push(newUser);
    saveUsers(users);
    
    showToast('Conta criada com sucesso! Redirecionando para login...', 'success');
    
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 2000);
}

/**
 * Logout user
 */
function logout() {
    localStorage.removeItem('currentUser');
    sessionStorage.clear();
    showToast('Logout realizado com sucesso!', 'info');
    
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}

/**
 * Validate login form
 */
function validateLoginForm(email, password) {
    let isValid = true;
    
    if (!email || !isValidEmail(email)) {
        showToast('Por favor, digite um e-mail válido.', 'warning');
        isValid = false;
    }
    
    if (!password || password.length < 6) {
        showToast('Por favor, digite sua senha.', 'warning');
        isValid = false;
    }
    
    return isValid;
}

/**
 * Validate registration form
 */
function validateRegisterForm(data) {
    let isValid = true;
    const errors = [];
    
    // Name validation
    if (!data.firstName || data.firstName.length < 2) {
        errors.push('Nome deve ter pelo menos 2 caracteres.');
        isValid = false;
    }
    
    if (!data.lastName || data.lastName.length < 2) {
        errors.push('Sobrenome deve ter pelo menos 2 caracteres.');
        isValid = false;
    }
    
    // Email validation
    if (!data.email || !isValidEmail(data.email)) {
        errors.push('Por favor, digite um e-mail válido.');
        isValid = false;
    }
    
    // Phone validation (optional but if provided, must be valid)
    if (data.phone && !isValidPhone(data.phone)) {
        errors.push('Por favor, digite um telefone válido.');
        isValid = false;
    }
    
    // Password validation
    if (!data.password || data.password.length < 8) {
        errors.push('A senha deve ter pelo menos 8 caracteres.');
        isValid = false;
    }
    
    if (!isStrongPassword(data.password)) {
        errors.push('A senha deve conter pelo menos uma letra e um número.');
        isValid = false;
    }
    
    if (data.password !== data.confirmPassword) {
        errors.push('As senhas não coincidem.');
        isValid = false;
    }
    
    // Terms acceptance
    if (!data.acceptTerms) {
        errors.push('Você deve aceitar os termos e condições.');
        isValid = false;
    }
    
    if (!isValid) {
        showToast(errors.join(' '), 'error');
    }
    
    return isValid;
}

/**
 * Setup register form validation
 */
function setupRegisterValidation() {
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    
    if (passwordInput) {
        passwordInput.addEventListener('input', function() {
            validatePasswordStrength(this.value);
        });
    }
    
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', function() {
            validatePasswordMatch();
        });
    }
    
    if (passwordInput) {
        passwordInput.addEventListener('input', validatePasswordMatch);
    }
}

/**
 * Validate password strength
 */
function validatePasswordStrength(password) {
    const passwordInput = document.getElementById('password');
    
    if (password.length < 8) {
        passwordInput.classList.add('is-invalid');
        passwordInput.classList.remove('is-valid');
    } else if (isStrongPassword(password)) {
        passwordInput.classList.add('is-valid');
        passwordInput.classList.remove('is-invalid');
    } else {
        passwordInput.classList.add('is-invalid');
        passwordInput.classList.remove('is-valid');
    }
}

/**
 * Validate password match
 */
function validatePasswordMatch() {
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const confirmInput = document.getElementById('confirmPassword');
    
    if (confirmPassword && password !== confirmPassword) {
        confirmInput.classList.add('is-invalid');
        confirmInput.classList.remove('is-valid');
    } else if (confirmPassword && password === confirmPassword) {
        confirmInput.classList.add('is-valid');
        confirmInput.classList.remove('is-invalid');
    }
}

/**
 * Setup password toggle functionality
 */
function setupPasswordToggle(toggleId, inputId) {
    const toggleBtn = document.getElementById(toggleId);
    const passwordInput = document.getElementById(inputId);
    
    if (toggleBtn && passwordInput) {
        toggleBtn.addEventListener('click', function() {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            const icon = this.querySelector('i');
            if (type === 'password') {
                icon.className = 'bi bi-eye';
            } else {
                icon.className = 'bi bi-eye-slash';
            }
        });
    }
}

/**
 * Format phone number input
 */
function formatPhoneNumber(e) {
    let value = e.target.value.replace(/\D/g, '');
    
    if (value.length <= 11) {
        value = value.replace(/(\d{2})(\d)/, '($1) $2');
        value = value.replace(/(\d{4,5})(\d{4})$/, '$1-$2');
    }
    
    e.target.value = value;
}

/**
 * Update navbar based on authentication status
 */
function updateNavbar() {
    const currentUser = getCurrentUser();
    const loginBtn = document.querySelector('a[href="login.html"]');
    const cartToggle = document.getElementById('cartToggle');
    
    if (currentUser && loginBtn) {
        // Replace login button with user menu
        const userMenu = createUserMenu(currentUser);
        loginBtn.parentElement.replaceChild(userMenu, loginBtn);
    }
}

/**
 * Create user menu for navbar
 */
function createUserMenu(user) {
    const userMenuHtml = `
        <div class="dropdown">
            <button class="btn btn-outline-primary dropdown-toggle" type="button" id="userDropdown" 
                    data-bs-toggle="dropdown" aria-expanded="false">
                <i class="bi bi-person-circle me-1"></i>${user.firstName}
            </button>
            <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="userDropdown">
                <li><h6 class="dropdown-header">${user.firstName} ${user.lastName}</h6></li>
                <li><hr class="dropdown-divider"></li>
                <li><a class="dropdown-item" href="meus-pedidos.html">
                    <i class="bi bi-bag-check me-2"></i>Meus Pedidos
                </a></li>
                <li><a class="dropdown-item" href="#" onclick="logout()">
                    <i class="bi bi-box-arrow-right me-2"></i>Sair
                </a></li>
            </ul>
        </div>
    `;
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = userMenuHtml;
    return tempDiv.firstElementChild;
}

/**
 * Check if user is authenticated (for protected pages)
 */
function requireAuth() {
    const currentUser = getCurrentUser();
    if (!currentUser) {
        sessionStorage.setItem('redirectAfterLogin', window.location.href);
        showToast('Você precisa fazer login para acessar esta página.', 'warning');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return false;
    }
    return true;
}

/**
 * Hash password using SHA-256 (simple implementation for demo)
 */
async function hashPassword(password) {
    // Simple SHA-256 implementation for demo purposes
    const encoder = new TextEncoder();
    const data = encoder.encode(password + 'modastyle_salt'); // Add salt
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generate unique user ID
 */
function generateUserId() {
    return 'user_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
}

/**
 * Get current user from localStorage
 */
function getCurrentUser() {
    try {
        const userData = localStorage.getItem('currentUser');
        return userData ? JSON.parse(userData) : null;
    } catch {
        return null;
    }
}

/**
 * Set current user in localStorage
 */
function setCurrentUser(userData) {
    localStorage.setItem('currentUser', JSON.stringify(userData));
}

/**
 * Get all users from localStorage
 */
function getUsers() {
    try {
        return JSON.parse(localStorage.getItem('users') || '[]');
    } catch {
        return [];
    }
}

/**
 * Save users to localStorage
 */
function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

/**
 * Validation helper functions
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function isValidPhone(phone) {
    const phoneRegex = /^\(\d{2}\)\s\d{4,5}-\d{4}$/;
    return phoneRegex.test(phone);
}

function isStrongPassword(password) {
    // At least 8 characters, contains letters and numbers
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    return password.length >= 8 && hasLetter && hasNumber;
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `alert alert-${type === 'error' ? 'danger' : type === 'success' ? 'success' : type === 'warning' ? 'warning' : 'info'} position-fixed`;
    toast.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    toast.innerHTML = `
        ${message}
        <button type="button" class="btn-close" onclick="this.parentElement.remove()"></button>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 5000);
}

// Make logout function available globally
window.logout = logout;
window.requireAuth = requireAuth;
