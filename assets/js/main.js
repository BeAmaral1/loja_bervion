// ModaStyle - Main JavaScript File

// Global variables
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let products = [];
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// Initialize Application
function initializeApp() {
    loadProducts();
    updateCartUI();
    setupEventListeners();
    handlePageSpecificLogic();
}

// Load products from JSON
async function loadProducts() {
    try {
        const response = await fetch('data/products.json');
        products = await response.json();
        
        // Update products display based on current page
        if (document.getElementById('featuredProducts')) {
            displayFeaturedProducts();
        }
        if (document.getElementById('productsGrid')) {
            displayProducts(products);
        }
        if (window.location.pathname.includes('product.html')) {
            displayProductDetails();
        }
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Cart toggle
    const cartToggle = document.getElementById('cartToggle');
    if (cartToggle) {
        cartToggle.addEventListener('click', () => {
            const cartSidebar = new bootstrap.Offcanvas(document.getElementById('cartSidebar'));
            cartSidebar.show();
        });
    }

    // Search functionality
    const searchForm = document.querySelector('form[role="search"]');
    if (searchForm) {
        searchForm.addEventListener('submit', handleSearch);
    }

    // Login/Register forms
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    if (loginForm) loginForm.addEventListener('submit', handleLogin);
    if (registerForm) registerForm.addEventListener('submit', handleRegister);

    // Show/hide login/register forms
    const showRegister = document.getElementById('showRegister');
    const showLogin = document.getElementById('showLogin');
    
    if (showRegister) {
        showRegister.addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('registerCard').style.display = 'block';
        });
    }
    
    if (showLogin) {
        showLogin.addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('registerCard').style.display = 'none';
        });
    }
}

// Handle page-specific logic
function handlePageSpecificLogic() {
    const currentPage = window.location.pathname.split('/').pop();
    
    switch (currentPage) {
        case 'products.html':
            setupProductsPage();
            break;
        case 'product.html':
            setupProductPage();
            break;
        case 'cart.html':
            setupCartPage();
            break;
        case 'checkout.html':
            setupCheckoutPage();
            break;
    }
}

// Products page setup
function setupProductsPage() {
    setupFilters();
    setupSorting();
    setupPagination();
}

// Setup filters
function setupFilters() {
    const applyFilters = document.getElementById('applyFilters');
    const clearFilters = document.getElementById('clearFilters');
    
    if (applyFilters) {
        applyFilters.addEventListener('click', filterProducts);
    }
    
    if (clearFilters) {
        clearFilters.addEventListener('click', clearAllFilters);
    }
}

// Filter products
function filterProducts() {
    let filteredProducts = [...products];
    
    // Category filter
    const categoryFilters = document.querySelectorAll('input[type="checkbox"][id^="cat"]:checked');
    if (categoryFilters.length > 0) {
        const categories = Array.from(categoryFilters).map(cb => cb.value);
        filteredProducts = filteredProducts.filter(p => categories.includes(p.category));
    }
    
    // Price filter
    const priceMin = parseFloat(document.getElementById('priceMin')?.value) || 0;
    const priceMax = parseFloat(document.getElementById('priceMax')?.value) || Infinity;
    filteredProducts = filteredProducts.filter(p => p.price >= priceMin && p.price <= priceMax);
    
    // Size filter
    const sizeFilters = document.querySelectorAll('input[id^="size"]:checked');
    if (sizeFilters.length > 0) {
        const sizes = Array.from(sizeFilters).map(cb => cb.value);
        filteredProducts = filteredProducts.filter(p => 
            p.sizes && p.sizes.some(size => sizes.includes(size))
        );
    }
    
    displayProducts(filteredProducts);
}

