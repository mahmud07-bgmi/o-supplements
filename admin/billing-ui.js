(function () {
  'use strict';
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const css = document.createElement('style');
  css.textContent = `
    .bill-sheet{background:#fff;color:#15233b;border-radius:14px;overflow:hidden;border:1px solid #dbe4f0;font:14px Arial,sans-serif}
    .bill-banner{background:#12284c;color:white;padding:24px;display:flex;justify-content:space-between;gap:16px;align-items:center}
    .bill-brand{font-size:23px;font-weight:800;letter-spacing:1px}.bill-caption{font-size:10px;letter-spacing:2px;color:#a9c7ff;margin-top:5px}
    .bill-body{padding:22px}.bill-meta{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;padding-bottom:18px;border-bottom:1px solid #dbe4f0}
    .bill-label{font-size:10px;font-weight:bold;letter-spacing:1px;color:#526784;text-transform:uppercase;margin-bottom:5px}.bill-items{width:100%;border-collapse:collapse;margin:18px 0}
    .bill-items th,.bill-items td{padding:10px 5px;text-align:left;border-bottom:1px solid #e1e8f1}.bill-items th{font-size:10px;color:#526784;background:#f1f5fb;text-transform:uppercase}
    .bill-items th:last-child,.bill-items td:last-child{text-align:right}.bill-summary{margin-left:auto;max-width:280px}.bill-line{display:flex;justify-content:space-between;padding:7px 0;gap:12px}
    .bill-total{background:#eaf1ff;color:#153c82;padding:12px;border-radius:8px;font-weight:800;font-size:17px}.bill-foot{text-align:center;padding:15px;border-top:1px solid #dbe4f0;color:#526784;font-size:12px;line-height:1.6}
    .bill-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}.bill-actions button{cursor:pointer}
  `;
  document.head.append(css);
  const upiId = '8724811023@ptsbi';
  const dueAmount = sale => Math.max(0, Math.round((Number(sale[4]) - Number(sale[5])) * 100) / 100);
  const qrUrl = new URL('upi-qr.jpeg', document.baseURI).href;
  function paymentLink(sale) {
    const params = new URLSearchParams({ pa: upiId, pn: 'O SUPPLEMENT', am: dueAmount(sale).toFixed(2), cu: 'INR', tn: 'Invoice ' + String(sale[0]) });
    return 'upi://pay?' + params.toString();
  }
  function paymentSection(sale) {
    if (dueAmount(sale) <= 0) return '';
    return `<div style="margin-top:18px;padding:16px;border:1px solid #dbe4f0;border-radius:12px;text-align:center"><b>Pay outstanding amount</b><br><img src="${escapeHtml(qrUrl)}" alt="O Supplement UPI payment QR" style="display:block;width:180px;max-width:100%;height:auto;margin:12px auto"><small>UPI ID · ${upiId}</small><div style="margin-top:10px">${money(dueAmount(sale))} due</div></div>`;
  }
  function sheet(sale) {
    const items = Array.isArray(sale[8]) ? sale[8] : [];
    const rows = items.length ? `<table class="bill-items"><thead><tr><th>Product</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${items.map(item => `<tr><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.quantity)}</td><td>${money(item.rate)}</td><td>${money(item.total)}</td></tr>`).join('')}</tbody></table>` : '<p>Item details were not recorded for this invoice.</p>';
    return `<div class="bill-sheet"><div class="bill-banner"><div><div class="bill-brand">O SUPPLEMENT</div><div class="bill-caption">GYM NUTRITION & SUPPLEMENTS</div></div><b>INVOICE</b></div><div class="bill-body"><div class="bill-meta"><div><div class="bill-label">Billed to</div><b>${escapeHtml(sale[1])}</b></div><div><div class="bill-label">Invoice</div><b>${escapeHtml(sale[0])}</b></div><div><div class="bill-label">Date</div>${escapeHtml(displaySaleDate(sale[2]))}</div><div><div class="bill-label">Payment</div>${escapeHtml(sale[3])}</div></div>${rows}<div class="bill-summary">${Number(sale[9]) > 0 ? `<div class="bill-line"><span>Discount</span><b>${money(sale[9])}</b></div>` : ''}<div class="bill-line bill-total"><span>Total</span><span>${money(sale[4])}</span></div><div class="bill-line"><span>Paid</span><b>${money(sale[5])}</b></div><div class="bill-line"><span>Due</span><b>${money(Math.max(0, sale[4]-sale[5]))}</b></div></div></div><div class="bill-foot"><b>Thank you for shopping with us!</b><br>Dhantola Bazar, Bongaigaon, Assam · 87248 11023</div></div>`;
  }
  function invoiceMessage(s) {
    return `O SUPPLEMENT\nInvoice ${s[0]}\nCustomer: ${s[1]}\nDate: ${displaySaleDate(s[2])}\nPayment: ${s[3]}\n\n${invoiceItemsText(s)}\n${Number(s[9]) > 0 ? 'Discount: '+money(s[9])+'\n' : ''}\nTotal: ${money(s[4])}\nPaid: ${money(s[5])}\nDue: ${money(Math.max(0,s[4]-s[5]))}\nThank you!\n87248 11023`;
  }
  function whatsapp(phone, message, amount = 0, reference = 'O Supplement') {
    if (Number(amount) > 0) {
      const params = new URLSearchParams({ pa: upiId, pn: 'O SUPPLEMENT', am: Number(amount).toFixed(2), cu: 'INR', tn: reference });
      message += '\n\n*Payment details*\nUPI ID: ' + upiId + '\nPay via UPI: upi://pay?' + params.toString();
    }
    let digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 10) digits = '91' + digits;
    if (!/^91[6-9]\d{9}$/.test(digits)) return toast('Add a valid 10-digit customer mobile number first');
    window.open('https://wa.me/'+digits+'?text='+encodeURIComponent(message), '_blank', 'noopener');
    toast('WhatsApp message opened for review');
  }
  window.invoice = function (i) {
    const s = db.sales[i];
    if (!s) return;
    el('modal').innerHTML = `<div class="modalhead"><h2>Invoice ${escapeHtml(s[0])}</h2><button class="close" onclick="closeModal()">×</button></div>${sheet(s)}${paymentSection(s)}<div class="bill-actions"><button class="btn" onclick="printInvoice(${i})">Print / Save PDF</button><button class="btn" id="billShare">Share invoice</button><button class="btn primary" id="billWhatsApp">WhatsApp</button>${dueAmount(s) > 0 ? '<button class="btn primary" id="billPay">Pay via UPI</button>' : ''}</div>`;
    if (el('billPay')) el('billPay').onclick = () => { window.location.href = paymentLink(s); };
    el('billShare').onclick = () => navigator.share ? navigator.share({title:'O Supplement invoice',text:invoiceMessage(s)}).catch(()=>{}) : navigator.clipboard?.writeText(invoiceMessage(s)).then(()=>toast('Invoice copied')).catch(()=>toast('Sharing unavailable'));
    el('billWhatsApp').onclick = () => sendWhatsApp(i);
    el('modalback').classList.add('open');
  };
  window.printInvoice = function (i) {
    const s = db.sales[i];
    if (!s) return;
    const win = window.open('', '_blank', 'width=680,height=800');
    if (!win) return toast('Allow pop-ups to print or save PDF');
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(s[0])} O Supplement</title><style>body{margin:24px;font-family:Arial,sans-serif}${css.textContent}@media print{body{margin:0}.bill-banner,.bill-total{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body>${sheet(s)}${paymentSection(s)}</body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };
  window.sendWhatsApp = function (i) {
    const s = db.sales[i];
    if (!s) return;
    const customer = db.customers.find(c => c[0] === s[1]);
    whatsapp(customer?.[1], invoiceMessage(s), dueAmount(s), 'Invoice ' + s[0]);
  };
  window.sendDueWhatsApp = function (name) {
    const c = db.customers.find(row => row[0] === name);
    if (!c || Number(c[4]) <= 0) return toast('No outstanding due found');
    const entries = (Array.isArray(db.manualCredits) ? db.manualCredits : []).filter(entry => entry.name === name);
    const message = [
      '*O SUPPLEMENT*',
      'Gym Nutrition & Supplements',
      '',
      `Dear ${c[0]},`,
      '',
      'Aapke account ka payment reminder hai.',
      '',
      `*Total baki: ${money(c[4])}*`,
      ...(entries.length ? ['', '*Purane udhaar ki details*', ...entries.map(e => `• ${e.date} — ${money(e.amount)}${e.note ? ' ('+e.note+')' : ''}`)] : []),
      '',
      'Jab aapko suvidha ho, kripya baki payment kar dijiye. Agar payment ho chuka hai, toh is reminder ko ignore karein aur humein bata dein.',
      '',
      'Shukriya!',
      '*O SUPPLEMENT*',
      'Dhantola Bazar, Assam',
      'Contact: 87248 11023'
    ].join('\n');
    whatsapp(c[1], message, c[4], 'O Supplement udhaar');
  };
})();
