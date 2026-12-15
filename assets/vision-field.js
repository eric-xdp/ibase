/*
 * Hero ambient field: restrained monochrome architectural flow lines + subtle lattice dots.
 * Scoped strictly to the hero banner so body text and product screenshots stay clean.
 * Dark mode: subtle zinc/silver hairlines with sparse cobalt filaments on #09090b.
 * Light mode: fine graphite hairlines with sparse cobalt filaments on #ffffff.
 */
(() => {
  const canvas = document.getElementById('vision-field');
  const host = document.getElementById('hero-stage');
  if (!canvas || !host) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = reducedMQ.matches;

  let W = 0;
  let H = 0;
  let dpr = 1;
  let running = false;
  let inView = true;
  let rafId = 0;
  let time = 0;
  let lastNow = 0;

  const isLight = () => document.documentElement.dataset.theme === 'light';

  const palette = () => (isLight()
    ? {
        dot: 'rgba(9, 9, 11, 0.085)',
        line: 'rgba(9, 9, 11, 0.075)',
        lineStrong: 'rgba(9, 9, 11, 0.13)',
        accent: 'rgba(29, 95, 209, 0.24)',
        node: 'rgba(29, 95, 209, 0.42)'
      }
    : {
        dot: 'rgba(255, 255, 255, 0.075)',
        line: 'rgba(255, 255, 255, 0.075)',
        lineStrong: 'rgba(255, 255, 255, 0.14)',
        accent: 'rgba(91, 156, 245, 0.28)',
        node: 'rgba(91, 156, 245, 0.55)'
      });

  /* Deterministic subtle architectural streamlines concentrated on the right side */
  const TRACKS = 14;
  const tracks = Array.from({ length: TRACKS }, (_, i) => ({
    idx: i,
    ratioY: 0.12 + (i / (TRACKS - 1)) * 0.76,
    phase: i * 0.72,
    amp1: 14 + (i % 4) * 7,
    amp2: 6 + (i % 3) * 4,
    speed: 0.28 + (i % 5) * 0.045,
    isAccent: i === 4 || i === 9,
    pulseOffset: (i * 0.17) % 1
  }));

  const resize = () => {
    const rect = canvas.parentElement.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const trackY = (tr, x, t) => {
    const nx = x / Math.max(W, 1);
    /* Calm convergence from gentle wave on right into structured horizontal lanes */
    const wave =
      Math.sin(nx * Math.PI * 2.1 + tr.phase + t * 0.35) * tr.amp1 +
      Math.cos(nx * Math.PI * 4.2 - tr.phase * 0.6 + t * 0.22) * tr.amp2;
    const envelope = Math.max(0.25, 1 - nx * 0.45);
    return tr.ratioY * H + wave * envelope;
  };

  const draw = () => {
    const c = palette();
    ctx.clearRect(0, 0, W, H);

    /* 1. Architectural micro-dot lattice on the right two-thirds */
    const step = W < 760 ? 34 : 38;
    const startX = Math.floor((W * 0.34) / step) * step;
    ctx.fillStyle = c.dot;
    for (let x = startX; x < W - 12; x += step) {
      for (let y = 24; y < H - 24; y += step) {
        ctx.fillRect(x, y, 1.25, 1.25);
      }
    }

    /* 2. Quiet architectural hairline streams */
    const segStep = W < 760 ? 22 : 16;
    const x0 = Math.floor(W * 0.26);
    for (let i = 0; i < tracks.length; i++) {
      const tr = tracks[i];
      ctx.beginPath();
      for (let x = x0; x <= W + segStep; x += segStep) {
        const y = trackY(tr, x, time);
        if (x === x0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = tr.isAccent ? c.accent : (i % 3 === 0 ? c.lineStrong : c.line);
      ctx.lineWidth = tr.isAccent ? 1.25 : 1;
      ctx.stroke();

      /* Crisp tiny moving signal marker on select lanes (no blurry neon glow) */
      if (tr.isAccent || i % 4 === 0) {
        const p = (tr.pulseOffset + time * tr.speed * 0.14) % 1;
        const px = x0 + p * (W - x0);
        const py = trackY(tr, px, time);
        ctx.fillStyle = tr.isAccent ? c.node : c.lineStrong;
        ctx.beginPath();
        ctx.arc(px, py, tr.isAccent ? 2.4 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const frame = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0.008, (now - lastNow) / 1000 || 0.016));
    lastNow = now;
    time += dt;
    draw();
    rafId = requestAnimationFrame(frame);
  };

  const start = () => {
    if (running || reduced || !inView || document.hidden) return;
    running = true;
    lastNow = performance.now();
    rafId = requestAnimationFrame(frame);
  };

  const stop = () => {
    running = false;
    cancelAnimationFrame(rafId);
  };

  resize();
  draw();
  if (!reduced) start();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView) start(); else stop();
    }, { rootMargin: '80px 0px' }).observe(host);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else start();
  });

  window.addEventListener('resize', () => {
    resize();
    draw();
  });

  new MutationObserver(() => {
    draw();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  reducedMQ.addEventListener?.('change', (e) => {
    reduced = e.matches;
    if (reduced) { stop(); draw(); } else { start(); }
  });
})();
