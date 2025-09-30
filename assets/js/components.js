/**
 * Componentes Reutilizáveis JavaScript
 * Sistema modular para renderização de componentes
 * 
 * @author E-commerce Components
 * @version 1.0.0
 */

// ========================================
// CONFIGURAÇÕES E CONSTANTES
// ========================================

const COMPONENTS_CONFIG = {
    // Caminhos dos templates
    templates: {
        productCard: '/components/product-card.html',
        imageGallery: '/components/image-gallery.html'
    },
    
    // Configurações padrão
    defaults: {
        currency: 'BRL',
        currencySymbol: 'R$',
        imageErrorSrc: 'https://via.placeholder.com/300x300?text=Sem+Imagem',
        loadingClass: 'loading',
        errorClass: 'error'
    },
    
    // Mapeamento de cores
    colorMap: {
        'preto': '#000000',
        'branco': '#ffffff', 
        'azul': '#0d6efd',
        'vermelho': '#dc3545',
        'rosa': '#e91e63',
        'verde': '#198754',
        'amarelo': '#ffc107',
        'roxo': '#6f42c1',
        'cinza': '#6c757d',
        'marrom': '#8b4513',
        'laranja': '#fd7e14'
    }
};

// ========================================
// SISTEMA DE TEMPLATES
// ========================================

/**
 * Cache para templates carregados
 */
const templateCache = new Map();

/**
 * Carrega template HTML de um arquivo
 * @param {string} templatePath - Caminho do template
 * @returns {Promise<string>} Template HTML
 */
async function loadTemplate(templatePath) {
    if (templateCache.has(templatePath)) {
        return templateCache.get(templatePath);
    }
    
    try {
        const response = await fetch(templatePath);
        if (!response.ok) {
            throw new Error(`Erro ao carregar template: ${response.status}`);
        }
        
        const template = await response.text();
        templateCache.set(templatePath, template);
        return template;
    } catch (error) {
        console.error('Erro ao carregar template:', error);
        return '';
    }
}

/**
 * Engine simples de templates (Handlebars-like)
 * @param {string} template - Template HTML
 * @param {Object} data - Dados para renderização
 * @returns {string} HTML renderizado
 */
