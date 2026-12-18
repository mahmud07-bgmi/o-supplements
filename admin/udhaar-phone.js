(function () {
  'use strict';
  const page = document.getElementById('page-credit');
  if (!page) return;
  const panel = document.createElement('section');
  panel.className = 'card panel';
  panel.style.marginBottom = '18px';
  const heading = document.createElement('h2');
  heading.className = 'rowtitle';
  heading.textContent = 'Add phone to saved udhaar';
  const help = document.createElement('p');
  help.className = 'subtext';
  help.textContent = 'Enter the phone number beside an existing customer. The udhaar amount stays the same.';
  const list = document.createElement('div');
  panel.append(heading, help, list);
  page.querySelector('.card').before(panel);
  function renderPhoneList() {
    list.replaceChildren();
    const customers = db.customers.filter(c => numericAmount(c[4]) > 0);
    if (!customers.length) { list.textContent = 'No outstanding udhaar found.'; return; }
    for (const customer of customers) {
      const form = document.createElement('form');
      form.className = 'field';
      form.style.cssText = 'padding:12px 0;border-bottom:1px solid var(--line);display:flex;flex-wrap:wrap;align-items:center;gap:10px';
      const label = document.createElement('label');
      label.textContent = `${customer[0] || 'Unnamed customer'} · ${money(customer[4])}`;
      label.style.flex = '1 1 150px';
      const input = document.createElement('input');
      input.type = 'tel';
      input.inputMode = 'tel';
      input.placeholder = '10-digit mobile number';
      input.value = customer[1] || '';
      input.required = true;
      input.setAttribute('aria-label', `Phone for ${customer[0] || 'unnamed customer'}`);
      input.style.flex = '1 1 150px';
      const save = document.createElement('button');
      save.type = 'submit';
      save.className = 'btn primary';
      save.textContent = 'Save number';
      form.append(label, input, save);
      form.addEventListener('submit', event => {
        event.preventDefault();
        let digits = input.value.replace(/\D/g, '');
        if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
        if (!/^[6-9]\d{9}$/.test(digits)) return toast('Enter a valid 10-digit mobile number');
        customer[1] = digits;
        persist();
        toast('Phone number saved');
      });
      list.append(form);
    }
  }
  const previous = renderCustomers;
  renderCustomers = function () { previous(); renderPhoneList(); };
  renderPhoneList();
})();
