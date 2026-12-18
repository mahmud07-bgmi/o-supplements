(function () {
  'use strict';
  function shareButtons() {
    for (const id of ['creditRows', 'customerRows', 'dues']) {
      const container = document.getElementById(id);
      if (!container) continue;
      for (const row of container.children) {
        const name = id === 'dues' ? row.querySelector('b')?.textContent : row.firstElementChild?.textContent;
        const customer = db.customers.find(c => c[0] === name);
        if (!customer || Number(customer[4]) <= 0 || row.querySelector('.credit-share')) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn credit-share';
        button.textContent = 'WhatsApp udhaar';
        button.style.cssText = 'margin:4px;white-space:nowrap;background:#146c43;color:#fff;border-color:#146c43';
        button.addEventListener('click', () => sendDueWhatsApp(customer[0]));
        const target = id === 'dues' ? row : row.lastElementChild;
        if (target) target.append(button);
      }
    }
  }
  const previousRenderAll = renderAll;
  renderAll = function () { previousRenderAll(); shareButtons(); };
  shareButtons();
})();
