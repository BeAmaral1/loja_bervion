/**
 * My Orders Page JavaScript
 * Handles order listing, filtering, and details display
 */

let currentUser = null;
let userOrders = [];

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    if (!requireAuth()) {
        return;
    }
    
    initializeOrdersPage();
    loadUserOrders();
});

/**
 * Initialize orders page
 */
function initializeOrdersPage() {
    currentUser = getCurrentUser();
    updateNavbar();
    setupEventListeners();
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Reorder button in modal
    const reorderBtn = document.getElementById('reorderBtn');
    if (reorderBtn) {
        reorderBtn.addEventListener('click', handleReorder);
    }
}

/**
 * Load user orders
 */
function loadUserOrders() {
    const allOrders = getOrders();
    
    // Filter orders by current user email
    userOrders = allOrders.filter(order => 
        order.personal && order.personal.email === currentUser.email
    );
    
    // Sort orders by date (newest first)
    userOrders.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    displayOrders();
}

/**
 * Display orders list
 */
function displayOrders() {
    const ordersList = document.getElementById('ordersList');
    const emptyOrders = document.getElementById('emptyOrders');
    
    if (userOrders.length === 0) {
        ordersList.style.display = 'none';
        emptyOrders.style.display = 'block';
        return;
    }
    
    ordersList.style.display = 'block';
    emptyOrders.style.display = 'none';
    
    ordersList.innerHTML = userOrders.map(order => createOrderCard(order)).join('');
}

/**
 * Create order card HTML
 */
