(() => {
  const installButtons = () => [...document.querySelectorAll('.pwa-install-button')];
  const style = document.createElement('style');
  style.textContent = `.pwa-install-button{border:1px solid #3b82f6!important;background:#172554!important;color:#eff6ff!important;white-space:nowrap}#syncGate .pwa-install-button{display:block;width:100%;margin-top:12px;padding:11px;border-radius:9px;font:700 13px 'DM Sans',Arial,sans-serif;cursor:pointer}@media(max-width:780px){#topInstallButton{padding:7px 8px;font-size:10px}}@media(display-mode:standalone){.pwa-install-button{display:none!important}}`;
  document.head.appendChild(style);
  let installPrompt = null;
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const updateButtons = () => installButtons().forEach(button => { button.hidden = standalone(); });
  updateButtons();
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; updateButtons(); });
  window.addEventListener('appinstalled', () => { installPrompt = null; updateButtons(); });
  document.addEventListener('click', async event => {
    const button = event.target.closest('.pwa-install-button');
    if (!button) return;
    if (standalone()) return;
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      updateButtons();
      return;
    }
    alert('Android: Chrome ⋮ > Install app / Add to Home screen. iPhone: Share > Add to Home Screen. PC: Chrome/Edge menu > Install O Supplement.');
  });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(error => console.warn('App install support unavailable:', error)));
  }
})();

