// Navbar functionality - Search, Cart, Mega Menu
let products = [];
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeNavbar();
});

// Initialize navbar functionality
function initializeNavbar() {
    loadProductsForSearch();
    setupStickyNavbar();
    setupSearch();
    setupMegaMenu();
    setupCartCounter();
    setupWishlistCounter();
    setupNewsletterForm();
}

// Load products for search functionality
async function loadProductsForSearch() {
    try {
        const response = await fetch('data/products.json');
        products = await response.json();
    } catch (error) {
        console.error('Error loading products for search:', error);
    }
}

// Setup sticky navbar
function setupStickyNavbar() {
    const navbar = document.getElementById('mainNavbar');
    let lastScrollTop = 0;
    
    window.addEventListener('scroll', function() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        if (scrollTop > 100) {
            navbar.classList.add('navbar-sticky');
        } else {
            navbar.classList.remove('navbar-sticky');
        }
        
        // Hide navbar on scroll down, show on scroll up
        if (scrollTop > lastScrollTop && scrollTop > 200) {
            navbar.style.transform = 'translateY(-100%)';
        } else {
            navbar.style.transform = 'translateY(0)';
        }
        
        lastScrollTop = scrollTop;
    });
}

// Setup search functionality with autocomplete
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    const searchForm = document.getElementById('searchForm');
    
    if (!searchInput || !searchResults) return;
    
    let searchTimeout;
    
    // Search input event
    searchInput.addEventListener('input', function() {
        const query = this.value.trim().toLowerCase();
        
        clearTimeout(searchTimeout);
        
        if (query.length < 2) {
            hideSearchResults();
            return;
        }
        
        searchTimeout = setTimeout(() => {
            performSearch(query);
        }, 300);
    });
    
    // Hide results when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.search-container')) {
            hideSearchResults();
        }
    });
    
    // Handle search form submission
    searchForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const query = searchInput.value.trim();
        if (query) {
            window.location.href = `products.html?search=${encodeURIComponent(query)}`;
        }
    });
    
    // Keyboard navigation for search results
    searchInput.addEventListener('keydown', function(e) {
        const results = searchResults.querySelectorAll('.search-result-item');
        let currentIndex = Array.from(results).findIndex(item => item.classList.contains('active'));
        
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                currentIndex = currentIndex < results.length - 1 ? currentIndex + 1 : 0;
                updateActiveResult(results, currentIndex);
                break;
            case 'ArrowUp':
                e.preventDefault();
                currentIndex = currentIndex > 0 ? currentIndex - 1 : results.length - 1;
                updateActiveResult(results, currentIndex);
                break;
            case 'Enter':
                e.preventDefault();
                const activeResult = results[currentIndex];
                if (activeResult) {
                    activeResult.click();
                }
                break;
            case 'Escape':
                hideSearchResults();
                searchInput.blur();
                break;
        }
    });
}

// Perform search and display results
function performSearch(query) {
    const filteredProducts = products.filter(product => 
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query)
    ).slice(0, 6); // Limit to 6 results
    
    displaySearchResults(filteredProducts, query);
}

// Display search results
function displaySearchResults(results, query) {
    const searchResults = document.getElementById('searchResults');
    
    if (results.length === 0) {
        searchResults.innerHTML = `
            <div class="p-3 text-center text-muted">
                <i class="bi bi-search me-2"></i>
                Nenhum produto encontrado para "${query}"
            </div>
        `;
    } else {
        searchResults.innerHTML = results.map(product => `
            <div class="search-result-item p-3 border-bottom" data-product-id="${product.id}">
                <div class="d-flex align-items-center">
                    <img src="${product.image}" alt="${product.name}" class="search-result-img me-3">
                    <div class="flex-grow-1">
                        <h6 class="mb-1 search-result-title">${highlightText(product.name, query)}</h6>
                        <p class="mb-1 text-muted small">${highlightText(product.description, query)}</p>
                        <span class="text-primary fw-bold">R$ ${product.price.toFixed(2)}</span>
                    </div>
                </div>
            </div>
        `).join('');
        
        // Add click events to search results
        searchResults.querySelectorAll('.search-result-item').forEach(item => {
            item.addEventListener('click', function() {
                const productId = this.dataset.productId;
                window.location.href = `product.html?id=${productId}`;
            });
        });
    }
    
    showSearchResults();
}

