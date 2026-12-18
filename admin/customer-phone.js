(function () {
  'use strict';
  const page = document.getElementById('page-customers');
  if (!page) return;
  const panel = document.createElement('section');
  panel.className = 'card panel';
  panel.style.marginBottom = '18px';
  panel.innerHTML = `<h2 class="rowtitle">Add or edit customer number</h2>
    <p class="subtext">Select an existing customer and save their mobile number.</p>
    <form id="customerPhoneForm"><div class="formrow">
    <div class="field"><label for="phoneCustomer">Customer</label><select id="phoneCustomer" required></select></div>
    <div class="field"><label for="phoneNumber">Mobile number</label><input id="phoneNumber" type="tel" inputmode="tel" placeholder="10-digit mobile number" required></div>
    </div><button type="submit" class="btn primary">Save number</button></form>`;
  page.querySelector('.grid').before(panel);
  const select = document.getElementById('phoneCustomer');
  const phone = document.getElementById('phoneNumber');
  function populate() {
    const selected = select.value;
    select.replaceChildren(new Option('Select customer', ''));
    db.customers.forEach((c, i) => select.add(new Option(c[0], String(i))));
    if ([...select.options].some(option => option.value === selected)) select.value = selected;
  }
  select.addEventListener('change', () => { phone.value = select.value === '' ? '' : db.customers[Number(select.value)]?.[1] || ''; });
  document.getElementById('customerPhoneForm').addEventListener('submit', event => {
    event.preventDefault();
    const customer = select.value === '' ? null : db.customers[Number(select.value)];
    let digits = phone.value.replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    if (!customer || !/^[6-9]\d{9}$/.test(digits)) return toast('Select a customer and enter a valid 10-digit mobile number');
    customer[1] = digits;
    persist();
    phone.value = digits;
    toast('Customer number saved');
  });
  const previous = renderCustomers;
  renderCustomers = function () { previous(); populate(); };
  populate();
})();
