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
  function archiveAdjusted(purchase) {
    const modal = document.getElementById('modal');
    modal.innerHTML = '<div class="modalhead"><h2>Archive already adjusted purchase</h2><button class="close" type="button">×</button></div><p id="archiveInfo" class="subtext"></p><p>Use this only if you already removed the purchased stock and cleared the supplier due manually.</p><form><label style="display:flex;gap:8px;align-items:start"><input type="checkbox" required> I already adjusted both stock and supplier due.</label><div class="modalfoot"><button type="button" class="btn" id="cancelArchive">Cancel</button><button type="submit" class="btn primary">Archive purchase</button></div></form>';
    modal.querySelector('#archiveInfo').textContent = purchase[0] + ' · ' + purchase[3] + ' · ' + purchase[4];
    modal.querySelector('.close').onclick = modal.querySelector('#cancelArchive').onclick = closeModal;
    modal.querySelector('form').onsubmit = event => {
      event.preventDefault();
      const index = db.purchases.indexOf(purchase);
      if (index < 0) return toast('Purchase changed. Refresh and try again.');
      if (!Array.isArray(db.archivedPurchases)) db.archivedPurchases = [];
      db.archivedPurchases.unshift({purchase:structuredClone(purchase), archivedAt:new Date().toISOString(), reason:'Stock and supplier due already adjusted manually'});
      db.purchases.splice(index, 1);
      closeModal(); persist(); toast('Purchase archived · stock and supplier due unchanged');
    };
    document.getElementById('modalback').classList.add('open');
  }
  function renderArchive() {
    const panel = document.getElementById('purchaseArchive');
    if (!panel) return;
    panel.replaceChildren();
    const entries = Array.isArray(db.archivedPurchases) ? db.archivedPurchases : [];
    if (!entries.length) { panel.hidden = true; return; }
    panel.hidden = false;
    const title = document.createElement('h2'); title.className = 'rowtitle'; title.textContent = 'Archived purchases';
    panel.append(title);
    for (const entry of entries) {
      const row = document.createElement('div'); row.className = 'dueitem';
      const label = document.createElement('span'); label.textContent = entry.purchase[0] + ' · ' + entry.purchase[3];
      const button = document.createElement('button'); button.className = 'btn'; button.textContent = 'Restore record';
      button.onclick = () => {
        if (db.purchases.some(p => p[0] === entry.purchase[0])) return toast('Invoice number already exists');
        if (!confirm('Restore the history record only? Stock and supplier due will stay unchanged.')) return;
        db.purchases.unshift(structuredClone(entry.purchase));
        db.archivedPurchases.splice(db.archivedPurchases.indexOf(entry), 1);
        persist(); toast('Purchase history restored');
      };
      row.append(label, button); panel.append(row);
    }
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
      const archive = document.createElement('button');
      archive.type = 'button'; archive.className = 'btn'; archive.textContent = 'Archive already adjusted';
      archive.style.margin = '4px'; archive.onclick = () => archiveAdjusted(purchase);
      cell.append(button, archive); row.append(cell);
    }
  }
  const previous = renderMisc;
  renderMisc = function () { previous(); addButtons(); renderArchive(); };
  const panel = document.createElement('div');
  panel.id = 'purchaseArchive'; panel.className = 'card panel'; panel.style.marginTop = '16px';
  document.getElementById('purchaseRows').closest('.card').after(panel);
  addButtons();
  renderArchive();
})();
