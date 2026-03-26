// ============================================================
// URLs via proxy nginx (evita CORS)
// ============================================================
const API = {
    products: '/api/products',
    orders:   '/api/orders',
    users:    '/api/users',
    cart:     '/api/cart'
};

// ============================================================
// Estado
// ============================================================
const state = {
    currentUser: null,
    token: null,
    refreshToken: null,
    cart: [],
    products: []
};

// ============================================================
// Init
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    renderAuth();
    updateCartBadge();
    checkServices();

    // Navegação
    document.querySelectorAll('.nav-btn[data-section]').forEach(btn => {
        btn.addEventListener('click', () => showSection(btn.dataset.section));
    });
});

// ============================================================
// NAVEGAÇÃO
// ============================================================
function showSection(id) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(id)?.classList.add('active');
    document.querySelector(`.nav-btn[data-section="${id}"]`)?.classList.add('active');

    if (id === 'cart')   renderCart();
    if (id === 'orders') loadOrders();
    if (id === 'auth')   renderAuth();
}

// ============================================================
// TOAST
// ============================================================
function toast(message, type = 'info') {
    const icons = {
        success: '✓',
        error: '✕',
        info: 'ℹ'
    };
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3100);
}

// ============================================================
// PRODUTOS
// ============================================================
async function loadProducts() {
    const grid = document.getElementById('products-list');
    grid.innerHTML = Array(6).fill('<div class="skeleton-card"></div>').join('');

    try {
        const res = await fetch(`${API.products}/products`);
        if (!res.ok) throw new Error();
        state.products = await res.json();
        renderProducts();
        setServiceStatus('dot-products', true);
    } catch {
        setServiceStatus('dot-products', false);
        grid.innerHTML = `
            <div class="empty-state" style="grid-column:1/-1">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" stroke-width="1.5">
                    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <p>Não foi possível carregar os produtos</p>
                <button class="btn btn-outline" onclick="loadProducts()">Tentar novamente</button>
            </div>`;
    }
}

const PRODUCT_EMOJIS = ['💻', '📱', '🎧', '⌨️', '🖥️', '🖱️', '📷', '🎮', '⌚', '📡'];

