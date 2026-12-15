/*
 * Capability Panorama: Swiss architectural topology diagram.
 * Keeps auto-cycling nodes and hover-following detail popover,
 * rendered with crisp monochrome hairlines and a single cobalt accent.
 */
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
  let hoveredNode = null;
  let autoIndex = 0;
  let lastSwitch = performance.now();
  let t = 0;

  let popPos = { x: 0, y: 0, ready: false };
  const CYCLE_MS = 3800;

  const palette = () => {
    const light = document.documentElement.dataset.theme === 'light';
    return light
      ? {
          gridDot: 'rgba(9, 9, 11, 0.08)',
          edge: 'rgba(9, 9, 11, 0.13)',
          edgeActive: '#1d5fd1',
          nodeBg: '#ffffff',
          nodeBorder: 'rgba(9, 9, 11, 0.24)',
          nodeDot: 'rgba(9, 9, 11, 0.45)',
          text: '#09090b',
          muted: '#52525b',
          accent: '#1d5fd1',
          ring: 'rgba(29, 95, 209, 0.35)'
        }
      : {
          gridDot: 'rgba(255, 255, 255, 0.07)',
          edge: 'rgba(255, 255, 255, 0.13)',
          edgeActive: '#5b9cf5',
          nodeBg: '#141418',
          nodeBorder: 'rgba(255, 255, 255, 0.22)',
          nodeDot: 'rgba(255, 255, 255, 0.48)',
          text: '#fafafa',
          muted: '#a1a1aa',
          accent: '#5b9cf5',
          ring: 'rgba(91, 156, 245, 0.4)'
        };
  };

  const nodes = [
    {
      id: 'core',
      label: 'Ibase 工作台',
      tag: '核心中枢',
      desc: '桌面端本地优先 AI 工作台，把 AI 助手、经营看板、多账号浏览与业务插件融为一体。',
      rx: 0.72,
      ry: 0.49,
      r: 24
    },
    {
      id: 'tools',
      label: '海量能力自动匹配',
      tag: '智能调度',
      desc: '说出目标即可从数百项业务工具中精准调用，复杂任务自动交由专家分身并行完成。',
      rx: 0.54,
      ry: 0.24,
      r: 15
    },
    {
      id: 'approval',
      label: '三档权限先审后行',
      tag: '安全护栏',
      desc: '支持请求批准、帮我批准与完全访问三档控权，高风险写入必经人工确认并全程留痕。',
      rx: 0.72,
      ry: 0.16,
      r: 15
    },
    {
      id: 'models',
      label: '多模型自由切换',
      tag: '灵活选型',
      desc: '支持自带密钥与企业统一模型服务，按任务随时切换本地或云端模型，消耗一目了然。',
      rx: 0.89,
      ry: 0.25,
      r: 15
    },
    {
      id: 'plugins',
      label: '业务插件随装随用',
      tag: '开放生态',
      desc: '按岗位场景自由装卸业务套件，团队发版时客户端静默平滑升级，日常工作不断线。',
      rx: 0.89,
      ry: 0.69,
      r: 15
    },
    {
      id: 'local',
      label: '数据留在本机',
      tag: '隐私可控',
      desc: '对话记录、账号凭据与业务账本留在本地安全边界内，亦可一键定制企业专属品牌版。',
      rx: 0.72,
      ry: 0.81,
      r: 15
    },
    {
      id: 'browser',
      label: '多账号隔离浏览',
      tag: '互不串号',
      desc: '不同项目与店铺拥有完全独立的登录态与本地缓存，多账号同屏在线互不干扰。',
      rx: 0.54,
      ry: 0.71,
      r: 15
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
    const floatX = reduced ? 0 : Math.sin(time * 0.45 + n.rx * 9) * 2.5;
    const floatY = reduced ? 0 : Math.cos(time * 0.4 + n.ry * 8) * 2.5;
    return {
      x: Math.max(48, Math.min(w - 48, n.rx * w + floatX)),
      y: Math.max(40, Math.min(h - 44, n.ry * h + floatY))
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
    if (w < 1024) {
      popover.classList.add('is-inline');
      popover.style.transform = '';
      return;
    }
    popover.classList.remove('is-inline');

    const cardW = popover.offsetWidth || 268;
    const cardH = popover.offsetHeight || 112;
    const pad = 20;

    let tx = pos.x + activeNode.r + 18;
    if (tx + cardW > w - pad) {
      tx = pos.x - activeNode.r - cardW - 18;
    }
    const minRightHalfX = Math.max(pad, w * 0.43);
    if (tx < minRightHalfX) {
      tx = Math.min(w - cardW - pad, Math.max(minRightHalfX, pos.x - cardW * 0.5));
    }

    let ty = pos.y - cardH * 0.5;
    const overlapsHoriz = tx < pos.x + activeNode.r + 10 && tx + cardW > pos.x - activeNode.r - 10;
    if (overlapsHoriz) {
      ty = pos.y > h * 0.52 ? (pos.y - activeNode.r - cardH - 18) : (pos.y + activeNode.r + 34);
    }
    ty = Math.max(pad, Math.min(h - cardH - pad, ty));

    if (!popPos.ready) {
      popPos.x = tx;
      popPos.y = ty;
      popPos.ready = true;
    } else {
      popPos.x += (tx - popPos.x) * 0.14;
      popPos.y += (ty - popPos.y) * 0.14;
    }

    popover.style.transform = `translate3d(${popPos.x.toFixed(1)}px, ${popPos.y.toFixed(1)}px, 0)`;
  };

  const draw = (now) => {
    const c = palette();
    ctx.clearRect(0, 0, w, h);

    if (!hoveredNode && !reduced && now - lastSwitch > CYCLE_MS) {
      autoIndex = (autoIndex + 1) % nodes.length;
      lastSwitch = now;
    }
    const activeNode = hoveredNode || nodes[autoIndex];
    const activeIdx = hoveredNode ? nodes.indexOf(hoveredNode) : autoIndex;
    syncPopoverContent(activeNode, activeIdx);

    if (w < 1024) {
      positionPopover(activeNode, { x: 0, y: 0 });
      if (!reduced) {
        t += 0.014;
        schedule();
      }
      return;
    }

    /* 1. Subtle architectural registration dots on the diagram half */
    const step = 32;
    const startX = Math.floor((w * 0.45) / step) * step;
    ctx.fillStyle = c.gridDot;
    for (let x = startX; x < w - 16; x += step) {
      for (let y = 24; y < h - 20; y += step) {
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }

    const posMap = new Map();
    nodes.forEach((n) => posMap.set(n.id, nodePos(n, t)));

    /* 2. Crisp straight schematic connections + minimal signal dot on active edges */
    edges.forEach(([aId, bId], idx) => {
      const a = posMap.get(aId);
      const b = posMap.get(bId);
      const isHot = activeNode && (activeNode.id === aId || activeNode.id === bId);

      ctx.strokeStyle = isHot ? c.edgeActive : c.edge;
      ctx.lineWidth = isHot ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      if (isHot && !reduced) {
        const p = (t * 0.42 + idx * 0.23) % 1;
        const px = a.x + (b.x - a.x) * p;
        const py = a.y + (b.y - a.y) * p;
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    /* 3. Solid architectural nodes (no neon halo, no glassmorphism) */
    nodes.forEach((n) => {
      const p = posMap.get(n.id);
      const isActive = activeNode && activeNode.id === n.id;

      if (isActive && !reduced) {
        const pulse = (t * 0.55) % 1;
        const ringR = n.r + 3 + pulse * 14;
        ctx.strokeStyle = c.ring;
        ctx.globalAlpha = 1 - pulse;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = c.nodeBg;
      ctx.strokeStyle = isActive ? c.accent : c.nodeBorder;
      ctx.lineWidth = isActive ? 1.6 : 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, n.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isActive ? c.accent : c.nodeDot;
      ctx.beginPath();
      ctx.arc(p.x, p.y, n.id === 'core' ? 4.5 : (isActive ? 3.8 : 2.8), 0, Math.PI * 2);
      ctx.fill();

      ctx.font = (isActive || n.id === 'core')
        ? '600 12px "Manrope", "Noto Sans SC", sans-serif'
        : '500 11.5px "Manrope", "Noto Sans SC", sans-serif';
      ctx.fillStyle = isActive ? c.text : c.muted;
      ctx.textAlign = 'center';
      ctx.fillText(n.label, p.x, p.y + n.r + 18);
    });

    const activePos = posMap.get(activeNode.id);
    if (activePos) positionPopover(activeNode, activePos);

    if (!reduced) {
      t += 0.014;
      schedule();
    }
  };

  let running = false;
  let visible = true;
  let rafId = 0;
  function schedule() {
    if (running) rafId = requestAnimationFrame(draw);
  }
  const startLoop = () => {
    if (running || !visible || document.hidden) return;
    running = true;
    lastSwitch = performance.now();
    rafId = requestAnimationFrame(draw);
  };
  const stopLoop = () => {
    running = false;
    cancelAnimationFrame(rafId);
  };

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let hit = null;
    if (w >= 1024) {
      for (const n of nodes) {
        const p = nodePos(n, t);
        if (Math.hypot(mx - p.x, my - p.y) <= n.r + 14) {
          hit = n;
          break;
        }
      }
    }
    if (hit !== hoveredNode) {
      hoveredNode = hit;
      if (hit) autoIndex = nodes.indexOf(hit);
      lastSwitch = performance.now();
      lastRenderedId = null;
    }
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  canvas.addEventListener('mouseleave', () => {
    hoveredNode = null;
    lastSwitch = performance.now();
    lastRenderedId = null;
  });

  window.addEventListener('resize', () => {
    popPos.ready = false;
    resize();
    if (reduced) draw(performance.now());
  });
  resize();

  new MutationObserver(() => {
    if (reduced || !running) draw(performance.now());
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  if (reduced) {
    draw(performance.now());
  } else {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) startLoop(); else stopLoop();
      }, { rootMargin: '80px 0px' }).observe(canvas.parentElement);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopLoop(); else startLoop();
    });
    startLoop();
  }
})();
