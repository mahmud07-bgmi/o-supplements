(function () {
  'use strict';
  function editCreditPhone(customer) {
    const input = prompt('Mobile number for this saved udhaar', customer[1] || '');
    if (input === null) return;
    let digits = input.replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    if (!/^[6-9]\d{9}$/.test(digits)) return toast('Enter a valid 10-digit mobile number');
    customer[1] = digits;
    persist();
    toast('Udhaar phone number saved');
  }
  function creditPhoneButtons() {
    const rows = document.getElementById('creditRows');
    if (!rows) return;
    for (const row of rows.children) {
      const customer = db.customers.find(c => String(c[0] ?? '') === (row.firstElementChild?.textContent || ''));
      if (!customer || row.querySelector('.credit-phone')) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn credit-phone';
      button.textContent = customer[1] ? 'Edit phone' : 'Add phone';
      button.style.margin = '4px';
      button.onclick = () => editCreditPhone(customer);
      row.lastElementChild?.append(button);
    }
  }
  window.editSavedUdhaarPhone = name => {
    const customer = db.customers.find(c => String(c[0] ?? '') === String(name ?? ''));
    if (customer) editCreditPhone(customer);
    else {
      const input = prompt('Mobile number for this saved udhaar', '');
      if (input === null) return;
      let digits = input.replace(/\D/g, '');
      if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
      if (!/^[6-9]\d{9}$/.test(digits)) return toast('Enter a valid 10-digit mobile number');
      const entries = (Array.isArray(db.manualCredits) ? db.manualCredits : []).filter(e => String(e.name ?? '') === String(name ?? ''));
      const balance = entries.reduce((sum, e) => sum + numericAmount(e.amount), 0);
      db.customers.push([String(name ?? ''), digits, 0, 0, balance, '']);
      persist();
      toast('Udhaar phone number saved');
    }
  };
  window.editManualCreditPhone = entry => {
    const oldName = String(entry.name ?? '');
    const customer = db.customers.find(c => String(c[0] ?? '') === oldName);
    if (oldName.trim() && customer) return editCreditPhone(customer);
    const input = prompt('Enter mobile number for this saved udhaar', customer?.[1] || '');
    if (input === null) return;
    let digits = input.replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    if (!/^[6-9]\d{9}$/.test(digits)) return toast('Enter a valid 10-digit mobile number');
    const amount = numericAmount(entry.amount);
    if (!customer || numericAmount(customer[4]) < amount) return toast('Balance changed. Review payments before updating this entry.');
    const name = (prompt('Customer name (optional)', '') || '').trim() || digits;
    if (db.customers.some(c => c !== customer && c[0] === name)) return toast('Customer name already exists. Use a distinct name.');
    customer[4] = Math.round((numericAmount(customer[4]) - amount) * 100) / 100;
    db.customers.push([name, digits, 0, 0, amount, '']);
    entry.name = name;
    persist();
    toast('Saved udhaar updated with phone number');
  };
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
  function customerDeleteButtons() {
    const rows = document.getElementById('customerRows');
    if (!rows) return;
    for (const row of rows.children) {
      const customer = db.customers.find(c => c[0] === row.firstElementChild?.textContent);
      const target = row.lastElementChild;
      if (!customer || !target || row.querySelector('.customer-delete')) continue;
      const phoneButton = document.createElement('button');
      phoneButton.type = 'button';
      phoneButton.className = 'btn customer-phone';
      phoneButton.textContent = customer[1] ? 'Edit phone' : 'Add phone';
      phoneButton.style.margin = '4px';
      phoneButton.addEventListener('click', () => {
        const input = prompt(`Mobile number for ${customer[0]}`, customer[1] || '');
        if (input === null) return;
        let digits = input.replace(/\D/g, '');
        if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
        if (!/^[6-9]\d{9}$/.test(digits)) return toast('Enter a valid 10-digit Indian mobile number');
        customer[1] = digits;
        persist();
        toast('Customer phone saved');
      });
      target.append(phoneButton);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn customer-delete';
      button.textContent = 'Delete customer';
      button.style.cssText = 'margin:4px;white-space:nowrap;color:#ef4444;border-color:#ef4444';
      button.addEventListener('click', () => {
        const balance = numericAmount(customer[4]);
        const warning = balance > 0 ? ` This also removes their outstanding balance of ${money(balance)} and manually added udhaar.` : '';
        if (!confirm(`Delete customer ${customer[0]}?${warning} Existing sales invoices will remain.`)) return;
        db.customers = db.customers.filter(c => c !== customer);
        if (Array.isArray(db.manualCredits)) db.manualCredits = db.manualCredits.filter(entry => entry.name !== customer[0]);
        persist();
        toast('Customer deleted');
      });
      target.append(button);
    }
  }
  const previousRenderAll = renderAll;
  renderAll = function () { previousRenderAll(); creditButtons(); creditPhoneButtons(); customerDeleteButtons(); };
  const previousRenderCustomers = renderCustomers;
  renderCustomers = function () { previousRenderCustomers(); creditButtons(); creditPhoneButtons(); customerDeleteButtons(); };
  const previousRenderDashboard = renderDashboard;
  renderDashboard = function () { previousRenderDashboard(); creditButtons(); };
  creditButtons();
  creditPhoneButtons();
  customerDeleteButtons();
})();
