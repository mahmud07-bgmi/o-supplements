(function () {
  'use strict';
  function clearDue(customer) {
    const balance = numericAmount(customer[4]);
    if (balance <= 0) return;
    if (!confirm(`Remove the outstanding udhaar of ${money(balance)} for ${customer[0]}? Sales invoices will remain. This changes the customer's due balance.`)) return;
    customer[4] = 0;
    if (Array.isArray(db.manualCredits)) db.manualCredits = db.manualCredits.filter(entry => entry.name !== customer[0]);
    persist();
    toast('Outstanding udhaar cleared');
  }
  function creditButtons() {
    for (const id of ['creditRows', 'customerRows', 'dues']) {
      const container = document.getElementById(id);
      if (!container) continue;
      for (const row of container.children) {
        const name = id === 'dues' ? row.querySelector('b')?.textContent : row.firstElementChild?.textContent;
        const customer = db.customers.find(c => c[0] === name);
        if (!customer || numericAmount(customer[4]) <= 0) continue;
        const target = id === 'dues' ? row : row.lastElementChild;
        if (!target) continue;
        if (!row.querySelector('.credit-share')) {
          const share = document.createElement('button');
          share.type = 'button';
          share.className = 'btn credit-share';
          share.textContent = 'WhatsApp udhaar';
          share.style.cssText = 'margin:4px;white-space:nowrap;background:#146c43;color:#fff;border-color:#146c43';
          share.addEventListener('click', () => sendDueWhatsApp(customer[0]));
          target.append(share);
        }
        if (!row.querySelector('.credit-clear')) {
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'btn credit-clear';
          remove.textContent = 'Delete due';
          remove.style.cssText = 'margin:4px;white-space:nowrap;color:#ef4444;border-color:#ef4444';
          remove.addEventListener('click', () => clearDue(customer));
          target.append(remove);
        }
      }
    }
  }
  const previousRenderAll = renderAll;
  renderAll = function () { previousRenderAll(); creditButtons(); };
  const previousRenderCustomers = renderCustomers;
  renderCustomers = function () { previousRenderCustomers(); creditButtons(); };
  const previousRenderDashboard = renderDashboard;
  renderDashboard = function () { previousRenderDashboard(); creditButtons(); };
  creditButtons();
})();
