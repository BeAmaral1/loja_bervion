/* Checkout Integration for Premium Cart
   - Reads data from localStorage key 'checkout_cart_data'
   - Falls back to 'premium_cart_items_v1' when needed
   - Renders items and totals into checkout.html placeholders
*/
(function(){
  const CHECKOUT_KEY = 'checkout_cart_data';
  const STORAGE_KEY = 'premium_cart_items_v1';

  function formatPrice(v){
    return new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v||0);
  }

  function loadData(){
    let data = null;
    try { data = JSON.parse(localStorage.getItem(CHECKOUT_KEY) || 'null'); } catch {}

    if (!data) {
      // Fallback: rebuild from items storage
      let items = [];
      try { items = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch {}
      const subtotal = items.reduce((s,i)=> s + (i.price * i.quantity), 0);
      const shipping = 0;
      const discount = 0;
      data = { items, subtotal, shipping, discount, total: subtotal + shipping - discount, timestamp: Date.now() };
    }
    return data;
  }

  function render(){
    const data = loadData();
    const itemsEl = document.getElementById('checkoutItems');
    const subEl = document.getElementById('checkoutSubtotal');
    const shipEl = document.getElementById('checkoutShipping');
    const discEl = document.getElementById('checkoutDiscount');
    const totalEl = document.getElementById('checkoutTotal');

    if (itemsEl) {
      if (!data.items || data.items.length === 0) {
        itemsEl.innerHTML = '<div class="text-center py-4"><p class="mb-2">Seu carrinho está vazio.</p><a href="products.html" class="btn btn-outline-primary btn-sm">Continuar comprando</a></div>';
      } else {
        itemsEl.innerHTML = data.items.map(item => `
          <div class="d-flex align-items-center mb-3">
            <img src="${item.image}" alt="${item.name}" class="me-3" style="width: 50px; height: 50px; object-fit: cover; border-radius: 0.375rem;">
            <div class="flex-grow-1">
              <h6 class="mb-1 small">${item.name}</h6>
              <small class="text-muted">Qtd: ${item.quantity}</small>
            </div>
            <div class="text-end">
              <small class="fw-bold">${formatPrice(item.price * item.quantity)}</small>
            </div>
          </div>`).join('');
      }
    }

    if (subEl) subEl.textContent = formatPrice(data.subtotal || 0);
    if (shipEl) shipEl.textContent = formatPrice(data.shipping || 0);
    if (discEl) discEl.textContent = `- ${formatPrice(data.discount || 0)}`;
    if (totalEl) totalEl.textContent = formatPrice(data.total || (data.subtotal + (data.shipping||0) - (data.discount||0)));
  }

  function wire(){
    // Optional: handle submit button if exists
    const submitBtn = document.getElementById('submitOrder');
    if (submitBtn) {
      submitBtn.addEventListener('click', (e) => {
        e.preventDefault();
        // Simulate success
        const orderId = 'ORD' + Date.now();
        // Clear cart storage (optional) - keep items for demo
        // localStorage.removeItem(STORAGE_KEY);
        window.location.href = `order-success.html?order=${orderId}`;
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { render(); wire(); });
  else { render(); wire(); }
})();