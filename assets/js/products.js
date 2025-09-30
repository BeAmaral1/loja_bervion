/**
 * Products Page JavaScript
 * Handles product loading, filtering, sorting, and pagination
 */

// Global variables
let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
const productsPerPage = 12;
let searchTimeout;

// Filter state
const filters = {
    search: '',
    categories: [],
    priceMin: 0,
    priceMax: 500,
    sizes: [],
    colors: [],
    inStock: false,
    onSale: false
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeProducts();
    setupEventListeners();
    setupPriceSliders();
    loadURLFilters();
});

/**
 * Initialize products by loading from JSON
 */
async function initializeProducts() {
    showLoading(true);
    
    try {
        const response = await fetch('data/products.json');
        if (!response.ok) {
            throw new Error('Failed to load products');
        }
        
        allProducts = await response.json();
        filteredProducts = [...allProducts];
        
        // Update price range based on actual products
        updatePriceRange();
        
        // Apply initial filters and render
        applyFilters();
        
    } catch (error) {
        console.error('Error loading products:', error);
        showError('Erro ao carregar produtos. Tente novamente.');
    } finally {
        showLoading(false);
    }
}

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    // Search with debounce
    const searchFilter = document.getElementById('searchFilter');
    const searchFilterMobile = document.getElementById('searchFilterMobile');
    
    [searchFilter, searchFilterMobile].forEach(input => {
        if (input) {
            input.addEventListener('input', function() {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    filters.search = this.value.toLowerCase().trim();
                    syncFilterInputs('search', this.value);
                    applyFilters();
                }, 300);
            });
        }
    });
    
    // Category filters
    setupCategoryFilters();
    
    // Price filters
    setupPriceFilters();
    
    // Size filters
    setupSizeFilters();
    
    // Color filters
    setupColorFilters();
    
    // Availability filters
    setupAvailabilityFilters();
    
    // Sort dropdown
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', function() {
            applyFilters();
        });
    }
    
    // Clear filters buttons
    const clearButtons = ['clearFilters', 'clearFiltersMobile', 'clearFiltersFromNoResults'];
    clearButtons.forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
            btn.addEventListener('click', clearAllFilters);
        }
    });
}

/**
 * Setup category filter checkboxes
 */
function setupCategoryFilters() {
    const categorySelectors = ['.category-filter', '.category-filter-mobile'];
    
    categorySelectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const category = this.value;
                
                if (this.checked) {
                    if (!filters.categories.includes(category)) {
                        filters.categories.push(category);
                    }
                } else {
                    filters.categories = filters.categories.filter(c => c !== category);
                }
                
                syncFilterInputs('category', category, this.checked);
                applyFilters();
            });
        });
    });
}

/**
 * Setup price range filters
 */
function setupPriceFilters() {
    const priceInputs = [
        { min: 'priceMin', max: 'priceMax' },
        { min: 'priceMinMobile', max: 'priceMaxMobile' }
    ];
    
    priceInputs.forEach(pair => {
        const minInput = document.getElementById(pair.min);
        const maxInput = document.getElementById(pair.max);
        
        if (minInput && maxInput) {
            [minInput, maxInput].forEach(input => {
                input.addEventListener('input', function() {
                    const min = parseInt(minInput.value) || 0;
                    const max = parseInt(maxInput.value) || 500;
                    
                    filters.priceMin = Math.min(min, max);
                    filters.priceMax = Math.max(min, max);
                    
                    syncPriceInputs();
                    updatePriceSliders();
                    applyFilters();
                });
            });
        }
    });
}

/**
 * Setup price range sliders
 */
function setupPriceSliders() {
    const minSlider = document.getElementById('priceSliderMin');
    const maxSlider = document.getElementById('priceSliderMax');
    
    if (minSlider && maxSlider) {
        [minSlider, maxSlider].forEach(slider => {
            slider.addEventListener('input', function() {
                const min = parseInt(minSlider.value);
                const max = parseInt(maxSlider.value);
                
                // Ensure min doesn't exceed max
                if (min >= max) {
                    if (this === minSlider) {
                        maxSlider.value = min + 10;
                    } else {
                        minSlider.value = max - 10;
                    }
                }
                
                filters.priceMin = parseInt(minSlider.value);
                filters.priceMax = parseInt(maxSlider.value);
                
                updatePriceRangeDisplay();
                syncPriceInputs();
                applyFilters();
            });
        });
    }
}

/**
 * Apply all filters and update display
 */