// Highlight search text in results
function highlightText(text, query) {
    const regex = new RegExp(`(${query})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
}

// Update active search result for keyboard navigation
function updateActiveResult(results, activeIndex) {
    results.forEach((result, index) => {
        result.classList.toggle('active', index === activeIndex);
    });
}

// Show search results
function showSearchResults() {
    const searchResults = document.getElementById('searchResults');
    searchResults.classList.remove('d-none');
}

// Hide search results
function hideSearchResults() {
    const searchResults = document.getElementById('searchResults');
    searchResults.classList.add('d-none');
}

// Setup mega menu with hover and keyboard navigation
function setupMegaMenu() {
    const categoriesDropdown = document.getElementById('categoriesDropdown');
    const megaDropdown = document.getElementById('megaDropdown');
    
    if (!categoriesDropdown || !megaDropdown) return;
    
    let hoverTimeout;
    let isDesktop = window.innerWidth >= 992; // lg breakpoint
    
    // Update desktop/mobile state on resize
    window.addEventListener('resize', function() {
        isDesktop = window.innerWidth >= 992;
        if (!isDesktop) {
            megaDropdown.classList.remove('show');
            categoriesDropdown.setAttribute('aria-expanded', 'false');
        }
    });
    
    // Desktop hover interactions
    function handleDesktopHover() {
        if (!isDesktop) return;
        
        // Show mega menu on hover
        categoriesDropdown.parentElement.addEventListener('mouseenter', function() {
            clearTimeout(hoverTimeout);
            megaDropdown.classList.add('show');
            megaDropdown.style.opacity = '0';
            megaDropdown.style.transform = 'translateY(-10px)';
            categoriesDropdown.setAttribute('aria-expanded', 'true');
            
            // Smooth animation
            requestAnimationFrame(() => {
                megaDropdown.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                megaDropdown.style.opacity = '1';
                megaDropdown.style.transform = 'translateY(0)';
            });
        });
        
        // Hide mega menu on mouse leave with delay
        categoriesDropdown.parentElement.addEventListener('mouseleave', function() {
            hoverTimeout = setTimeout(() => {
                megaDropdown.style.opacity = '0';
                megaDropdown.style.transform = 'translateY(-10px)';
                
                setTimeout(() => {
                    megaDropdown.classList.remove('show');
                    categoriesDropdown.setAttribute('aria-expanded', 'false');
                }, 300);
            }, 150);
        });
        
        // Keep menu open when hovering over dropdown
        megaDropdown.addEventListener('mouseenter', function() {
            clearTimeout(hoverTimeout);
        });
        
        megaDropdown.addEventListener('mouseleave', function() {
            hoverTimeout = setTimeout(() => {
                megaDropdown.style.opacity = '0';
                megaDropdown.style.transform = 'translateY(-10px)';
                
                setTimeout(() => {
                    megaDropdown.classList.remove('show');
                    categoriesDropdown.setAttribute('aria-expanded', 'false');
                }, 300);
            }, 150);
        });
    }
    
    // Initialize desktop hover
    handleDesktopHover();
    
    // Keyboard navigation
    categoriesDropdown.addEventListener('keydown', function(e) {
        if (!isDesktop) return; // Only for desktop
        
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            const isOpen = megaDropdown.classList.contains('show');
            
            if (!isOpen) {
                megaDropdown.classList.add('show');
                megaDropdown.style.opacity = '0';
                megaDropdown.style.transform = 'translateY(-10px)';
                categoriesDropdown.setAttribute('aria-expanded', 'true');
                
                requestAnimationFrame(() => {
                    megaDropdown.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                    megaDropdown.style.opacity = '1';
                    megaDropdown.style.transform = 'translateY(0)';
                });
            } else {
                megaDropdown.style.opacity = '0';
                megaDropdown.style.transform = 'translateY(-10px)';
                
                setTimeout(() => {
                    megaDropdown.classList.remove('show');
                    categoriesDropdown.setAttribute('aria-expanded', 'false');
                }, 300);
            }
        }
        
        if (e.key === 'Escape') {
            megaDropdown.style.opacity = '0';
            megaDropdown.style.transform = 'translateY(-10px)';
            
            setTimeout(() => {
                megaDropdown.classList.remove('show');
                categoriesDropdown.setAttribute('aria-expanded', 'false');
                categoriesDropdown.focus();
            }, 300);
        }
        
        // Arrow key navigation within mega menu
        if (e.key === 'ArrowDown' && megaDropdown.classList.contains('show')) {
            e.preventDefault();
            const firstLink = megaDropdown.querySelector('a');
            if (firstLink) firstLink.focus();
        }
    });
    
    // Focus management within mega menu
    megaDropdown.addEventListener('keydown', function(e) {
        const focusableElements = megaDropdown.querySelectorAll('a, button');
        const focusedIndex = Array.from(focusableElements).indexOf(document.activeElement);
        
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            const nextIndex = (focusedIndex + 1) % focusableElements.length;
            focusableElements[nextIndex].focus();
        }
        
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            const prevIndex = focusedIndex === 0 ? focusableElements.length - 1 : focusedIndex - 1;
            focusableElements[prevIndex].focus();
        }
        
        if (e.key === 'Escape') {
            megaDropdown.style.opacity = '0';
            megaDropdown.style.transform = 'translateY(-10px)';
            
            setTimeout(() => {
                megaDropdown.classList.remove('show');
                categoriesDropdown.setAttribute('aria-expanded', 'false');
                categoriesDropdown.focus();
            }, 300);
        }
    });
    
    // Close on click outside
    document.addEventListener('click', function(e) {
        if (!isDesktop) return;
        
        if (!categoriesDropdown.parentElement.contains(e.target)) {
            megaDropdown.style.opacity = '0';
            megaDropdown.style.transform = 'translateY(-10px)';
            
            setTimeout(() => {
                megaDropdown.classList.remove('show');
                categoriesDropdown.setAttribute('aria-expanded', 'false');
            }, 300);
        }
    });
    
    // Add hover effects to category items
    const categoryItems = megaDropdown.querySelectorAll('.mega-category, .mega-featured, .filter-link');
    categoryItems.forEach(item => {
        item.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
            this.style.transition = 'transform 0.2s ease';
        });
        
        item.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
}

// Setup cart counter
function setupCartCounter() {
    updateCartCounter();
    
    // Listen for cart updates
    window.addEventListener('storage', function(e) {
        if (e.key === 'cart') {
            cart = JSON.parse(e.newValue) || [];
            updateCartCounter();
        }
    });
}

// Update cart counter display
function updateCartCounter() {
    const cartCount = document.getElementById('cartCount');
    if (cartCount) {
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCount.textContent = totalItems;
        cartCount.style.display = totalItems > 0 ? 'block' : 'none';
    }
}

// Setup wishlist counter
function setupWishlistCounter() {
    updateWishlistCounter();
    
    // Listen for wishlist updates
    window.addEventListener('storage', function(e) {
        if (e.key === 'wishlist') {
            wishlist = JSON.parse(e.newValue) || [];
            updateWishlistCounter();
        }
    });
    
    // Wishlist toggle button
    const wishlistToggle = document.getElementById('wishlistToggle');
    if (wishlistToggle) {
        wishlistToggle.addEventListener('click', function() {
            // Show wishlist modal or redirect to wishlist page
            showToast('Funcionalidade de favoritos em desenvolvimento!', 'info');
        });
    }
}

// Update wishlist counter display
function updateWishlistCounter() {
    const wishlistCount = document.getElementById('wishlistCount');
    if (wishlistCount) {
        const totalItems = wishlist.length;
        wishlistCount.textContent = totalItems;
        wishlistCount.classList.toggle('d-none', totalItems === 0);
    }
}

// Setup newsletter form
function setupNewsletterForm() {
    const newsletterForm = document.getElementById('newsletterForm');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = document.getElementById('newsletterEmail').value;
            
            if (email) {
                // Simulate newsletter subscription
                showToast('Obrigado! Você foi inscrito na nossa newsletter.', 'success');
                this.reset();
            }
        });
    }
}

// Show toast notification
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `alert alert-${type === 'error' ? 'danger' : type === 'info' ? 'info' : 'success'} alert-dismissible fade show position-fixed`;
    toast.style.cssText = `
        top: 20px;
        right: 20px;
        z-index: 1060;
        min-width: 300px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    toast.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Fechar"></button>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentNode) {
            toast.remove();
        }
    }, 4000);
}

// Utility function to add item to cart (called from other scripts)
function addToCartFromNavbar(productId, quantity = 1, size = 'M', color = 'preto') {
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
    updateCartCounter();
    showToast('Produto adicionado ao carrinho!');
}

// Export functions for use in other scripts
window.navbarUtils = {
    addToCart: addToCartFromNavbar,
    updateCartCounter: updateCartCounter,
    showToast: showToast
};
