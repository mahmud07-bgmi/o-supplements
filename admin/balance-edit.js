(function () {
  'use strict';
  const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
  function editBalance(customer) {
    const current = numericAmount(customer[4]);
    const modal = document.getElementById('modal');
    modal.innerHTML = '<div class="modalhead"><h2>Edit balance</h2><button class="close" type="button" aria-label="Close">×</button></div><p class="subtext" id="balanceCustomer"></p><form id="balanceEditForm"><div class="field"><label for="newBalance">Outstanding balance (₹)</label><input id="newBalance" type="number" min="0" step="0.01" required></div><div class="field"><label for="balanceReason">Reason for correction</label><input id="balanceReason" required maxlength="200" placeholder="e.g. Entry correction"></div><div class="modalfoot"><button class="btn" type="button" id="cancelBalance">Cancel</button><button class="btn primary" type="submit">Save balance</button></div></form>';
    modal.querySelector('#balanceCustomer').textContent = customer[0] + ' · Current balance ' + money(current);
    modal.querySelector('#newBalance').value = current;
    modal.querySelector('.close').onclick = modal.querySelector('#cancelBalance').onclick = closeModal;
    modal.querySelector('#balanceEditForm').onsubmit = event => {
      event.preventDefault();
      const amount = Number(modal.querySelector('#newBalance').value);
      const reason = modal.querySelector('#balanceReason').value.trim();
      if (!Number.isFinite(amount) || amount < 0 || !reason) return toast('Enter a valid balance and reason');
      if (!db.customers.includes(customer)) return toast('Customer record changed. Reopen and try again.');
      const next = round(amount);
      if (next === current) { closeModal(); return; }
      if (!Array.isArray(db.balanceAdjustments)) db.balanceAdjustments = [];
      db.balanceAdjustments.unshift({ customer: customer[0], previous: numericAmount(customer[4]), balance: next, reason, date: new Date().toISOString() });
      customer[4] = next;
      closeModal(); persist(); toast('Balance updated');
    };
    document.getElementById('modalback').classList.add('open');
    modal.querySelector('#newBalance').focus();
  }
  function addButtons() {
    for (const id of ['creditRows', 'customerRows']) {
      const container = document.getElementById(id);
      if (!container) continue;
      for (const row of container.children) {
        const customer = db.customers.find(c => String(c[0]) === row.firstElementChild?.textContent);
        const target = row.lastElementChild;
        if (!customer || !target || row.querySelector('.edit-balance')) continue;
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'btn edit-balance';
        button.textContent = 'Edit balance'; button.style.margin = '4px';
        button.onclick = () => editBalance(customer);
        target.append(button);
      }
    }
  }
  const previous = renderCustomers;
  renderCustomers = function () { previous(); addButtons(); };
  addButtons();
})();
