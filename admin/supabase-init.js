/* O Supplement shared cloud storage. The publishable key is intended for browser use;
   access is restricted by Supabase Auth and row-level security in schema.sql. */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://thimswkykpgpbzrrqdft.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_dJwNDlHxJvdTHa6s1IsMqA_5B6R5JF_';
  const SAVE_DELAY_MS = 450;
  const REDIRECT_URL = `${location.origin}${location.pathname}`;
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  const gateStyle = document.createElement('style');
  gateStyle.textContent = `
    #syncGate{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:20px;background:#080d16;color:#f8fafc;font-family:'DM Sans',Arial,sans-serif}
    #syncGate[hidden]{display:none}#syncGate .gatecard{width:min(430px,100%);padding:28px;border:1px solid #273449;border-radius:18px;background:#101827;box-shadow:0 24px 80px #0008}
    #syncGate .gatebrand{display:flex;align-items:center;gap:13px;margin-bottom:22px}#syncGate .gatebadge{width:44px;height:44px;border-radius:13px;display:grid;place-items:center;background:#2563eb;font-weight:800;font-size:20px}
    #syncGate h1{margin:0;font-size:23px}#syncGate p{color:#cbd5e1;line-height:1.55;margin:8px 0 20px}#syncGate label{display:block;margin:14px 0 6px;font-size:12px;font-weight:700;color:#e2e8f0}
    #syncGate input{width:100%;padding:12px 13px;border:1px solid #334155;border-radius:9px;background:#080d16;color:#fff;outline:none}#syncGate input:focus{border-color:#60a5fa;box-shadow:0 0 0 3px #1d4ed833}
    #syncGate .gatebuttons{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}#syncGate button{padding:12px 14px;border:1px solid #334155;border-radius:9px;background:#172033;color:#f8fafc;font:700 13px inherit;cursor:pointer}
    #syncGate button.primary{border-color:#2563eb;background:#2563eb}#syncGate button:disabled{opacity:.6;cursor:wait}#syncStatus{min-height:20px;margin:14px 0 0!important;font-size:12px;color:#bfdbfe!important}
    #cloudLogout{padding:8px 10px!important;font-size:11px!important}@media(max-width:520px){#cloudLogout{padding:7px!important}.profile{margin-left:0}}
  `;
  document.head.appendChild(gateStyle);

  const gate = document.createElement('section');
  gate.id = 'syncGate';
  gate.innerHTML = `
    <div class="gatecard">
      <div class="gatebrand"><div class="gatebadge">O</div><div><h1>O SUPPLEMENT</h1><small>Secure store sign in</small></div></div>
      <p>Sign in with the same account on your computer and phone to see the same store records.</p>
      <label for="syncEmail">Email</label><input id="syncEmail" type="email" autocomplete="username" placeholder="you@example.com">
      <label for="syncPassword">Password</label><input id="syncPassword" type="password" autocomplete="current-password" placeholder="Your account password">
      <div class="gatebuttons"><button id="syncSignIn" class="primary">Sign in</button><button id="syncSignUp">Create account</button></div>
      <button type="button" class="pwa-install-button" id="gateInstallButton">⇩ Install app on this device</button>
      <p id="syncStatus" role="status" aria-live="polite">Use one account on both devices.</p>
    </div>`;
  document.body.appendChild(gate);

  const app = document.querySelector('.app');
  app.style.display = 'none';
  let cloudUser = null;
  let cloudReady = false;
  let pendingSave = 0;
  let lastLocalEdit = 0;
  let activeLoadId = '';
  let liveChannel = null;
  const status = document.getElementById('syncStatus');
  const signInButton = document.getElementById('syncSignIn');
  const signUpButton = document.getElementById('syncSignUp');

  function showStatus(message) { status.textContent = message; }
  function normalize(data) {
    const value = data && typeof data === 'object' ? data : {};
    const clean = { ...structuredClone(initial), ...value };
    for (const key of Object.keys(initial)) if (!Array.isArray(clean[key])) clean[key] = [];
    clean.products.forEach(product => {
      if (!String(product[6] || '').startsWith('data:image/')) product[6] = '';
    });
    return clean;
  }

  async function loadUser(user) {
    if (!user || !user.id || (cloudReady && cloudUser?.id === user.id) || activeLoadId === user.id) return;
    activeLoadId = user.id;
    cloudReady = false;
    showStatus('Loading your shared store records…');
    try {
      const { data, error } = await client.from('store_state').select('payload').eq('owner_id', user.id).maybeSingle();
      if (error) throw error;
      let payload = data?.payload || initial;
             // One-time clean start: retain catalogue and stock, clear transactions and balances.
            const freshStartMarker = '__freshStartTransactionsClearedV2';
      if (data && !payload[freshStartMarker]) {
        payload = { ...payload, sales: [], purchases: [], expenses: [] };
        for (const customer of (Array.isArray(payload.customers) ? payload.customers : [])) { customer[2] = 0; customer[3] = 0; customer[4] = 0; }
        for (const supplier of (Array.isArray(payload.suppliers) ? payload.suppliers : [])) supplier[3] = '₹0';
        payload[freshStartMarker] = true;
        const { error: freshStartError } = await client.from('store_state').update({ payload, updated_at: new Date().toISOString() }).eq('owner_id', user.id);
        if (freshStartError) throw freshStartError;
      }
      let clearedPurchases = false;
      if (data && !payload.__purchasesZeroedV2) {
        payload = { ...payload, purchases: [], __purchasesZeroedV2: true };
        const { error: resetPurchasesError } = await client.from('store_state').update({ payload, updated_at: new Date().toISOString() }).eq('owner_id', user.id);
        if (resetPurchasesError) throw resetPurchasesError;
        clearedPurchases = true;
      }
      let correctedSales = false;
      const correctionMarker = '__invoiceCorrectionInv1045Inv1044V1';
      if (data && !payload[correctionMarker]) {
        const records = Array.isArray(payload.sales) ? payload.sales : [];
        const recentSale = records.find(sale => sale?.[0] === 'INV-1045' && sale?.[1] === 'Alpino Guwahati');
        const olderSale = records.find(sale => sale?.[0] === 'INV-1044' && sale?.[1] === 'Alpino Guwahati');
        const catalog = Array.isArray(payload.products) ? payload.products : [];
        const oats = catalog.find(product => product?.[0] === 'Alpino Chocolate Oats 1Kg');
        const restorableItems = recentSale && Array.isArray(recentSale[8])
          ? recentSale[8].map(item => ({ item, product: catalog.find(product => product?.[0] === item?.name) }))
          : [];
        if (recentSale && olderSale && oats && recentSale !== olderSale && restorableItems.length && restorableItems.every(entry => entry.product && Number(entry.item.quantity) > 0)) {
          for (const { item, product } of restorableItems) product[4] = Number(product[4] || 0) + Number(item.quantity);
          const customer = (Array.isArray(payload.customers) ? payload.customers : []).find(record => record?.[0] === recentSale[1]);
          if (customer) {
            customer[2] = Math.max(0, Number(customer[2] || 0) - Number(recentSale[4] || 0));
            customer[3] = Math.max(0, Number(customer[3] || 0) - Number(recentSale[5] || 0));
            customer[4] = Math.max(0, Number(customer[4] || 0) - (Number(recentSale[4] || 0) - Number(recentSale[5] || 0)));
          }
          payload.sales = records.filter(sale => sale !== recentSale);
          const items = Array.isArray(olderSale[8]) ? olderSale[8] : [];
          const existingItem = items.find(item => item?.name === oats[0]);
          if (existingItem) {
            existingItem.quantity = 1;
            existingItem.rate = Number(String(oats[3] || '').replace(/[^\d.-]/g, '')) || 0;
            existingItem.total = existingItem.rate;
          } else {
            items.push({ name: oats[0], quantity: 1, rate: Number(String(oats[3] || '').replace(/[^\d.-]/g, '')) || 0, total: Number(String(oats[3] || '').replace(/[^\d.-]/g, '')) || 0 });
          }
          olderSale[8] = items;
          olderSale[7] = items.reduce((sum, item) => {
            const product = catalog.find(entry => entry?.[0] === item.name);
            const buy = Number(String(product?.[2] || '').replace(/[^\d.-]/g, '')) || 0;
            return sum + (Number(item.rate || 0) - buy) * Number(item.quantity || 0);
          }, 0) - Number(olderSale[9] || 0);
          olderSale[9] = Number(olderSale[9] || 0);
          payload[correctionMarker] = true;
          const { error: correctionError } = await client.from('store_state').update({ payload, updated_at: new Date().toISOString() }).eq('owner_id', user.id);
          if (correctionError) throw correctionError;
          correctedSales = true;
        }
      }      cloudUser = user;
      db = normalize(payload);
      localStorage.setItem('oSupplementDB_v4', JSON.stringify(db));
      renderAll();
      app.style.display = '';
      gate.hidden = true;
      cloudReady = true;
      showStatus('Connected');
      installRealtime(user);
      toast(correctedSales ? 'INV-1045 removed · INV-1044 items and profit updated' : clearedPurchases ? 'Purchase records cleared' : data ? 'Cloud records loaded' : 'Cloud database connected · start with an empty store');
    } catch (error) {
      cloudUser = null;
      cloudReady = false;
      app.style.display = 'none';
      gate.hidden = false;
      showStatus('Database connection problem: ' + (error.message || 'please try again'));
    } finally {
      activeLoadId = '';
    }
  }

  function installRealtime(user) {
    if (liveChannel) client.removeChannel(liveChannel);
    liveChannel = client.channel('o-supplement-store-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_state', filter: 'owner_id=eq.' + user.id }, event => {
        if (event.eventType === 'DELETE' || !event.new?.payload || Date.now() - lastLocalEdit < 1200) return;
        db = normalize(event.new.payload);
        localStorage.setItem('oSupplementDB_v4', JSON.stringify(db));
        renderAll();
        if (document.querySelector('.page.active')?.id === 'page-pos') renderPOS();
      })
      .subscribe();
  }

  function lockApp() {
    cloudUser = null;
    cloudReady = false;
    activeLoadId = '';
    window.clearTimeout(pendingSave);
    if (liveChannel) client.removeChannel(liveChannel);
    liveChannel = null;
    app.style.display = 'none';
    gate.hidden = false;
    showStatus('Use one account on both devices.');
  }

  async function signIn() {
    const email = document.getElementById('syncEmail').value.trim();
    const password = document.getElementById('syncPassword').value;
    if (!email || !password) return showStatus('Enter your email and password.');
    signInButton.disabled = true;
    signUpButton.disabled = true;
    showStatus('Signing in…');
    try {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await loadUser(data.user);
    } catch (error) { showStatus(error.message || 'Sign in failed.'); }
    finally { signInButton.disabled = false; signUpButton.disabled = false; }
  }

  async function signUp() {
    const email = document.getElementById('syncEmail').value.trim();
    const password = document.getElementById('syncPassword').value;
    if (!email || !password) return showStatus('Enter your email and choose a password.');
    if (password.length < 8) return showStatus('Use a password with at least 8 characters.');
    signInButton.disabled = true;
    signUpButton.disabled = true;
    showStatus('Creating your account…');
    try {
      const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: REDIRECT_URL } });
      if (error) throw error;
      if (data.session && data.user) await loadUser(data.user);
      else showStatus('Account created. Confirm the email Supabase sent, then sign in here.');
    } catch (error) { showStatus(error.message || 'Account creation failed.'); }
    finally { signInButton.disabled = false; signUpButton.disabled = false; }
  }

  document.getElementById('syncSignIn').addEventListener('click', signIn);
  document.getElementById('syncSignUp').addEventListener('click', signUp);
  document.getElementById('syncPassword').addEventListener('keydown', event => { if (event.key === 'Enter') signIn(); });

  const profile = document.querySelector('.profile');
  if (profile && !document.getElementById('cloudLogout')) {
    const logout = document.createElement('button');
    logout.id = 'cloudLogout';
    logout.className = 'btn';
    logout.type = 'button';
    logout.textContent = 'Log out';
    logout.title = 'Sign out of this device';
    logout.addEventListener('click', async () => {
      showStatus('Signing out…');
      const { error } = await client.auth.signOut();
      if (error) toast('Sign out failed: ' + error.message);
      else lockApp();
    });
    profile.after(logout);
  }

  persist = function () {
    localStorage.setItem('oSupplementDB_v4', JSON.stringify(db));
    renderAll();
    if (!cloudUser || !cloudReady) return;
    lastLocalEdit = Date.now();
    window.clearTimeout(pendingSave);
    pendingSave = window.setTimeout(async () => {
      const ownerId = cloudUser?.id;
      if (!ownerId || !cloudReady) return;
      const { error } = await client.from('store_state').upsert({ owner_id: ownerId, payload: db, updated_at: new Date().toISOString() }, { onConflict: 'owner_id' });
      if (error && cloudUser?.id === ownerId) toast('Cloud save failed: ' + error.message);
    }, SAVE_DELAY_MS);
  };

  client.auth.onAuthStateChange((event, session) => {
    window.setTimeout(() => {
      if (session?.user) void loadUser(session.user);
      else if (event === 'SIGNED_OUT') lockApp();
    }, 0);
  });

  client.auth.getSession().then(({ data, error }) => {
    if (error) showStatus('Could not check your sign-in: ' + error.message);
    else if (data.session?.user) void loadUser(data.session.user);
    else { gate.hidden = false; app.style.display = 'none'; }
  });
})();

