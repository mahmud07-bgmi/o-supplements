(function () {
  'use strict';
  const page = document.getElementById('page-credit');
  if (!page) return;
  const panel = document.createElement('div');
  panel.className = 'card panel';
  panel.style.marginBottom = '18px';
  panel.innerHTML = `<h2 class="rowtitle">Add previous udhaar</h2>
    <p class="subtext">Add an unpaid balance from before this app. Stock and sales totals stay the same.</p>
    <form id="manualCreditForm">
      <div class="formrow"><div class="field"><label for="manualCreditName">Customer name</label><input id="manualCreditName" list="manualCreditNames" required maxlength="120" autocomplete="off"><datalist id="manualCreditNames"></datalist></div>
      <div class="field"><label for="manualCreditPhone">Phone (optional)</label><input id="manualCreditPhone" type="tel" maxlength="16"></div></div>
      <div class="formrow"><div class="field"><label for="manualCreditAmount">Udhaar amount (₹)</label><input id="manualCreditAmount" type="number" min="0.01" step="0.01" required></div>
      <div class="field"><label for="manualCreditDate">Original date</label><input id="manualCreditDate" type="date" required></div></div>
      <div class="field"><label for="manualCreditNote">Note (optional)</label><input id="manualCreditNote" maxlength="250" placeholder="e.g. Previous purchase"></div>
      <button type="submit" class="btn primary">＋ Add udhaar</button>
    </form><div style="margin-top:18px"><h2 class="rowtitle">Manually added balances</h2><div id="manualCreditHistory"></div></div>`;
  page.querySelector('.card').before(panel);
  const field = id => document.getElementById('manualCredit' + id);
  const dateField = field('Date');
  const today = new Date();
  dateField.value = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
  function refreshHistory() {
    const list = field('Names');
    list.replaceChildren();
    for (const customer of db.customers) {
      const option = document.createElement('option');
      option.value = customer[0];
      list.append(option);
    }
    const history = field('History');
    history.replaceChildren();
    const entries = Array.isArray(db.manualCredits) ? db.manualCredits : [];
    if (!entries.length) { history.textContent = 'No previous udhaar added yet.'; return; }
    for (const entry of entries) {
      const row = document.createElement('div');
      row.className = 'dueitem';
      row.textContent = `${entry.name} · ${money(entry.amount)} · ${entry.date}${entry.note ? ' · ' + entry.note : ''}`;
      history.append(row);
    }
  }
  document.getElementById('manualCreditForm').addEventListener('submit', event => {
    event.preventDefault();
    const name = field('Name').value.trim();
    const phone = field('Phone').value.trim();
    const amount = Number(field('Amount').value);
    if (!name || !Number.isFinite(amount) || amount <= 0) return toast('Enter a customer name and positive amount');
    if (phone && !/^\d{10}$/.test(phone.replace(/[\s-]/g, ''))) return toast('Enter a 10-digit phone number');
    let customer = db.customers.find(row => String(row[0]).trim().toLowerCase() === name.toLowerCase());
    if (!customer) {
      customer = [name, phone, 0, 0, 0, ''];
      db.customers.push(customer);
    } else if (phone && !customer[1]) customer[1] = phone;
    customer[4] = Math.round((numericAmount(customer[4]) + amount) * 100) / 100;
    if (!Array.isArray(db.manualCredits)) db.manualCredits = [];
    db.manualCredits.unshift({ name: customer[0], amount, date: dateField.value, note: field('Note').value.trim() });
    field('Name').value = ''; field('Phone').value = ''; field('Amount').value = ''; field('Note').value = '';
    persist();
    refreshHistory();
    toast('Previous udhaar added');
  });
  const originalRenderCustomers = renderCustomers;
  renderCustomers = function () { originalRenderCustomers(); refreshHistory(); };
  refreshHistory();
})();
