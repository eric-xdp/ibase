/*
 * Ibase client downloads — single source of truth for every download link on the site.
 * Packages are published to the public GitHub Releases of eric-xdp/ibase (Windows only for now).
 * - href:      page users land on (defaults to the latest release page)
 * - directUrl: optional direct installer URL; when set it is used instead of href
 * - enabled:   false renders the item as a non-clickable "badge" entry (e.g. 即将推出)
 */
window.IBASE_DOWNLOADS = {
  // Where the left half of the split button ("查看下载指南") points on the home page.
  guideHref: './index.html#download-guide',
  items: [
    {
      id: 'win-x64',
      label: 'Windows x64',
      detail: '安装版',
      href: 'https://github.com/eric-xdp/ibase/releases/latest',
      directUrl: '',
      enabled: true,
      badge: ''
    },
    {
      id: 'mac-arm64',
      label: 'macOS Apple 芯片',
      detail: 'ARM64 · DMG',
      href: '',
      directUrl: '',
      enabled: false,
      badge: '即将推出'
    },
    {
      id: 'mac-x64',
      label: 'macOS Intel 芯片',
      detail: 'x86_64 · DMG',
      href: '',
      directUrl: '',
      enabled: false,
      badge: '即将推出'
    }
  ]
};

/* Split-button dropdown behaviour (keyboard + outside click + touch). */
(() => {
  const cfg = window.IBASE_DOWNLOADS;
  if (!cfg) return;
  const roots = Array.from(document.querySelectorAll('[data-dl]'));
  if (!roots.length) return;

  const close = (root, focusToggle) => {
    const toggle = root.querySelector('.dl-toggle');
    const menu = root.querySelector('.dl-menu');
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    root.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    if (focusToggle) toggle.focus();
  };
  const closeAll = (except) => roots.forEach((r) => { if (r !== except) close(r, false); });

  roots.forEach((root, ri) => {
    const toggle = root.querySelector('.dl-toggle');
    const menu = root.querySelector('.dl-menu');
    if (!toggle || !menu) return;
    if (!menu.id) menu.id = `dl-menu-${ri}`;
    toggle.setAttribute('aria-controls', menu.id);

    // main link bound to a specific platform (e.g. "下载 Windows 版")
    const mainLink = root.querySelector('.dl-main[data-dl-main]');
    if (mainLink) {
      const bound = cfg.items.find((x) => x.id === mainLink.dataset.dlMain);
      const bUrl = bound && (bound.directUrl || bound.href);
      if (bound && bound.enabled && bUrl) mainLink.href = bUrl;
    } else {
      const guide = root.querySelector('.dl-main');
      // keep in-page anchor on the home page; elsewhere use the configured guide URL
      if (guide && !document.getElementById('download-guide') && cfg.guideHref) guide.href = cfg.guideHref;
    }

    // render items
    menu.innerHTML = '';
    cfg.items.forEach((it) => {
      const url = it.directUrl || it.href;
      const on = !!(it.enabled && url);
      const el = document.createElement(on ? 'a' : 'div');
      el.className = 'dl-item' + (on ? '' : ' is-disabled');
      el.setAttribute('role', 'menuitem');
      el.tabIndex = -1;
      if (on) {
        el.href = url;
        el.target = '_blank';
        el.rel = 'noreferrer';
      } else {
        el.setAttribute('aria-disabled', 'true');
      }
      const main = document.createElement('span');
      main.className = 'dl-item-main';
      const label = document.createElement('strong');
      label.textContent = it.label;
      const detail = document.createElement('small');
      detail.textContent = it.detail;
      main.append(label, detail);
      el.append(main);
      if (!on && it.badge) {
        const b = document.createElement('span');
        b.className = 'dl-badge';
        b.textContent = it.badge;
        el.append(b);
      }
      el.addEventListener('click', (e) => {
        if (!on) { e.preventDefault(); return; }
        close(root, false);
      });
      menu.append(el);
    });

    const items = () => Array.from(menu.querySelectorAll('.dl-item'));
    const focusAt = (i) => {
      const list = items();
      if (!list.length) return;
      list[(i + list.length) % list.length].focus();
    };
    const firstEnabled = () => Math.max(0, items().findIndex((x) => !x.classList.contains('is-disabled')));

    const open = (focusIndex) => {
      closeAll(root);
      menu.hidden = false;
      root.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      if (typeof focusIndex === 'number') focusAt(focusIndex);
    };

    toggle.addEventListener('click', () => {
      if (menu.hidden) open(); else close(root, false);
    });
    toggle.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(firstEnabled());
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        open(items().length - 1);
      } else if (e.key === 'Escape') {
        close(root, true);
      }
    });
    menu.addEventListener('keydown', (e) => {
      const list = items();
      const idx = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); focusAt(idx + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); focusAt(idx - 1); }
      else if (e.key === 'Home') { e.preventDefault(); focusAt(0); }
      else if (e.key === 'End') { e.preventDefault(); focusAt(list.length - 1); }
      else if (e.key === 'Escape') { e.preventDefault(); close(root, true); }
      else if (e.key === 'Tab') { close(root, false); }
      else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.classList.contains('is-disabled')) {
        e.preventDefault();
      }
    });
  });

  // click / tap outside closes
  document.addEventListener('pointerdown', (e) => {
    roots.forEach((r) => { if (!r.contains(e.target)) close(r, false); });
  });
  window.addEventListener('resize', () => closeAll(null));

  // Screenshot / review helper: ?dl=open opens the first (hero) menu after load.
  try {
    const q = new URLSearchParams(location.search).get('dl');
    if (q === 'open') {
      const r = roots.find((x) => !x.closest('#nav')) || roots[0];
      r.querySelector('.dl-toggle')?.click();
    }
  } catch {}
})();
