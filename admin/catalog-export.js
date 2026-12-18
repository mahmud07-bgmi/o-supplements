(function () {
  'use strict';
  const page = document.getElementById('page-products');
  if (!page) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn';
  button.textContent = 'Export shop catalogue';
  page.querySelector('.toolbar').append(button);
  button.onclick = () => {
    const catalogue = {
      updatedAt: new Date().toISOString(),
      products: db.products.filter(p => String(p[0] || '').trim()).map(p => ({
        name: String(p[0]),
        category: String(p[1] || 'Supplements'),
        price: numericAmount(p[3]),
        stock: Math.max(0, Number(p[4]) || 0),
        image: String(p[6] || '').startsWith('data:image/') ? p[6] : ''
      }))
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(catalogue, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'catalog.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Catalogue downloaded. Upload catalog.json to the website repository root to publish.');
  };
})();