function applyFilters() {
    showLoading(true);
    
    // Filter products
    filteredProducts = allProducts.filter(product => {
        // Search filter
        if (filters.search && !matchesSearch(product, filters.search)) {
            return false;
        }
        
        // Category filter
        if (filters.categories.length > 0 && !filters.categories.includes(product.category)) {
            return false;
        }
        
        // Price filter
        if (product.price < filters.priceMin || product.price > filters.priceMax) {
            return false;
        }
        
        // Size filter
        if (filters.sizes.length > 0) {
            const hasSize = product.sizes && product.sizes.some(size => filters.sizes.includes(size));
            if (!hasSize) return false;
        }
        
        // Color filter
        if (filters.colors.length > 0) {
            const hasColor = product.colors && product.colors.some(color => filters.colors.includes(color));
            if (!hasColor) return false;
        }
        
        // Stock filter
        if (filters.inStock && !product.inStock) {
            return false;
        }
        
        // Sale filter
        if (filters.onSale) {
            const hasDiscount = product.originalPrice && product.originalPrice > product.price;
            if (!hasDiscount) return false;
        }
        
        return true;
    });
    
    // Sort products
    sortProducts();
    
    // Reset to first page
    currentPage = 1;
    
    // Update display
    updateResultsCount();
    renderProducts();
    renderPagination();
    updateActiveFilters();
    updateURL();
    
    showLoading(false);
}

/**
 * Check if product matches search term
 */
function matchesSearch(product, searchTerm) {
    const searchFields = [
        product.name,
        product.description,
        product.category,
        ...(product.colors || []),
        ...(product.sizes || [])
    ].join(' ').toLowerCase();
    
    return searchFields.includes(searchTerm);
}

/**
 * Sort products based on selected option
 */
function sortProducts() {
    const sortSelect = document.getElementById('sortSelect');
    if (!sortSelect) return;
    
    const sortValue = sortSelect.value;
    
    filteredProducts.sort((a, b) => {
        switch (sortValue) {
            case 'name':
                return a.name.localeCompare(b.name);
            case 'name-desc':
                return b.name.localeCompare(a.name);
            case 'price-asc':
                return a.price - b.price;
            case 'price-desc':
                return b.price - a.price;
            case 'newest':
                return b.id - a.id; // Assuming higher ID = newer
            case 'discount':
                const discountA = a.originalPrice ? ((a.originalPrice - a.price) / a.originalPrice) : 0;
                const discountB = b.originalPrice ? ((b.originalPrice - b.price) / b.originalPrice) : 0;
                return discountB - discountA;
            case 'relevance':
            default:
                return 0; // Keep original order
        }
    });
}

/**
 * Render products grid
 */
function renderProducts() {
    const productsGrid = document.getElementById('productsGrid');
    const noResults = document.getElementById('noResults');
    
    if (!productsGrid) return;
    
    // Calculate pagination
    const startIndex = (currentPage - 1) * productsPerPage;
    const endIndex = startIndex + productsPerPage;
    const pageProducts = filteredProducts.slice(startIndex, endIndex);
    
    if (pageProducts.length === 0) {
        productsGrid.innerHTML = '';
        noResults.classList.remove('d-none');
        return;
    }
    
    noResults.classList.add('d-none');
    
    // Render product cards
    productsGrid.innerHTML = pageProducts.map(product => createProductCard(product)).join('');
    
    // Add event listeners to product cards
    setupProductCardEvents();
}

/**
 * Create HTML for a product card
 */
