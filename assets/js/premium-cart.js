/* Premium Cart System - Zero dependencies
   - Sidebar slide-in
   - Persistent localStorage
   - Coupons + Shipping
   - Navbar badge sync
   - Checkout integration
*/
(function () {
  const STORAGE_KEY = 'premium_cart_items_v1';
  const STATE_KEY = 'premium_cart_state_v1'; // coupons, shipping
  const CHECKOUT_KEY = 'checkout_cart_data';

  const COUPONS = {
    BEMVINDO10: { type: 'percent', value: 10 },
    SAVE25: { type: 'percent', value: 25 },
    FRETE20: { type: 'shipping', value: 20 },
  };

  const Cart = {
    items: [],
    state: { coupon: null, shipping: 0 },

    // Bootstrap
    async init() {
      this.ensureCSS();
      await this.ensureWishlist();
      await this.ensureHTML();
      this.cache();
      this.load();
      this.bind();
      this.updateAll();
    },

    // Load wishlist module if not available
    async ensureWishlist(){
      if (window.Wishlist) return;
      // Avoid double-insert
      if (document.querySelector('script[src*="assets/js/wishlist.js"]')) return;
      return new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = 'assets/js/wishlist.js';
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => resolve();
        document.head.appendChild(s);
      });
    },

    // Inject component CSS if missing
    ensureCSS() {
      if (document.querySelector('link[href*="premium-cart.css"]')) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'premium-cart.css';
      document.head.appendChild(link);
    },

    // Inject component HTML if missing
    async ensureHTML() {
      if (document.getElementById('premium-cart')) return;
      try {
        const res = await fetch('components/cart-sidebar.html', { cache: 'no-store' });
        const html = await res.text();
        document.body.insertAdjacentHTML('beforeend', html);
      } catch (e) {
        console.error('Failed to load cart HTML component', e);
        // Fallback minimal shell
        document.body.insertAdjacentHTML('beforeend', '<aside id="premium-cart" class="pcart"><div class="pcart__overlay" data-pcart-close></div><div class="pcart__panel"><header class="pcart__header"><h2 class="pcart__title">Carrinho</h2><div class="pcart__badge" id="pcart-count">0</div><button class="pcart__close" data-pcart-close>×</button></header><section class="pcart__body"><div id="pcart-items" class="pcart__items"></div></section><footer class="pcart__footer"><div class="pcart__summary"><div class="pcart__row"><span>Subtotal</span><strong id="pcart-subtotal">R$ 0,00</strong></div><div class="pcart__row"><span>Frete</span><strong id="pcart-shipping">R$ 0,00</strong></div><div class="pcart__row pcart__row--discount" id="pcart-discount-row" hidden><span>Descontos</span><strong id="pcart-discount">- R$ 0,00</strong></div><div class="pcart__divider"></div><div class="pcart__row pcart__row--total"><span>Total</span><strong id="pcart-total">R$ 0,00</strong></div></div><div class="pcart__actions"><button class="pcart__btn pcart__btn--secondary" id="pcart-continue">Continuar comprando</button><button class="pcart__btn pcart__btn--primary" id="pcart-checkout">Finalizar compra</button></div></footer></div></aside>');
      }
    },

    cache() {
      this.els = {
        root: document.getElementById('premium-cart'),
        overlay: document.querySelector('#premium-cart .pcart__overlay'),
        panel: document.querySelector('#premium-cart .pcart__panel'),
        closeBtns: document.querySelectorAll('[data-pcart-close]'),
        items: document.getElementById('pcart-items'),
        badge: document.getElementById('pcart-count'),
        subtotal: document.getElementById('pcart-subtotal'),
        shipping: document.getElementById('pcart-shipping'),
        discountRow: document.getElementById('pcart-discount-row'),
        discount: document.getElementById('pcart-discount'),
        total: document.getElementById('pcart-total'),
        applyCoupon: document.getElementById('pcart-apply-coupon'),
        couponInput: document.getElementById('pcart-coupon'),
        zipInput: document.getElementById('pcart-zip'),
        calcShip: document.getElementById('pcart-calc-ship'),
        continueBtn: document.getElementById('pcart-continue'),
        checkoutBtn: document.getElementById('pcart-checkout'),
      };
    },

    load() {
      try {
        this.items = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        this.state = Object.assign({ coupon: null, shipping: 0 }, JSON.parse(localStorage.getItem(STATE_KEY) || '{}'));
      } catch {
        this.items = [];
        this.state = { coupon: null, shipping: 0 };
      }
    },

    save() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
      localStorage.setItem(STATE_KEY, JSON.stringify(this.state));
    },

    // UI bindings
    bind() {
      // Open/close
      document.addEventListener('click', (e) => {
        const toggle = e.target.closest('#cartToggle, .cart-toggle-btn');
        if (toggle) { e.preventDefault(); this.toggle(); }
      });
      this.els.overlay?.addEventListener('click', () => this.close());
      this.els.closeBtns.forEach(btn => btn.addEventListener('click', () => this.close()));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); });

      // Coupon
      this.els.applyCoupon?.addEventListener('click', () => {
        const code = (this.els.couponInput?.value || '').trim().toUpperCase();
        this.applyCoupon(code);
      });

      // Shipping calc
      this.els.calcShip?.addEventListener('click', () => {
        const zip = (this.els.zipInput?.value || '').replace(/\D/g, '');
        this.calculateShipping(zip);
      });

      // Continue
      this.els.continueBtn?.addEventListener('click', () => this.close());

      // Checkout
      this.els.checkoutBtn?.addEventListener('click', () => this.checkout());

      // Delegate item actions
      this.els.items?.addEventListener('click', (e) => {
        const id = e.target.closest('[data-id]')?.dataset.id;
        if (!id) return;
        if (e.target.closest('.pcart-qty__btn--dec')) this.changeQty(id, -1);
        if (e.target.closest('.pcart-qty__btn--inc')) this.changeQty(id, +1);
        if (e.target.closest('.pcart-item__remove')) this.remove(id);
      });

      // Global add-to-cart
      document.addEventListener('click', (e) => {
        const btn = e.target.closest('.add-to-cart-btn');
        if (!btn) return;
        e.preventDefault();
        const product = this.extractProduct(btn);
        if (product) { this.add(product); this.open(); this.toast(`${product.name} adicionado ao carrinho`, 'success'); }
      });
    },

    // Product extraction from dataset or card
    extractProduct(el) {
      if (el.dataset.productId) {
        return {
          id: String(el.dataset.productId),
          name: el.dataset.productName || 'Produto',
          price: parseFloat(el.dataset.productPrice || '0') || 0,
          image: el.dataset.productImage || 'https://picsum.photos/200/200?blur=2',
        };
      }
      const card = el.closest('.product-card, .card, [data-product-id]');
      if (!card) return null;
      const id = card.dataset.productId || card.querySelector('[data-product-id]')?.dataset.productId || crypto.randomUUID();
      const name = card.querySelector('.product-name, .card-title, h5, h6')?.textContent?.trim() || 'Produto';
      const priceText = card.querySelector('.product-price, .price, .card-text')?.textContent || '0';
      const price = this.extractPrice(priceText);
      const image = card.querySelector('.product-image, img')?.src || 'https://picsum.photos/200/200?blur=2';
      return { id: String(id), name, price, image };
    },

    extractPrice(text) {
      const cleaned = String(text).replace(/[^\d,]/g, '').replace(',', '.');
      return parseFloat(cleaned) || 0;
    },

    // CRUD operations
    add(product) {
      const idx = this.items.findIndex(i => i.id === product.id);
      if (idx >= 0) this.items[idx].quantity += 1; else this.items.push({ ...product, quantity: 1 });
      this.save();
      this.updateAll();
      this.bumpBadge();
    },

    remove(id) {
      const idx = this.items.findIndex(i => i.id === id);
      if (idx >= 0) {
        const [removed] = this.items.splice(idx, 1);
        this.save();
        this.updateAll();
        this.toast(`${removed.name} removido do carrinho`, 'info');
      }
    },

    changeQty(id, delta) {
      const item = this.items.find(i => i.id === id);
      if (!item) return;
      item.quantity = Math.max(0, Math.min(99, (item.quantity || 1) + delta));
      if (item.quantity === 0) return this.remove(id);
      this.save();
      this.updateAll();
    },

    getSubtotal() { return this.items.reduce((s, i) => s + i.price * i.quantity, 0); },

    getDiscount() {
      const coupon = this.state.coupon; if (!coupon) return 0;
      if (coupon.type === 'percent') return (this.getSubtotal() * coupon.value) / 100;
      return 0;
    },

    getShipping() {
      return Math.max(0, this.state.shipping || 0) - (this.state.coupon?.type === 'shipping' ? this.state.coupon.value : 0);
    },

    getTotal() { return Math.max(0, this.getSubtotal() + this.getShipping() - this.getDiscount()); },

    applyCoupon(code) {
      if (!code) { this.toast('Digite um cupom válido', 'info'); return; }
      const found = COUPONS[code];
      if (!found) { this.state.coupon = null; this.save(); this.updateAll(); this.toast('Cupom inválido', 'error'); return; }
      this.state.coupon = found;
      this.save();
      this.updateAll();
      this.toast('Cupom aplicado', 'success');
    },

    calculateShipping(zip) {
      if (!zip || zip.length !== 8) { this.toast('Informe um CEP válido (8 dígitos)', 'info'); return; }
      // Simple rule: base 19.90; free if subtotal >= 199
      const base = 19.9;
      this.state.shipping = this.getSubtotal() >= 199 ? 0 : base;
      this.save();
      this.updateAll();
      this.toast('Frete calculado', 'success');
    },

    // Rendering
    renderItems() {
      if (!this.els.items) return;
      if (this.items.length === 0) {
        const tpl = document.getElementById('pcart-empty-template');
        this.els.items.innerHTML = tpl ? tpl.innerHTML : '<p>Seu carrinho está vazio</p>';
        return;
      }
      this.els.items.innerHTML = this.items.map(i => `
        <article class="pcart-item" data-id="${i.id}">
          <img src="${i.image}" alt="${i.name}" class="pcart-item__img" />
          <div>
            <h4 class="pcart-item__name">${i.name}</h4>
            <div class="pcart-item__meta">${this.formatPrice(i.price)} • Qtd</div>
            <div class="pcart-qty" aria-label="Quantidade">
              <button class="pcart-qty__btn pcart-qty__btn--dec" aria-label="Diminuir">−</button>
              <input class="pcart-qty__input" type="number" value="${i.quantity}" min="1" max="99" readonly />
              <button class="pcart-qty__btn pcart-qty__btn--inc" aria-label="Aumentar">+</button>
            </div>
          </div>
          <div class="pcart-item__actions">
            <div class="pcart-item__price">${this.formatPrice(i.price * i.quantity)}</div>
            <button class="pcart-item__remove">Remover</button>
          </div>
        </article>
      `).join('');
    },

    renderSummary() {
      const subtotal = this.getSubtotal();
      const discount = this.getDiscount();
      const shipping = this.getShipping();
      const total = this.getTotal();

      if (this.els.subtotal) this.els.subtotal.textContent = this.formatPrice(subtotal);
      if (this.els.shipping) this.els.shipping.textContent = this.formatPrice(shipping);
      if (this.els.discount) this.els.discount.textContent = `- ${this.formatPrice(discount)}`;
      if (this.els.discountRow) this.els.discountRow.hidden = discount <= 0 && !(this.state.coupon?.type === 'shipping');
      if (this.els.total) this.els.total.textContent = this.formatPrice(total);

      // Badge
      const count = this.items.reduce((s, i) => s + i.quantity, 0);
      this.els.badge && (this.els.badge.textContent = count);
      // Navbar badges
      document.querySelectorAll('#cartCount, .cart-count, #cartItemCount').forEach(b => b.textContent = String(count));
    },

    updateAll() {
      this.renderItems();
      this.renderSummary();
    },

    // Sidebar controls
    open() { this.els.root?.classList.add('is-open'); document.body.style.overflow = 'hidden'; },
    close() { this.els.root?.classList.remove('is-open'); document.body.style.overflow = ''; },
    toggle() { (this.els.root?.classList.contains('is-open')) ? this.close() : this.open(); },

    // Toasts
    toast(message, type = 'info') {
      const el = document.createElement('div');
      el.className = `pcart-toast pcart-toast--${type}`;
      el.textContent = message;
      document.body.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 200); }, 3000);
    },

    // Checkout integration
    checkout() {
      if (this.items.length === 0) { this.toast('Seu carrinho está vazio', 'error'); return; }
      const data = {
        items: this.items,
        subtotal: this.getSubtotal(),
        shipping: this.getShipping(),
        discount: this.getDiscount(),
        total: this.getTotal(),
        timestamp: Date.now(),
      };
      localStorage.setItem(CHECKOUT_KEY, JSON.stringify(data));
      window.location.href = 'checkout.html';
    },

    // Utils
    formatPrice(v) { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0); },
  };

  // Expose helpers
  window.PremiumCart = Cart;

  // Initialize on DOM ready
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Cart.init()); else Cart.init();
})();
