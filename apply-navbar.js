// Script para aplicar navbar em todas as páginas automaticamente
const fs = require('fs');
const path = require('path');

// Conteúdo da navbar do arquivo components/navbar.html
const navbarContent = `    <!-- Navigation Component - Reutilizável para todas as páginas -->
    <nav class="navbar navbar-expand-lg navbar-light bg-white shadow-sm fixed-top" id="mainNavbar" role="navigation">
        <div class="container">
            <a class="navbar-brand fw-bold text-primary" href="index.html" aria-label="ModaStyle Home">
                <i class="bi bi-shop me-2"></i>ModaStyle
            </a>
            
            <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" 
                    aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation">
                <span class="navbar-toggler-icon"></span>
            </button>
            
            <div class="collapse navbar-collapse" id="navbarNav">
                <!-- Navigation Links -->
                <ul class="navbar-nav mx-auto">
                    <li class="nav-item">
                        <a class="nav-link" href="index.html">Início</a>
                    </li>
                    <li class="nav-item dropdown">
                        <a class="nav-link dropdown-toggle" href="#" id="categoriesDropdown" role="button" 
                           data-bs-toggle="dropdown" aria-expanded="false">
                            Categorias
                        </a>
                        <ul class="dropdown-menu shadow border-0">
                            <li><a class="dropdown-item" href="products.html?category=feminino">Feminino</a></li>
                            <li><a class="dropdown-item" href="products.html?category=masculino">Masculino</a></li>
                            <li><a class="dropdown-item" href="products.html?category=infantil">Infantil</a></li>
                            <li><a class="dropdown-item" href="products.html?category=acessorios">Acessórios</a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item" href="products.html?sale=true">Promoções</a></li>
                        </ul>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="products.html">Produtos</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="about.html">Sobre</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="contact.html">Contato</a>
                    </li>
                </ul>
                
                <!-- Action Buttons -->
                <div class="navbar-actions d-flex align-items-center">
                    <!-- Search (hidden on mobile, shown on larger screens) -->
                    <div class="search-container position-relative d-none d-lg-block me-3">
                        <form class="d-flex" role="search" id="searchForm">
                            <input class="form-control search-input" type="search" placeholder="Buscar..." 
                                   aria-label="Buscar produtos" id="searchInput" autocomplete="off">
                            <button class="btn btn-outline-primary search-btn" type="submit" aria-label="Buscar">
                                <i class="bi bi-search"></i>
                            </button>
                        </form>
                        <div class="search-results position-absolute w-100 bg-white shadow-lg rounded-bottom border-top-0 d-none" id="searchResults">
                            <!-- Search results will be populated by JavaScript -->
                        </div>
                    </div>
                    
                    <!-- Mobile search button -->
                    <button class="btn btn-outline-primary btn-icon d-lg-none me-2" type="button" 
                            data-bs-toggle="modal" data-bs-target="#searchModal" aria-label="Buscar">
                        <i class="bi bi-search"></i>
                    </button>
                    
                    <!-- User actions -->
                    <div class="d-flex align-items-center gap-2">
                        <a href="login.html" class="btn btn-outline-primary btn-icon" aria-label="Login" title="Entrar">
                            <i class="bi bi-person"></i>
                        </a>
                        
                        <button class="btn btn-outline-danger btn-icon" id="wishlistToggle" aria-label="Lista de desejos" title="Favoritos">
                            <i class="bi bi-heart"></i>
                            <span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger d-none" 
                                  id="wishlistCount">0</span>
                        </button>
                        
                        <button class="btn btn-primary position-relative btn-icon" id="cartToggle" aria-label="Carrinho de compras" title="Carrinho">
                            <i class="bi bi-bag"></i>
                            <span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" 
                                  id="cartCount">0</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </nav>

    <!-- Mobile Search Modal -->
    <div class="modal fade" id="searchModal" tabindex="-1" aria-labelledby="searchModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-top">
            <div class="modal-content border-0 rounded-0">
                <div class="modal-header border-0 pb-0">
                    <h5 class="modal-title" id="searchModalLabel">Buscar Produtos</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
                </div>
                <div class="modal-body pt-0">
                    <form class="d-flex" role="search" id="mobileSearchForm">
                        <input class="form-control me-2" type="search" placeholder="Digite o que você procura..." 
                               aria-label="Buscar produtos" id="mobileSearchInput" autocomplete="off">
                        <button class="btn btn-primary" type="submit">
                            <i class="bi bi-search"></i>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </div>

    <script>
    // Script para marcar o link ativo baseado na página atual
    document.addEventListener('DOMContentLoaded', function() {
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
        
        navLinks.forEach(link => {
            link.classList.remove('active');
            const href = link.getAttribute('href');
            
            if (href === currentPage || 
                (currentPage === '' && href === 'index.html') ||
                (currentPage === 'index.html' && href === 'index.html')) {
                link.classList.add('active');
            }
        });
    });
    </script>

`;

// Lista de arquivos HTML para processar (excluindo components)
const htmlFiles = [
    'about.html',
    'cart.html', 
    'checkout.html',
    'contact.html',
    'login.html',
    'meus-pedidos.html',
    'order-success.html',
    'privacy.html',
    'product.html',
    'register.html'
];

htmlFiles.forEach(file => {
    const filePath = path.join(__dirname, file);
    
    if (fs.existsSync(filePath)) {
        let content = fs.readFileSync(filePath, 'utf8');
        
        // Remove navbar existente (procura por <nav class="navbar" até </nav>)
        content = content.replace(/<nav[^>]*class="navbar[^"]*"[^>]*>[\s\S]*?<\/nav>/g, '');
        
        // Remove scripts de fetch navbar se existirem
        content = content.replace(/\s*<script>\s*fetch\('components\/navbar\.html'\)[\s\S]*?<\/script>/g, '');
        
        // Adiciona nova navbar após <body>
        content = content.replace(/(<body[^>]*>)/, `$1\n${navbarContent}`);
        
        // Escreve arquivo atualizado
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`✅ Navbar aplicada em: ${file}`);
    } else {
        console.log(`❌ Arquivo não encontrado: ${file}`);
    }
});

console.log('\n🎉 Navbar aplicada em todos os arquivos!');
console.log('📋 Próximos passos:');
console.log('1. Verifique se todas as páginas estão funcionando');
console.log('2. Teste a responsividade em mobile/desktop');
console.log('3. Confirme que os links ativos estão corretos');
