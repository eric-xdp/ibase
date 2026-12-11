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
      particle: light ? 'rgba(15, 23, 42, 0.16)' : 'rgba(203, 213, 225, 0.22)',
      particleLine: light ? 'rgba(2, 132, 199, 0.13)' : 'rgba(86, 182, 247, 0.13)',
      edge: light ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.085)',
      edgeActive: light ? 'rgba(2, 132, 199, 0.58)' : 'rgba(86, 182, 247, 0.62)',
      nodeBg: light ? 'rgba(255, 255, 255, 0.92)' : 'rgba(18, 20, 29, 0.86)',
      nodeBorder: light ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.13)',
      text: light ? '#111827' : '#eceef4',
      muted: light ? '#64748b' : '#949bb0',
      accent: light ? '#0284c7' : '#56b6f7',
      emerald: light ? '#059669' : '#34d399',
      violet: light ? '#7c3aed' : '#a78bfa'
    };
  };

  // Product-first mind-map nodes (clear, human language; zero developer jargon)
  const nodes = [
    {
      id: 'core',
      label: 'Ibase 工作台',
      tag: '核心中枢',
      desc: '桌面端本地优先 AI 工作台，把对话助手、多账号浏览与业务插件融为一体。',
      rx: 0.74,
      ry: 0.43,
      r: 30,
      colorKey: 'accent'
    },
    {
      id: 'tools',
      label: '海量能力自动匹配',
      tag: '智能调度',
      desc: '说出目标即可从数百项业务工具中精准调用，复杂任务自动交由专家分身并行完成。',
      rx: 0.58,
      ry: 0.22,
      r: 19,
      colorKey: 'emerald'
    },
    {
      id: 'models',
      label: '多模型自由切换',
      tag: '灵活选型',
      desc: '支持自有密钥与团队统一模型服务，按任务自由切换模型，用量余额一目了然。',
      rx: 0.89,
      ry: 0.22,
      r: 19,
      colorKey: 'violet'
    },
    {
      id: 'browser',
      label: '多账号隔离浏览',
      tag: '互不串号',
      desc: '不同项目与店铺拥有完全独立的登录态与本地缓存，多账号同时在线稳如磐石。',
      rx: 0.57,
      ry: 0.57,
      r: 19,
      colorKey: 'accent'
    },
    {
      id: 'plugins',
      label: '业务插件随装随用',
      tag: '开放生态',
      desc: '按团队场景按需安装扩展套件，新功能静默平滑升级，日常工作无需中断重装。',
      rx: 0.90,
      ry: 0.55,
      r: 19,
      colorKey: 'emerald'
    },
    {
      id: 'approval',
      label: '关键操作先审后行',
      tag: '安全护栏',
      desc: '查询自动执行，改价、发单等写入动作必经人工确认，并留存完整执行轨迹。',
      rx: 0.74,
      ry: 0.14,
      r: 16,
      colorKey: 'violet'
    },
    {
      id: 'local',
      label: '数据留在本机',
      tag: '隐私可控',
      desc: '对话记录、账号凭据与业务数据留在本地安全边界内，亦可一键定制企业专属版。',
      rx: 0.65,
      ry: 0.72,
      r: 16,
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
    const floatX = reduced ? 0 : Math.sin(time * 0.55 + n.rx * 11) * 4.5;
    const floatY = reduced ? 0 : Math.cos(time * 0.5 + n.ry * 9) * 4.5;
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
      if (!reduced) {
        t += 0.014;
        requestAnimationFrame(draw);
      }
      return;
    }

    const posMap = new Map();
    nodes.forEach((n) => posMap.set(n.id, nodePos(n, t)));

    edges.forEach(([aId, bId], idx) => {
      const a = posMap.get(aId);
      const b = posMap.get(bId);
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const curveOffset = (idx % 2 === 0 ? 1 : -1) * 18;
      const ctrl = { x: mx + curveOffset * 0.6, y: my - curveOffset };

      const isHot = hoveredNode && (hoveredNode.id === aId || hoveredNode.id === bId);
      ctx.strokeStyle = isHot ? c.edgeActive : c.edge;
      ctx.lineWidth = isHot ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
      ctx.stroke();

      if (!reduced) {
        const progress = (t * 0.34 + idx * 0.19) % 1;
        const pt = quadPoint(a, ctrl, b, progress);
        const pulseColor = isHot ? c.accent : c.emerald;
        const glow = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, 7);
        glow.addColorStop(0, pulseColor);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    nodes.forEach((n) => {
      const p = posMap.get(n.id);
      const isHover = hoveredNode && hoveredNode.id === n.id;
      const accentColor = c[n.colorKey] || c.accent;

      const haloRadius = n.id === 'core' ? n.r * 2.8 : (isHover ? n.r * 2.4 : n.r * 1.7);
      const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, haloRadius);
      grad.addColorStop(0, accentColor + (n.id === 'core' || isHover ? '36' : '18'));
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = c.nodeBg;
      ctx.strokeStyle = isHover ? accentColor : c.nodeBorder;
      ctx.lineWidth = isHover || n.id === 'core' ? 1.4 : 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, n.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, n.id === 'core' ? 5.2 : 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = n.id === 'core' ? '600 13px Inter, "Noto Sans SC", sans-serif' : '500 12px Inter, "Noto Sans SC", sans-serif';
      ctx.fillStyle = isHover || n.id === 'core' ? c.text : c.muted;
      ctx.textAlign = 'center';
      ctx.fillText(n.label, p.x, p.y + n.r + 20);
    });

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
        if (Math.hypot(mouse.x - p.x, mouse.y - p.y) <= n.r + 14) {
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
