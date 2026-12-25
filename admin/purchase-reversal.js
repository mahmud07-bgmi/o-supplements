(function () {
  'use strict';
  const round = n => Math.round(n * 100) / 100;
  function purchaseItems(purchase) {
    if (Array.isArray(purchase[7]) && purchase[7].length) return purchase[7];
    // Legacy purchases stored a textual list. Accept only a fully parsed list.
    const summary = String(purchase[3] || '');
    const pattern = /(?:^|, )(.+?) × (\d+) @ ₹[\d,]+(?:\.\d+)?(?=, |$)/g;
    const items = []; let match, consumed = '';
    while ((match = pattern.exec(summary))) {
      consumed += match[0];
      items.push({name:match[1], qty:Number(match[2])});
    }
    return consumed === summary && items.length ? items : null;
  }
  function plan(purchase) {
    const items = purchaseItems(purchase);
    if (!items) throw Error('This older purchase has no reliable item quantities. Stock cannot be reversed automatically.');
    const changes = new Map();
    for (const item of items) {
      const matches = db.products.filter(p => p[0] === item.name);
      const qty = Number(item.qty);
      if (matches.length !== 1 || !Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty))
        throw Error('A product is missing or its quantity is invalid. Review the purchase first.');
      const product = matches[0];
      changes.set(product, (changes.get(product) || 0) + qty);
    }
    for (const [product, qty] of changes) {
      if (Number(product[4] || 0) < qty) throw Error(product[0] + ' has insufficient stock to reverse this purchase.');
    }
    const due = numericAmount(purchase[5]);
    const suppliers = db.suppliers.filter(s => s[0] === purchase[1]);
    if (due > 0 && (suppliers.length !== 1 || numericAmount(suppliers[0][3]) < due))
      throw Error('Supplier balance has changed. Review supplier payments before reversing this purchase.');
    return {changes, due, supplier:suppliers[0]};
  }
  function removePurchase(purchase) {
    let reversal;
    try { reversal = plan(purchase); } catch (error) { return toast(error.message); }
    const lines = [...reversal.changes].map(([p,q]) => p[0] + ' −' + q).join('\n');
    if (!confirm('Reverse purchase ' + purchase[0] + '?\n\n' + lines + '\n\nStock and the recorded supplier due will be reduced. The original record will be kept in the reversal log.')) return;
    if (!db.purchases.includes(purchase)) return toast('Purchase changed. Refresh and try again.');
    try { reversal = plan(purchase); } catch (error) { return toast(error.message); }
    for (const [product, qty] of reversal.changes) product[4] = Number(product[4]) - qty;
    if (reversal.due > 0) reversal.supplier[3] = money(round(numericAmount(reversal.supplier[3]) - reversal.due));
    if (!Array.isArray(db.purchaseReversals)) db.purchaseReversals = [];
    db.purchaseReversals.unshift({purchase:structuredClone(purchase), reversedAt:new Date().toISOString(), stock:[...reversal.changes].map(([p,qty])=>({name:p[0],qty}))});
    db.purchases.splice(db.purchases.indexOf(purchase), 1);
    persist(); toast('Purchase reversed · stock and supplier due updated');
  }
  function addButtons() {
    const rows = document.getElementById('purchaseRows');
    if (!rows) return;
    for (const row of rows.children) {
      const purchase = db.purchases.find(p => String(p[0]) === row.firstElementChild?.textContent);
      if (!purchase || row.querySelector('.reverse-purchase')) continue;
      const cell = document.createElement('td');
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'btn reverse-purchase';
      button.textContent = 'Delete purchase';
      button.style.cssText = 'color:#ef4444;border-color:#ef4444;white-space:nowrap';
      button.onclick = () => removePurchase(purchase);
      cell.append(button); row.append(cell);
    }
  }
  const previous = renderMisc;
  renderMisc = function () { previous(); addButtons(); };
  addButtons();
})();
