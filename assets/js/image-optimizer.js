/**
 * Image Optimization and Responsive Loading
 * Handles srcset generation and lazy loading for better performance
 */

// Image optimization configuration
const IMAGE_CONFIG = {
    // Breakpoints for responsive images
    breakpoints: [320, 480, 768, 1024, 1366, 1920],
    
    // Quality settings
    quality: {
        mobile: 75,
        tablet: 80,
        desktop: 85
    },
    
    // Placeholder service URLs
    services: {
        picsum: 'https://picsum.photos',
        placeholder: 'https://via.placeholder.com',
        unsplash: 'https://source.unsplash.com'
    }
};

/**
 * Generate srcset for responsive images
 * @param {string} baseUrl - Base image URL
 * @param {number} baseWidth - Base width
 * @param {number} baseHeight - Base height
 * @returns {string} Generated srcset string
 */
function generateSrcSet(baseUrl, baseWidth = 800, baseHeight = 600) {
    const srcsetItems = IMAGE_CONFIG.breakpoints.map(width => {
        const height = Math.round((baseHeight / baseWidth) * width);
        
        // For Picsum Photos
        if (baseUrl.includes('picsum.photos')) {
            const id = baseUrl.match(/\/(\d+)$/)?.[1] || Math.floor(Math.random() * 1000);
            return `${IMAGE_CONFIG.services.picsum}/${width}/${height}?random=${id} ${width}w`;
        }
        
        // For placeholder services
        if (baseUrl.includes('placeholder.com')) {
            return `${IMAGE_CONFIG.services.placeholder}/${width}x${height} ${width}w`;
        }
        
        // For Unsplash
        if (baseUrl.includes('source.unsplash.com')) {
            const category = baseUrl.split('/').pop() || 'fashion';
            return `${IMAGE_CONFIG.services.unsplash}/${width}x${height}/?${category} ${width}w`;
        }
        
        // Default fallback
        return `${baseUrl}?w=${width}&h=${height} ${width}w`;
    });
    
    return srcsetItems.join(', ');
}

/**
 * Generate sizes attribute for responsive images
 * @param {Object} options - Size configuration options
 * @returns {string} Generated sizes string
 */
function generateSizes(options = {}) {
    const {
        mobile = '100vw',
        tablet = '50vw',
        desktop = '33vw',
        large = '25vw'
    } = options;
    
    return [
        `(max-width: 767px) ${mobile}`,
        `(max-width: 1023px) ${tablet}`,
        `(max-width: 1365px) ${desktop}`,
        `${large}`
    ].join(', ');
}

/**
 * Optimize all images on the page
 */
function optimizeImages() {
    const images = document.querySelectorAll('img[data-optimize]');
    
    images.forEach(img => {
        const baseUrl = img.src || img.dataset.src;
        const width = parseInt(img.dataset.width) || 800;
        const height = parseInt(img.dataset.height) || 600;
        
        // Generate srcset
        const srcset = generateSrcSet(baseUrl, width, height);
        img.srcset = srcset;
        
        // Generate sizes if not already set
        if (!img.sizes) {
            const sizeConfig = {
                mobile: img.dataset.sizeMobile || '100vw',
                tablet: img.dataset.sizeTablet || '50vw',
                desktop: img.dataset.sizeDesktop || '33vw',
                large: img.dataset.sizeLarge || '25vw'
            };
            img.sizes = generateSizes(sizeConfig);
        }
        
        // Add loading attribute for lazy loading
        if (!img.loading) {
            img.loading = 'lazy';
        }
        
        // Add responsive image class
        img.classList.add('responsive-img');
        
        // Add loading placeholder
        img.classList.add('img-loading');
        
        // Remove loading class when image loads
        img.addEventListener('load', function() {
            this.classList.remove('img-loading');
        });
        
        // Handle loading errors
        img.addEventListener('error', function() {
            this.classList.remove('img-loading');
            this.classList.add('img-error');
        });
    });
}

/**
 * Create optimized image element
 * @param {Object} config - Image configuration
 * @returns {HTMLImageElement} Optimized image element
 */
function createOptimizedImage(config) {
    const {
        src,
        alt,
        width = 800,
        height = 600,
        className = '',
        sizes,
        loading = 'lazy'
    } = config;
    
    const img = document.createElement('img');
    
    // Basic attributes
    img.src = src;
    img.alt = alt;
    img.loading = loading;
    img.className = `responsive-img ${className}`;
    
    // Generate and set srcset
    img.srcset = generateSrcSet(src, width, height);
    
    // Set sizes
    img.sizes = sizes || generateSizes();
    
    // Add loading state
    img.classList.add('img-loading');
    
    // Handle load events
    img.addEventListener('load', function() {
        this.classList.remove('img-loading');
    });
    
    img.addEventListener('error', function() {
        this.classList.remove('img-loading');
        this.classList.add('img-error');
    });
    
    return img;
}

/**
 * Lazy load images with Intersection Observer
 */
function initLazyLoading() {
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    
                    // Load the image
                    if (img.dataset.src) {
                        img.src = img.dataset.src;
                        img.removeAttribute('data-src');
                    }
                    
                    if (img.dataset.srcset) {
                        img.srcset = img.dataset.srcset;
                        img.removeAttribute('data-srcset');
                    }
                    
                    img.classList.remove('lazy');
                    observer.unobserve(img);
                }
            });
        });
        
        // Observe all lazy images
        document.querySelectorAll('img.lazy').forEach(img => {
            imageObserver.observe(img);
        });
    }
}

/**
 * Preload critical images
 * @param {Array} urls - Array of image URLs to preload
 */
function preloadCriticalImages(urls) {
    urls.forEach(url => {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = url;
        document.head.appendChild(link);
    });
}

/**
 * Initialize image optimization
 */
function initImageOptimization() {
    // Optimize existing images
    optimizeImages();
    
    // Initialize lazy loading
    initLazyLoading();
    
    // Preload hero images
    const heroImages = [
        'https://picsum.photos/1920/800?random=1',
        'https://picsum.photos/800/600?random=2'
    ];
    preloadCriticalImages(heroImages);
    
    console.log('Image optimization initialized');
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initImageOptimization);
} else {
    initImageOptimization();
}

// Export functions for use in other modules
window.ImageOptimizer = {
    generateSrcSet,
    generateSizes,
    createOptimizedImage,
    optimizeImages,
    preloadCriticalImages
};
