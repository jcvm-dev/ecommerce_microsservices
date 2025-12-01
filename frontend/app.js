// URLs dos microserviços (ajustar conforme necessário)
const API_URLS = {
    products: 'http://product-service:8080',
    orders: 'http://order-service:8001',
    users: 'http://user-auth-service:8002',
    cart: 'http://cart-service:8003'
};

// Estado da aplicação
let appState = {
    currentUser: null,
    cart: [],
    products: []
};

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    initAuthSection();
});

// ============================================================================
// PRODUTOS
// ============================================================================

async function loadProducts() {
    try {
        const response = await fetch(`${API_URLS.products}/products`);
        appState.products = await response.json();
        renderProducts();
    } catch (error) {
        console.error('Erro ao carregar produtos:', error);
        document.getElementById('products-list').innerHTML = '<p>Erro ao carregar produtos</p>';
    }
}

function renderProducts() {
    const productsList = document.getElementById('products-list');
    productsList.innerHTML = appState.products.map(product => `
        <div class="product-card">
            <div class="product-image">📦</div>
            <div class="product-info">
                <div class="product-name">${product.name}</div>
                <div class="product-description">${product.description}</div>
                <div class="product-price">R$ ${product.price.toFixed(2)}</div>
                <div class="product-stock">Estoque: ${product.stock}</div>
                <div class="product-actions">
                    <button class="btn btn-primary" onclick="addToCart('${product.id}', '${product.name}', ${product.price})">
                        Adicionar ao Carrinho
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// ============================================================================
// CARRINHO
// ============================================================================

function addToCart(productId, productName, price) {
    const existingItem = appState.cart.find(item => item.product_id === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        appState.cart.push({
            product_id: productId,
            product_name: productName,
            quantity: 1,
            price: price
        });
    }
    
    updateCartDisplay();
    alert(`${productName} adicionado ao carrinho!`);
}

function updateCartDisplay() {
    const cartItemsDiv = document.getElementById('cart-items');
    const cartTotalSpan = document.getElementById('cart-total');
    
    if (appState.cart.length === 0) {
        cartItemsDiv.innerHTML = '<p>Carrinho vazio</p>';
        cartTotalSpan.textContent = '0.00';
        return;
    }
    
    let total = 0;
    cartItemsDiv.innerHTML = appState.cart.map((item, index) => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        
        return `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.product_name}</div>
                    <div class="cart-item-quantity">Quantidade: ${item.quantity}</div>
                </div>
                <div class="cart-item-price">R$ ${itemTotal.toFixed(2)}</div>
                <button class="btn btn-danger" onclick="removeFromCart(${index})" style="width: auto;">Remover</button>
            </div>
        `;
    }).join('');
    
    cartTotalSpan.textContent = total.toFixed(2);
}

function removeFromCart(index) {
    appState.cart.splice(index, 1);
    updateCartDisplay();
}

async function checkout() {
    if (!appState.currentUser) {
        alert('Por favor, faça login primeiro!');
        showSection('auth');
        return;
    }
    
    if (appState.cart.length === 0) {
        alert('Carrinho vazio!');
        return;
    }
    
    try {
        const total = appState.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        const orderData = {
            user_id: appState.currentUser.id,
            items: appState.cart.map(item => ({
                product_id: item.product_id,
                quantity: item.quantity,
                price: item.price
            })),
            total_amount: total
        };
        
        const response = await fetch(`${API_URLS.orders}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        
        if (response.ok) {
            const order = await response.json();
            alert(`Pedido criado com sucesso! ID: ${order.id}`);
            appState.cart = [];
            updateCartDisplay();
        } else {
            alert('Erro ao criar pedido');
        }
    } catch (error) {
        console.error('Erro ao finalizar compra:', error);
        alert('Erro ao finalizar compra');
    }
}

// ============================================================================
// AUTENTICAÇÃO
// ============================================================================

function initAuthSection() {
    const authContent = document.getElementById('auth-content');
    
    if (appState.currentUser) {
        authContent.innerHTML = `
            <div>
                <p>Bem-vindo, <strong>${appState.currentUser.name}</strong>!</p>
                <p>Email: ${appState.currentUser.email}</p>
                <button class="btn btn-danger" onclick="logout()">Sair</button>
            </div>
        `;
    } else {
        authContent.innerHTML = `
            <div class="auth-form">
                <h3>Login</h3>
                <div class="form-group">
                    <label for="login-email">Email:</label>
                    <input type="email" id="login-email" placeholder="seu@email.com">
                </div>
                <div class="form-group">
                    <label for="login-password">Senha:</label>
                    <input type="password" id="login-password" placeholder="Sua senha">
                </div>
                <button class="btn btn-primary" onclick="login()">Entrar</button>
                <hr style="margin: 1.5rem 0;">
                <h3>Registrar</h3>
                <div class="form-group">
                    <label for="register-name">Nome:</label>
                    <input type="text" id="register-name" placeholder="Seu nome">
                </div>
                <div class="form-group">
                    <label for="register-email">Email:</label>
                    <input type="email" id="register-email" placeholder="seu@email.com">
                </div>
                <div class="form-group">
                    <label for="register-password">Senha:</label>
                    <input type="password" id="register-password" placeholder="Sua senha">
                </div>
                <button class="btn btn-secondary" onclick="register()">Registrar</button>
            </div>
        `;
    }
}

async function login() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    if (!email || !password) {
        alert('Por favor, preencha todos os campos');
        return;
    }
    
    try {
        const response = await fetch(`${API_URLS.users}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        if (response.ok) {
            const data = await response.json();
            // Simulação: em um ambiente real, salvaria o token
            appState.currentUser = { id: 'user123', email, name: 'Usuário' };
            initAuthSection();
            alert('Login realizado com sucesso!');
        } else {
            alert('Credenciais inválidas');
        }
    } catch (error) {
        console.error('Erro ao fazer login:', error);
        alert('Erro ao fazer login');
    }
}

async function register() {
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    
    if (!name || !email || !password) {
        alert('Por favor, preencha todos os campos');
        return;
    }
    
    try {
        const response = await fetch(`${API_URLS.users}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
        
        if (response.ok) {
            const user = await response.json();
            appState.currentUser = user;
            initAuthSection();
            alert('Registro realizado com sucesso!');
        } else {
            alert('Erro ao registrar');
        }
    } catch (error) {
        console.error('Erro ao registrar:', error);
        alert('Erro ao registrar');
    }
}

function logout() {
    appState.currentUser = null;
    initAuthSection();
    alert('Você foi desconectado');
}

// ============================================================================
// NAVEGAÇÃO
// ============================================================================

function showSection(sectionId) {
    // Esconde todas as seções
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Remove a classe active de todos os botões
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Mostra a seção selecionada
    document.getElementById(sectionId).classList.add('active');
    
    // Adiciona a classe active ao botão clicado
    event.target.classList.add('active');
    
    // Atualiza o carrinho quando acessar a seção
    if (sectionId === 'cart') {
        updateCartDisplay();
    }
}