function renderProducts() {
    const grid = document.getElementById('products-list');
    if (!state.products.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><p>Nenhum produto disponível</p></div>`;
        return;
    }

    grid.innerHTML = state.products.map((p, i) => {
        const emoji = PRODUCT_EMOJIS[i % PRODUCT_EMOJIS.length];
        const stockClass = p.stock === 0 ? 'stock-none' : p.stock < 5 ? 'stock-low' : 'stock-ok';
        const stockLabel = p.stock === 0 ? 'Sem estoque' : p.stock < 5 ? `Últimas ${p.stock}` : `${p.stock} em estoque`;
        return `
        <div class="product-card">
            <div class="product-thumb">
                ${emoji}
                <span class="stock-chip ${stockClass}">${stockLabel}</span>
            </div>
            <div class="product-body">
                <div class="product-name">${escHtml(p.name)}</div>
                <div class="product-desc">${escHtml(p.description || 'Sem descrição')}</div>
                <div class="product-footer">
                    <div class="product-price">R$ ${formatMoney(p.price)}</div>
                    <button
                        class="btn btn-primary add-to-cart-btn"
                        onclick="addToCart('${p.id}', '${escAttr(p.name)}', ${p.price})"
                        ${p.stock === 0 ? 'disabled' : ''}>
                        + Carrinho
                    </button>
                </div>
            </div>
        </div>`;
    }).join('');
}

// ============================================================
// CARRINHO
// ============================================================
function addToCart(productId, productName, price) {
    const existing = state.cart.find(i => i.product_id === productId);
    if (existing) {
        existing.quantity += 1;
    } else {
        state.cart.push({ product_id: productId, product_name: productName, quantity: 1, price });
    }
    updateCartBadge();
    toast(`${productName} adicionado ao carrinho`, 'success');
}

function updateCartBadge() {
    const total = state.cart.reduce((s, i) => s + i.quantity, 0);
    const badge = document.getElementById('cart-badge');
    badge.textContent = total;
    badge.style.display = total > 0 ? 'flex' : 'none';

    // Atualiza label da seção
    const label = document.getElementById('cart-count-label');
    if (label) label.textContent = total === 0 ? 'Nenhum item adicionado' : `${total} ${total === 1 ? 'item' : 'itens'}`;

    // Botão limpar
    const clearBtn = document.getElementById('clear-cart-btn');
    if (clearBtn) clearBtn.style.display = total > 0 ? 'inline-flex' : 'none';
}

function changeQty(productId, delta) {
    const item = state.cart.find(i => i.product_id === productId);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) state.cart = state.cart.filter(i => i.product_id !== productId);
    updateCartBadge();
    renderCart();
}

function clearCart() {
    state.cart = [];
    updateCartBadge();
    renderCart();
    toast('Carrinho esvaziado', 'info');
}

function renderCart() {
    const list = document.getElementById('cart-items');
    const subtotalEl = document.getElementById('cart-subtotal');
    const totalEl = document.getElementById('cart-total');

    if (state.cart.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" stroke-width="1.5">
                    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/>
                    <path d="M16 10a4 4 0 01-8 0"/>
                </svg>
                <p>Seu carrinho está vazio</p>
                <button class="btn btn-primary" onclick="showSection('products')">Ver Produtos</button>
            </div>`;
        subtotalEl.textContent = 'R$ 0,00';
        totalEl.textContent = 'R$ 0,00';
        return;
    }

    const subtotal = state.cart.reduce((s, i) => s + i.price * i.quantity, 0);
    subtotalEl.textContent = `R$ ${formatMoney(subtotal)}`;
    totalEl.textContent = `R$ ${formatMoney(subtotal)}`;

    list.innerHTML = state.cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-icon">🛍️</div>
            <div class="cart-item-info">
                <div class="cart-item-name">${escHtml(item.product_name)}</div>
                <div class="cart-item-unit">R$ ${formatMoney(item.price)} / un.</div>
            </div>
            <div class="cart-qty-controls">
                <button class="qty-btn" onclick="changeQty('${item.product_id}', -1)">−</button>
                <span class="qty-value">${item.quantity}</span>
                <button class="qty-btn" onclick="changeQty('${item.product_id}', 1)">+</button>
            </div>
            <div class="cart-item-price">R$ ${formatMoney(item.price * item.quantity)}</div>
            <button class="cart-remove-btn" onclick="changeQty('${item.product_id}', -${item.quantity})" title="Remover">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
                </svg>
            </button>
        </div>`).join('');
}

async function checkout() {
    if (!state.currentUser) {
        toast('Faça login para finalizar a compra', 'error');
        showSection('auth');
        return;
    }
    if (state.cart.length === 0) {
        toast('Carrinho vazio', 'error');
        return;
    }

    const total = state.cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const orderData = {
        user_id: state.currentUser.id,
        items: state.cart.map(i => ({ product_id: i.product_id, quantity: i.quantity, price: i.price })),
        total_amount: total
    };

    try {
        const res = await authFetch(`${API.orders}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        if (!res.ok) throw new Error();
        const order = await res.json();
        toast(`Pedido #${String(order.id).slice(0, 8)} criado com sucesso!`, 'success');
        state.cart = [];
        updateCartBadge();
        renderCart();
        showSection('orders');
    } catch {
        toast('Erro ao finalizar compra', 'error');
    }
}

