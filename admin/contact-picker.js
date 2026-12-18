(function () {
  'use strict';
  function normalizePhone(value) {
    let digits = String(value || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    return /^\d{10}$/.test(digits) ? digits : '';
  }
  function attach(nameId, phoneId, beforeId) {
    const name = document.getElementById(nameId);
    const phone = document.getElementById(phoneId);
    const before = document.getElementById(beforeId);
    if (!name || !phone || !before) return;
    const wrap = document.createElement('div');
    wrap.style.marginBottom = '12px';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.textContent = 'Choose from phone contacts';
    const hint = document.createElement('small');
    hint.style.display = 'block';
    hint.setAttribute('role', 'status');
    wrap.append(button, hint);
    before.before(wrap);
    button.addEventListener('click', async () => {
      if (!navigator.contacts?.select || !window.isSecureContext) {
        hint.textContent = 'Contact picker is unavailable here. Enter the name and number manually.';
        return;
      }
      try {
        const contacts = await navigator.contacts.select(['name', 'tel'], { multiple: false });
        if (!contacts.length) return;
        const contact = contacts[0];
        const selectedName = (contact.name || []).find(Boolean) || '';
        const selectedPhone = (contact.tel || []).map(normalizePhone).find(Boolean) || '';
        if (selectedName) name.value = selectedName;
        if (selectedPhone) phone.value = selectedPhone;
        name.dispatchEvent(new Event('input', { bubbles: true }));
        phone.dispatchEvent(new Event('input', { bubbles: true }));
        hint.textContent = selectedPhone ? 'Contact filled. Review before saving.' : 'Name filled. Enter a 10-digit phone number manually.';
      } catch (error) {
        if (error.name !== 'AbortError') hint.textContent = 'Could not open contacts. Enter details manually.';
      }
    });
  }
  attach('manualCreditName', 'manualCreditPhone', 'manualCreditName');
  attach('newCustomerName', 'newCustomerPhone', 'newCustomerName');
})();
