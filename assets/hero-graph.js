(() => {
  const canvas = document.getElementById('hero-graph');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const popover = document.getElementById('node-popover');
  const popTag = document.getElementById('pop-tag');
  const popStep = document.getElementById('pop-step');
  const popTitle = document.getElementById('pop-title');
  const popDesc = document.getElementById('pop-desc');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0;
  let h = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let mouse = { x: -9999, y: -9999, active: false };
  let hoveredNode = null;
  let autoIndex = 0;
  let lastSwitch = performance.now();
  let t = 0;

  // Smoothly interpolated popover coordinates
  let popPos = { x: 0, y: 0, ready: false };

  const CYCLE_MS = 3600;

  const palette = () => {
    const light = document.documentElement.dataset.theme === 'light';
    return {
      particle: light ? 'rgba(15, 23, 42, 0.16)' : 'rgba(203, 213, 225, 0.22)',
      particleLine: light ? 'rgba(2, 132, 199, 0.13)' : 'rgba(86, 182, 247, 0.13)',
      edge: light ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.085)',
      edgeActive: light ? 'rgba(2, 132, 199, 0.62)' : 'rgba(86, 182, 247, 0.68)',
      nodeBg: light ? 'rgba(255, 255, 255, 0.92)' : 'rgba(18, 20, 29, 0.88)',
      nodeBorder: light ? 'rgba(15, 23, 42, 0.13)' : 'rgba(255, 255, 255, 0.14)',
      text: light ? '#111827' : '#eceef4',
      muted: light ? '#64748b' : '#949bb0',
      accent: light ? '#0284c7' : '#56b6f7',
      emerald: light ? '#059669' : '#34d399',
      violet: light ? '#7c3aed' : '#a78bfa'
    };
  };

  const nodes = [
    {
      id: 'core',
      label: 'Ibase 工作台',
      tag: '核心中枢',
      desc: '桌面端本地优先 AI 工作台，把对话助手、图表看板、多账号浏览与业务插件融为一体。',
      rx: 0.74,
      ry: 0.48,
      r: 29,
      colorKey: 'accent'
    },
    {
      id: 'tools',
      label: '海量能力自动匹配',
      tag: '智能调度',
      desc: '说出目标即可从数百项业务工具中精准调用，复杂任务自动交由专家分身并行完成。',
      rx: 0.57,
      ry: 0.24,
      r: 18,
      colorKey: 'emerald'
    },
    {
      id: 'approval',
      label: '三档权限先审后行',
      tag: '安全护栏',
      desc: '支持请求批准、帮我批准与完全访问三档控权，高风险写入必经人工确认并全程留痕。',
      rx: 0.74,
      ry: 0.17,
      r: 17,
      colorKey: 'violet'
    },
    {
      id: 'models',
      label: '多模型自由切换',
      tag: '灵活选型',
      desc: '支持自带密钥与企业统一模型服务，按任务随时切换模型，消耗与余额一目了然。',
      rx: 0.90,
      ry: 0.25,
      r: 18,
      colorKey: 'violet'
    },
    {
      id: 'plugins',
      label: '业务插件随装随用',
      tag: '开放生态',
      desc: '按岗位场景自由装卸业务套件，团队发版时客户端静默平滑升级，日常工作不断线。',
      rx: 0.90,
      ry: 0.67,
      r: 18,
      colorKey: 'emerald'
    },
    {
      id: 'local',
      label: '数据留在本机',
      tag: '隐私可控',
      desc: '对话记录、账号凭据与业务账本留在本地安全边界内，亦可一键定制企业专属品牌版。',
      rx: 0.74,
      ry: 0.79,
      r: 17,
      colorKey: 'accent'
    },
    {
      id: 'browser',
      label: '多账号隔离浏览',
      tag: '互不串号',
      desc: '不同项目与店铺拥有完全独立的登录态与本地缓存，多账号同屏在线互不干扰。',
      rx: 0.57,
      ry: 0.70,
      r: 18,
      colorKey: 'accent'
    }
  ];

  const edges = [
    ['core', 'tools'],
    ['core', 'models'],
    ['core', 'browser'],
    ['core', 'plugins'],
    ['core', 'approval'],
    ['core', 'local'],
    ['tools', 'approval'],
    ['models', 'approval'],
    ['plugins', 'models'],
    ['browser', 'local']
  ];

  const particles = Array.from({ length: 42 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.00022,
    vy: (Math.random() - 0.5) * 0.00022,
    size: (i % 2) + 1.15
  }));

  let lastRenderedId = null;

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
    const floatX = reduced ? 0 : Math.sin(time * 0.55 + n.rx * 11) * 4;
    const floatY = reduced ? 0 : Math.cos(time * 0.5 + n.ry * 9) * 4;
    return {
      x: Math.max(48, Math.min(w - 48, n.rx * w + floatX)),
      y: Math.max(44, Math.min(h - 44, n.ry * h + floatY))
    };
  };

  const quadPoint = (a, ctrl, b, p) => {
    const inv = 1 - p;
    return {
      x: inv * inv * a.x + 2 * inv * p * ctrl.x + p * p * b.x,
      y: inv * inv * a.y + 2 * inv * p * ctrl.y + p * p * b.y
    };
  };

  const syncPopoverContent = (node, idx) => {
    if (!popover || !popTitle || !popDesc || !popTag) return;
    if (lastRenderedId === node.id) return;
    lastRenderedId = node.id;
    popTag.textContent = node.tag;
    if (popStep) popStep.textContent = hoveredNode ? '交互探索' : `${idx + 1} / ${nodes.length}`;
    popTitle.textContent = node.label;
    popDesc.textContent = node.desc;
  };

  const positionPopover = (activeNode, pos) => {
    if (!popover) return;
    if (w < 1080) {
      popover.classList.add('is-inline');
      popover.style.transform = '';
      return;
    }
    popover.classList.remove('is-inline');

    const cardW = popover.offsetWidth || 276;
    const cardH = popover.offsetHeight || 118;
    const pad = 20;

    // Smart placement relative to the active node so it never overlaps the node or clips edges
    let tx = pos.x + activeNode.r + 18;
    if (tx + cardW > w - pad) {
      tx = pos.x - activeNode.r - cardW - 18;
    }
    // Keep strictly inside right half so it never touches left hero copy
    const minRightHalfX = Math.max(pad, w * 0.49);
    if (tx < minRightHalfX) {
      tx = Math.min(w - cardW - pad, Math.max(minRightHalfX, pos.x - cardW * 0.5));
    }

    let ty = pos.y - cardH * 0.5;
    // If horizontally centered over node, place above or below node cleanly
    const overlapsHoriz = tx < pos.x + activeNode.r + 10 && tx + cardW > pos.x - activeNode.r - 10;
    if (overlapsHoriz) {
      ty = pos.y > h * 0.52 ? (pos.y - activeNode.r - cardH - 18) : (pos.y + activeNode.r + 36);
    }
    ty = Math.max(pad, Math.min(h - cardH - pad, ty));

    if (!popPos.ready) {
      popPos.x = tx;
      popPos.y = ty;
      popPos.ready = true;
    } else {
      popPos.x += (tx - popPos.x) * 0.12;
      popPos.y += (ty - popPos.y) * 0.12;
    }

    popover.style.transform = `translate3d(${popPos.x.toFixed(1)}px, ${popPos.y.toFixed(1)}px, 0)`;
  };

  const draw = (now) => {
    const c = palette();
    ctx.clearRect(0, 0, w, h);

    // Auto-cycle active node when not hovering
    if (!hoveredNode && !reduced && now - lastSwitch > CYCLE_MS) {
      autoIndex = (autoIndex + 1) % nodes.length;
      lastSwitch = now;
    }
    const activeNode = hoveredNode || nodes[autoIndex];
    const activeIdx = hoveredNode ? nodes.indexOf(hoveredNode) : autoIndex;
    syncPopoverContent(activeNode, activeIdx);

    // 1. Ambient drifting particles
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
        const dist = Math.hypot(mouse.x - px, mouse.y - py);
        if (dist < 145) {
          ctx.strokeStyle = c.particleLine;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    }

    if (w < 1080) {
      positionPopover(activeNode, { x: 0, y: 0 });
      if (!reduced) {
        t += 0.014;
        requestAnimationFrame(draw);
      }
      return;
    }

    const posMap = new Map();
    nodes.forEach((n) => posMap.set(n.id, nodePos(n, t)));

    // 2. Curved mind-map branches + glowing data pulses
    edges.forEach(([aId, bId], idx) => {
      const a = posMap.get(aId);
      const b = posMap.get(bId);
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const curveOffset = (idx % 2 === 0 ? 1 : -1) * 18;
      const ctrl = { x: mx + curveOffset * 0.6, y: my - curveOffset };

      const isHot = activeNode && (activeNode.id === aId || activeNode.id === bId);
      ctx.strokeStyle = isHot ? c.edgeActive : c.edge;
      ctx.lineWidth = isHot ? 1.55 : 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
      ctx.stroke();

      if (!reduced) {
        const progress = (t * 0.34 + idx * 0.19) % 1;
        const pt = quadPoint(a, ctrl, b, progress);
        const pulseColor = isHot ? c.accent : c.emerald;
        const glow = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, isHot ? 8 : 6);
        glow.addColorStop(0, pulseColor);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isHot ? 8 : 6, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 3. Glassmorphic nodes + active pulse ring
    nodes.forEach((n) => {
      const p = posMap.get(n.id);
      const isActive = activeNode && activeNode.id === n.id;
      const accentColor = c[n.colorKey] || c.accent;

      // Expanding subtle pulse ring on active node
      if (isActive && !reduced) {
        const pulse = (t * 0.65) % 1;
        const ringR = n.r + 4 + pulse * 22;
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = (1 - pulse) * 0.45;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      const haloRadius = isActive ? n.r * 2.9 : (n.id === 'core' ? n.r * 2.2 : n.r * 1.6);
      const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, haloRadius);
      grad.addColorStop(0, accentColor + (isActive ? '44' : '18'));
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = c.nodeBg;
      ctx.strokeStyle = isActive ? accentColor : c.nodeBorder;
      ctx.lineWidth = isActive ? 1.7 : 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, n.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, n.id === 'core' ? 5.2 : (isActive ? 4.4 : 3.4), 0, Math.PI * 2);
      ctx.fill();

      ctx.font = (isActive || n.id === 'core')
        ? '600 12.5px Inter, "Noto Sans SC", sans-serif'
        : '500 11.5px Inter, "Noto Sans SC", sans-serif';
      ctx.fillStyle = isActive ? c.text : c.muted;
      ctx.textAlign = 'center';
      ctx.fillText(n.label, p.x, p.y + n.r + 19);
    });

    const activePos = posMap.get(activeNode.id);
    if (activePos) positionPopover(activeNode, activePos);

    if (!reduced) {
      t += 0.014;
      requestAnimationFrame(draw);
    }
  };

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;

    let hit = null;
    if (w >= 1080) {
      for (const n of nodes) {
        const p = nodePos(n, t);
        if (Math.hypot(mouse.x - p.x, mouse.y - p.y) <= n.r + 16) {
          hit = n;
          break;
        }
      }
    }
    if (hit !== hoveredNode) {
      hoveredNode = hit;
      if (hit) {
        autoIndex = nodes.indexOf(hit);
        lastSwitch = performance.now();
        lastRenderedId = null;
      } else {
        lastSwitch = performance.now();
        lastRenderedId = null;
      }
    }
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  canvas.addEventListener('mouseleave', () => {
    mouse.active = false;
    hoveredNode = null;
    lastSwitch = performance.now();
    lastRenderedId = null;
  });

  window.addEventListener('resize', () => {
    popPos.ready = false;
    resize();
  });
  resize();
  requestAnimationFrame(draw);
})();
