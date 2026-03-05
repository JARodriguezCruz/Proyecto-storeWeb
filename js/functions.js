(() => {
  /* ---------- State ---------- */
  const selectors = {
    openSideBtn: '#open-side-menu',
    closeSideBtn: '#close-side-menu',
    sideMenu: '#side-menu',
    cartBtn: '#cart-btn',
    cartPanel: '#cart-panel',
    closeCart: '#close-cart',
    cartItemsContainer: '#cart-items',
    cartCount: '#cart-count',
    productsContainer: '#products',
    productBtn: '.product__btn',
    cartTotal: '#cart-total',
    clearCartBtn: '#clear-cart',
    checkoutBtn: '#checkout-btn',
    teamsHeaderBtn: '#open-teams-header',
    teamsPanel: '#teams-panel',
    teamsList: '#teams-list',
    teamsCloseBtn: '#close-teams',
    teamsClearBtn: '#teams-clear',
    openTeamsFromSide: '#open-teams-panel'
  };

  const el = (q) => document.querySelector(q);
  const els = (q) => Array.from(document.querySelectorAll(q));

  const sideMenu = el(selectors.sideMenu);
  const cartPanel = el(selectors.cartPanel);
  const teamsPanel = el(selectors.teamsPanel);

  let cart = []; // {id, title, price, img, qty}
  const storageKey = 'tienda_nfl_cart_v1';

  /* ---------- Helpers ---------- */
  function formatMoney(n) {
    return '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function saveCart() {
    try { localStorage.setItem(storageKey, JSON.stringify(cart)); } catch(e) {}
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) cart = JSON.parse(raw);
    } catch (e) { cart = []; }
  }

  function updateBadge() {
    const countEl = el(selectors.cartCount);
    const totalQty = cart.reduce((s,i) => s + i.qty, 0);
    countEl.textContent = totalQty;
    // small animation
    countEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease' });
  }

  function calculateTotal() {
    return cart.reduce((s,i) => s + i.qty * Number(i.price), 0);
  }

  function renderCart() {
    const container = el(selectors.cartItemsContainer);
    container.innerHTML = '';
    if (!cart.length) {
      container.innerHTML = `<p class="cart-empty">Tu carrito está vacío.</p>`;
      el(selectors.cartTotal).textContent = formatMoney(0);
      el(selectors.checkoutBtn).disabled = true;
      return;
    }
    cart.forEach(item => {
      const itemNode = document.createElement('div');
      itemNode.className = 'cart-item';
      itemNode.innerHTML = `
        <img src="${item.img}" alt="${escapeHtml(item.title)}" />
        <div class="cart-item__meta">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong style="font-size:14px">${escapeHtml(item.title)}</strong>
            <span style="font-weight:700">${formatMoney(item.price)}</span>
          </div>
          <div style="display:flex; gap:8px; align-items:center; margin-top:6px;">
            <button data-id="${item.id}" class="qty-decrease btn">-</button>
            <span>${item.qty}</span>
            <button data-id="${item.id}" class="qty-increase btn">+</button>
          </div>
        </div>
        <button data-id="${item.id}" class="item-remove" title="Remover">🗑</button>
      `;
      container.appendChild(itemNode);
    });

    el(selectors.cartTotal).textContent = formatMoney(calculateTotal());
    el(selectors.checkoutBtn).disabled = false;

    // attach remove/qty listeners
    els('.item-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        removeFromCart(id);
      });
    });
    els('.qty-decrease').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        changeQty(id, -1);
      });
    });
    els('.qty-increase').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        changeQty(id, +1);
      });
    });
  }

  function escapeHtml(str) {
    return String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  }

  function addToCart(product) {
    const existing = cart.find(i => i.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ ...product, qty: 1 });
    }
    saveCart();
    renderCart();
    updateBadge();
    // show cart panel briefly (optional UX)
    openCart();
  }

  function removeFromCart(id) {
    cart = cart.filter(i => i.id !== id);
    saveCart();
    renderCart();
    updateBadge();
  }

  function changeQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      removeFromCart(id);
    } else {
      saveCart();
      renderCart();
      updateBadge();
    }
  }

  function clearCart() {
    cart = [];
    saveCart();
    renderCart();
    updateBadge();
  }

  /* ---------- Side menu ---------- */
  function openSideMenu() {
    sideMenu.classList.add('open');
    sideMenu.setAttribute('aria-hidden','false');
  }
  function closeSideMenu() {
    sideMenu.classList.remove('open');
    sideMenu.setAttribute('aria-hidden','true');
  }

  /* ---------- Cart panel ---------- */
  function openCart() {
    cartPanel.classList.add('open');
    cartPanel.setAttribute('aria-hidden','false');
  }
  function closeCartPanel() {
    cartPanel.classList.remove('open');
    cartPanel.setAttribute('aria-hidden','true');
  }

  /* ---------- Teams (filter) ---------- */
  function gatherTeams() {
    // get unique data-team values from products
    const products = els('.product');
    const teams = new Set();
    products.forEach(p => {
      const t = (p.dataset.team || '').trim();
      if (t) teams.add(t);
    });
    return Array.from(teams).sort();
  }

  function renderTeamsList() {
    const teams = gatherTeams();
    const container = el(selectors.teamsList);
    container.innerHTML = '';
    teams.forEach(team => {
      const id = 'team-' + team.replace(/\s+/g,'_').toLowerCase();
      const wrapper = document.createElement('label');
      wrapper.className = 'team-checkbox';
      wrapper.innerHTML = `
        <input type="checkbox" value="${team}" id="${id}" />
        <span>${team}</span>
      `;
      container.appendChild(wrapper);
    });

    // attach change handlers
    container.querySelectorAll('input[type=checkbox]').forEach(chk => {
      chk.addEventListener('change', () => {
        applyTeamFilters();
      });
    });
  }

  function applyTeamFilters() {
    const checked = Array.from(el(selectors.teamsList).querySelectorAll('input[type=checkbox]:checked')).map(i => i.value);
    const products = els('.product');
    if (!checked.length) {
      products.forEach(p => p.classList.remove('hidden'));
      return;
    }
    products.forEach(p => {
      const team = p.dataset.team || '';
      if (checked.includes(team)) p.classList.remove('hidden');
      else p.classList.add('hidden');
    });
  }

  function openTeamsPanel() {
    renderTeamsList();
    teamsPanel.classList.add('open');
    teamsPanel.setAttribute('aria-hidden','false');
  }
  function closeTeamsPanel() {
    teamsPanel.classList.remove('open');
    teamsPanel.setAttribute('aria-hidden','true');
  }

  /* ---------- Bind UI ---------- */
  function bindUI() {
    // Side menu
    el(selectors.openSideBtn).addEventListener('click', openSideMenu);
    el(selectors.closeSideBtn).addEventListener('click', closeSideMenu);
    // Teams
    [selectors.teamsHeaderBtn, selectors.openTeamsFromSide].forEach(sel => {
      const node = el(sel);
      if (node) node.addEventListener('click', (e) => {
        e.preventDefault();
        closeSideMenu();
        openTeamsPanel();
      });
    });
    el(selectors.teamsCloseBtn).addEventListener('click', closeTeamsPanel);
    el(selectors.teamsClearBtn).addEventListener('click', () => {
      // uncheck all
      el(selectors.teamsList).querySelectorAll('input[type=checkbox]').forEach(c => c.checked = false);
      applyTeamFilters();
      closeTeamsPanel();
    });

    // Cart
    el(selectors.cartBtn).addEventListener('click', () => {
      // toggle
      if (cartPanel.classList.contains('open')) closeCartPanel(); else openCart();
    });
    el(selectors.closeCart).addEventListener('click', closeCartPanel);
    el(selectors.clearCartBtn).addEventListener('click', () => {
      clearCart();
      closeCartPanel();
    });
    el(selectors.checkoutBtn).addEventListener('click', () => {
      alert('Función de pago no implementada (demo). Total: ' + formatMoney(calculateTotal()));
    });

    // Products - add to cart
    els(selectors.productBtn).forEach(btn => {
      btn.addEventListener('click', (ev) => {
        const productEl = ev.target.closest('.product');
        if (!productEl) return;
        if (btn.disabled) return;
        const product = {
          id: String(productEl.dataset.id),
          title: String(productEl.dataset.title),
          price: String(productEl.dataset.price),
          img: String(productEl.dataset.img)
        };
        addToCart(product);
      });
    });

    // close panels when pressing Escape
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSideMenu();
        closeCartPanel();
        closeTeamsPanel();
      }
    });
  }

  /* ---------- Init ---------- */
  function init() {
    loadCart();
    renderCart();
    updateBadge();
    bindUI();
    // build teams list on load (but only when opened we'll render)
    // in case images paths are relative, ensure missing images don't break UI
  }

  // run
  document.addEventListener('DOMContentLoaded', init);
})();