function renderTemplate(template, data) {
    let rendered = template;
    
    // Substituições com array index {{array.0.property}}
    rendered = rendered.replace(/\{\{([\w.]+)\}\}/g, (match, path) => {
        const value = getNestedValue(data, path);
        return value !== undefined ? value : '';
    });
    
    // Condicionais {{#if variavel}}
    rendered = rendered.replace(/\{\{#if\s+([\w.]+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (match, condition, content) => {
        const value = getNestedValue(data, condition);
        return value ? content : '';
    });
    
    // Condicionais negativas {{#unless variavel}}
    rendered = rendered.replace(/\{\{#unless\s+([\w.]+)\}\}([\s\S]*?)\{\{\/unless\}\}/g, (match, condition, content) => {
        const value = getNestedValue(data, condition);
        return !value ? content : '';
    });
    
    // Loops {{#each array}}
    rendered = rendered.replace(/\{\{#each\s+(\w+)\}\}([\s\S]*?)\{\{\/each\}\}/g, (match, arrayName, content) => {
        const array = data[arrayName];
        if (!Array.isArray(array)) return '';
        
        return array.map((item, index) => {
            let itemContent = content;
            // Substituir propriedades do item
            if (typeof item === 'object') {
                Object.keys(item).forEach(key => {
                    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
                    itemContent = itemContent.replace(regex, item[key]);
                });
            } else {
                itemContent = itemContent.replace(/\{\{this\}\}/g, item);
            }
            itemContent = itemContent.replace(/\{\{@index\}\}/g, index);
            itemContent = itemContent.replace(/\{\{@first\}\}/g, index === 0);
            return itemContent;
        }).join('');
    });
    
    return rendered;
}

/**
 * Obtém valor aninhado de um objeto
 * @param {Object} obj - Objeto
 * @param {string} path - Caminho (ex: 'user.name' ou 'images.0.url')
 * @returns {*} Valor encontrado
 */
function getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => {
        if (current === null || current === undefined) return undefined;
        
        // Verificar se é um índice numérico
        if (/^\d+$/.test(key)) {
            const index = parseInt(key);
            return Array.isArray(current) && current[index] !== undefined ? current[index] : undefined;
        }
        
        return current[key] !== undefined ? current[key] : undefined;
    }, obj);
}

// ========================================
// UTILITÁRIOS
// ========================================

/**
 * Formata preço para exibição
 * @param {number} price - Preço
 * @returns {string} Preço formatado
 */
function formatPrice(price) {
    return new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(price);
}

/**
 * Obtém cor hexadecimal para nome da cor
 * @param {string} colorName - Nome da cor
 * @returns {string} Código hexadecimal
 */
function getColorHex(colorName) {
    return COMPONENTS_CONFIG.colorMap[colorName.toLowerCase()] || '#6c757d';
}

/**
 * Calcula percentual de desconto
 * @param {number} originalPrice - Preço original
 * @param {number} currentPrice - Preço atual
 * @returns {number} Percentual de desconto
 */
function calculateDiscount(originalPrice, currentPrice) {
    if (!originalPrice || originalPrice <= currentPrice) return 0;
    return Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
}

/**
 * Gera ID único
 * @param {string} prefix - Prefixo do ID
 * @returns {string} ID único
 */
function generateUniqueId(prefix = 'component') {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ========================================
// COMPONENTE: PRODUCT CARD
// ========================================

/**
 * Renderiza um cartão de produto
 * @param {Object} product - Dados do produto
 * @param {Object} options - Opções de renderização
 * @returns {Promise<string>} HTML do cartão de produto
 */
async function renderProductCard(product, options = {}) {
    try {
        const template = await loadTemplate(COMPONENTS_CONFIG.templates.productCard);
        
        // Preparar dados do produto
        const productData = {
            ...product,
            discount: calculateDiscount(product.originalPrice, product.price),
            formatPrice: formatPrice,
            getColorHex: getColorHex,
            imagesJson: JSON.stringify(product.images || []),
            ...options
        };
        
        return renderTemplate(template, productData);
    } catch (error) {
        console.error('Erro ao renderizar product card:', error);
        return `<div class="alert alert-danger">Erro ao carregar produto</div>`;
    }
}

/**
 * Renderiza múltiplos cartões de produto
 * @param {Array} products - Array de produtos
 * @param {Object} options - Opções de renderização
 * @returns {Promise<string>} HTML dos cartões
 */
async function renderProductCards(products, options = {}) {
    const cardPromises = products.map(product => renderProductCard(product, options));
    const cards = await Promise.all(cardPromises);
    return cards.join('');
}

/**
 * Insere cartões de produto em um container
 * @param {string|HTMLElement} container - Seletor ou elemento container
 * @param {Array} products - Array de produtos
 * @param {Object} options - Opções de renderização
 */
async function insertProductCards(container, products, options = {}) {
    const containerEl = typeof container === 'string' ? 
        document.querySelector(container) : container;
    
    if (!containerEl) {
        console.error('Container não encontrado:', container);
        return;
    }
    
    // Mostrar loading
    containerEl.classList.add(COMPONENTS_CONFIG.defaults.loadingClass);
    
    try {
        const html = await renderProductCards(products, options);
        containerEl.innerHTML = html;
        
        // Configurar event listeners
        setupProductCardEvents(containerEl);
        
    } catch (error) {
        console.error('Erro ao inserir product cards:', error);
        containerEl.innerHTML = '<div class="alert alert-danger">Erro ao carregar produtos</div>';
        containerEl.classList.add(COMPONENTS_CONFIG.defaults.errorClass);
    } finally {
        containerEl.classList.remove(COMPONENTS_CONFIG.defaults.loadingClass);
    }
}

// ========================================
// COMPONENTE: IMAGE GALLERY
// ========================================

/**
 * Renderiza galeria de imagens
 * @param {Array} images - Array de imagens
 * @param {Object} options - Opções da galeria
 * @returns {Promise<string>} HTML da galeria
 */
async function renderImageGallery(images, options = {}) {
    try {
        const template = await loadTemplate(COMPONENTS_CONFIG.templates.imageGallery);
        
        const processedImages = images.map(img => ({
            url: img.url || img,
            alt: img.alt || options.productName || 'Imagem do produto',
            caption: img.caption || ''
        }));
        
        const galleryData = {
            images: processedImages,
            mainImage: processedImages[0]?.url || '',
            productName: options.productName || 'Produto',
            galleryId: options.galleryId || generateUniqueId('gallery'),
            hasMultipleImages: processedImages.length > 1,
            ...options
        };
        
        return renderTemplate(template, galleryData);
    } catch (error) {
        console.error('Erro ao renderizar image gallery:', error);
        return `<div class="alert alert-danger">Erro ao carregar galeria</div>`;
    }
}

/**
 * Insere galeria de imagens em um container
 * @param {string|HTMLElement} container - Seletor ou elemento container
 * @param {Array} images - Array de imagens
 * @param {Object} options - Opções da galeria
 */
async function insertImageGallery(container, images, options = {}) {
    const containerEl = typeof container === 'string' ? 
        document.querySelector(container) : container;
    
    if (!containerEl) {
        console.error('Container não encontrado:', container);
        return;
    }
    
    try {
        const html = await renderImageGallery(images, options);
        containerEl.innerHTML = html;
        
        // Configurar event listeners
        setupImageGalleryEvents(containerEl);
        
    } catch (error) {
        console.error('Erro ao inserir image gallery:', error);
        containerEl.innerHTML = '<div class="alert alert-danger">Erro ao carregar galeria</div>';
    }
}

// ========================================
// EVENT LISTENERS
// ========================================

/**
 * Configura event listeners para cartões de produto
 * @param {HTMLElement} container - Container dos cartões
 */
function setupProductCardEvents(container) {
    // Botões de adicionar ao carrinho
    container.querySelectorAll('.btn-add-cart').forEach(btn => {
        btn.addEventListener('click', handleAddToCart);
    });
    
    // Botões de lista de desejos
    container.querySelectorAll('.btn-wishlist').forEach(btn => {
        btn.addEventListener('click', handleAddToWishlist);
    });
    
    // Botões de visualização rápida
    container.querySelectorAll('.quick-view-btn').forEach(btn => {
        btn.addEventListener('click', handleQuickView);
    });
    
    // Botões de galeria
    container.querySelectorAll('.gallery-btn').forEach(btn => {
        btn.addEventListener('click', handleGalleryOpen);
    });
    
    // Opções de cores e tamanhos
    container.querySelectorAll('.color-option, .size-option').forEach(option => {
        option.addEventListener('click', handleOptionSelect);
    });
}

/**
 * Configura event listeners para galeria de imagens
 * @param {HTMLElement} container - Container da galeria
 */
function setupImageGalleryEvents(container) {
    const galleryId = container.querySelector('.image-gallery').dataset.galleryId;
    
    // Navegação da galeria principal
    container.querySelectorAll('.btn-gallery-nav').forEach(btn => {
        btn.addEventListener('click', (e) => handleGalleryNavigation(e, galleryId));
    });
    
    // Miniaturas
    container.querySelectorAll('.thumbnail-btn').forEach(btn => {
        btn.addEventListener('click', (e) => handleThumbnailClick(e, galleryId));
    });
    
    // Botão de zoom/lightbox
    container.querySelectorAll('.btn-zoom').forEach(btn => {
        btn.addEventListener('click', (e) => handleLightboxOpen(e, galleryId));
    });
    
    // Lightbox
    setupLightboxEvents(galleryId);
}

// ========================================
// HANDLERS DE EVENTOS
// ========================================

/**
 * Handler para adicionar ao carrinho
 * @param {Event} event - Evento de clique
 */
function handleAddToCart(event) {
    const productId = event.currentTarget.dataset.productId;
    
    // Emitir evento customizado
    const addToCartEvent = new CustomEvent('product:addToCart', {
        detail: { productId },
        bubbles: true
    });
    
    event.currentTarget.dispatchEvent(addToCartEvent);
}

/**
 * Handler para adicionar à lista de desejos
 * @param {Event} event - Evento de clique
 */
function handleAddToWishlist(event) {
    const productId = event.currentTarget.dataset.productId;
    
    const addToWishlistEvent = new CustomEvent('product:addToWishlist', {
        detail: { productId },
        bubbles: true
    });
    
    event.currentTarget.dispatchEvent(addToWishlistEvent);
}

/**
 * Handler para visualização rápida
 * @param {Event} event - Evento de clique
 */
function handleQuickView(event) {
    const productId = event.currentTarget.dataset.productId;
    
    const quickViewEvent = new CustomEvent('product:quickView', {
        detail: { productId },
        bubbles: true
    });
    
    event.currentTarget.dispatchEvent(quickViewEvent);
}

/**
 * Handler para abrir galeria
 * @param {Event} event - Evento de clique
 */
function handleGalleryOpen(event) {
    const productId = event.currentTarget.dataset.productId;
    
    const galleryEvent = new CustomEvent('product:openGallery', {
        detail: { productId },
        bubbles: true
    });
    
    event.currentTarget.dispatchEvent(galleryEvent);
}

/**
 * Handler para seleção de opções (cor/tamanho)
 * @param {Event} event - Evento de clique
 */
function handleOptionSelect(event) {
    const option = event.currentTarget;
    const isActive = option.classList.contains('active');
    
    // Toggle ativo
    option.classList.toggle('active', !isActive);
    
    // Emitir evento
    const optionEvent = new CustomEvent('product:optionSelect', {
        detail: {
            type: option.classList.contains('color-option') ? 'color' : 'size',
            value: option.dataset.color || option.dataset.size,
            active: !isActive
        },
        bubbles: true
    });
    
    option.dispatchEvent(optionEvent);
}

// ========================================
// GALERIA E LIGHTBOX
// ========================================

/**
 * Handler para navegação da galeria
 * @param {Event} event - Evento de clique
 * @param {string} galleryId - ID da galeria
 */
function handleGalleryNavigation(event, galleryId) {
    const direction = event.currentTarget.dataset.direction;
    const gallery = document.querySelector(`[data-gallery-id="${galleryId}"]`);
    
    if (!gallery) return;
    
    const currentIndex = parseInt(gallery.dataset.currentIndex || '0');
    const images = gallery.querySelectorAll('.thumbnail-btn');
    const totalImages = images.length;
    
    let newIndex;
    if (direction === 'next') {
        newIndex = (currentIndex + 1) % totalImages;
    } else {
        newIndex = currentIndex === 0 ? totalImages - 1 : currentIndex - 1;
    }
    
    showGalleryImage(galleryId, newIndex);
}

/**
 * Handler para clique em miniatura
 * @param {Event} event - Evento de clique
 * @param {string} galleryId - ID da galeria
 */
function handleThumbnailClick(event, galleryId) {
    const index = parseInt(event.currentTarget.dataset.index);
    showGalleryImage(galleryId, index);
}

/**
 * Mostra imagem específica na galeria
 * @param {string} galleryId - ID da galeria
 * @param {number} index - Índice da imagem
 */
function showGalleryImage(galleryId, index) {
    const gallery = document.querySelector(`[data-gallery-id="${galleryId}"]`);
    if (!gallery) return;
    
    const mainImage = gallery.querySelector('.main-image');
    const thumbnails = gallery.querySelectorAll('.thumbnail-btn');
    const indicator = gallery.querySelector('.current-index');
    
    // Atualizar imagem principal
    const targetThumbnail = thumbnails[index];
    if (targetThumbnail) {
        const img = targetThumbnail.querySelector('img');
        mainImage.src = img.src;
        mainImage.alt = img.alt;
        
        // Atualizar thumbnails ativas
        thumbnails.forEach((thumb, i) => {
            thumb.classList.toggle('active', i === index);
            thumb.setAttribute('aria-selected', i === index);
        });
        
        // Atualizar indicador
        if (indicator) {
            indicator.textContent = index + 1;
        }
        
        // Salvar índice atual
        gallery.dataset.currentIndex = index;
    }
}

/**
 * Handler para abrir lightbox
 * @param {Event} event - Evento de clique
 * @param {string} galleryId - ID da galeria
 */
function handleLightboxOpen(event, galleryId) {
    const lightbox = document.getElementById(`lightbox-${galleryId}`);
    if (!lightbox) return;
    
    const gallery = document.querySelector(`[data-gallery-id="${galleryId}"]`);
    const currentIndex = parseInt(gallery.dataset.currentIndex || '0');
    
    // Mostrar lightbox
    lightbox.classList.add('active');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    
    // Configurar imagem inicial
    showLightboxImage(galleryId, currentIndex);
    
    // Focar no lightbox
    lightbox.focus();
}

/**
 * Configura eventos do lightbox
 * @param {string} galleryId - ID da galeria
 */
function setupLightboxEvents(galleryId) {
    const lightbox = document.getElementById(`lightbox-${galleryId}`);
    if (!lightbox) return;
    
    // Fechar lightbox
    lightbox.querySelectorAll('[data-action="close-lightbox"]').forEach(btn => {
        btn.addEventListener('click', () => closeLightbox(galleryId));
    });
    
    // Navegação do lightbox
    lightbox.querySelectorAll('.btn-lightbox-nav').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const direction = e.currentTarget.dataset.direction;
            navigateLightbox(galleryId, direction);
        });
    });
    
    // Teclado
    lightbox.addEventListener('keydown', (e) => {
        switch (e.key) {
            case 'Escape':
                closeLightbox(galleryId);
                break;
            case 'ArrowLeft':
                navigateLightbox(galleryId, 'prev');
                break;
            case 'ArrowRight':
            case ' ':
                e.preventDefault();
                navigateLightbox(galleryId, 'next');
                break;
        }
    });
}

