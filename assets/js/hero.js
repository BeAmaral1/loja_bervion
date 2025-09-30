/**
 * Hero Carousel and Promo Bar Functionality
 * Handles carousel controls, promo bar dismissal, and accessibility features
 */

document.addEventListener('DOMContentLoaded', function() {
    initPromoBar();
    initHeroCarousel();
});

/**
 * Initialize promo sticky bar functionality
 */
function initPromoBar() {
    const promoBar = document.getElementById('promoBar');
    const closeBtn = document.getElementById('closePromoBar');
    
    if (!promoBar || !closeBtn) return;
    
    // Check if promo bar was previously closed
    const promoBarClosed = localStorage.getItem('promoBarClosed');
    if (promoBarClosed === 'true') {
        promoBar.style.display = 'none';
        return;
    }
    
    // Close promo bar functionality
    closeBtn.addEventListener('click', function() {
        promoBar.style.transform = 'translateY(-100%)';
        promoBar.style.opacity = '0';
        
        setTimeout(() => {
            promoBar.style.display = 'none';
            // Remember user preference
            localStorage.setItem('promoBarClosed', 'true');
        }, 300);
    });
    
    // Auto-hide after 10 seconds (optional)
    setTimeout(() => {
        if (promoBar.style.display !== 'none') {
            closeBtn.click();
        }
    }, 10000);
}

/**
 * Initialize hero carousel with enhanced accessibility and controls
 */
function initHeroCarousel() {
    const carousel = document.getElementById('heroCarousel');
    if (!carousel) return;
    
    const carouselInstance = new bootstrap.Carousel(carousel, {
        interval: 5000,
        wrap: true,
        touch: true,
        pause: 'hover'
    });
    
    // Pause carousel on focus for accessibility
    const carouselItems = carousel.querySelectorAll('.carousel-item');
    carouselItems.forEach(item => {
        const focusableElements = item.querySelectorAll('a, button');
        focusableElements.forEach(element => {
            element.addEventListener('focus', () => {
                carouselInstance.pause();
            });
            
            element.addEventListener('blur', () => {
                carouselInstance.cycle();
            });
        });
    });
    
    // Keyboard navigation for carousel
    carousel.addEventListener('keydown', function(e) {
        switch(e.key) {
            case 'ArrowLeft':
                e.preventDefault();
                carouselInstance.prev();
                break;
            case 'ArrowRight':
                e.preventDefault();
                carouselInstance.next();
                break;
            case ' ':
            case 'Enter':
                if (e.target.classList.contains('carousel-control-prev') || 
                    e.target.classList.contains('carousel-control-next')) {
                    e.preventDefault();
                    e.target.click();
                }
                break;
        }
    });
    
    // Update aria-live region when slide changes
    carousel.addEventListener('slide.bs.carousel', function(e) {
        const activeSlide = e.relatedTarget;
        const slideTitle = activeSlide.querySelector('.slide-title');
        const slideSubtitle = activeSlide.querySelector('.slide-subtitle');
        
        if (slideTitle && slideSubtitle) {
            // Announce slide change to screen readers
            const announcement = `${slideTitle.textContent}. ${slideSubtitle.textContent}`;
            announceToScreenReader(announcement);
        }
    });
    
    // Preload next slide images for better performance
    carousel.addEventListener('slide.bs.carousel', function(e) {
        const nextSlide = e.relatedTarget;
        const nextImage = nextSlide.querySelector('.hero-slide');
        if (nextImage) {
            const bgImage = nextImage.style.backgroundImage;
            if (bgImage) {
                const imageUrl = bgImage.match(/url\(['"]?(.*?)['"]?\)/);
                if (imageUrl && imageUrl[1]) {
                    const img = new Image();
                    img.src = imageUrl[1];
                }
            }
        }
    });
}

/**
 * Announce content to screen readers
 * @param {string} message - Message to announce
 */
function announceToScreenReader(message) {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'visually-hidden';
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    setTimeout(() => {
        document.body.removeChild(announcement);
    }, 1000);
}

/**
 * Initialize promo cards hover effects
 */
function initPromoCards() {
    const promoCards = document.querySelectorAll('.promo-card');
    
    promoCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-5px)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
        
        // Add keyboard focus support
        card.addEventListener('focus', function() {
            this.style.transform = 'translateY(-5px)';
        });
        
        card.addEventListener('blur', function() {
            this.style.transform = 'translateY(0)';
        });
    });
}

// Initialize promo cards when DOM is ready
document.addEventListener('DOMContentLoaded', initPromoCards);
