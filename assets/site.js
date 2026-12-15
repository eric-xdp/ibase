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

  // Interactive Workbench Preview Tabs
  const shotCap = document.getElementById('shot-cap');
  const wbPanels = document.querySelectorAll('.wb-panel');
  document.querySelectorAll('.shot-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.shot-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const targetId = tab.dataset.panel;
      wbPanels.forEach((p) => p.classList.toggle('active', p.id === targetId));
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

  // Docs TOC active highlight (maps h3 subsections cleanly to their section h2 when needed)
  const tocLinks = Array.from(document.querySelectorAll('.docs-toc a, .docs-nav a'));
  const tocTargets = new Set(tocLinks.map((a) => (a.getAttribute('href') || '').replace(/^#/, '')).filter(Boolean));
  const headings = Array.from(document.querySelectorAll('.docs-article h2[id], .docs-article h3[id]'));
  const headingSectionMap = new Map();
  let currentSectionId = '';
  headings.forEach((h) => {
    if (h.tagName === 'H2' && tocTargets.has(h.id)) currentSectionId = h.id;
    headingSectionMap.set(h.id, tocTargets.has(h.id) ? h.id : currentSectionId);
  });
  if (tocLinks.length && headings.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const activeId = headingSectionMap.get(entry.target.id);
        if (!activeId) return;
        tocLinks.forEach((a) => {
          a.classList.toggle('active', a.getAttribute('href') === `#${activeId}`);
        });
      });
    }, { rootMargin: '-84px 0px -70% 0px' });
    headings.forEach((h) => io.observe(h));
  }

  // Command-K Search Modal (Spec v3.2 / @ibase/plugin-sdk@3.2.3)
  const SEARCH_INDEX = [
    {
      title: 'Ibase 客户端首页与核心能力总览',
      url: './index.html',
      desc: '渐进自治业务基座：接入 → 协作 → 沉淀 → 自治、AI 助手、实景预览与多平台下载',
      keywords: 'home overview 首页 愿景 下载 客户端'
    },
    {
      title: '1. 快速开始与 350ms 热重载',
      url: './docs.html#quickstart',
      desc: 'Node 24 零源码依赖、@ibase/plugin-sdk@3.2.3、init-workspace / create --with-rule-center、--dev-plugin 热重载与 IBASE_USER_DATA 隔离',
      keywords: 'Spec v3.2 SDK 3.2.3 quickstart init-workspace create validate dev-plugin dev:profile 热重载'
    },
    {
      title: '2. 客户端架构、隔离边界与北极星',
      url: './docs.html#architecture',
      desc: '四阶段渐进自治、PluginServiceHost 512 MiB 内存与熔断护栏、企业权限归插件沿用 OA、外置 deployment.json 白标与物理分库 SQLite',
      keywords: 'architecture PluginServiceHost IBASE_PLUGIN_CRASH_LOOP deployment.json traceId tool-traces.sqlite'
    },
    {
      title: '3. 5 类插件形态与 TS-first 工程规范',
      url: './docs.html#templates',
      desc: 'action-suite（--with-rule-center）、pure-mcp、model-provider、daemon-remote、agent-profile；模块化 dist/service、Biome Lint 与 1000/1500 行预算',
      keywords: 'templates action-suite pure-mcp model-provider daemon-remote agent-profile Rolldown Biome LF'
    },
    {
      title: '4. Manifest v3.2 与 20 元工具 Meta-MCP 总线',
      url: './docs.html#spec-v32',
      desc: '500 动作与 L0–L3 渐进发现、20 个固定元工具（plugin/data/agent/skill/inbox/subagent/rule/studio）、外部 MCP 联邦（federated/passthrough）、模型供应商与跨引擎角色',
      keywords: 'Spec v3.2 manifest spec-v24 mcpServers federated passthrough modelProviders agents Meta-MCP 20'
    },
    {
      title: '5. 通用数据集缓存与零 Token 二次聚合',
      url: './docs.html#dataset-cache',
      desc: '3 字段策略（cacheTtlMs / cacheScope / cacheTags ↔ invalidatesTags）、Tag-Epoch 精准失效、ctx.dataset、groupBy + ratio 本地聚合与 SWR 禁用红线',
      keywords: 'dataset cacheTtlMs cacheScope cacheTags invalidatesTags queryKey grainKey Single-Flight groupBy ratio swr'
    },
    {
      title: '6. 规则中心 v3.2 与自动化方案（SOP）内核',
      url: './docs.html#rule-center-sop',
      desc: 'L1–L3 渐进接入、4 积木元数据、delta_since_last_action 动作锚点、对象级防失控台账、SOP 4 态非对称生命周期、sopTemplates[] 与 sopProvider SPI',
      keywords: 'ruleCenter SOP sopTemplates sopProvider delta_since_last_action rule_target_ledger draining isGuardrail PreauthorizedWriteGrant'
    },
    {
      title: '7. 写操作安全、人话审批与四态写台账（SDK 3.2.3）',
      url: './docs.html#write-approval',
      desc: 'riskLevel（low/medium/high）、approvalFields[]、previewDiff（beforeLabel / afterLabel / displayFields）、7 级零分叉写权限模型、LEDGER_STATUS 四态台账与 10 类错误码',
      keywords: 'SDK 3.2.3 approvalFields previewDiff beforeLabel afterLabel displayFields riskLevel dryRun errors-ledger LEDGER_STATUS AUTH_EXPIRED'
    },
    {
      title: '8. 对话内富交互业务卡片（ibase-card）与创作模式',
      url: './docs.html#cards-creator',
      desc: '6 类卡片（kpi / table / form / playbook / detail / list）、datasetRef 直读与 directAction 确定性直调；浏览器探索探针与 Creator Mode 真插件纪律',
      keywords: 'ibase-card business-card kpi table form playbook detail list datasetRef directAction Creator Mode Studio Probe ibase_studio_inspect'
    },
    {
      title: '9. 统一消息中心、UI 严格 CSP 与调度组件',
      url: './docs.html#ui-csp',
      desc: 'ctx.messages.publish、contributes.messageChannels[] 外部通道 SPI、askAi 规则守护；React/Vite 严格 CSP、--ib-* Token 与 <ibase-schedule-picker>',
      keywords: 'message-hub MessageHub messageChannels messageTopics askAi ui-csp CSP --ib- ibase-schedule-picker composer.toolbar'
    },
    {
      title: '10. CLI 门禁、契约单测与私有插件源发布',
      url: './docs.html#cli-feed',
      desc: 'ibase-plugin validate / pack / build-feed、@ibase/plugin-sdk/testing 5 大契约断言、catalog.json、feed-policies.json（optional/recommended/required）与 L1–L3 质量认证',
      keywords: 'cli-feed validate pack build-feed testing assertRuleCenterContract assertSopProviderContract feed-policies minSupportedVersion'
    }
  ];

  const backdrop = document.createElement('div');
  backdrop.className = 'search-backdrop';
  backdrop.innerHTML = `
    <div class="search-modal" role="dialog" aria-modal="true" aria-label="文档检索">
      <div class="search-input-wrap">
        <span style="color:var(--muted);font-family:var(--font-mono);font-size:12px;">⌘K</span>
        <input type="search" placeholder="搜索 Spec v3.2、SDK 3.2.3、approvalFields、SOP、ibase-card、cacheTtlMs..." />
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
      ? SEARCH_INDEX.filter((e) => (e.title + ' ' + e.desc + ' ' + (e.keywords || '')).toLowerCase().includes(term))
      : SEARCH_INDEX;
    resultsBox.innerHTML = '';
    if (!list.length) {
      resultsBox.appendChild(el('div', 'search-item', '没有匹配的规范条目'));
      return;
    }
    list.forEach((item) => {
      const a = document.createElement('a');
      a.className = 'search-item';
      a.href = item.url;
      a.appendChild(el('strong', '', item.title));
      a.appendChild(el('span', '', item.desc));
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
