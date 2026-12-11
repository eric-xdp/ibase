(() => {
  const canvas = document.getElementById('hero-graph');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const hudTitle = document.getElementById('hud-title');
  const hudDesc = document.getElementById('hud-desc');
  const hudLabel = document.getElementById('hud-label');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0;
  let h = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let mouse = { x: -9999, y: -9999, active: false };
  let hoveredNode = null;
  let t = 0;

  const palette = () => {
    const light = document.documentElement.dataset.theme === 'light';
    return {
      particle: light ? 'rgba(9, 9, 11, 0.24)' : 'rgba(255, 255, 255, 0.28)',
      particleLine: light ? 'rgba(2, 132, 199, 0.14)' : 'rgba(56, 189, 248, 0.14)',
      edge: light ? 'rgba(9, 9, 11, 0.14)' : 'rgba(255, 255, 255, 0.12)',
      edgeActive: light ? 'rgba(2, 132, 199, 0.7)' : 'rgba(56, 189, 248, 0.75)',
      nodeBg: light ? 'rgba(255, 255, 255, 0.92)' : 'rgba(14, 14, 19, 0.9)',
      nodeBorder: light ? 'rgba(9, 9, 11, 0.18)' : 'rgba(255, 255, 255, 0.18)',
      text: light ? '#09090b' : '#fafafa',
      muted: light ? '#52525b' : '#a1a1aa',
      accent: light ? '#0284c7' : '#38bdf8',
      emerald: light ? '#059669' : '#10b981',
      violet: light ? '#7c3aed' : '#a78bfa'
    };
  };

  // Mind-map topology nodes (positioned in right half on desktop, lower/center on mobile)
  const nodes = [
    {
      id: 'core',
      label: 'Ibase Core',
      tag: 'HOST KERNEL',
      desc: 'Electron + React 19 + Pi 原生 RPC 本地工作台底座，零源码依赖扩展。',
      rx: 0.73,
      ry: 0.50,
      r: 30,
      colorKey: 'accent'
    },
    {
      id: 'mcp',
      label: 'L0-L3 MCP 联邦',
      tag: 'CAPABILITY SEARCH',
      desc: '固定 Meta-Tools + ibase_plugin_search 混合检索，告别 500+ 动作上下文爆炸。',
      rx: 0.56,
      ry: 0.26,
      r: 20,
      colorKey: 'emerald'
    },
    {
      id: 'models',
      label: '多模型供应商',
      tag: 'BYOK / PROVIDERS',
      desc: '支持自有密钥与 contributes.modelProviders[] 插件动态接入并实时追踪用量。',
      rx: 0.89,
      ry: 0.24,
      r: 20,
      colorKey: 'violet'
    },
    {
      id: 'browser',
      label: '工作区隔离浏览器',
      tag: 'ISOLATED SESSION',
      desc: 'Cookie、SQLite 与连接槽按工作区与插件物理隔离，多账号并行永不串号。',
      rx: 0.54,
      ry: 0.72,
      r: 20,
      colorKey: 'accent'
    },
    {
      id: 'sdk',
      label: 'Spec v2.4 插件',
      tag: '350MS HOT RELOAD',
      desc: '5 类官方形态骨架 + Node 24 独立子进程 + --dev-plugin 原地热重载联调。',
      rx: 0.90,
      ry: 0.74,
      r: 20,
      colorKey: 'emerald'
    },
    {
      id: 'trace',
      label: 'traceId + 四态台账',
      tag: 'OBSERVABILITY',
      desc: '双层本地遥测与 not_sent -> uncertain -> succeeded|rejected 写保护。',
      rx: 0.74,
      ry: 0.16,
      r: 17,
      colorKey: 'violet'
    },
    {
      id: 'deploy',
      label: 'deployment.json',
      tag: 'ZERO-LEAK PACK',
      desc: '中立底座外置品牌、OAuth2 与私有插件源策略，业务更新无需重打客户端。',
      rx: 0.73,
      ry: 0.84,
      r: 17,
      colorKey: 'accent'
    }
  ];

  const edges = [
    ['core', 'mcp'],
    ['core', 'models'],
    ['core', 'browser'],
    ['core', 'sdk'],
    ['core', 'trace'],
    ['core', 'deploy'],
    ['mcp', 'sdk'],
    ['mcp', 'trace'],
    ['sdk', 'browser'],
    ['models', 'trace']
  ];

  // Background ambient particles
  const particles = Array.from({ length: 54 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.00035,
    vy: (Math.random() - 0.5) * 0.00035,
    size: (i % 3) + 1.1
  }));

  const resize = () => {
    const rect = canvas.parentElement.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const nodePos = (n, time) => {
    const mobile = w < 1024;
    const baseRx = mobile ? (n.rx - 0.23) : n.rx;
    const floatX = reduced ? 0 : Math.sin(time * 0.8 + n.rx * 10) * 5;
    const floatY = reduced ? 0 : Math.cos(time * 0.7 + n.ry * 10) * 5;
    return {
      x: Math.max(40, Math.min(w - 40, baseRx * w + floatX)),
      y: Math.max(36, Math.min(h - 36, n.ry * h + floatY))
    };
  };

  const updateHud = (node) => {
    if (!hudTitle || !hudDesc || !hudLabel) return;
    const target = node || nodes[0];
    hudLabel.textContent = target.tag;
    hudTitle.textContent = target.label;
    hudDesc.textContent = target.desc;
  };

  const draw = () => {
    const c = palette();
    ctx.clearRect(0, 0, w, h);

    // 1. Ambient particle field
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!reduced) {
        p.x = (p.x + p.vx + 1) % 1;
        p.y = (p.y + p.vy + 1) % 1;
      }
      const px = p.x * w;
      const py = p.y * h;
      ctx.fillStyle = c.particle;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();

      if (mouse.active) {
        const dx = mouse.x - px;
        const dy = mouse.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist < 140) {
          ctx.strokeStyle = c.particleLine;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    }

    // Hide mind-map on narrow screens where hero text takes full width
    if (w < 960) {
      if (!reduced) {
        t += 0.016;
        requestAnimationFrame(draw);
      }
      return;
    }

    const posMap = new Map();
    nodes.forEach((n) => posMap.set(n.id, nodePos(n, t)));

    // 2. Mind-map edges + animated data pulse
    edges.forEach(([aId, bId], idx) => {
      const a = posMap.get(aId);
      const b = posMap.get(bId);
      const isHot = hoveredNode && (hoveredNode.id === aId || hoveredNode.id === bId);
      ctx.strokeStyle = isHot ? c.edgeActive : c.edge;
      ctx.lineWidth = isHot ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      if (!reduced) {
        const progress = (t * 0.45 + idx * 0.17) % 1;
        const qx = a.x + (b.x - a.x) * progress;
        const qy = a.y + (b.y - a.y) * progress;
        ctx.fillStyle = isHot ? c.accent : c.emerald;
        ctx.beginPath();
        ctx.arc(qx, qy, isHot ? 2.8 : 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 3. Mind-map nodes
    nodes.forEach((n) => {
      const p = posMap.get(n.id);
      const isHover = hoveredNode && hoveredNode.id === n.id;
      const accentColor = c[n.colorKey] || c.accent;

      // Outer glow
      if (n.id === 'core' || isHover) {
        const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, n.r * 2.1);
        grad.addColorStop(0, accentColor + '33');
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, n.r * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = c.nodeBg;
      ctx.strokeStyle = isHover ? accentColor : c.nodeBorder;
      ctx.lineWidth = isHover || n.id === 'core' ? 1.6 : 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, n.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner dot
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, n.id === 'core' ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Label pill below node
      ctx.font = n.id === 'core' ? '600 12.5px Inter, sans-serif' : '500 11.5px Inter, sans-serif';
      ctx.fillStyle = isHover ? c.text : c.muted;
      ctx.textAlign = 'center';
      ctx.fillText(n.label, p.x, p.y + n.r + 16);
    });

    if (!reduced) {
      t += 0.016;
      requestAnimationFrame(draw);
    }
  };

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;

    let hit = null;
    if (w >= 960) {
      for (const n of nodes) {
        const p = nodePos(n, t);
        if (Math.hypot(mouse.x - p.x, mouse.y - p.y) <= n.r + 10) {
          hit = n;
          break;
        }
      }
    }
    if (hit !== hoveredNode) {
      hoveredNode = hit;
      updateHud(hit);
    }
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  canvas.addEventListener('mouseleave', () => {
    mouse.active = false;
    hoveredNode = null;
    updateHud(null);
  });

  window.addEventListener('resize', resize);
  resize();
  updateHud(null);
  draw();
})();
