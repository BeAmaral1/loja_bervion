/* Global Wishlist - Works on every page
   - Event delegation for .wishlist-btn
   - Per-user persistence: localStorage key wishlist_<email>
   - Navbar badge sync: #wishlistCount, .wishlist-count
   - Requires login (currentUser in localStorage), auto-redirects to login
   - Uses PremiumCart toasts when available; fallback to minimal toast
*/
(function(){
  const NS = 'wishlist';

  const Wishlist = {
    key(){
      const user = JSON.parse(localStorage.getItem('currentUser')||'null');
      return user ? `wishlist_${user.email}` : null;
    },

    getAll(){
      const k = this.key();
      if (!k) return [];
      try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; }
    },

    saveAll(items){
      const k = this.key();
      if (!k) return;
      localStorage.setItem(k, JSON.stringify(items));
    },

    isIn(id){
      return this.getAll().some(it => String(it.id) === String(id));
    },

    add(product){
      const items = this.getAll();
      if (!items.some(it => String(it.id) === String(product.id))){
        items.push({ id: String(product.id), name: product.name, price: product.price, image: product.image, addedAt: Date.now() });
        this.saveAll(items);
        this.toast(`${product.name} adicionado aos favoritos`, 'success');
      }
      this.updateBadge();
    },

    remove(id){
      const items = this.getAll().filter(it => String(it.id) !== String(id));
      this.saveAll(items);
      this.updateBadge();
      this.toast('Removido dos favoritos', 'info');
    },

    toggle(product){
      if (this.isIn(product.id)) { this.remove(product.id); return false; }
      this.add(product); return true;
    },

    ensureLogin(){
      const user = JSON.parse(localStorage.getItem('currentUser')||'null');
      return !!user;
    },

    extractFromButton(btn){
      if (btn.dataset.productId) {
        return {
          id: btn.dataset.productId,
          name: btn.dataset.productName || 'Produto',
          price: parseFloat(btn.dataset.productPrice || '0') || 0,
          image: btn.dataset.productImage || (btn.closest('.product-card, .card')?.querySelector('img')?.src || '')
        };
      }
      // Try to read from card
      const card = btn.closest('.product-card, .card, [data-product-id]');
      if (!card) return null;
      const id = card.dataset.productId || card.querySelector('[data-product-id]')?.dataset.productId || crypto.randomUUID();
      const name = card.querySelector('.product-name, .card-title, h5, h6')?.textContent?.trim() || 'Produto';
      const priceText = card.querySelector('.product-price, .price, .card-text')?.textContent || '0';
      const price = this.extractPrice(priceText);
      const image = card.querySelector('.product-image, img')?.src || '';
      return { id: String(id), name, price, image };
    },

    extractPrice(text){
      const cleaned = String(text).replace(/[^\d,]/g, '').replace(',', '.');
      return parseFloat(cleaned) || 0;
    },

    updateBadge(){
      const count = this.getAll().length;
      document.querySelectorAll('#wishlistCount, .wishlist-count').forEach(el => el.textContent = String(count));
    },

    reflectButtons(){
      document.querySelectorAll('.wishlist-btn').forEach(btn => {
        const id = btn.dataset.productId || btn.closest('[data-product-id]')?.dataset.productId;
        const active = id && this.isIn(id);
        btn.classList.toggle('active', !!active);
        const icon = btn.querySelector('i');
        if (icon) icon.className = active ? 'bi bi-heart-fill' : 'bi bi-heart';
        if (!icon && !btn.innerHTML.trim()) btn.textContent = active ? '❤️' : '♡'; // fallback text-only
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.title = active ? 'Remover dos favoritos' : 'Adicionar aos favoritos';
      });
    },

    toast(message, type='info'){
      if (window.PremiumCart && typeof window.PremiumCart.toast === 'function') {
        window.PremiumCart.toast(message, type); return;
      }
      // fallback minimal toast
      const el = document.createElement('div');
      el.className = `pcart-toast pcart-toast--${type}`;
      el.textContent = message;
      document.body.appendChild(el);
      requestAnimationFrame(()=> el.classList.add('show'));
      setTimeout(()=>{ el.classList.remove('show'); setTimeout(()=> el.remove(), 200); }, 2500);
    },

    bind(){
      // Delegated click for all wishlist buttons
      document.addEventListener('click', (e) => {
        const btn = e.target.closest('.wishlist-btn');
        if (!btn) return;
        e.preventDefault();
        if (!this.ensureLogin()) {
          this.toast('Faça login para usar favoritos', 'info');
          setTimeout(()=> window.location.href = 'login.html', 1000);
          return;
        }
        const product = this.extractFromButton(btn);
        if (!product) return;
        const added = this.toggle(product);
        // update button state
        const icon = btn.querySelector('i');
        if (icon) icon.className = added ? 'bi bi-heart-fill' : 'bi bi-heart';
        btn.classList.toggle('active', added);
        btn.setAttribute('aria-pressed', added ? 'true' : 'false');
      }, true);

      // Update states on DOM ready or navigation
      document.addEventListener('DOMContentLoaded', () => { this.updateBadge(); this.reflectButtons(); });
      window.addEventListener('pageshow', () => { this.updateBadge(); this.reflectButtons(); });
    },

    init(){ this.bind(); this.updateBadge(); this.reflectButtons(); }
  };

  window.Wishlist = Wishlist;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Wishlist.init());
  else Wishlist.init();
})();
