/**
 * ModaStyle - Enhanced Product Management
 * Integração com o Sistema Moderno de Carrinho
 */

class EnhancedProductManager {
    constructor() {
        this.currentProduct = null;
        this.selectedVariants = {
            color: null,
            size: null
        };
        this.init();
    }

    init() {
        this.setupProductInteractions();
        this.setupVariantSelectors();
        this.setupQuantityControls();
        this.setupWishlistIntegration();
        console.log('🛍️ Enhanced Product Manager initialized');
    }

    // === INTERAÇÕES DE PRODUTO ===
    setupProductInteractions() {
        // Botões "Ver Detalhes" nos cards de produto
        document.addEventListener('click', (e) => {
            if (e.target.closest('.btn-product-details')) {
                e.preventDefault();
                const productId = e.target.closest('.btn-product-details').dataset.productId;
                if (productId) {
                    this.viewProductDetails(productId);
                }
            }

            // Botões "Adicionar ao Carrinho" rápidos
            if (e.target.closest('.btn-quick-add')) {
                e.preventDefault();
                const productData = this.extractProductData(e.target.closest('.product-card'));
                if (productData) {
                    this.quickAddToCart(productData);
                }
            }

            // Botões de favoritar
            if (e.target.closest('.btn-wishlist')) {
                e.preventDefault();
                const productData = this.extractProductData(e.target.closest('.product-card'));
                if (productData) {
                    this.toggleWishlist(productData);
                }
            }
        });
    }

    setupVariantSelectors() {
        // Seletores de cor
        document.addEventListener('click', (e) => {
            if (e.target.closest('.color-option')) {
                const colorOption = e.target.closest('.color-option');
                const color = colorOption.dataset.color;
                
                // Remove seleção anterior
                document.querySelectorAll('.color-option').forEach(opt => 
                    opt.classList.remove('selected'));
                
                // Adiciona nova seleção
                colorOption.classList.add('selected');
                this.selectedVariants.color = color;
                
                this.updateProductPrice();
                this.updateAddToCartButton();
            }
        });

        // Seletores de tamanho
        document.addEventListener('click', (e) => {
            if (e.target.closest('.size-option')) {
                const sizeOption = e.target.closest('.size-option');
                const size = sizeOption.dataset.size;
                
                // Remove seleção anterior
                document.querySelectorAll('.size-option').forEach(opt => 
                    opt.classList.remove('selected'));
                
                // Adiciona nova seleção
                sizeOption.classList.add('selected');
                this.selectedVariants.size = size;
                
                this.updateProductPrice();
                this.updateAddToCartButton();
            }
        });
    }

    setupQuantityControls() {
        document.addEventListener('click', (e) => {
            if (e.target.closest('.quantity-decrease')) {
                e.preventDefault();
                const input = e.target.closest('.quantity-controls').querySelector('.quantity-input');
                const currentValue = parseInt(input.value) || 1;
                if (currentValue > 1) {
                    input.value = currentValue - 1;
                    this.updateProductPrice();
                }
            }

            if (e.target.closest('.quantity-increase')) {
                e.preventDefault();
                const input = e.target.closest('.quantity-controls').querySelector('.quantity-input');
                const currentValue = parseInt(input.value) || 1;
                const maxValue = parseInt(input.max) || 99;
                if (currentValue < maxValue) {
                    input.value = currentValue + 1;
                    this.updateProductPrice();
                }
            }
        });

        document.addEventListener('change', (e) => {
            if (e.target.classList.contains('quantity-input')) {
                this.updateProductPrice();
            }
        });
    }

    setupWishlistIntegration() {
        // Atualizar ícones de wishlist baseado no estado atual
        this.updateWishlistIcons();
        
        // Listener para mudanças na wishlist
        document.addEventListener('wishlistUpdated', () => {
            this.updateWishlistIcons();
        });
    }

    // === OPERAÇÕES DE PRODUTO ===
    extractProductData(productCard) {
        if (!productCard) return null;

        const productData = {
            id: productCard.dataset.productId,
            name: productCard.querySelector('.product-name')?.textContent?.trim(),
            price: this.parsePrice(productCard.querySelector('.product-price')?.textContent),
            image: productCard.querySelector('.product-image')?.src,
            originalPrice: this.parsePrice(productCard.querySelector('.original-price')?.textContent),
            discount: productCard.querySelector('.discount-badge')?.textContent,
            category: productCard.dataset.category,
            brand: productCard.dataset.brand
        };

        return productData.id && productData.name && productData.price ? productData : null;
    }

    parsePrice(priceText) {
        if (!priceText) return 0;
        return parseFloat(priceText.replace(/[^\d,]/g, '').replace(',', '.')) || 0;
    }

    viewProductDetails(productId) {
        // Redirecionar para página de detalhes com parâmetros
        const url = new URL('product.html', window.location.origin);
        url.searchParams.set('id', productId);
        window.location.href = url.toString();
    }