// Display products
function displayProducts(productsToShow) {
    const grid = document.getElementById('productsGrid');
    const resultsCount = document.getElementById('resultsCount');
    
    if (!grid) return;
    
    if (resultsCount) {
        resultsCount.textContent = `${productsToShow.length} produtos encontrados`;
    }
    
    grid.innerHTML = productsToShow.map(product => `
        <div class="col-md-6 col-lg-4">
            <div class="card product-card h-100 shadow-sm">
                <img src="${product.image}" class="card-img-top" alt="${product.name}">
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title">${product.name}</h5>
                    <p class="card-text text-muted flex-grow-1">${product.description}</p>
                    <div class="mt-auto">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="product-price">R$ ${product.price.toFixed(2)}</span>
                            ${product.originalPrice ? `<span class="product-original-price">R$ ${product.originalPrice.toFixed(2)}</span>` : ''}
                        </div>
                        <div class="d-flex gap-2">
                            <a href="product.html?id=${product.id}" class="btn btn-outline-primary flex-grow-1">Ver Detalhes</a>
                            <button class="btn btn-primary" onclick="addToCart(${product.id})">
                                <i class="bi bi-bag-plus"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Display featured products on home page
function displayFeaturedProducts() {
    const container = document.getElementById('featuredProducts');
    if (!container || !products.length) return;
    
    const featured = products.slice(0, 8);
    container.innerHTML = featured.map(product => `
        <div class="col-md-6 col-lg-3">
            <div class="card product-card h-100 shadow-sm" data-product-id="${product.id}">
                <img src="${product.image}" class="card-img-top product-image" alt="${product.name}">
                <div class="card-body d-flex flex-column">
                    <h6 class="card-title product-name">${product.name}</h6>
                    <div class="mt-auto">
                        <div class="product-price mb-2">R$ ${product.price.toFixed(2)}</div>
                        <button class="btn btn-primary btn-sm w-100 add-to-cart-btn" 
                                data-product-id="${product.id}"
                                data-product-name="${product.name}"
                                data-product-price="${product.price}"
                                data-product-image="${product.image}">
                            Adicionar ao Carrinho
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Add to cart
function addToCart(productId, quantity = 1, size = 'M', color = 'preto') {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    const existingItem = cart.find(item => 
        item.id === productId && item.size === size && item.color === color
    );
    
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            id: productId,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: quantity,
            size: size,
            color: color
        });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI();
    showToast('Produto adicionado ao carrinho!');
}

