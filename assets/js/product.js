/**
 * Product Page JavaScript
 * Handles product display, cart functionality, and user interactions
 */

// Global variables
let currentProduct = null;
let selectedVariant = {
    color: null,
    size: null,
    quantity: 1
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeProductPage();
    setupEventListeners();
    loadProductFromURL();
});

// Bridge for inline handlers used in product.html
window.addToCartFromProduct = function() {
    if (!currentProduct) return;
    const qty = selectedVariant.quantity || 1;
    const product = {
        id: String(currentProduct.id),
        name: currentProduct.name,
        price: currentProduct.price,
        image: currentProduct.image
    };
    if (window.PremiumCart) {
        for (let i = 0; i < qty; i++) PremiumCart.add(product);
        PremiumCart.open();
        PremiumCart.toast(`${currentProduct.name} adicionado ao carrinho`, 'success');
    } else {
        addToCartBasic({ ...product, quantity: qty, color: selectedVariant.color, size: selectedVariant.size });
        showToast(`${currentProduct.name} adicionado ao carrinho!`, 'success');
    }
};

window.buyNowFromProduct = function() {
    window.addToCartFromProduct();
    if (window.PremiumCart) {
        PremiumCart.checkout();
    } else {
        window.location.href = 'checkout.html';
    }
};

/**
 * Initialize product page
 */
function initializeProductPage() {
    updateCartCount();
    setupQuantityControls();
    setupVariantSelectors();
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Add to cart button
    const addToCartBtn = document.getElementById('addToCartBtn');
    if (addToCartBtn) {
        addToCartBtn.addEventListener('click', handleAddToCart);
    }

    // Wishlist button
    const wishlistBtn = document.getElementById('wishlistBtn');
    if (wishlistBtn) {
        wishlistBtn.addEventListener('click', handleAddToWishlist);
    }

    // Share button
    const shareBtn = document.getElementById('shareBtn');
    if (shareBtn) {
        shareBtn.addEventListener('click', handleShare);
    }
}

/**
 * Load product from URL parameter
 */
async function loadProductFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    
    if (productId) {
        await loadProduct(parseInt(productId));
    } else {
        // Load default product for demo
        await loadProduct(1);
    }
}

/**
 * Load product data
 */
async function loadProduct(productId) {
    try {
        showLoading(true);
        
        // Load products data
        const response = await fetch('data/products.json');
        const products = await response.json();
        
        currentProduct = products.find(p => p.id === productId);
        
        if (!currentProduct) {
            showError('Produto não encontrado');
            return;
        }
        
        await renderProduct(currentProduct);
        await loadSuggestedProducts(currentProduct.category);
        
    } catch (error) {
        console.error('Error loading product:', error);
        showError('Erro ao carregar produto');
    } finally {
        showLoading(false);
    }
}

/**
 * Render product information
 */
async function renderProduct(product) {
    // Update page title and breadcrumb
    document.title = `${product.name} - ModaStyle`;
    document.getElementById('productBreadcrumb').textContent = product.name;
    
    // Product name
    document.getElementById('productName').textContent = product.name;
    
    // Wire buttons to global systems (PremiumCart & Wishlist)
    const addBtn = document.getElementById('addToCartBtn');
    if (addBtn) {
        addBtn.classList.add('add-to-cart-btn');
        addBtn.dataset.productId = String(product.id);
        addBtn.dataset.productName = product.name;
        addBtn.dataset.productPrice = String(product.price);
        addBtn.dataset.productImage = product.image;
    }
    const wishBtn = document.getElementById('wishlistBtn');
    if (wishBtn) {
        wishBtn.classList.add('wishlist-btn');
        wishBtn.dataset.productId = String(product.id);
        wishBtn.dataset.productName = product.name;
        wishBtn.dataset.productPrice = String(product.price);
        wishBtn.dataset.productImage = product.image;
        // Reflect button state if Wishlist is loaded
        if (window.Wishlist && typeof window.Wishlist.reflectButtons === 'function') {
            window.Wishlist.reflectButtons();
        }
    }
    
    // Rating
    renderRating(product.rating || 4.5, product.reviewCount || 0);
    
    // Price
    renderPrice(product);
    
    // Description
    document.getElementById('productDescription').textContent = product.description;
    
    // Badges
    renderBadges(product);
    
    // Gallery
    await renderGallery(product);
    
    // Variants
    renderVariants(product);
    
    // Features
    renderFeatures(product);
    
    // Tabs content
    renderTabsContent(product);
    
    // Reviews
    renderReviews(product);
    
    // Add structured data
    addProductStructuredData(product);
}

/**
 * Render product gallery using components
 */