    quickAddToCart(productData) {
        if (!window.modernCart) {
            console.error('Modern Cart system not available');
            return;
        }

        // Adicionar ao carrinho com animação
        const success = window.modernCart.addToCart(productData, {
            quantity: 1,
            color: this.selectedVariants.color,
            size: this.selectedVariants.size
        });

        if (success) {
            this.showQuickAddFeedback(productData);
        }
    }

    toggleWishlist(productData) {
        if (!window.modernCart) {
            console.error('Modern Cart system not available');
            return;
        }

        const isInWishlist = window.modernCart.wishlist.some(item => item.id === productData.id);
        
        if (isInWishlist) {
            window.modernCart.removeFromWishlist(productData.id);
        } else {
            window.modernCart.addToWishlist(productData);
        }

        this.updateWishlistIcons();
    }

    // === ATUALIZAÇÕES DE INTERFACE ===
    updateProductPrice() {
        const priceElement = document.getElementById('productPrice');
        const quantityInput = document.querySelector('.quantity-input');
        
        if (!priceElement || !this.currentProduct) return;

        const quantity = parseInt(quantityInput?.value) || 1;
        const basePrice = this.currentProduct.price;
        const totalPrice = basePrice * quantity;

        priceElement.textContent = this.formatPrice(totalPrice);

        // Atualizar preço unitário se necessário
        const unitPriceElement = document.getElementById('unitPrice');
        if (unitPriceElement && quantity > 1) {
            unitPriceElement.textContent = `${this.formatPrice(basePrice)} cada`;
            unitPriceElement.style.display = 'block';
        } else if (unitPriceElement) {
            unitPriceElement.style.display = 'none';
        }
    }

    updateAddToCartButton() {
        const addToCartBtn = document.getElementById('addToCartBtn');
        if (!addToCartBtn) return;

        const hasRequiredVariants = this.validateRequiredVariants();
        
        addToCartBtn.disabled = !hasRequiredVariants;
        
        if (hasRequiredVariants) {
            addToCartBtn.innerHTML = '<i class="bi bi-bag-plus me-2"></i>Adicionar ao Carrinho';
            addToCartBtn.classList.remove('btn-secondary');
            addToCartBtn.classList.add('btn-primary');
        } else {
            addToCartBtn.innerHTML = '<i class="bi bi-exclamation-circle me-2"></i>Selecione as opções';
            addToCartBtn.classList.remove('btn-primary');
            addToCartBtn.classList.add('btn-secondary');
        }
    }

    updateWishlistIcons() {
        if (!window.modernCart) return;

        document.querySelectorAll('.btn-wishlist').forEach(btn => {
            const productCard = btn.closest('.product-card');
            if (!productCard) return;

            const productId = productCard.dataset.productId;
            const isInWishlist = window.modernCart.wishlist.some(item => item.id === productId);
            
            const icon = btn.querySelector('i');
            if (icon) {
                icon.className = isInWishlist ? 'bi bi-heart-fill' : 'bi bi-heart';
            }
            
            btn.classList.toggle('active', isInWishlist);
            btn.title = isInWishlist ? 'Remover dos favoritos' : 'Adicionar aos favoritos';
        });
    }

    validateRequiredVariants() {
        // Verificar se variantes obrigatórias foram selecionadas
        const colorOptions = document.querySelectorAll('.color-option');
        const sizeOptions = document.querySelectorAll('.size-option');

        const needsColor = colorOptions.length > 0;
        const needsSize = sizeOptions.length > 0;

        if (needsColor && !this.selectedVariants.color) return false;
        if (needsSize && !this.selectedVariants.size) return false;

        return true;
    }

