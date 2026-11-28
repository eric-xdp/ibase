(() => {
  const clean = (p) => p.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };

  // Three-state theme controller: system -> light -> dark
  const nextMode = { system: 'light', light: 'dark', dark: 'system' };
  const modeLabel = { system: '主题：跟随系统', light: '主题：浅色', dark: '主题：深色' };
  document.querySelectorAll('button.theme').forEach((btn) => {
    const sync = () => {
      const m = window.themeMode ? window.themeMode() : 'system';
      btn.dataset.mode = m;
      btn.title = modeLabel[m] || m;
    };
    sync();
    btn.addEventListener('click', () => {
      const m = window.themeMode ? window.themeMode() : 'system';
      if (window.setTheme) window.setTheme(nextMode[m] || 'system');
      sync();
    });
  });

  // Mobile nav drawer
  const nav = document.getElementById('nav');
  const menuBtn = nav?.querySelector('.menu');
  const setMenuOpen = (on) => {
    if (!nav || !menuBtn) return;
    nav.classList.toggle('open', on);
    menuBtn.setAttribute('aria-expanded', String(on));
  };
  menuBtn?.addEventListener('click', () => setMenuOpen(!nav?.classList.contains('open')));
  nav?.querySelectorAll('.links a').forEach((a) => a.addEventListener('click', () => setMenuOpen(false)));
  document.addEventListener('click', (e) => {
    if (nav && !nav.contains(e.target)) setMenuOpen(false);
  });

  // Code block copy buttons (only exists on developer manual / UI guide)
  document.querySelectorAll('.code').forEach((box) => {
    const pre = box.querySelector('pre');
    if (!pre || box.querySelector('.copy')) return;
    const btn = el('button', 'copy', '复制');
    btn.type = 'button';
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent || '');
        btn.textContent = '已复制';
        setTimeout(() => { btn.textContent = '复制'; }, 1400);
      } catch {
        btn.textContent = '失败';
      }
    });
    box.insertBefore(btn, pre);
  });

  // Quick search dialog (Ctrl/Cmd+K or '/')
  const entries = [
    { title: '项目概览', page: '首页', url: './index.html' },
    { title: '三步快速上手与目录隔离', page: '快速开始', url: './quickstart.html#dirs' },
    { title: '模型接入（BYOK）与三档权限', page: '快速开始', url: './quickstart.html#permissions' },
    { title: '内置浏览器与插件管理', page: '快速开始', url: './quickstart.html#plugins' },
    { title: '五层多进程安全边界', page: '架构与存储', url: './architecture.html#processes' },
    { title: '宿主 JSON 与插件 SQLite 存储分层', page: '架构与存储', url: './architecture.html#storage' },
    { title: '三层正交隔离与对象消歧', page: '架构与存储', url: './architecture.html#isolation' },
    { title: '标准包结构与自包含红线', page: '插件开发规范', url: './plugin-guide.html#structure' },
    { title: 'plugin.json 契约 v2 与 12 插槽', page: '插件开发规范', url: './plugin-guide.html#manifest' },
    { title: 'window.ibasePlugin 前端桥接', page: '插件开发规范', url: './plugin-guide.html#bridge' },
    { title: 'dist/service.mjs 与受控请求', page: '插件开发规范', url: './plugin-guide.html#service' },
    { title: 'plugin.sqlite 边界与四条铁律', page: '插件开发规范', url: './plugin-guide.html#sqlite' },
    { title: '零依赖 TypeScript 类型声明', page: '插件开发规范', url: './plugin-guide.html#types' },
    { title: '本地调试与 GitHub Release 模板', page: '插件开发规范', url: './plugin-guide.html#publish' },
    { title: '轨道 A/B 选型与 kit.css 起步', page: 'UI 接入规范', url: './ui-guide.html#tracks' },
    { title: '设计变量与稳定样式类', page: 'UI 接入规范', url: './ui-guide.html#tokens' },
    { title: '三套布局模板与十条红线', page: 'UI 接入规范', url: './ui-guide.html#redlines' },
  ];

  const modal = el('div', 'sx');
  modal.hidden = true;
  modal.innerHTML = `
    <div class="sx-scrim"></div>
    <div class="sx-panel" role="dialog" aria-modal="true" aria-label="检索文档">
      <div class="sx-top">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.75"/><path d="M10.5 10.5 14 14"/></svg>
        <input type="search" placeholder="搜索文档条目… (Esc 关闭)" />
        <kbd>Esc</kbd>
      </div>
      <div class="sx-list"></div>
    </div>
  `;
  document.body.appendChild(modal);
  const sInput = modal.querySelector('input');
  const sList = modal.querySelector('.sx-list');
  let activeIdx = 0;

  const renderSearch = (q) => {
    const kw = (q || '').trim().toLowerCase();
    const list = entries.filter((item) => !kw || item.title.toLowerCase().includes(kw) || item.page.toLowerCase().includes(kw));
    activeIdx = 0;
    sList.innerHTML = list.length
      ? list.map((item, idx) => `<a class="sx-item" href="${item.url}" aria-selected="${idx === 0}"><span>${item.title}</span><small>${item.page}</small></a>`).join('')
      : '<p class="sx-none">未找到匹配内容</p>';
  };

  const openSearch = () => {
    setMenuOpen(false);
    modal.hidden = false;
    renderSearch('');
    sInput.value = '';
    setTimeout(() => sInput.focus(), 16);
  };
  const closeSearch = () => { modal.hidden = true; };

  document.querySelectorAll('.search-btn').forEach((b) => b.addEventListener('click', openSearch));
  modal.querySelector('.sx-scrim')?.addEventListener('click', closeSearch);
  sInput?.addEventListener('input', () => renderSearch(sInput.value));
  sList?.addEventListener('click', closeSearch);
  sInput?.addEventListener('keydown', (e) => {
    const items = [...sList.querySelectorAll('.sx-item')];
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      activeIdx = (activeIdx + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
      items.forEach((a, i) => a.setAttribute('aria-selected', String(i === activeIdx)));
      items[activeIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[activeIdx]?.click();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) { closeSearch(); return; }
    if (e.key === 'Escape' && nav?.classList.contains('open')) { setMenuOpen(false); return; }
    const typing = e.target?.closest && e.target.closest('input, textarea, select, [contenteditable]:not([contenteditable=false])');
    if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey)) {
      e.preventDefault();
      if (modal.hidden) openSearch();
      else closeSearch();
    }
  });

  // Magpie-style Left Sidebar TOC + Mobile TOC bar + Scrollspy
  const toc = document.querySelector('aside.toc');
  if (!toc) return;
  const pageTitle = toc.querySelector('p')?.textContent?.trim() || document.title;
  const secs = [...toc.querySelectorAll('a[href^="#"]')];
  const here = clean(location.pathname);
  const pages = [...document.querySelectorAll('nav .links a')]
    .filter((a) => !a.getAttribute('href')?.endsWith('index.html'))
    .map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim() }));

  toc.id = 'toc';
  toc.textContent = '';
  toc.setAttribute('aria-label', '文档目录');
  toc.append(el('p', 'toc-h', '文档'));
  const ol = el('ol');
  for (const p of pages) {
    const li = el('li', 'pg');
    const a = el('a', '', p.text);
    a.href = p.href;
    li.append(a);
    const resolved = new URL(p.href, location.href).pathname;
    if (clean(resolved) === here) {
      li.classList.add('cur');
      a.setAttribute('aria-current', 'page');
      const sub = el('div', 'secs');
      sub.append(...secs);
      li.append(sub);
    }
    ol.append(li);
  }
  toc.append(ol);

  // Mobile sticky TOC bar
  const bar = el('div', 'toc-bar');
  bar.innerHTML = '<div class="wrap"><button type="button" aria-expanded="false" aria-controls="toc"><span class="k">目录</span><span class="t"></span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></button></div>';
  const tocBtn = bar.querySelector('button');
  const tocLabel = bar.querySelector('.t');
  tocLabel.textContent = pageTitle;
  const scrim = el('div', 'toc-scrim');
  scrim.hidden = true;
  document.querySelector('body > nav')?.after(bar);
  document.body.append(scrim);

  const showToc = (on) => {
    toc.classList.toggle('open', on);
    scrim.hidden = !on;
    tocBtn?.setAttribute('aria-expanded', String(on));
  };
  tocBtn?.addEventListener('click', () => showToc(!toc.classList.contains('open')));
  scrim.addEventListener('click', () => showToc(false));
  toc.addEventListener('click', (e) => { if (e.target.closest('a')) showToc(false); });

  const heads = secs.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  let last = null;
  const spy = () => {
    let idx = -1;
    heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top <= 116) idx = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = heads.length - 1;
    const active = secs[idx] || null;
    if (active === last) return;
    last = active;
    secs.forEach((a) => a.classList.toggle('on', a === active));
    if (tocLabel) tocLabel.textContent = active ? active.textContent : pageTitle;
  };
  window.addEventListener('scroll', spy, { passive: true });
  window.addEventListener('resize', spy);
  spy();
})();