function createProductCard(product) {
    const discount = product.originalPrice ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;
    const hasDiscount = discount > 0;
    
    return `
        <div class="col-lg-4 col-md-6">
            <div class="card product-card h-100" data-product-id="${product.id}">
                <div class="product-image-container position-relative">
                    <img src="${product.image}" class="card-img-top product-image" alt="${product.name}" loading="lazy">
                    ${hasDiscount ? `<span class="badge bg-danger position-absolute top-0 end-0 m-2">-${discount}%</span>` : ''}
                    ${!product.inStock ? '<span class="badge bg-secondary position-absolute top-0 start-0 m-2">Esgotado</span>' : ''}
                    <div class="product-overlay">
                        <button class="btn btn-primary btn-sm quick-view-btn" data-product-id="${product.id}">
                            <i class="bi bi-eye me-1"></i>Ver Detalhes
                        </button>
                    </div>
                </div>
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title product-title">${product.name}</h5>
                    <p class="card-text text-muted small flex-grow-1">${product.description}</p>
                    
                    <!-- Colors -->
                    ${product.colors && product.colors.length > 0 ? `
                        <div class="product-colors mb-2">
                            <small class="text-muted">Cores:</small>
                            <div class="d-flex gap-1 mt-1">
                                ${product.colors.slice(0, 4).map(color => `
                                    <span class="color-dot" style="background-color: ${getColorHex(color)};" title="${color}"></span>
                                `).join('')}
                                ${product.colors.length > 4 ? `<small class="text-muted ms-1">+${product.colors.length - 4}</small>` : ''}
                            </div>
                        </div>
                    ` : ''}
                    
                    <!-- Sizes -->
                    ${product.sizes && product.sizes.length > 0 ? `
                        <div class="product-sizes mb-2">
                            <small class="text-muted">Tamanhos: ${product.sizes.join(', ')}</small>
                        </div>
                    ` : ''}
                    
                    <!-- Price -->
                    <div class="product-price mb-3">
                        <span class="h5 text-primary mb-0">R$ ${product.price.toFixed(2).replace('.', ',')}</span>
                        ${hasDiscount ? `<small class="text-muted text-decoration-line-through ms-2">R$ ${product.originalPrice.toFixed(2).replace('.', ',')}</small>` : ''}
                    </div>
                    
                    <!-- Actions -->
                    <div class="mt-auto">
                        ${product.inStock ? `
                            <button class="btn btn-primary w-100 add-to-cart-btn" data-product-id="${product.id}">
                                <i class="bi bi-bag-plus me-1"></i>Adicionar ao Carrinho
                            </button>
                        ` : `
                            <button class="btn btn-secondary w-100" disabled>
                                <i class="bi bi-x-circle me-1"></i>Indisponível
                            </button>
                        `}
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Get hex color for color name
 */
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

// Utility functions
function showLoading(show) {
    const indicator = document.getElementById('loadingIndicator');
    if (indicator) {
        indicator.classList.toggle('d-none', !show);
    }
}

function showError(message) {
    console.error(message);
    // Could show toast or modal here
}

function showToast(message, type = 'info') {
    // Simple toast implementation
    console.log(`${type.toUpperCase()}: ${message}`);
}

function clearAllFilters() {
    // Reset all filters
    filters.search = '';
    filters.categories = [];
    filters.priceMin = 0;
    filters.priceMax = 500;
    filters.sizes = [];
    filters.colors = [];
    filters.inStock = false;
    filters.onSale = false;
    
    // Reset all form inputs
    document.querySelectorAll('input[type="text"], input[type="number"]').forEach(input => {
        input.value = '';
    });
    
    document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = false;
    });
    
    // Reset price sliders
    updatePriceRange();
    
    // Apply filters
    applyFilters();
}

function updateResultsCount() {
    const resultsCount = document.getElementById('resultsCount');
    if (!resultsCount) return;
    
    const total = filteredProducts.length;
    
    if (total === 0) {
        resultsCount.textContent = 'Nenhum produto encontrado';
    } else {
        resultsCount.textContent = `${total} produto${total !== 1 ? 's' : ''} encontrado${total !== 1 ? 's' : ''}`;
    }
}

function updatePriceRange() {
    if (allProducts.length === 0) return;
    
    const prices = allProducts.map(p => p.price);
    const minPrice = Math.floor(Math.min(...prices));
    const maxPrice = Math.ceil(Math.max(...prices));
    
    filters.priceMin = minPrice;
    filters.priceMax = maxPrice;
    
    updatePriceSliders();
    syncPriceInputs();
}

function updatePriceRangeDisplay() {
    const minDisplay = document.getElementById('priceRangeMin');
    const maxDisplay = document.getElementById('priceRangeMax');
    
    if (minDisplay) minDisplay.textContent = filters.priceMin;
    if (maxDisplay) maxDisplay.textContent = filters.priceMax;
}

function updatePriceSliders() {
    const minSlider = document.getElementById('priceSliderMin');
    const maxSlider = document.getElementById('priceSliderMax');
    
    if (minSlider) minSlider.value = filters.priceMin;
    if (maxSlider) maxSlider.value = filters.priceMax;
    
    updatePriceRangeDisplay();
}

function syncPriceInputs() {
    const inputs = [
        { min: 'priceMin', max: 'priceMax' },
        { min: 'priceMinMobile', max: 'priceMaxMobile' }
    ];
    
    inputs.forEach(pair => {
        const minInput = document.getElementById(pair.min);
        const maxInput = document.getElementById(pair.max);
        
        if (minInput) minInput.value = filters.priceMin;
        if (maxInput) maxInput.value = filters.priceMax;
    });
}

function syncFilterInputs(type, value, checked = null) {
    // Sync inputs between desktop and mobile versions
    if (type === 'search') {
        const searchInputs = ['searchFilter', 'searchFilterMobile'];
        searchInputs.forEach(id => {
            const input = document.getElementById(id);
            if (input && input.value !== value) {
                input.value = value;
            }
        });
    } else if (type === 'category') {
        const categoryInputs = document.querySelectorAll(`input[value="${value}"]`);
        categoryInputs.forEach(input => {
            if (input.checked !== checked) {
                input.checked = checked;
            }
        });
    }
}

function setupSizeFilters() {
    const sizeOptions = document.querySelectorAll('.size-option');
    
    sizeOptions.forEach(option => {
        option.addEventListener('click', function() {
            const size = this.dataset.size;
            
            if (this.classList.contains('active')) {
                this.classList.remove('active');
                filters.sizes = filters.sizes.filter(s => s !== size);
            } else {
                this.classList.add('active');
                if (!filters.sizes.includes(size)) {
                    filters.sizes.push(size);
                }
            }
            
            // Sync with mobile version
            const mobileOption = document.querySelector(`.size-option-mobile[data-size="${size}"]`);
            if (mobileOption) {
                mobileOption.classList.toggle('active', this.classList.contains('active'));
            }
            
            applyFilters();
        });
    });
}

function setupColorFilters() {
    const colorOptions = document.querySelectorAll('.color-option');
    
    colorOptions.forEach(option => {
        option.addEventListener('click', function() {
            const color = this.dataset.color;
            
            if (this.classList.contains('active')) {
                this.classList.remove('active');
                filters.colors = filters.colors.filter(c => c !== color);
            } else {
                this.classList.add('active');
                if (!filters.colors.includes(color)) {
                    filters.colors.push(color);
                }
            }
            
            // Sync with mobile version
            const mobileOption = document.querySelector(`.color-option-mobile[data-color="${color}"]`);
            if (mobileOption) {
                mobileOption.classList.toggle('active', this.classList.contains('active'));
            }
            
            applyFilters();
        });
    });
}

function setupAvailabilityFilters() {
    const stockFilters = ['stockFilter', 'stockFilterMobile'];
    const saleFilters = ['saleFilter', 'saleFilterMobile'];
    
    stockFilters.forEach(id => {
        const checkbox = document.getElementById(id);
        if (checkbox) {
            checkbox.addEventListener('change', function() {
                filters.inStock = this.checked;
                
                // Sync with other version
                stockFilters.forEach(otherId => {
                    if (otherId !== id) {
                        const otherCheckbox = document.getElementById(otherId);
                        if (otherCheckbox) otherCheckbox.checked = this.checked;
                    }
                });
                
                applyFilters();
            });
        }
    });
    
    saleFilters.forEach(id => {
        const checkbox = document.getElementById(id);
        if (checkbox) {
            checkbox.addEventListener('change', function() {
                filters.onSale = this.checked;
                
                // Sync with other version
                saleFilters.forEach(otherId => {
                    if (otherId !== id) {
                        const otherCheckbox = document.getElementById(otherId);
                        if (otherCheckbox) otherCheckbox.checked = this.checked;
                    }
                });
                
                applyFilters();
            });
        }
    });
}

function setupProductCardEvents() {
    // Add to cart buttons
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const productId = parseInt(this.dataset.productId);
            const product = allProducts.find(p => p.id === productId);
            
            if (product) {
                addToCart(product);
                showToast(`${product.name} adicionado ao carrinho!`, 'success');
            }
        });
    });
    
    // Quick view buttons
    document.querySelectorAll('.quick-view-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const productId = parseInt(this.dataset.productId);
            // For now, redirect to product page
            window.location.href = `product.html?id=${productId}`;
        });
    });
}

function addToCart(product) {
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
}

function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    const cartBadge = document.querySelector('.cart-count');
    if (cartBadge) {
        cartBadge.textContent = totalItems;
        cartBadge.style.display = totalItems > 0 ? 'inline' : 'none';
    }
}

function renderPagination() {
    const paginationContainer = document.getElementById('pagination');
    if (!paginationContainer) return;
    
    const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
    
    if (totalPages <= 1) {
        paginationContainer.innerHTML = '';
        return;
    }
    
    let paginationHTML = '<nav aria-label="Navegação de produtos"><ul class="pagination justify-content-center">';
    
    // Previous button
    paginationHTML += `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" data-page="${currentPage - 1}" aria-label="Anterior">
                <span aria-hidden="true">&laquo;</span>
            </a>
        </li>
    `;
    
    // Page numbers
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    if (startPage > 1) {
        paginationHTML += '<li class="page-item"><a class="page-link" href="#" data-page="1">1</a></li>';
        if (startPage > 2) {
            paginationHTML += '<li class="page-item disabled"><span class="page-link">...</span></li>';
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `
            <li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" data-page="${i}">${i}</a>
            </li>
        `;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += '<li class="page-item disabled"><span class="page-link">...</span></li>';
        }
        paginationHTML += `<li class="page-item"><a class="page-link" href="#" data-page="${totalPages}">${totalPages}</a></li>`;
    }
    
    // Next button
    paginationHTML += `
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" data-page="${currentPage + 1}" aria-label="Próximo">
                <span aria-hidden="true">&raquo;</span>
            </a>
        </li>
    `;
    
    paginationHTML += '</ul></nav>';
    
    paginationContainer.innerHTML = paginationHTML;
    
    // Add event listeners
    paginationContainer.querySelectorAll('.page-link[data-page]').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = parseInt(this.dataset.page);
            if (page >= 1 && page <= totalPages && page !== currentPage) {
                currentPage = page;
                renderProducts();
                renderPagination();
                
                // Scroll to top of products
                document.getElementById('productsGrid').scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}

function updateActiveFilters() {
    const activeFiltersContainer = document.getElementById('activeFilters');
    if (!activeFiltersContainer) return;
    
    const activeFilters = [];
    
    // Search filter
    if (filters.search) {
        activeFilters.push({
            type: 'search',
            label: `Busca: "${filters.search}"`,
            value: filters.search
        });
    }
    
    // Category filters
    filters.categories.forEach(category => {
        activeFilters.push({
            type: 'category',
            label: `Categoria: ${category}`,
            value: category
        });
    });
    
    // Price filter
    const minPrice = Math.min(...allProducts.map(p => p.price));
    const maxPrice = Math.max(...allProducts.map(p => p.price));
    if (filters.priceMin > minPrice || filters.priceMax < maxPrice) {
        activeFilters.push({
            type: 'price',
            label: `Preço: R$ ${filters.priceMin} - R$ ${filters.priceMax}`,
            value: 'price'
        });
    }
    
    // Size filters
    filters.sizes.forEach(size => {
        activeFilters.push({
            type: 'size',
            label: `Tamanho: ${size}`,
            value: size
        });
    });
    
    // Color filters
    filters.colors.forEach(color => {
        activeFilters.push({
            type: 'color',
            label: `Cor: ${color}`,
            value: color
        });
    });
    
    // Stock filter
    if (filters.inStock) {
        activeFilters.push({
            type: 'stock',
            label: 'Apenas em estoque',
            value: 'inStock'
        });
    }
    
    // Sale filter
    if (filters.onSale) {
        activeFilters.push({
            type: 'sale',
            label: 'Apenas em promoção',
            value: 'onSale'
        });
    }
    
    if (activeFilters.length === 0) {
        activeFiltersContainer.classList.add('d-none');
        return;
    }
    
    activeFiltersContainer.classList.remove('d-none');
    
    const filtersHTML = activeFilters.map(filter => `
        <span class="filter-badge">
            ${filter.label}
            <button class="remove-filter" data-type="${filter.type}" data-value="${filter.value}" aria-label="Remover filtro">
                ×
            </button>
        </span>
    `).join('');
    
    activeFiltersContainer.innerHTML = `
        <div class="d-flex align-items-center gap-2 mb-3">
            <small class="text-muted">Filtros ativos:</small>
            ${filtersHTML}
            <button class="btn btn-link btn-sm p-0 ms-2" id="clearAllFilters">Limpar todos</button>
        </div>
    `;
    
    // Add event listeners for removing individual filters
    activeFiltersContainer.querySelectorAll('.remove-filter').forEach(btn => {
        btn.addEventListener('click', function() {
            const type = this.dataset.type;
            const value = this.dataset.value;
            
            removeFilter(type, value);
            applyFilters();
        });
    });
    
    // Clear all filters button
    const clearAllBtn = activeFiltersContainer.querySelector('#clearAllFilters');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', clearAllFilters);
    }
}

function removeFilter(type, value) {
    switch (type) {
        case 'search':
            filters.search = '';
            document.querySelectorAll('input[type="search"], input[placeholder*="Buscar"]').forEach(input => {
                input.value = '';
            });
            break;
        case 'category':
            filters.categories = filters.categories.filter(c => c !== value);
            document.querySelectorAll(`input[value="${value}"]`).forEach(checkbox => {
                checkbox.checked = false;
            });
            break;
        case 'price':
            updatePriceRange();
            break;
        case 'size':
            filters.sizes = filters.sizes.filter(s => s !== value);
            document.querySelectorAll(`[data-size="${value}"]`).forEach(option => {
                option.classList.remove('active');
            });
            break;
        case 'color':
            filters.colors = filters.colors.filter(c => c !== value);
            document.querySelectorAll(`[data-color="${value}"]`).forEach(option => {
                option.classList.remove('active');
            });
            break;
        case 'stock':
            filters.inStock = false;
            document.querySelectorAll('#stockFilter, #stockFilterMobile').forEach(checkbox => {
                checkbox.checked = false;
            });
            break;
        case 'sale':
            filters.onSale = false;
            document.querySelectorAll('#saleFilter, #saleFilterMobile').forEach(checkbox => {
                checkbox.checked = false;
            });
            break;
    }
}

function updateURL() {
    const params = new URLSearchParams();
    
    if (filters.search) params.set('search', filters.search);
    if (filters.categories.length > 0) params.set('categories', filters.categories.join(','));
    if (filters.priceMin > 0) params.set('priceMin', filters.priceMin);
    if (filters.priceMax < 500) params.set('priceMax', filters.priceMax);
    if (filters.sizes.length > 0) params.set('sizes', filters.sizes.join(','));
    if (filters.colors.length > 0) params.set('colors', filters.colors.join(','));
    if (filters.inStock) params.set('inStock', 'true');
    if (filters.onSale) params.set('onSale', 'true');
    if (currentPage > 1) params.set('page', currentPage);
    
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect && sortSelect.value !== 'relevance') {
        params.set('sort', sortSelect.value);
    }
    
    const newURL = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
    window.history.replaceState({}, '', newURL);
}

function loadURLFilters() {
    const params = new URLSearchParams(window.location.search);
    
    if (params.has('search')) {
        filters.search = params.get('search');
        document.querySelectorAll('input[type="search"], input[placeholder*="Buscar"]').forEach(input => {
            input.value = filters.search;
        });
    }
    
    if (params.has('categories')) {
        filters.categories = params.get('categories').split(',');
        filters.categories.forEach(category => {
            document.querySelectorAll(`input[value="${category}"]`).forEach(checkbox => {
                checkbox.checked = true;
            });
        });
    }
    
    if (params.has('priceMin')) {
        filters.priceMin = parseInt(params.get('priceMin'));
    }
    
    if (params.has('priceMax')) {
        filters.priceMax = parseInt(params.get('priceMax'));
    }
    
    if (params.has('sizes')) {
        filters.sizes = params.get('sizes').split(',');
        filters.sizes.forEach(size => {
            document.querySelectorAll(`[data-size="${size}"]`).forEach(option => {
                option.classList.add('active');
            });
        });
    }
    
    if (params.has('colors')) {
        filters.colors = params.get('colors').split(',');
        filters.colors.forEach(color => {
            document.querySelectorAll(`[data-color="${color}"]`).forEach(option => {
                option.classList.add('active');
            });
        });
    }
    
    if (params.has('inStock')) {
        filters.inStock = params.get('inStock') === 'true';
        document.querySelectorAll('#stockFilter, #stockFilterMobile').forEach(checkbox => {
            checkbox.checked = filters.inStock;
        });
    }
    
    if (params.has('onSale')) {
        filters.onSale = params.get('onSale') === 'true';
        document.querySelectorAll('#saleFilter, #saleFilterMobile').forEach(checkbox => {
            checkbox.checked = filters.onSale;
        });
    }
    
    if (params.has('page')) {
        currentPage = parseInt(params.get('page')) || 1;
    }
    
    if (params.has('sort')) {
        const sortSelect = document.getElementById('sortSelect');
        if (sortSelect) {
            sortSelect.value = params.get('sort');
        }
    }
}