// ============================================================
// PEDIDOS
// ============================================================
async function loadOrders() {
    const list = document.getElementById('orders-list');
    list.innerHTML = '<div class="skeleton-card" style="height:100px"></div>';

    if (!state.currentUser) {
        list.innerHTML = `
            <div class="empty-state">
                <p>Faça login para ver seus pedidos</p>
                <button class="btn btn-primary" onclick="showSection('auth')">Entrar</button>
            </div>`;
        return;
    }

    try {
        const res = await authFetch(`${API.orders}/orders?user_id=${state.currentUser.id}`);
        if (!res.ok) throw new Error();
        const orders = await res.json();
        setServiceStatus('dot-orders', true);

        if (!orders.length) {
            list.innerHTML = `
                <div class="empty-state">
                    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" stroke-width="1.5">
                        <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
                    </svg>
                    <p>Nenhum pedido realizado</p>
                    <button class="btn btn-primary" onclick="showSection('products')">Ver Produtos</button>
                </div>`;
            return;
        }

        list.innerHTML = orders.map(o => {
            const statusMap = { pending: 'Pendente', confirmed: 'Confirmado', canceled: 'Cancelado' };
            const statusCss = { pending: 'status-pending', confirmed: 'status-confirmed', canceled: 'status-canceled' };
            return `
            <div class="order-card">
                <div class="order-header">
                    <span class="order-id">#${o.id}</span>
                    <span class="order-status ${statusCss[o.status] || 'status-pending'}">${statusMap[o.status] || o.status}</span>
                </div>
                <div class="order-total">R$ ${formatMoney(o.total_amount)}</div>
            </div>`;
        }).join('');
    } catch {
        setServiceStatus('dot-orders', false);
        list.innerHTML = `<div class="empty-state"><p>Erro ao carregar pedidos</p></div>`;
    }
}

// ============================================================
// AUTH
// ============================================================
function renderAuth() {
    const container = document.getElementById('auth-content');
    const navLabel = document.getElementById('nav-auth-label');

    if (state.currentUser) {
        navLabel.textContent = state.currentUser.name.split(' ')[0];
        const initials = state.currentUser.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
        container.innerHTML = `
            <div class="auth-card">
                <div class="auth-user-card">
                    <div class="auth-avatar">${initials}</div>
                    <div class="auth-user-name">${escHtml(state.currentUser.name)}</div>
                    <div class="auth-user-email">${escHtml(state.currentUser.email)}</div>
                    <button class="btn btn-outline btn-danger-outline btn-full" onclick="logout()">Sair da conta</button>
                </div>
            </div>`;
        return;
    }

    navLabel.textContent = 'Conta';
    container.innerHTML = `
        <div class="auth-card">
            <div class="auth-tabs">
                <button class="auth-tab active" id="tab-login" onclick="switchAuthTab('login')">Entrar</button>
                <button class="auth-tab" id="tab-register" onclick="switchAuthTab('register')">Criar conta</button>
            </div>

            <div id="auth-login">
                <div class="form-group">
                    <label for="login-email">E-mail</label>
                    <input type="email" id="login-email" placeholder="seu@email.com" autocomplete="email">
                </div>
                <div class="form-group">
                    <label for="login-password">Senha</label>
                    <input type="password" id="login-password" placeholder="••••••••" autocomplete="current-password">
                </div>
                <button class="btn btn-primary btn-full" onclick="login()">Entrar</button>
            </div>

            <div id="auth-register" style="display:none">
                <div class="form-group">
                    <label for="register-name">Nome completo</label>
                    <input type="text" id="register-name" placeholder="João Silva" autocomplete="name">
                </div>
                <div class="form-group">
                    <label for="register-email">E-mail</label>
                    <input type="email" id="register-email" placeholder="seu@email.com" autocomplete="email">
                </div>
                <div class="form-group">
                    <label for="register-password">Senha</label>
                    <input type="password" id="register-password" placeholder="••••••••" autocomplete="new-password">
                </div>
                <button class="btn btn-primary btn-full" onclick="register()">Criar conta</button>
            </div>
        </div>`;
}

function switchAuthTab(tab) {
    document.getElementById('tab-login').classList.toggle('active', tab === 'login');
    document.getElementById('tab-register').classList.toggle('active', tab === 'register');
    document.getElementById('auth-login').style.display = tab === 'login' ? 'block' : 'none';
    document.getElementById('auth-register').style.display = tab === 'register' ? 'block' : 'none';
}