/**
 * Mostra imagem específica no lightbox
 * @param {string} galleryId - ID da galeria
 * @param {number} index - Índice da imagem
 */
function showLightboxImage(galleryId, index) {
    const lightbox = document.getElementById(`lightbox-${galleryId}`);
    const gallery = document.querySelector(`[data-gallery-id="${galleryId}"]`);
    
    if (!lightbox || !gallery) return;
    
    const thumbnails = gallery.querySelectorAll('.thumbnail-btn');
    const lightboxImage = lightbox.querySelector('.lightbox-image');
    const lightboxCaption = lightbox.querySelector('.lightbox-caption');
    const lightboxCurrent = lightbox.querySelector('.lightbox-current');
    
    const targetThumbnail = thumbnails[index];
    if (targetThumbnail) {
        const img = targetThumbnail.querySelector('img');
        lightboxImage.src = img.src;
        lightboxImage.alt = img.alt;
        
        if (lightboxCaption) {
            lightboxCaption.textContent = img.alt;
        }
        
        if (lightboxCurrent) {
            lightboxCurrent.textContent = index + 1;
        }
        
        // Atualizar thumbnails do lightbox
        lightbox.querySelectorAll('.lightbox-thumbnail-btn').forEach((thumb, i) => {
            thumb.classList.toggle('active', i === index);
        });
        
        lightbox.dataset.currentIndex = index;
    }
}

