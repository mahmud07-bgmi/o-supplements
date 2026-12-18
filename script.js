(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const rupees = value => '₹' + Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  let products = [], cart = [];
  function render() {
    const query = get('search').value.trim().toLowerCase(), category = get('category').value;
    const visible = products.map((p, i) => ({p, i})).filter(({p}) =>
      (!category || p.category === category) && (p.name + ' ' + p.category).toLowerCase().includes(query));
    get('resultCount').textContent = visible.length + ' products';
    const grid = get('products');
    grid.replaceChildren();
    if (!visible.length) { grid.textContent = products.length ? 'No matching products.' : 'Catalogue is being prepared. Please check back soon.'; return; }
    for (const {p, i} of visible) {
      const card = document.createElement('article'); card.className = 'product';
      const photo = document.createElement('div'); photo.className = 'photo';
      if (p.image && String(p.image).startsWith('data:image/')) {
        const img = document.createElement('img'); img.src = p.image; img.alt = p.name; photo.append(img);
      } else photo.textContent = 'No photo';
      const categoryLabel = document.createElement('div'); categoryLabel.className = 'category'; categoryLabel.textContent = p.category;
      const name = document.createElement('h3'); name.textContent = p.name;
      const price = document.createElement('div'); price.className = 'price'; price.textContent = rupees(p.price);
      const stock = document.createElement('div'); stock.className = 'desc'; stock.textContent = p.stock > 0 ? 'In stock' : 'Out of stock';
      const button = document.createElement('button'); button.type = 'button'; button.className = 'primary';
      button.textContent = p.stock > 0 ? 'Add to cart' : 'Unavailable'; button.disabled = p.stock <= 0;
      button.onclick = () => { const line = cart.find(x => x.i === i); if ((line?.qty || 0) >= p.stock) return; if (line) line.qty++; else cart.push({i, qty:1}); updateCart(); get('cartDialog').showModal(); };
      card.append(photo, categoryLabel, name, price, stock, button); grid.append(card);
    }
  }
  function updateCart() {
    const box = get('cartItems'); box.replaceChildren();
    for (const line of cart) {
      const p = products[line.i], row = document.createElement('div'); row.className = 'cart-line';
      const label = document.createElement('span'); label.textContent = p.name + ' × ' + line.qty + ' · ' + rupees(p.price * line.qty);
      const controls = document.createElement('div');
      for (const [text, delta] of [['−', -1], ['＋', 1]]) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
        b.onclick = () => { line.qty += delta; line.qty = Math.min(line.qty, p.stock); cart = cart.filter(x => x.qty > 0); updateCart(); };
        controls.append(b);
      }
      row.append(label, controls); box.append(row);
    }
    get('cartCount').textContent = cart.reduce((n, x) => n + x.qty, 0);
    get('total').textContent = rupees(cart.reduce((n, x) => n + products[x.i].price * x.qty, 0));
  }
  get('cartOpen').onclick = () => { updateCart(); get('cartDialog').showModal(); };
  get('cartClose').onclick = () => get('cartDialog').close();
  get('search').oninput = render; get('category').onchange = render;
  get('orderForm').onsubmit = event => {
    event.preventDefault(); if (!cart.length) return;
    const message = ['*O SUPPLEMENT*', '*Customer order request*', 'Name: ' + get('buyerName').value.trim(), ...cart.map(x => products[x.i].name + ' × ' + x.qty + ' · ' + rupees(products[x.i].price * x.qty)), 'Total: ' + get('total').textContent, ...(get('buyerNote').value.trim() ? ['Delivery note: ' + get('buyerNote').value.trim()] : []), 'Please confirm availability and delivery.'].join('\n');
    window.open('https://wa.me/918724811023?text=' + encodeURIComponent(message), '_blank', 'noopener');
  };
  fetch('catalog.json', {cache:'no-cache'}).then(r => { if (!r.ok) throw Error(); return r.json(); }).then(data => {
    products = Array.isArray(data.products) ? data.products.filter(p => p.name && Number.isFinite(Number(p.price))) : [];
    for (const cat of [...new Set(products.map(p => p.category))].sort()) get('category').add(new Option(cat, cat));
    render();
  }).catch(() => { get('products').textContent = 'Catalogue could not be loaded. Please refresh.'; });
})();