async function login() {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    if (!email || !password) { toast('Preencha todos os campos', 'error'); return; }

    try {
        // OAuth2PasswordRequestForm exige form-urlencoded com campo "username"
        const form = new URLSearchParams();
        form.append('username', email);
        form.append('password', password);

        const res = await fetch(`${API.users}/api/v1/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: form
        });
        if (!res.ok) { toast('Credenciais inválidas', 'error'); return; }
        const data = await res.json();
        state.token = data.access_token;
        state.refreshToken = data.refresh_token;

        // Token não contém dados do usuário — busca via /me
        const meRes = await fetch(`${API.users}/api/v1/users/me`, {
            headers: { Authorization: `Bearer ${state.token}` }
        });
        if (!meRes.ok) { toast('Erro ao obter dados do usuário', 'error'); return; }
        const user = await meRes.json();

        state.currentUser = { id: String(user.id), email: user.email, name: user.name };
        setServiceStatus('dot-auth', true);
        renderAuth();
        toast(`Bem-vindo, ${state.currentUser.name}!`, 'success');
    } catch {
        setServiceStatus('dot-auth', false);
        toast('Erro ao conectar ao serviço de auth', 'error');
    }
}

async function register() {
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    if (!name || !email || !password) { toast('Preencha todos os campos', 'error'); return; }

    try {
        const res = await fetch(`${API.users}/api/v1/users/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            toast(err.detail || 'Erro ao registrar', 'error');
            return;
        }

        // Auto-login após registro para obter o token
        const form = new URLSearchParams();
        form.append('username', email);
        form.append('password', password);

        const loginRes = await fetch(`${API.users}/api/v1/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: form
        });
        if (!loginRes.ok) { toast('Conta criada. Faça login para continuar.', 'info'); return; }
        const data = await loginRes.json();
        state.token = data.access_token;
        state.refreshToken = data.refresh_token;

        const meRes = await fetch(`${API.users}/api/v1/users/me`, {
            headers: { Authorization: `Bearer ${state.token}` }
        });
        const user = await meRes.json();

        state.currentUser = { id: String(user.id), email: user.email, name: user.name };
        setServiceStatus('dot-auth', true);
        renderAuth();
        toast('Conta criada com sucesso!', 'success');
    } catch {
        setServiceStatus('dot-auth', false);
        toast('Erro ao conectar ao serviço de auth', 'error');
    }
}

function logout() {
    state.currentUser = null;
    state.token = null;
    state.refreshToken = null;
    renderAuth();
    toast('Você saiu da conta', 'info');
}

// ============================================================
// AUTH FETCH — auto-refresh on 401
// ============================================================
async function authFetch(url, options = {}) {
    const headers = {
        ...(options.headers || {}),
        ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
    };

    let res = await fetch(url, { ...options, headers });

    if (res.status === 401 && state.refreshToken) {
        const refreshRes = await fetch(`${API.users}/api/v1/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: state.refreshToken }),
        });

        if (refreshRes.ok) {
            const data = await refreshRes.json();
            state.token = data.access_token;
            state.refreshToken = data.refresh_token;

            const retryHeaders = { ...headers, Authorization: `Bearer ${state.token}` };
            res = await fetch(url, { ...options, headers: retryHeaders });
        } else {
            logout();
            toast('Sessão expirada. Faça login novamente.', 'error');
            throw new Error('Session expired');
        }
    }

    return res;
}

// ============================================================
// STATUS DOS SERVIÇOS
// ============================================================
function setServiceStatus(dotId, online) {
    const dot = document.getElementById(dotId);
    if (dot) { dot.classList.toggle('online', online); dot.classList.toggle('offline', !online); }
}

async function checkServices() {
    const checks = [
        { url: `${API.products}/products`,      dot: 'dot-products' },
        { url: `${API.orders}/health`,          dot: 'dot-orders' },
        { url: `${API.users}/health`,           dot: 'dot-auth' },
        { url: `${API.cart}/health`,            dot: 'dot-cart' }
    ];
    for (const { url, dot } of checks) {
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
            setServiceStatus(dot, res.ok);
        } catch {
            setServiceStatus(dot, false);
        }
    }
}

// ============================================================
// UTILS
// ============================================================
function formatMoney(n) {
    return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function escAttr(str) {
    return String(str).replace(/'/g, "\\'");
}