/**
 * Navega no lightbox
 * @param {string} galleryId - ID da galeria
 * @param {string} direction - Direção (next/prev)
 */
function navigateLightbox(galleryId, direction) {
    const lightbox = document.getElementById(`lightbox-${galleryId}`);
    const gallery = document.querySelector(`[data-gallery-id="${galleryId}"]`);
    
    if (!lightbox || !gallery) return;
    
    const currentIndex = parseInt(lightbox.dataset.currentIndex || '0');
    const totalImages = gallery.querySelectorAll('.thumbnail-btn').length;
    
    let newIndex;
    if (direction === 'next') {
        newIndex = (currentIndex + 1) % totalImages;
    } else {
        newIndex = currentIndex === 0 ? totalImages - 1 : currentIndex - 1;
    }
    
    showLightboxImage(galleryId, newIndex);
}

/**
 * Fecha o lightbox
 * @param {string} galleryId - ID da galeria
 */
function closeLightbox(galleryId) {
    const lightbox = document.getElementById(`lightbox-${galleryId}`);
    if (!lightbox) return;
    
    lightbox.classList.remove('active');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
}

// ========================================
// EXPORTAÇÕES
// ========================================

// Exportar para uso global
window.Components = {
    // Funções de renderização
    renderProductCard,
    renderProductCards,
    insertProductCards,
    renderImageGallery,
    insertImageGallery,
    
    // Utilitários
    formatPrice,
    getColorHex,
    calculateDiscount,
    generateUniqueId,
    
    // Sistema de templates
    loadTemplate,
    renderTemplate,
    
    // Configurações
    config: COMPONENTS_CONFIG
};

// Exportar para módulos ES6 (se suportado)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = window.Components;
}

console.log('🎨 Sistema de Componentes carregado com sucesso!');
