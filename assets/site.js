(() => {
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };

  // Theme toggle (dark -> light -> system)
  const nextMode = { dark: 'light', light: 'system', system: 'dark' };
  const modeLabel = { dark: '主题：深色', light: '主题：浅色', system: '主题：跟随系统' };
  document.querySelectorAll('button.theme').forEach((btn) => {
    const sync = () => {
      const m = window.themeMode ? window.themeMode() : 'dark';
      btn.dataset.mode = m;
      btn.title = modeLabel[m] || m;
    };
    sync();
    btn.addEventListener('click', () => {
      const m = window.themeMode ? window.themeMode() : 'dark';
      if (window.setTheme) window.setTheme(nextMode[m] || 'dark');
      sync();
    });
  });

  // Mobile nav
  const nav = document.getElementById('nav');
  const menuBtn = nav?.querySelector('.menu');
  const setMenuOpen = (on) => {
    if (!nav || !menuBtn) return;
    nav.classList.toggle('open', on);
    menuBtn.setAttribute('aria-expanded', String(on));
  };
  menuBtn?.addEventListener('click', () => setMenuOpen(!nav?.classList.contains('open')));
  nav?.querySelectorAll('.links a').forEach((a) => a.addEventListener('click', () => setMenuOpen(false)));

  // Hero Command Bar Tabs & Copy
  const cmdCode = document.getElementById('hero-cmd-code');
  const cmdCopy = document.getElementById('hero-cmd-copy');
  document.querySelectorAll('.cmd-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.cmd-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      if (cmdCode) cmdCode.textContent = tab.dataset.cmd || '';
    });
  });
  cmdCopy?.addEventListener('click', async () => {
    if (!cmdCode) return;
    try {
      await navigator.clipboard.writeText(cmdCode.textContent || '');
      cmdCopy.textContent = '已复制';
      setTimeout(() => { cmdCopy.textContent = '复制'; }, 1400);
    } catch {}
  });

  // Showcase Screenshot Tabs
  const shotLight = document.getElementById('shot-light');
  const shotDark = document.getElementById('shot-dark');
  const shotCap = document.getElementById('shot-cap');
  document.querySelectorAll('.shot-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.shot-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      if (shotLight && tab.dataset.light) shotLight.src = tab.dataset.light;
      if (shotDark && tab.dataset.dark) shotDark.src = tab.dataset.dark;
      if (shotCap && tab.dataset.cap) shotCap.textContent = tab.dataset.cap;
    });
  });

  // Code block copy buttons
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

  // Docs TOC active highlight
  const tocLinks = Array.from(document.querySelectorAll('.docs-toc a, .docs-nav a'));
  const headings = Array.from(document.querySelectorAll('.docs-article h2[id], .docs-article h3[id]'));
  if (tocLinks.length && headings.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        tocLinks.forEach((a) => {
          a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
        });
      });
    }, { rootMargin: '-84px 0px -70% 0px' });
    headings.forEach((h) => io.observe(h));
  }

  // Command-K Search Modal
  const searchEntries = [
    { title: '客户端核心亮点与总览', url: './index.html', desc: 'L0-L3 MCP 联邦、工作区隔离浏览器、Spec v2.4、traceId 双层观测' },
    { title: '文档中心 (Docs) — 快速开始', url: './docs.html#quickstart', desc: 'Node 24 离线开发、Ibase.exe --dev-plugin 350ms 热重载、dev:profile 双开' },
    { title: '5 类插件形态脚手架', url: './docs.html#templates', desc: 'action-suite、pure-mcp、model-provider、daemon-remote、agent-profile' },
    { title: 'Spec v2.4 清单与 MCP 联邦接入', url: './docs.html#spec-v24', desc: '500 动作上限、contributes.mcpServers[]、contributes.modelProviders[]、agents[]' },
    { title: '@ibase/plugin-sdk 与 SWR 同步边界', url: './docs.html#sdk-swr', desc: 'runtime、swr 禁用红线、testing 离线契约助手、10 类错误码与四态写台账' },
    { title: 'UI 接入与严格 CSP 规范', url: './docs.html#ui-csp', desc: 'React + Vite 多入口、window.ibasePlugin 桥接、主题同步与禁止内联脚本' },
    { title: 'CLI 门禁校验与私有插件源发布', url: './docs.html#cli-feed', desc: 'ibase-plugin validate / pack / build-feed、optional/recommended/required 策略' },
    { title: '客户端架构与外置 deployment.json', url: './docs.html#architecture', desc: 'Electron 主进程、Pi RPC Worker、双层遥测与零泄露打包机制' }
  ];

  const backdrop = document.createElement('div');
  backdrop.className = 'search-backdrop';
  backdrop.innerHTML = `
    <div class="search-modal" role="dialog" aria-modal="true" aria-label="文档检索">
      <div class="search-input-wrap">
        <span style="color:var(--muted);font-family:var(--font-mono);font-size:12px;">⌘K</span>
        <input type="search" placeholder="搜索 Spec v2.4、MCP 联邦、SWR 红线、UI CSP、CLI 命令..." />
      </div>
      <div class="search-results"></div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const input = backdrop.querySelector('input');
  const resultsBox = backdrop.querySelector('.search-results');
  const renderResults = (q) => {
    const term = q.trim().toLowerCase();
    const list = term
      ? searchEntries.filter((e) => (e.title + ' ' + e.desc).toLowerCase().includes(term))
      : searchEntries;
    resultsBox.innerHTML = '';
    if (!list.length) {
      resultsBox.appendChild(el('div', 'search-item', '没有匹配的规范条目'));
      return;
    }
    list.forEach((item) => {
      const a = document.createElement('a');
      a.className = 'search-item';
      a.href = item.url;
      a.innerHTML = `<strong>${item.title}</strong><span>${item.desc}</span>`;
      a.addEventListener('click', () => closeSearch());
      resultsBox.appendChild(a);
    });
  };
  const openSearch = () => {
    backdrop.classList.add('open');
    renderResults('');
    setTimeout(() => input.focus(), 20);
  };
  const closeSearch = () => backdrop.classList.remove('open');

  document.querySelectorAll('.search-btn, .search-pill').forEach((b) => b.addEventListener('click', openSearch));
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeSearch(); });
  input.addEventListener('input', () => renderResults(input.value));
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      backdrop.classList.contains('open') ? closeSearch() : openSearch();
    } else if (e.key === 'Escape' && backdrop.classList.contains('open')) {
      closeSearch();
    }
  });
})();
