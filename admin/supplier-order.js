(function () {
  'use strict';
  const page = document.getElementById('page-suppliers');
  if (!page) return;
  const panel = document.createElement('section');
  panel.className = 'card panel';
  panel.style.marginBottom = '18px';
  panel.innerHTML = `<h2 class="rowtitle">Order from supplier</h2>
    <p class="subtext">Choose products and quantities, then review the order in WhatsApp.</p>
    <div class="field"><label for="orderSupplier">Supplier</label><select id="orderSupplier" required></select></div>
    <div class="formrow"><div class="field"><label for="orderProduct">Product</label><select id="orderProduct"></select></div>
    <div class="field"><label for="orderQty">Quantity</label><input id="orderQty" type="number" min="1" step="1" value="1"></div></div>
    <button class="btn" type="button" id="orderAdd">＋ Add product</button>
    <div id="orderLines" style="margin:14px 0"></div>
    <div class="field"><label for="orderNote">Note (optional)</label><input id="orderNote" maxlength="250" placeholder="Delivery details"></div>
    <button type="button" class="btn primary" id="orderWhatsApp">Send order on WhatsApp</button>`;
  page.querySelector('.grid').before(panel);
  const get = id => document.getElementById(id);
  let lines = [];
  function options() {
    const supplier = get('orderSupplier'), product = get('orderProduct');
    const oldSupplier = supplier.value, oldProduct = product.value;
    supplier.replaceChildren(new Option('Choose supplier', ''));
    db.suppliers.forEach((s, i) => supplier.add(new Option(s[0], String(i))));
    product.replaceChildren(new Option('Choose product', ''));
    db.products.forEach((p, i) => product.add(new Option(p[0], String(i))));
    if ([...supplier.options].some(o => o.value === oldSupplier)) supplier.value = oldSupplier;
    if ([...product.options].some(o => o.value === oldProduct)) product.value = oldProduct;
  }
  function renderLines() {
    const box = get('orderLines');
    box.replaceChildren();
    if (!lines.length) { box.textContent = 'No products added yet.'; return; }
    lines.forEach((line, index) => {
      const row = document.createElement('div');
      row.className = 'dueitem';
      const label = document.createElement('span');
      label.textContent = `${line.name} × ${line.qty}`;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'btn';
      remove.textContent = 'Remove';
      remove.onclick = () => { lines.splice(index, 1); renderLines(); };
      row.append(label, remove);
      box.append(row);
    });
  }
  get('orderAdd').onclick = () => {
    const value = get('orderProduct').value, qty = Number(get('orderQty').value);
    const product = value === '' ? null : db.products[Number(value)];
    if (!product || !Number.isSafeInteger(qty) || qty < 1) return toast('Choose a product and valid quantity');
    const existing = lines.find(line => line.name === product[0]);
    if (existing) existing.qty += qty;
    else lines.push({ name: product[0], qty });
    get('orderQty').value = 1;
    renderLines();
  };
  get('orderWhatsApp').onclick = () => {
    const value = get('orderSupplier').value;
    const supplier = value === '' ? null : db.suppliers[Number(value)];
    if (!supplier || !lines.length) return toast('Choose a supplier and add products');
    let phone = String(supplier[1] || '').replace(/\D/g, '');
    if (phone.length === 10) phone = '91' + phone;
    if (!/^91[6-9]\d{9}$/.test(phone)) return toast('Add a valid mobile number for this supplier first');
    const note = get('orderNote').value.trim();
    const date = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const message = [
      '*O SUPPLEMENT*',
      '_Gym Nutrition & Supplements_',
      '',
      '*Purchase Order*',
      `Date · ${date}`,
      '',
      `Dear ${supplier[0]},`,
      '',
      'Please arrange the following products for our store.',
      '',
      '*Order details*',
      ...lines.map((line, i) => `${i + 1}. ${line.name}\n    Quantity · ${line.qty}`),
      '',
      `*Total units · ${lines.reduce((sum, line) => sum + line.qty, 0)}*`,
      ...(note ? ['', `*Additional note*\n${note}`] : []),
      '',
      'Kindly confirm stock availability, final pricing and the expected delivery date. Please let us know if any item is unavailable.',
      '',
      'Thank you for your support.',
      '*O SUPPLEMENT*',
      'Dhantola Bazar, Assam',
      'Contact · 87248 11023'
    ].join('\n');
    window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(message), '_blank', 'noopener');
    toast('Order message opened for review in WhatsApp');
  };
  const previous = renderMisc;
  renderMisc = function () { previous(); options(); };
  options();
  renderLines();
})();