    // === FEEDBACK VISUAL ===
    showQuickAddFeedback(productData) {
        // Criar elemento de feedback
        const feedback = document.createElement('div');
        feedback.className = 'quick-add-feedback position-fixed';
        feedback.style.cssText = `
            top: 20px;
            right: 20px;
            background: #198754;
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 0.5rem;
            box-shadow: 0 0.5rem 1rem rgba(0,0,0,0.15);
            z-index: 9999;
            animation: slideInRight 0.3s ease;
        `;
        
        feedback.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="bi bi-check-circle-fill me-2"></i>
                <div>
                    <div class="fw-bold">${productData.name}</div>
                    <small>Adicionado ao carrinho!</small>
                </div>
            </div>
        `;

        document.body.appendChild(feedback);

        // Remover após 3 segundos
        setTimeout(() => {
            feedback.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => feedback.remove(), 300);
        }, 3000);
    }

    // === UTILITÁRIOS ===
    formatPrice(price) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(price);
    }

    setCurrentProduct(product) {
        this.currentProduct = product;
        this.selectedVariants = { color: null, size: null };
        this.updateAddToCartButton();
    }

    // === MÉTODOS PÚBLICOS ===
    addToCartWithVariants() {
        if (!this.currentProduct || !window.modernCart) return false;

        const quantityInput = document.querySelector('.quantity-input');
        const quantity = parseInt(quantityInput?.value) || 1;

        if (!this.validateRequiredVariants()) {
            window.modernCart.showNotification('Selecione todas as opções do produto', 'warning');
            return false;
        }

        return window.modernCart.addToCart(this.currentProduct, {
            quantity: quantity,
            color: this.selectedVariants.color,
            size: this.selectedVariants.size
        });
    }

    buyNow() {
        const success = this.addToCartWithVariants();
        if (success) {
            window.location.href = 'checkout.html';
        }
    }
}

// === TEMPLATES DE PRODUTO ===
class ProductTemplates {
    static getProductCardHTML(product) {
        const hasDiscount = product.originalPrice && product.originalPrice > product.price;
        const discountPercent = hasDiscount ? 
            Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;

        return `
            <div class="col">
                <div class="card product-card h-100" data-product-id="${product.id}" data-category="${product.category || ''}" data-brand="${product.brand || ''}">
                    <div class="product-image-container position-relative">
                        <img src="${product.image}" class="card-img-top product-image" alt="${product.name}">
                        
                        ${hasDiscount ? `
                            <span class="badge bg-danger position-absolute top-0 start-0 m-2 discount-badge">
                                -${discountPercent}%
                            </span>
                        ` : ''}
                        
                        ${product.isNew ? `
                            <span class="badge bg-success position-absolute top-0 end-0 m-2">
                                Novo
                            </span>
                        ` : ''}
                        
                        <div class="product-overlay">
                            <div class="product-actions">
                                <button class="btn btn-sm btn-outline-light btn-wishlist" title="Adicionar aos favoritos">
                                    <i class="bi bi-heart"></i>
                                </button>
                                <button class="btn btn-sm btn-outline-light btn-quick-add" title="Adicionar ao carrinho">
                                    <i class="bi bi-bag-plus"></i>
                                </button>
                                <button class="btn btn-sm btn-outline-light" title="Visualização rápida" onclick="quickView('${product.id}')">
                                    <i class="bi bi-eye"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="card-body">
                        <h6 class="card-title product-name mb-2">${product.name}</h6>
                        
                        ${product.brand ? `
                            <small class="text-muted d-block mb-2">${product.brand}</small>
                        ` : ''}
                        
                        <div class="product-rating mb-2">
                            ${this.getStarRating(product.rating || 0)}
                            <small class="text-muted ms-1">(${product.reviews || 0})</small>
                        </div>
                        
                        <div class="product-pricing mb-3">
                            <span class="product-price fw-bold text-primary fs-5">
                                ${window.modernCart?.formatPrice(product.price) || `R$ ${product.price.toFixed(2)}`}
                            </span>
                            ${hasDiscount ? `
                                <span class="original-price text-muted text-decoration-line-through ms-2">
                                    ${window.modernCart?.formatPrice(product.originalPrice) || `R$ ${product.originalPrice.toFixed(2)}`}
                                </span>
                            ` : ''}
                        </div>
                        
                        <div class="product-card-actions">
                            <button class="btn btn-primary btn-sm flex-fill btn-product-details" data-product-id="${product.id}">
                                <i class="bi bi-eye me-1"></i>Ver Detalhes
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    static getStarRating(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

        let stars = '';
        
        // Estrelas cheias
        for (let i = 0; i < fullStars; i++) {
            stars += '<i class="bi bi-star-fill text-warning"></i>';
        }
        
        // Meia estrela
        if (hasHalfStar) {
            stars += '<i class="bi bi-star-half text-warning"></i>';
        }
        
        // Estrelas vazias
        for (let i = 0; i < emptyStars; i++) {
            stars += '<i class="bi bi-star text-warning"></i>';
        }
        
        return stars;
    }

    static getVariantSelectorHTML(variants, type) {
        if (!variants || variants.length === 0) return '';

        const title = type === 'color' ? 'Cor' : 'Tamanho';
        const className = type === 'color' ? 'color-option' : 'size-option';

        return `
            <div class="variant-selector mb-3">
                <h6 class="mb-2">${title}:</h6>
                <div class="variant-options d-flex flex-wrap gap-2">
                    ${variants.map(variant => `
                        <button type="button" class="${className} btn btn-outline-secondary btn-sm" 
                                data-${type}="${variant.value}" 
                                ${variant.available === false ? 'disabled' : ''}>
                            ${type === 'color' ? `
                                <span class="color-swatch me-1" style="background-color: ${variant.color || variant.value}"></span>
                            ` : ''}
                            ${variant.label || variant.value}
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
    }
}

// Inicialização global
let enhancedProductManager;

document.addEventListener('DOMContentLoaded', function() {
    enhancedProductManager = new EnhancedProductManager();
    
    // Tornar disponível globalmente
    window.enhancedProductManager = enhancedProductManager;
    window.ProductTemplates = ProductTemplates;
    
    console.log('🚀 Enhanced Product Manager loaded successfully!');
});

// Funções globais para compatibilidade
function quickView(productId) {
    // Implementar visualização rápida em modal
    console.log('Quick view for product:', productId);
}

function addToCartFromProduct() {
    return window.enhancedProductManager?.addToCartWithVariants() || false;
}

function buyNowFromProduct() {
    return window.enhancedProductManager?.buyNow();
}
