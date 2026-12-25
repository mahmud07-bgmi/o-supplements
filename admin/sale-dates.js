(function () {
  'use strict';
  function editDate(sale) {
    const modal = document.getElementById('modal');
    modal.innerHTML = '<div class="modalhead"><h2>Correct sale date</h2><button class="close" type="button">×</button></div><p class="subtext" id="saleDateInfo"></p><form id="saleDateForm"><div class="field"><label for="saleDateInput">Actual sale date</label><input id="saleDateInput" type="date" required></div><p class="subtext">This changes the day and month totals for this invoice. The original date is kept in the correction history.</p><div class="modalfoot"><button type="button" class="btn" id="cancelSaleDate">Cancel</button><button type="submit" class="btn primary">Save date</button></div></form>';
    modal.querySelector('#saleDateInfo').textContent = sale[0] + ' · ' + money(sale[4]) + ' · Current date: ' + sale[2];
    const input = modal.querySelector('#saleDateInput');
    input.value = saleDateKey(sale) || '';
    input.max = storeDateKey();
    modal.querySelector('.close').onclick = modal.querySelector('#cancelSaleDate').onclick = closeModal;
    modal.querySelector('form').onsubmit = event => {
      event.preventDefault();
      if (!input.value || input.value > storeDateKey() || !db.sales.includes(sale)) return;
      if (!Array.isArray(db.saleDateCorrections)) db.saleDateCorrections = [];
      db.saleDateCorrections.unshift({invoice:sale[0], previous:sale[2], date:input.value, correctedAt:new Date().toISOString()});
      sale[2] = input.value;
      closeModal(); persist(); toast('Sale date corrected');
    };
    document.getElementById('modalback').classList.add('open');
  }
  function addDateButtons() {
    for (const id of ['salesRows', 'posSalesRows']) {
      const rows = document.getElementById(id);
      if (!rows) continue;
      for (const row of rows.children) {
        const sale = db.sales.find(s => String(s[0]) === row.firstElementChild?.textContent);
        const cell = row.lastElementChild;
        if (!sale || !cell || row.querySelector('.correct-sale-date')) continue;
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'btn correct-sale-date';
        button.textContent = 'Edit date'; button.style.margin = '4px';
        button.onclick = () => editDate(sale);
        cell.append(button);
        if (!saleDateKey(sale)) {
          const note = document.createElement('small');
          note.textContent = 'Date needed for totals'; note.style.display = 'block';
          cell.append(note);
        }
      }
    }
  }
  const previous = renderSales;
  renderSales = function () { previous(); addDateButtons(); };
  addDateButtons();
  const notice = document.createElement('div');
  notice.className = 'card panel';
  notice.style.marginBottom = '16px';
  document.getElementById('stats').after(notice);
  function updateNotice() {
    const count = db.sales.filter(s => !saleDateKey(s)).length;
    notice.hidden = !count;
    notice.style.display = count ? '' : 'none';
    if (!count) return;
    notice.replaceChildren();
    const label = document.createElement('span');
    label.textContent = count + ' older invoices have no saved date and are excluded from daily and monthly totals. ';
    const button = document.createElement('button');
    button.className = 'btn'; button.textContent = 'Review sale dates';
    button.onclick = () => showPage('sales');
    notice.append(label, button);
  }
  const previousStats = renderStats;
  renderStats = function () { previousStats(); updateNotice(); };
  updateNotice();
  // Refresh totals when an open dashboard crosses midnight in the store timezone.
  let lastDay = storeDateKey();
  function refreshDay() {
    const day = storeDateKey();
    if (day !== lastDay) { lastDay = day; renderDashboard(); }
  }
  setInterval(refreshDay, 30000);
  document.addEventListener('visibilitychange', refreshDay);
})();
