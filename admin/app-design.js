(function () {
  'use strict';
  const icons = {
    dashboard:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    products:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 5v8l9 5 9-5V8M12 13v8"/>',
    categories:'<path d="M4 5h7l3 3h6v11H4z"/>',
    inventory:'<path d="M3 8h18v13H3zM2 3h20v5H2zM9 12h6"/>',
    pos:'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2zM8 8h8M8 12h8"/>',
    purchases:'<path d="M3 6h12v11H3zM15 10h4l3 4v3h-7z"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
    customers:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    suppliers:'<circle cx="9" cy="8" r="3"/><path d="M2 20a7 7 0 0 1 14 0M16 5a3 3 0 0 1 0 6M18 14a6 6 0 0 1 4 6"/>',
    credit:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h5"/>',
    expenses:'<path d="M4 6h15v14H4zM4 6l13-3v3M15 11h6v5h-6z"/>',
    reports:'<path d="M4 20h17M7 16v-5M12 16V5M17 16V8"/>',
    settings:'<circle cx="12" cy="12" r="4"/><path d="m9 3 1 3h4l1-3 4 3-2 3 2 3 3 1-2 5-3-1-3 2-1 3-5-2v-3l-3-2-3 1-1-5 3-1 2-3-1-3z"/>'
  };
  for (const button of document.querySelectorAll('#nav button[data-page], .mobile-dock button[data-page]')) {
    const icon = button.querySelector('.ico, b');
    if (!icon || !icons[button.dataset.page]) continue;
    icon.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[button.dataset.page]}</svg>`;
  }
  const welcome = document.querySelector('#page-dashboard .welcome');
  if (welcome) welcome.classList.add('dashboard-welcome');
  const stats = document.getElementById('stats');
  if (stats) {
    const intro = document.createElement('section');
    intro.className = 'app-intro';
    intro.innerHTML = '<div><div class="intro-label">O Supplement · Store workspace</div><h2>Store overview</h2><p>Sales, stock and customer balances in one place.</p></div><button class="btn primary" type="button">＋ New sale</button>';
    intro.querySelector('button').onclick = () => showPage('pos');
    const shortcuts = document.createElement('div');
    shortcuts.className = 'app-shortcuts';
    for (const [page, label, symbol] of [['pos','New sale','＋'],['credit','Udhaar','₹'],['inventory','Stock','▤'],['customers','Customers','♙']]) {
      const button = document.createElement('button');
      button.type = 'button';
      const icon = document.createElement('b');
      icon.textContent = symbol;
      button.append(icon, document.createTextNode(label));
      button.onclick = () => showPage(page);
      shortcuts.append(button);
    }
    stats.before(intro, shortcuts);
  }
})();