async function renderGallery(product) {
    const galleryContainer = document.getElementById('productGallery');
    
    const images = product.images || [product.image];
    
    // Professional gallery layout with horizontal thumbnails
    const galleryHTML = `
        <div class="product-image-gallery">
            <!-- Horizontal Thumbnails Row -->
            ${images.length > 1 ? `
                <div class="thumbnails-row">
                    <div class="thumbnails-wrapper">
                        ${images.map((img, index) => `
                            <button type="button" 
                                    class="thumbnail-item ${index === 0 ? 'active' : ''}" 
                                    onclick="selectImage(${index})" 
                                    data-index="${index}"
                                    aria-label="Ver imagem ${index + 1}">
                                <img src="${img}" alt="${product.name} - Imagem ${index + 1}" class="thumbnail-img">
                                <div class="thumbnail-overlay"></div>
                            </button>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
            
            <!-- Main Image Display -->
            <div class="main-image-display">
                <div class="main-image-container">
                    <img src="${images[0]}" 
                         alt="${product.name}" 
                         class="main-image" 
                         id="mainImage"
                         loading="lazy">
                    
                    <!-- Navigation arrows for main image -->
                    ${images.length > 1 ? `
                        <button type="button" class="nav-arrow nav-prev" onclick="changeImage(-1)" aria-label="Imagem anterior">
                            <i class="bi bi-chevron-left"></i>
                        </button>
                        <button type="button" class="nav-arrow nav-next" onclick="changeImage(1)" aria-label="Próxima imagem">
                            <i class="bi bi-chevron-right"></i>
                        </button>
                    ` : ''}
                    
                    <!-- Image counter -->
                    ${images.length > 1 ? `
                        <div class="image-counter">
                            <span class="current-number">1</span> / ${images.length}
                        </div>
                    ` : ''}
                    
                    <!-- Zoom button -->
                    <button type="button" class="zoom-btn" onclick="openImageZoom()" aria-label="Ampliar imagem">
                        <i class="bi bi-zoom-in"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
    
    galleryContainer.innerHTML = galleryHTML;
    
    // Store images globally for navigation
    window.currentImages = images;
    window.currentImageIndex = 0;
    
    // Add gallery styles
    addGalleryStyles();
}

/**
 * Render product rating
 */
function renderRating(rating, reviewCount) {
    const ratingContainer = document.getElementById('productRating');
    const reviewCountEl = document.getElementById('reviewCount');
    
    let starsHTML = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            starsHTML += '<i class="bi bi-star-fill"></i>';
        } else if (i - 0.5 <= rating) {
            starsHTML += '<i class="bi bi-star-half"></i>';
        } else {
            starsHTML += '<i class="bi bi-star"></i>';
        }
    }
    
    ratingContainer.innerHTML = starsHTML;
    reviewCountEl.textContent = `(${reviewCount} avaliações)`;
}

/**
 * Render product price
 */
function renderPrice(product) {
    const priceEl = document.getElementById('productPrice');
    const originalPriceEl = document.getElementById('originalPrice');
    const discountEl = document.getElementById('discountPercentage');
    
    priceEl.textContent = `R$ ${formatPrice(product.price)}`;
    
    if (product.originalPrice && product.originalPrice > product.price) {
        const discount = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
        originalPriceEl.textContent = `R$ ${formatPrice(product.originalPrice)}`;
        originalPriceEl.style.display = 'inline';
        discountEl.textContent = `-${discount}%`;
        discountEl.classList.remove('d-none');
    } else {
        originalPriceEl.style.display = 'none';
        discountEl.classList.add('d-none');
    }
}

/**
 * Render product badges
 */
function renderBadges(product) {
    const newBadge = document.getElementById('newBadge');
    const saleBadge = document.getElementById('saleBadge');
    
    // Show "NEW" badge if product is new (created in last 30 days)
    const isNew = product.isNew || false;
    newBadge.classList.toggle('d-none', !isNew);
    
    // Show "SALE" badge if product has discount
    const hasDiscount = product.originalPrice && product.originalPrice > product.price;
    saleBadge.classList.toggle('d-none', !hasDiscount);
}

/**
 * Render product variants (colors and sizes)
 */
function renderVariants(product) {
    renderColorOptions(product.colors || []);
    renderSizeOptions(product.sizes || []);
}

/**
 * Render color options
 */
function renderColorOptions(colors) {
    const container = document.getElementById('colorSelectionContainer');
    const optionsContainer = document.getElementById('colorOptions');
    
    if (colors.length === 0) {
        container.style.display = 'none';
        return;
    }
    
    container.style.display = 'block';
    
    optionsContainer.innerHTML = colors.map(color => `
        <button type="button" 
                class="color-option" 
                data-color="${color}"
                style="background-color: ${getColorHex(color)}"
                title="${color}"
                aria-label="Selecionar cor ${color}">
        </button>
    `).join('');
    
    // Add event listeners
    optionsContainer.querySelectorAll('.color-option').forEach(btn => {
        btn.addEventListener('click', () => selectColor(btn.dataset.color));
    });
}

/**
 * Render size options
 */
function renderSizeOptions(sizes) {
    const container = document.getElementById('sizeSelectionContainer');
    const optionsContainer = document.getElementById('sizeOptions');
    
    if (sizes.length === 0) {
        container.style.display = 'none';
        return;
    }
    
    container.style.display = 'block';
    
    optionsContainer.innerHTML = sizes.map(size => `
        <button type="button" 
                class="btn size-option" 
                data-size="${size}"
                aria-label="Selecionar tamanho ${size}">
            ${size}
        </button>
    `).join('');
    
    // Add event listeners
    optionsContainer.querySelectorAll('.size-option').forEach(btn => {
        btn.addEventListener('click', () => selectSize(btn.dataset.size));
    });
}

/**
 * Select color variant
 */
function selectColor(color) {
    selectedVariant.color = color;
    
    // Update UI
    document.querySelectorAll('.color-option').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.color === color);
    });
    
    document.getElementById('selectedColor').textContent = color;
}

/**
 * Select size variant
 */
function selectSize(size) {
    selectedVariant.size = size;
    
    // Update UI
    document.querySelectorAll('.size-option').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.size === size);
    });
    
    document.getElementById('selectedSize').textContent = size;
}

/**
 * Setup quantity controls
 */
function setupQuantityControls() {
    const decreaseBtn = document.getElementById('decreaseQty');
    const increaseBtn = document.getElementById('increaseQty');
    const quantityInput = document.getElementById('quantity');
    
    decreaseBtn.addEventListener('click', () => {
        const current = parseInt(quantityInput.value);
        if (current > 1) {
            quantityInput.value = current - 1;
            selectedVariant.quantity = current - 1;
        }
    });
    
    increaseBtn.addEventListener('click', () => {
        const current = parseInt(quantityInput.value);
        if (current < 10) {
            quantityInput.value = current + 1;
            selectedVariant.quantity = current + 1;
        }
    });
    
    quantityInput.addEventListener('change', () => {
        const value = parseInt(quantityInput.value);
        if (value >= 1 && value <= 10) {
            selectedVariant.quantity = value;
        } else {
            quantityInput.value = selectedVariant.quantity;
        }
    });
}

/**
 * Setup variant selectors
 */
function setupVariantSelectors() {
    // This function is called during initialization
    // Individual variant setup is handled in renderVariants
}

/**
 * Handle add to cart
 */
function handleAddToCart() {
    if (!currentProduct) return;
    
    // Validate required selections
    const hasColors = currentProduct.colors && currentProduct.colors.length > 0;
    const hasSizes = currentProduct.sizes && currentProduct.sizes.length > 0;
    
    if (hasColors && !selectedVariant.color) {
        showToast('Por favor, selecione uma cor', 'warning');
        return;
    }
    
    if (hasSizes && !selectedVariant.size) {
        showToast('Por favor, selecione um tamanho', 'warning');
        return;
    }
    
    // Use advanced cart manager if available
    if (window.cartManager) {
        const success = cartManager.addItem(currentProduct, {
            color: selectedVariant.color,
            size: selectedVariant.size,
            quantity: selectedVariant.quantity
        });
        
        if (success) {
            // Reset selections for next add
            selectedVariant.quantity = 1;
            document.getElementById('quantity').value = 1;
        }
    } else {
        // Fallback to basic cart functionality
        const cartItem = {
            id: currentProduct.id,
            name: currentProduct.name,
            price: currentProduct.price,
            image: currentProduct.image,
            color: selectedVariant.color,
            size: selectedVariant.size,
            quantity: selectedVariant.quantity,
            timestamp: Date.now()
        };
        
        addToCartBasic(cartItem);
        animateAddToCart();
        showToast(`${currentProduct.name} adicionado ao carrinho!`, 'success');
    }
}

/**
 * Basic cart functionality (fallback)
 */
function addToCartBasic(item) {
    let cart = getCart();
    
    // Check if item already exists with same variants
    const existingIndex = cart.findIndex(cartItem => 
        cartItem.id === item.id && 
        cartItem.color === item.color && 
        cartItem.size === item.size
    );
    
    if (existingIndex !== -1) {
        cart[existingIndex].quantity += item.quantity;
    } else {
        cart.push(item);
    }
    
    saveCart(cart);
    updateCartCount();
    updateCartSidebar();
}

// Backward compatibility
function addToCart(item) {
    if (window.cartManager && typeof item === 'object' && item.id) {
        cartManager.addItem(item, {
            color: item.color,
            size: item.size,
            quantity: item.quantity || 1
        });
    } else {
        addToCartBasic(item);
    }
}

/**
 * Get cart from localStorage
 */
function getCart() {
    try {
        return JSON.parse(localStorage.getItem('cart') || '[]');
    } catch {
        return [];
    }
}

/**
 * Save cart to localStorage
 */
function saveCart(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
}

/**
 * Update cart count in navbar
 */
function updateCartCount() {
    const cart = getCart();
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    const cartCountElement = document.getElementById('cartCount');
    if (cartCountElement) {
        cartCountElement.textContent = totalItems;
        cartCountElement.style.display = totalItems > 0 ? 'inline' : 'none';
    }
}

/**
 * Update cart sidebar
 */
function updateCartSidebar() {
    const cart = getCart();
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="text-center text-muted py-5">
                <i class="bi bi-bag display-1 mb-3"></i>
                <p>Seu carrinho está vazio</p>
            </div>
        `;
        cartTotal.textContent = '0,00';
        checkoutBtn.disabled = true;
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item border-bottom pb-3 mb-3">
            <div class="row align-items-center">
                <div class="col-3">
                    <img src="${item.image}" alt="${item.name}" class="img-fluid rounded">
                </div>
                <div class="col-6">
                    <h6 class="mb-1">${item.name}</h6>
                    <small class="text-muted">
                        ${item.color ? `Cor: ${item.color}` : ''}
                        ${item.size ? ` | Tamanho: ${item.size}` : ''}
                    </small>
                    <div class="d-flex align-items-center mt-1">
                        <button class="btn btn-sm btn-outline-secondary" onclick="updateCartItemQuantity(${item.id}, '${item.color}', '${item.size}', ${item.quantity - 1})">-</button>
                        <span class="mx-2">${item.quantity}</span>
                        <button class="btn btn-sm btn-outline-secondary" onclick="updateCartItemQuantity(${item.id}, '${item.color}', '${item.size}', ${item.quantity + 1})">+</button>
                    </div>
                </div>
                <div class="col-3 text-end">
                    <div class="fw-bold">R$ ${formatPrice(item.price * item.quantity)}</div>
                    <button class="btn btn-sm btn-outline-danger mt-1" onclick="removeFromCart(${item.id}, '${item.color}', '${item.size}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
    
    cartTotal.textContent = formatPrice(total);
    checkoutBtn.disabled = false;
}

/**
 * Update cart item quantity
 */
function updateCartItemQuantity(id, color, size, newQuantity) {
    if (newQuantity <= 0) {
        removeFromCart(id, color, size);
        return;
    }
    
    let cart = getCart();
    const itemIndex = cart.findIndex(item => 
        item.id === id && item.color === color && item.size === size
    );
    
    if (itemIndex !== -1) {
        cart[itemIndex].quantity = newQuantity;
        saveCart(cart);
        updateCartCount();
        updateCartSidebar();
    }
}

/**
 * Remove item from cart
 */
function removeFromCart(id, color, size) {
    let cart = getCart();
    cart = cart.filter(item => 
        !(item.id === id && item.color === color && item.size === size)
    );
    
    saveCart(cart);
    updateCartCount();
    updateCartSidebar();
    showToast('Item removido do carrinho', 'info');
}

/**
 * Animate add to cart
 */
function animateAddToCart() {
    const addBtn = document.getElementById('addToCartBtn');
    const cartIcon = document.getElementById('cartToggle');
    const animation = document.getElementById('cartAnimation');
    
    if (!addBtn || !cartIcon || !animation) return;
    
    // Get positions
    const btnRect = addBtn.getBoundingClientRect();
    const cartRect = cartIcon.getBoundingClientRect();
    
    // Set initial position
    animation.style.left = btnRect.left + btnRect.width / 2 + 'px';
    animation.style.top = btnRect.top + btnRect.height / 2 + 'px';
    animation.classList.remove('d-none');
    
    // Animate to cart
    requestAnimationFrame(() => {
        animation.style.left = cartRect.left + cartRect.width / 2 + 'px';
        animation.style.top = cartRect.top + cartRect.height / 2 + 'px';
        animation.style.transform = 'scale(0.5)';
        animation.style.opacity = '0.5';
    });
    
    // Hide after animation
    setTimeout(() => {
        if (animation.parentElement) {
            animation.classList.add('d-none');
            animation.style.transform = 'scale(1)';
            animation.style.opacity = '1';
        }
    }, 800);
}

/**
 * Handle add to wishlist
 */
function handleAddToWishlist() {
    // Placeholder for wishlist functionality
    showToast('Adicionado aos favoritos!', 'success');
}

/**
 * Handle share
 */
function handleShare() {
    if (navigator.share) {
        navigator.share({
            title: currentProduct.name,
            text: currentProduct.description,
            url: window.location.href
        });
    } else {
        // Fallback - copy to clipboard
        navigator.clipboard.writeText(window.location.href);
        showToast('Link copiado para a área de transferência!', 'info');
    }
}

/**
 * Render product features
 */
function renderFeatures(product) {
    const features = product.features || [
        'Material de alta qualidade',
        'Conforto garantido',
        'Fácil manutenção',
        'Design moderno'
    ];
    
    const featuresContainer = document.getElementById('productFeatures');
    featuresContainer.innerHTML = features.map(feature => `
        <li class="mb-2">
            <i class="bi bi-check-circle text-success me-2"></i>${feature}
        </li>
    `).join('');
}

/**
 * Render tabs content
 */
function renderTabsContent(product) {
    // Full description
    document.getElementById('fullDescription').innerHTML = product.fullDescription || product.description;
    
    // Specifications
    const specs = product.specifications || {
        'Material': 'Algodão 100%',
        'Origem': 'Brasil',
        'Cuidados': 'Lavar à máquina',
        'Garantia': '30 dias'
    };
    
    const specsTable = document.getElementById('specificationsTable');
    specsTable.innerHTML = Object.entries(specs).map(([key, value]) => `
        <tr>
            <th class="w-25">${key}</th>
            <td>${value}</td>
        </tr>
    `).join('');
    
    // Size chart
    renderSizeChart(product);
}

/**
 * Render size chart
 */
function renderSizeChart(product) {
    const sizeChart = product.sizeChart || {
        headers: ['Tamanho', 'Busto (cm)', 'Cintura (cm)', 'Quadril (cm)'],
        rows: [
            ['P', '86-90', '66-70', '90-94'],
            ['M', '90-94', '70-74', '94-98'],
            ['G', '94-98', '74-78', '98-102'],
            ['GG', '98-102', '78-82', '102-106']
        ]
    };
    
    const chartHTML = `
        <div class="table-responsive">
            <table class="table table-bordered size-chart-table">
                <thead>
                    <tr>
                        ${sizeChart.headers.map(header => `<th>${header}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
                    ${sizeChart.rows.map(row => `
                        <tr>
                            ${row.map(cell => `<td>${cell}</td>`).join('')}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        <div class="mt-3">
            <h6>Como medir:</h6>
            <ul class="list-unstyled small text-muted">
                <li>• <strong>Busto:</strong> Meça na parte mais larga do busto</li>
                <li>• <strong>Cintura:</strong> Meça na parte mais estreita da cintura</li>
                <li>• <strong>Quadril:</strong> Meça na parte mais larga do quadril</li>
            </ul>
        </div>
    `;
    
    document.getElementById('sizeChartContent').innerHTML = chartHTML;
    document.getElementById('modalSizeChartContent').innerHTML = chartHTML;
}

/**
 * Render reviews
 */
function renderReviews(product) {
    const reviews = product.reviews || generateMockReviews();
    const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
    
    // Update reviews tab count
    document.getElementById('reviewsTabCount').textContent = reviews.length;
    
    // Summary
    document.getElementById('averageRating').textContent = averageRating.toFixed(1);
    document.getElementById('totalReviews').textContent = `${reviews.length} avaliações`;
    
    // Summary stars
    const summaryStars = document.getElementById('summaryStars');
    summaryStars.innerHTML = generateStarsHTML(averageRating);
    
    // Rating breakdown
    const breakdown = [5,4,3,2,1].map(rating => {
        const count = reviews.filter(r => r.rating === rating).length;
        const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
        return { rating, count, percentage };
    });
    
    document.getElementById('ratingBreakdown').innerHTML = breakdown.map(item => `
        <div class="d-flex align-items-center mb-1">
            <span class="me-2">${item.rating}★</span>
            <div class="progress flex-grow-1 me-2" style="height: 8px;">
                <div class="progress-bar bg-warning" style="width: ${item.percentage}%"></div>
            </div>
            <small class="text-muted">${item.count}</small>
        </div>
    `).join('');
    
    // Reviews list
    document.getElementById('reviewsList').innerHTML = reviews.map(review => `
        <div class="review-item border-bottom pb-3 mb-3">
            <div class="d-flex justify-content-between align-items-start mb-2">
                <div>
                    <strong>${review.author}</strong>
                    <div class="rating-stars small">${generateStarsHTML(review.rating)}</div>
                </div>
                <small class="text-muted">${formatDate(review.date)}</small>
            </div>
            <p class="mb-0">${review.comment}</p>
        </div>
    `).join('');
}

/**
 * Generate mock reviews
 */
function generateMockReviews() {
    return [
        {
            author: 'Maria Silva',
            rating: 5,
            comment: 'Produto excelente! Qualidade muito boa e chegou rapidinho.',
            date: new Date(Date.now() - 86400000 * 7)
        },
        {
            author: 'João Santos',
            rating: 4,
            comment: 'Gostei muito, só achei que poderia ter mais opções de cor.',
            date: new Date(Date.now() - 86400000 * 15)
        },
        {
            author: 'Ana Costa',
            rating: 5,
            comment: 'Superou minhas expectativas! Recomendo muito.',
            date: new Date(Date.now() - 86400000 * 3)
        }
    ];
}

/**
 * Load suggested products
 */
async function loadSuggestedProducts(category) {
    try {
        const response = await fetch('data/products.json');
        const products = await response.json();
        
        // Filter products by same category, excluding current product
        const suggested = products
            .filter(p => p.category === category && p.id !== currentProduct.id)
            .slice(0, 4);
        
        if (suggested.length === 0) {
            // If no products in same category, get random products
            const randomProducts = products
                .filter(p => p.id !== currentProduct.id)
                .sort(() => Math.random() - 0.5)
                .slice(0, 4);
            
            await renderSuggestedProducts(randomProducts);
        } else {
            await renderSuggestedProducts(suggested);
        }
        
    } catch (error) {
        console.error('Error loading suggested products:', error);
    }
}

/**
 * Render suggested products
 */
async function renderSuggestedProducts(products) {
    const container = document.getElementById('suggestedProducts');
    
    const cardsHTML = products.map(product => `
        <div class="col-lg-3 col-md-6 mb-4">
            <div class="card product-card h-100">
                <div class="position-relative">
                    <img src="${product.image}" class="card-img-top" alt="${product.name}">
                    ${!product.inStock ? '<span class="badge bg-secondary position-absolute top-0 start-0 m-2">Esgotado</span>' : ''}
                    ${product.originalPrice && product.originalPrice > product.price ? '<span class="badge bg-danger position-absolute top-0 end-0 m-2">Promoção</span>' : ''}
                </div>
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
                            <button class="btn btn-primary" onclick="addToCartFromSuggestion(${product.id})">
                                <i class="bi bi-bag-plus"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = cardsHTML;
}

// Utility functions
function formatPrice(price) {
    return new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(price);
}

function getColorHex(colorName) {
    const colorMap = {
        'preto': '#000000',
        'branco': '#ffffff',
        'azul': '#0d6efd',
        'vermelho': '#dc3545',
        'rosa': '#e91e63',
        'verde': '#198754',
        'amarelo': '#ffc107',
        'roxo': '#6f42c1',
        'cinza': '#6c757d'
    };
    return colorMap[colorName.toLowerCase()] || '#6c757d';
}

function generateStarsHTML(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            html += '<i class="bi bi-star-fill"></i>';
        } else if (i - 0.5 <= rating) {
            html += '<i class="bi bi-star-half"></i>';
        } else {
            html += '<i class="bi bi-star"></i>';
        }
    }
    return html;
}

function formatDate(date) {
    return new Intl.DateTimeFormat('pt-BR').format(new Date(date));
}

function showLoading(show) {
    const gallery = document.getElementById('productGallery');
    const suggestions = document.getElementById('suggestedProducts');
    const productInfo = document.getElementById('productInfo');
    
    if (show) {
        if (gallery) gallery.classList.add('loading');
        if (suggestions) suggestions.classList.add('loading');
        if (productInfo) {
            productInfo.innerHTML = '<div class="loading-skeleton" style="height: 200px; border-radius: 8px;"></div>';
        }
    } else {
        if (gallery) gallery.classList.remove('loading');
        if (suggestions) suggestions.classList.remove('loading');
    }
}

function showError(message) {
    // Remove loading states
    const gallery = document.getElementById('productGallery');
    const suggestions = document.getElementById('suggestedProducts');
    
    if (gallery) {
        gallery.classList.remove('loading');
        gallery.innerHTML = `<div class="error-message">${message}</div>`;
    }
    
    if (suggestions) {
        suggestions.classList.remove('loading');
        suggestions.innerHTML = `<div class="error-message">Não foi possível carregar produtos sugeridos</div>`;
    }
    
    showToast(message, 'error');
}

function showToast(message, type = 'info') {
    if (window.PremiumCart && typeof window.PremiumCart.toast === 'function') {
        window.PremiumCart.toast(message, type);
        return;
    }
    // fallback bootstrap-like alert
    const toast = document.createElement('div');
    toast.className = `alert alert-${type === 'error' ? 'danger' : type === 'success' ? 'success' : type === 'warning' ? 'warning' : 'info'} position-fixed`;
    toast.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    toast.innerHTML = `
        ${message}
        <button type="button" class="btn-close" onclick="this.parentElement.remove()"></button>
    `;
    document.body.appendChild(toast);
    setTimeout(() => { if (toast.parentElement) toast.remove(); }, 3000);
}

/**
 * Add structured data (JSON-LD) for product SEO
 */
function addProductStructuredData(product) {
    // Remove existing structured data
    const existingScript = document.querySelector('script[type="application/ld+json"]');
    if (existingScript) {
        existingScript.remove();
    }
    
    // Update page meta tags
    updateProductMetaTags(product);
    
    const structuredData = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": product.name,
        "description": product.description,
        "image": product.images || [product.image],
        "brand": {
            "@type": "Brand",
            "name": "ModaStyle"
        },
        "offers": {
            "@type": "Offer",
            "price": product.price,
            "priceCurrency": "BRL",
            "availability": product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            "seller": {
                "@type": "Organization",
                "name": "ModaStyle"
            }
        },
        "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": product.rating || 4.5,
            "reviewCount": product.reviewCount || 0,
            "bestRating": 5,
            "worstRating": 1
        },
        "category": product.category,
        "sku": product.id.toString(),
        "gtin": product.id.toString().padStart(13, '0')
    };
    
    // Add original price if on sale
    if (product.originalPrice && product.originalPrice > product.price) {
        structuredData.offers.priceValidUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    }
    
    // Add color and size variants if available
    if (product.colors && product.colors.length > 0) {
        structuredData.color = product.colors;
    }
    
    if (product.sizes && product.sizes.length > 0) {
        structuredData.size = product.sizes;
    }
    
    // Create and append script tag
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(structuredData, null, 2);
    document.head.appendChild(script);
}

/**
 * Update product meta tags for SEO
 */
function updateProductMetaTags(product) {
    // Update title
    document.title = `${product.name} - ModaStyle | Moda Online`;
    
    // Update meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
        metaDescription.content = `${product.description} - Compre online na ModaStyle com frete grátis acima de R$ 150. ${product.originalPrice ? 'Em promoção!' : ''}`;
    }
    
    // Update Open Graph tags
    updateMetaTag('property', 'og:title', `${product.name} - ModaStyle`);
    updateMetaTag('property', 'og:description', product.description);
    updateMetaTag('property', 'og:image', product.image);
    updateMetaTag('property', 'og:url', window.location.href);
    updateMetaTag('property', 'og:type', 'product');
    updateMetaTag('property', 'product:price:amount', product.price.toString());
    updateMetaTag('property', 'product:price:currency', 'BRL');
    
    // Update Twitter Card tags
    updateMetaTag('name', 'twitter:card', 'summary_large_image');
    updateMetaTag('name', 'twitter:title', `${product.name} - ModaStyle`);
    updateMetaTag('name', 'twitter:description', product.description);
    updateMetaTag('name', 'twitter:image', product.image);
    
    // Update canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
    }
    canonical.href = window.location.href.split('?')[0] + '?id=' + product.id;
}

/**
 * Helper function to update meta tags
 */
function updateMetaTag(attribute, name, content) {
    let tag = document.querySelector(`meta[${attribute}="${name}"]`);
    if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attribute, name);
        document.head.appendChild(tag);
    }
    tag.content = content;
}

// Gallery navigation functions
function changeImage(direction) {
    if (!window.currentImages || window.currentImages.length <= 1) return;
    
    window.currentImageIndex += direction;
    
    if (window.currentImageIndex >= window.currentImages.length) {
        window.currentImageIndex = 0;
    } else if (window.currentImageIndex < 0) {
        window.currentImageIndex = window.currentImages.length - 1;
    }
    
    updateMainImage();
}

function selectImage(index) {
    if (!window.currentImages || index < 0 || index >= window.currentImages.length) return;
    
    window.currentImageIndex = index;
    updateMainImage();
}

function updateMainImage() {
    const mainImage = document.getElementById('mainImage');
    const currentNumberEl = document.querySelector('.current-number');
    const thumbnails = document.querySelectorAll('.thumbnail-item');
    
    if (mainImage && window.currentImages) {
        // Add fade effect
        mainImage.style.opacity = '0.7';
        
        setTimeout(() => {
            mainImage.src = window.currentImages[window.currentImageIndex];
            mainImage.style.opacity = '1';
        }, 150);
    }
    
    if (currentNumberEl) {
        currentNumberEl.textContent = window.currentImageIndex + 1;
    }
    
    // Update thumbnail active states
    thumbnails.forEach((thumb, index) => {
        thumb.classList.toggle('active', index === window.currentImageIndex);
    });
}

// Add zoom functionality
function openImageZoom() {
    if (!window.currentImages || window.currentImages.length === 0) return;
    
    const currentImage = window.currentImages[window.currentImageIndex];
    const modal = document.createElement('div');
    modal.className = 'image-zoom-modal';
    modal.innerHTML = `
        <div class="zoom-overlay" onclick="closeImageZoom()"></div>
        <div class="zoom-container">
            <img src="${currentImage}" alt="Imagem ampliada" class="zoom-image">
            <button class="zoom-close" onclick="closeImageZoom()" aria-label="Fechar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>
    `;
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    
    // Add click outside to close
    modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.classList.contains('zoom-overlay')) {
            closeImageZoom();
        }
    });
}

function closeImageZoom() {
    const modal = document.querySelector('.image-zoom-modal');
    if (modal) {
        modal.remove();
        document.body.style.overflow = '';
    }
}

// Add gallery styles dynamically
function addGalleryStyles() {
    if (document.getElementById('galleryStyles')) return;
    
    const style = document.createElement('style');
    style.id = 'galleryStyles';
    style.textContent = `
        .product-image-gallery {
            width: 100%;
            max-width: 600px;
            margin: 0 auto;
        }
        
        .thumbnails-row {
            margin-bottom: 1rem;
            padding: 0.5rem;
            background: #f8f9fa;
            border-radius: 12px;
        }
        
        .thumbnails-wrapper {
            display: flex;
            gap: 0.75rem;
            overflow-x: auto;
            padding: 0.5rem;
            scroll-behavior: smooth;
        }
        
        .thumbnails-wrapper::-webkit-scrollbar {
            height: 4px;
        }
        
        .thumbnails-wrapper::-webkit-scrollbar-track {
            background: #e9ecef;
            border-radius: 2px;
        }
        
        .thumbnails-wrapper::-webkit-scrollbar-thumb {
            background: #6c757d;
            border-radius: 2px;
        }
        
        .thumbnail-item {
            position: relative;
            flex-shrink: 0;
            width: 80px;
            height: 80px;
            border: 3px solid transparent;
            border-radius: 8px;
            overflow: hidden;
            background: white;
            cursor: pointer;
            transition: all 0.3s ease;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        
        .thumbnail-item:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 16px rgba(0,0,0,0.15);
            border-color: #0d6efd;
        }
        
        .thumbnail-item.active {
            border-color: #0d6efd;
            transform: translateY(-2px);
            box-shadow: 0 4px 16px rgba(13, 110, 253, 0.3);
        }
        
        .thumbnail-img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            transition: transform 0.3s ease;
        }
        
        .thumbnail-item:hover .thumbnail-img {
            transform: scale(1.05);
        }
        
        .thumbnail-overlay {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(13, 110, 253, 0.1);
            opacity: 0;
            transition: opacity 0.3s ease;
        }
        
        .thumbnail-item.active .thumbnail-overlay {
            opacity: 1;
        }
        
        .main-image-display {
            position: relative;
            background: #f8f9fa;
            border-radius: 12px;
            overflow: hidden;
        }
        
        .main-image-container {
            position: relative;
            width: 100%;
            min-height: 400px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: white;
        }
        
        .main-image {
            max-width: 100%;
            max-height: 500px;
            width: auto;
            height: auto;
            object-fit: contain;
            transition: all 0.3s ease;
            border-radius: 8px;
        }
        
        .nav-arrow {
            position: absolute;
            top: 50%;
            transform: translateY(-50%);
            width: 45px;
            height: 45px;
            background: rgba(0,0,0,0.6);
            color: white;
            border: none;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.3s ease;
            opacity: 0;
            z-index: 10;
        }
        
        .main-image-container:hover .nav-arrow {
            opacity: 1;
        }
        
        .nav-prev {
            left: 15px;
        }
        
        .nav-next {
            right: 15px;
        }
        
        .nav-arrow:hover {
            background: rgba(0,0,0,0.8);
            transform: translateY(-50%) scale(1.1);
        }
        
        .image-counter {
            position: absolute;
            bottom: 15px;
            right: 15px;
            background: rgba(0,0,0,0.7);
            color: white;
            padding: 0.5rem 1rem;
            border-radius: 20px;
            font-size: 0.875rem;
            font-weight: 500;
        }
        
        .zoom-btn {
            position: absolute;
            top: 15px;
            right: 15px;
            width: 40px;
            height: 40px;
            background: rgba(0,0,0,0.6);
            color: white;
            border: none;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.3s ease;
            opacity: 0;
        }
        
        .main-image-container:hover .zoom-btn {
            opacity: 1;
        }
        
        .zoom-btn:hover {
            background: rgba(0,0,0,0.8);
            transform: scale(1.1);
        }
        
        .image-zoom-modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.9);
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
            animation: fadeIn 0.3s ease;
        }
        
        .zoom-overlay {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            cursor: pointer;
        }
        
        .zoom-container {
            position: relative;
            max-width: 90vw;
            max-height: 90vh;
            z-index: 10;
        }
        
        .zoom-image {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
            border-radius: 8px;
        }
        
        .zoom-close {
            position: absolute;
            top: -50px;
            right: 0;
            width: 40px;
            height: 40px;
            background: rgba(255,255,255,0.2);
            color: white;
            border: none;
            border-radius: 50%;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .zoom-close:hover {
            background: rgba(255,255,255,0.3);
            transform: scale(1.1);
        }
        
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        
        /* Responsive Design */
        @media (max-width: 768px) {
            .thumbnail-item {
                width: 60px;
                height: 60px;
            }
            
            .main-image-container {
                min-height: 300px;
            }
            
            .nav-arrow {
                width: 35px;
                height: 35px;
            }
            
            .nav-prev {
                left: 10px;
            }
            
            .nav-next {
                right: 10px;
            }
        }
        
        @media (max-width: 576px) {
            .thumbnails-wrapper {
                gap: 0.5rem;
            }
            
            .thumbnail-item {
                width: 50px;
                height: 50px;
            }
            
            .main-image-container {
                min-height: 250px;
            }
        }
    `;
    
    document.head.appendChild(style);
}

// Add to cart from suggestions
async function addToCartFromSuggestion(productId) {
    try {
        // Load product data
        const response = await fetch('data/products.json');
        const products = await response.json();
        const product = products.find(p => p.id === productId);
        
        if (!product) {
            showToast('Produto não encontrado', 'error');
            return;
        }
        
        if (window.PremiumCart) {
            PremiumCart.addItem(product, { quantity: 1 });
        } else {
            // Fallback
            const cartItem = {
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image,
                quantity: 1,
                timestamp: Date.now()
            };
            
            addToCartBasic(cartItem);
            showToast('Produto adicionado ao carrinho!', 'success');
        }
    } catch (error) {
        console.error('Error adding product to cart:', error);
        showToast('Erro ao adicionar produto', 'error');
    }
}
