/* Minimal lightbox for product screenshots: click to view the 2x image, Esc / click to close. */
(() => {
  const links = Array.from(document.querySelectorAll('a[data-lightbox]'));
  if (!links.length || typeof HTMLDialogElement === 'undefined') return;

  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', '查看大图');
  dlg.innerHTML = '<button class="lightbox-close" type="button" aria-label="关闭">×</button><img alt="" /><p class="lightbox-cap"></p>';
  document.body.appendChild(dlg);
  const img = dlg.querySelector('img');
  const cap = dlg.querySelector('.lightbox-cap');
  let lastFocus = null;

  const close = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => { img.removeAttribute('src'); lastFocus?.focus(); });
  dlg.addEventListener('click', (e) => { if (e.target !== img) close(); });

  links.forEach((a) => {
    a.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      lastFocus = a;
      const alt = a.querySelector('img')?.alt || '';
      img.src = a.href;
      img.alt = alt;
      cap.textContent = alt;
      dlg.showModal();
    });
  });
})();