// Update cart UI
function updateCartUI() {
    const cartCount = document.getElementById('cartCount');
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    if (cartCount) {
        cartCount.textContent = totalItems;
    }
    
    if (cartItems) {
        if (cart.length === 0) {
            cartItems.innerHTML = '<p class="text-muted text-center">Carrinho vazio</p>';
        } else {
            cartItems.innerHTML = cart.map(item => `
                <div class="cart-item d-flex align-items-center">
                    <img src="${item.image}" alt="${item.name}" class="me-3">
                    <div class="flex-grow-1">
                        <h6 class="mb-1">${item.name}</h6>
                        <small class="text-muted">${item.size} - ${item.color}</small>
                        <div class="d-flex justify-content-between align-items-center mt-1">
                            <span>R$ ${item.price.toFixed(2)}</span>
                            <div class="d-flex align-items-center">
                                <button class="btn btn-sm btn-outline-secondary" onclick="updateCartQuantity(${item.id}, '${item.size}', '${item.color}', -1)">-</button>
                                <span class="mx-2">${item.quantity}</span>
                                <button class="btn btn-sm btn-outline-secondary" onclick="updateCartQuantity(${item.id}, '${item.size}', '${item.color}', 1)">+</button>
                            </div>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    }
    
    if (cartTotal) {
        cartTotal.textContent = totalPrice.toFixed(2);
    }
}

// Update cart quantity
function updateCartQuantity(productId, size, color, change) {
    const item = cart.find(item => 
        item.id === productId && item.size === size && item.color === color
    );
    
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            cart = cart.filter(cartItem => cartItem !== item);
        }
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartUI();
    }
}

// Handle search
function handleSearch(e) {
    e.preventDefault();
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    if (searchTerm) {
        window.location.href = `products.html?search=${encodeURIComponent(searchTerm)}`;
    }
}

// Handle login
function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    // Simple demo login
    const user = { email, name: email.split('@')[0] };
    localStorage.setItem('currentUser', JSON.stringify(user));
    currentUser = user;
    
    showToast('Login realizado com sucesso!');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}

// Handle register
function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    
    if (password !== confirmPassword) {
        showToast('Senhas não coincidem!', 'error');
        return;
    }
    
    const user = { email, name };
    localStorage.setItem('currentUser', JSON.stringify(user));
    currentUser = user;
    
    showToast('Cadastro realizado com sucesso!');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}

// Show toast notification
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `alert alert-${type === 'error' ? 'danger' : 'success'} alert-dismissible fade show position-fixed`;
    toast.style.top = '20px';
    toast.style.right = '20px';
    toast.style.zIndex = '1060';
    toast.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Setup checkout page
function setupCheckoutPage() {
    let currentStep = 1;
    const totalSteps = 4;
    
    const nextBtn = document.getElementById('nextStep');
    const prevBtn = document.getElementById('prevStep');
    const submitBtn = document.getElementById('submitOrder');
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (currentStep < totalSteps) {
                currentStep++;
                updateCheckoutStep(currentStep);
            }
        });
    }
    
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentStep > 1) {
                currentStep--;
                updateCheckoutStep(currentStep);
            }
        });
    }
    
    if (submitBtn) {
        submitBtn.addEventListener('click', handleOrderSubmit);
    }
    
    loadCheckoutItems();
}

// Update checkout step
function updateCheckoutStep(step) {
    // Hide all steps
    for (let i = 1; i <= 4; i++) {
        const stepElement = document.getElementById(`step${i}`);
        if (stepElement) {
            stepElement.style.display = i === step ? 'block' : 'none';
        }
    }
    
    // Update progress
    document.querySelectorAll('.step').forEach((el, index) => {
        el.classList.toggle('active', index + 1 === step);
        el.classList.toggle('completed', index + 1 < step);
    });
    
    // Update buttons
    const nextBtn = document.getElementById('nextStep');
    const prevBtn = document.getElementById('prevStep');
    const submitBtn = document.getElementById('submitOrder');
    
    if (prevBtn) prevBtn.style.display = step > 1 ? 'block' : 'none';
    if (nextBtn) nextBtn.style.display = step < 4 ? 'block' : 'none';
    if (submitBtn) submitBtn.style.display = step === 4 ? 'block' : 'none';
}

// Load checkout items
function loadCheckoutItems() {
    const container = document.getElementById('checkoutItems');
    const subtotal = document.getElementById('checkoutSubtotal');
    const total = document.getElementById('checkoutTotal');
    
    if (!container) return;
    
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    container.innerHTML = cart.map(item => `
        <div class="d-flex justify-content-between align-items-center mb-2">
            <div>
                <small>${item.name} (${item.quantity}x)</small>
            </div>
            <small>R$ ${(item.price * item.quantity).toFixed(2)}</small>
        </div>
    `).join('');
    
    if (subtotal) subtotal.textContent = `R$ ${totalPrice.toFixed(2)}`;
    if (total) total.textContent = `R$ ${totalPrice.toFixed(2)}`;
}

// Handle order submit
function handleOrderSubmit(e) {
    e.preventDefault();
    
    const order = {
        id: Date.now(),
        items: [...cart],
        total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        date: new Date().toISOString(),
        status: 'pending'
    };
    
    // Save order to localStorage
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    orders.push(order);
    localStorage.setItem('orders', JSON.stringify(orders));
    
    // Clear cart
    cart = [];
    localStorage.setItem('cart', JSON.stringify(cart));
    
    showToast('Pedido realizado com sucesso!');
    
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 2000);
}

// Clear all filters
function clearAllFilters() {
    document.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
    document.getElementById('priceMin').value = '';
    document.getElementById('priceMax').value = '';
    displayProducts(products);
}

// Setup sorting
function setupSorting() {
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            const sortBy = e.target.value;
            let sortedProducts = [...products];
            
            switch (sortBy) {
                case 'price-asc':
                    sortedProducts.sort((a, b) => a.price - b.price);
                    break;
                case 'price-desc':
                    sortedProducts.sort((a, b) => b.price - a.price);
                    break;
                case 'name':
                    sortedProducts.sort((a, b) => a.name.localeCompare(b.name));
                    break;
                default:
                    break;
            }
            
            displayProducts(sortedProducts);
        });
    }
}

// Setup pagination (basic implementation)
function setupPagination() {
    // Basic pagination setup - can be expanded
    const pagination = document.getElementById('pagination');
    if (pagination && products.length > 12) {
        // Add pagination logic here
    }
}