function createOrderCard(order) {
    const orderDate = new Date(order.date).toLocaleDateString('pt-BR');
    const statusClass = getStatusClass(order.status);
    const statusText = getStatusText(order.status);
    
    return `
        <div class="card mb-4 order-card">
            <div class="card-header d-flex justify-content-between align-items-center">
                <div>
                    <h6 class="mb-1">Pedido #${order.id}</h6>
                    <small class="text-muted">Realizado em ${orderDate}</small>
                </div>
                <span class="badge ${statusClass}">${statusText}</span>
            </div>
            <div class="card-body">
                <div class="row">
                    <div class="col-md-8">
                        <h6 class="mb-3">Itens do Pedido</h6>
                        <div class="order-items">
                            ${order.items.slice(0, 3).map(item => `
                                <div class="d-flex align-items-center mb-2">
                                    <img src="${item.image}" alt="${item.name}" 
                                         class="me-3 rounded" style="width: 50px; height: 50px; object-fit: cover;">
                                    <div class="flex-grow-1">
                                        <div class="fw-bold">${item.name}</div>
                                        <small class="text-muted">
                                            ${item.color ? `${item.color}` : ''}
                                            ${item.size ? ` | ${item.size}` : ''}
                                            | Qtd: ${item.quantity}
                                        </small>
                                    </div>
                                    <div class="text-end">
                                        <span class="fw-bold">R$ ${formatPrice(item.price * item.quantity)}</span>
                                    </div>
                                </div>
                            `).join('')}
                            ${order.items.length > 3 ? `
                                <div class="text-muted small">
                                    + ${order.items.length - 3} item(s) adicional(is)
                                </div>
                            ` : ''}
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="order-summary">
                            <h6 class="mb-3">Resumo</h6>
                            <div class="d-flex justify-content-between mb-2">
                                <span>Subtotal:</span>
                                <span>R$ ${formatPrice(order.subtotal)}</span>
                            </div>
                            <div class="d-flex justify-content-between mb-2">
                                <span>Frete:</span>
                                <span>R$ ${formatPrice(order.shipping)}</span>
                            </div>
                            ${order.discount > 0 ? `
                                <div class="d-flex justify-content-between mb-2">
                                    <span>Desconto:</span>
                                    <span class="text-success">- R$ ${formatPrice(order.discount)}</span>
                                </div>
                            ` : ''}
                            <hr>
                            <div class="d-flex justify-content-between fw-bold">
                                <span>Total:</span>
                                <span>R$ ${formatPrice(order.total)}</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
                    <div class="order-actions">
                        <button class="btn btn-outline-primary btn-sm me-2" 
                                onclick="viewOrderDetails('${order.id}')">
                            <i class="bi bi-eye me-1"></i>Ver Detalhes
                        </button>
                        <button class="btn btn-outline-secondary btn-sm" 
                                onclick="reorderItems('${order.id}')">
                            <i class="bi bi-arrow-repeat me-1"></i>Comprar Novamente
                        </button>
                    </div>
                    <div class="delivery-info">
                        <small class="text-muted">
                            <i class="bi bi-truck me-1"></i>
                            Entrega: ${order.address.city} - ${order.address.state}
                        </small>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * View order details in modal
 */
function viewOrderDetails(orderId) {
    const order = userOrders.find(o => o.id === orderId);
    if (!order) return;
    
    const modalContent = document.getElementById('orderDetailsContent');
    const orderDate = new Date(order.date).toLocaleDateString('pt-BR');
    
    modalContent.innerHTML = `
        <div class="row g-4">
            <div class="col-md-6">
                <h6 class="text-muted mb-3">Informações do Pedido</h6>
                <p><strong>Número:</strong> ${order.id}</p>
                <p><strong>Data:</strong> ${orderDate}</p>
                <p><strong>Status:</strong> <span class="badge ${getStatusClass(order.status)}">${getStatusText(order.status)}</span></p>
                <p><strong>Forma de Pagamento:</strong> ${getPaymentMethodText(order.payment.method)}</p>
            </div>
            <div class="col-md-6">
                <h6 class="text-muted mb-3">Endereço de Entrega</h6>
                <p><strong>${order.personal.firstName} ${order.personal.lastName}</strong></p>
                <p>${order.address.street}, ${order.address.number}</p>
                ${order.address.complement ? `<p>${order.address.complement}</p>` : ''}
                <p>${order.address.neighborhood}</p>
                <p>${order.address.city} - ${order.address.state}</p>
                <p>CEP: ${order.address.zipCode}</p>
            </div>
            <div class="col-12">
                <h6 class="text-muted mb-3">Itens do Pedido</h6>
                <div class="table-responsive">
                    <table class="table table-sm">
                        <thead>
                            <tr>
                                <th>Produto</th>
                                <th>Variação</th>
                                <th>Qtd</th>
                                <th>Preço Unit.</th>
                                <th class="text-end">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${order.items.map(item => `
                                <tr>
                                    <td>
                                        <div class="d-flex align-items-center">
                                            <img src="${item.image}" alt="${item.name}" 
                                                 class="me-2 rounded" style="width: 40px; height: 40px; object-fit: cover;">
                                            <span>${item.name}</span>
                                        </div>
                                    </td>
                                    <td>
                                        ${item.color ? `${item.color}` : ''}
                                        ${item.size ? ` | ${item.size}` : ''}
                                    </td>
                                    <td>${item.quantity}</td>
                                    <td>R$ ${formatPrice(item.price)}</td>
                                    <td class="text-end">R$ ${formatPrice(item.price * item.quantity)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colspan="4"><strong>Subtotal:</strong></td>
                                <td class="text-end"><strong>R$ ${formatPrice(order.subtotal)}</strong></td>
                            </tr>
                            <tr>
                                <td colspan="4">Frete:</td>
                                <td class="text-end">R$ ${formatPrice(order.shipping)}</td>
                            </tr>
                            ${order.discount > 0 ? `
                                <tr>
                                    <td colspan="4">Desconto:</td>
                                    <td class="text-end text-success">- R$ ${formatPrice(order.discount)}</td>
                                </tr>
                            ` : ''}
                            <tr class="table-success">
                                <td colspan="4"><strong>Total:</strong></td>
                                <td class="text-end"><strong>R$ ${formatPrice(order.total)}</strong></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    `;
    
    // Show reorder button
    const reorderBtn = document.getElementById('reorderBtn');
    reorderBtn.style.display = 'block';
    reorderBtn.setAttribute('data-order-id', orderId);
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('orderDetailsModal'));
    modal.show();
}

/**
 * Reorder items from an order
 */
function reorderItems(orderId) {
    const order = userOrders.find(o => o.id === orderId);
    if (!order) return;
    
    // Get current cart
    let cart = getCart();
    
    // Add order items to cart
    order.items.forEach(item => {
        const existingIndex = cart.findIndex(cartItem => 
            cartItem.id === item.id && 
            cartItem.color === item.color && 
            cartItem.size === item.size
        );
        
        if (existingIndex !== -1) {
            cart[existingIndex].quantity += item.quantity;
        } else {
            cart.push({
                ...item,
                timestamp: Date.now()
            });
        }
    });
    
    // Save cart
    saveCart(cart);
    
    showToast(`${order.items.length} item(s) adicionado(s) ao carrinho!`, 'success');
    
    // Redirect to cart
    setTimeout(() => {
        window.location.href = 'cart.html';
    }, 1500);
}

/**
 * Handle reorder button click in modal
 */
function handleReorder() {
    const orderId = document.getElementById('reorderBtn').getAttribute('data-order-id');
    if (orderId) {
        reorderItems(orderId);
    }
}

/**
 * Get status CSS class
 */
function getStatusClass(status) {
    const statusClasses = {
        'pending': 'bg-warning',
        'confirmed': 'bg-success',
        'processing': 'bg-info',
        'shipped': 'bg-primary',
        'delivered': 'bg-success',
        'cancelled': 'bg-danger'
    };
    return statusClasses[status] || 'bg-secondary';
}

/**
 * Get status display text
 */
function getStatusText(status) {
    const statusTexts = {
        'pending': 'Pendente',
        'confirmed': 'Confirmado',
        'processing': 'Processando',
        'shipped': 'Enviado',
        'delivered': 'Entregue',
        'cancelled': 'Cancelado'
    };
    return statusTexts[status] || 'Desconhecido';
}

/**
 * Get payment method display text
 */
function getPaymentMethodText(method) {
    const methodTexts = {
        'credit': 'Cartão de Crédito',
        'debit': 'Cartão de Débito',
        'pix': 'PIX'
    };
    return methodTexts[method] || 'Não informado';
}

/**
 * Get orders from localStorage
 */
function getOrders() {
    try {
        return JSON.parse(localStorage.getItem('orders') || '[]');
    } catch {
        return [];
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
 * Format price for display
 */
function formatPrice(price) {
    return new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(price);
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `alert alert-${type === 'error' ? 'danger' : type === 'success' ? 'success' : type === 'warning' ? 'warning' : 'info'} position-fixed`;
    toast.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    toast.innerHTML = `
        ${message}
        <button type="button" class="btn-close" onclick="this.parentElement.remove()"></button>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 5000);
}

// Make functions available globally
window.viewOrderDetails = viewOrderDetails;
window.reorderItems = reorderItems;
