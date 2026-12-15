/* ==========================================================================
   Ibase Cosmos & Interactive Motion Engine
   - Zero external dependencies
   - Pauses offscreen & on hidden tabs
   - Respects prefers-reduced-motion
   ========================================================================== */
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isLight = () => document.documentElement.dataset.theme === 'light';

  /* ------------------------------------------------------------------------
     1. Subtle Stardust Canvas Helper (Hero diagonal + Finale spotlight)
     ------------------------------------------------------------------------ */
  function mountStardust(canvasId, options) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let particles = [];
    let rafId = 0;
    let visible = true;

    const createParticles = () => {
      const count = Math.min(options.maxCount, Math.max(24, Math.floor((w * h) / options.density)));
      particles = Array.from({ length: count }, (_, i) => {
        const clustered = i < count * options.clusterRatio;
        let x, y;
        if (options.mode === 'hero' && clustered) {
          // Bias along the upper-left diagonal beam toward lower-left window corner
          const t = Math.random();
          const spread = (Math.random() - 0.5) * Math.min(w * 0.28, 300);
          x = w * (0.04 + t * 0.26) + spread;
          y = h * (0.04 + t * 0.72) + (Math.random() - 0.5) * 90;
        } else if (options.mode === 'finale' && clustered) {
          // Bias inside the central vertical spotlight cone
          const spread = (Math.random() - 0.5) * Math.min(w * 0.42, 460);
          x = w * 0.5 + spread;
          y = h * (0.14 + Math.random() * 0.68);
        } else {
          x = Math.random() * w;
          y = Math.random() * h;
        }
        return {
          x,
          y,
          r: 0.65 + Math.random() * (clustered ? 1.45 : 1.05),
          baseAlpha: clustered ? 0.36 + Math.random() * 0.52 : 0.14 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          speed: 0.5 + Math.random() * 1.1,
          vx: (Math.random() - 0.5) * 0.09,
          vy: options.mode === 'finale' ? -0.05 - Math.random() * 0.12 : (Math.random() - 0.5) * 0.08,
          tint: Math.random() > 0.32 ? 'white' : 'lavender'
        };
      });
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createParticles();
      draw(0);
    };

    const draw = (time) => {
      ctx.clearRect(0, 0, w, h);
      const light = isLight();
      const tSec = time * 0.001;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reducedMotion && time > 0) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -10) p.x = w + 10;
          if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10;
          if (p.y > h + 10) p.y = -10;
        }
        const twinkle = reducedMotion ? 1 : 0.58 + 0.42 * Math.sin(tSec * p.speed + p.phase);
        const alpha = p.baseAlpha * twinkle * (light ? 0.35 : 1);

        if (light) {
          ctx.fillStyle = `rgba(76, 72, 255, ${alpha.toFixed(3)})`;
        } else if (p.tint === 'lavender') {
          ctx.fillStyle = `rgba(176, 182, 255, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        if (!light && p.r > 1.55) {
          ctx.fillStyle = `rgba(138, 144, 255, ${(alpha * 0.28).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const loop = (time) => {
      if (!visible || document.hidden || reducedMotion) {
        rafId = 0;
        return;
      }
      draw(time);
      rafId = requestAnimationFrame(loop);
    };

    const start = () => {
      if (reducedMotion || rafId || !visible || document.hidden) return;
      rafId = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    resize();
    if ('ResizeObserver' in window) {
      new ResizeObserver(resize).observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) start(); else stop();
      }, { threshold: 0.02 });
      io.observe(canvas);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop(); else start();
    });

    const mo = new MutationObserver(() => draw(performance.now()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    start();
  }

  mountStardust('hero-cosmos', { mode: 'hero', maxCount: 92, density: 13500, clusterRatio: 0.56 });
  mountStardust('finale-cosmos', { mode: 'finale', maxCount: 64, density: 15000, clusterRatio: 0.72 });

  /* ------------------------------------------------------------------------
     2. Hero Product Window Scene Switcher
     ------------------------------------------------------------------------ */
  const heroTabs = Array.from(document.querySelectorAll('.hero-scene-tab'));
  const heroPanels = Array.from(document.querySelectorAll('.hero-scene-panel'));
  heroTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.scene;
      heroTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      heroPanels.forEach((p) => {
        p.classList.toggle('is-active', p.dataset.scenePanel === target);
      });
    });
  });

  /* ------------------------------------------------------------------------
     3. Hanging Status Tags Gentle Auto-Lit Cycle + Hover
     ------------------------------------------------------------------------ */
  const hangItems = Array.from(document.querySelectorAll('.hang-item'));
  if (hangItems.length) {
    let litIndex = 1; // Default highlight: "审批按规矩自动通过"
    let hangPaused = false;

    const applyLit = (idx) => {
      litIndex = idx;
      hangItems.forEach((item, i) => item.classList.toggle('is-lit', i === idx));
    };

    hangItems.forEach((item, i) => {
      item.addEventListener('mouseenter', () => { hangPaused = true; applyLit(i); });
      item.addEventListener('mouseleave', () => { hangPaused = false; });
      item.addEventListener('click', () => { applyLit(i); });
    });

    if (!reducedMotion) {
      setInterval(() => {
        if (hangPaused || document.hidden) return;
        applyLit((litIndex + 1) % hangItems.length);
      }, 3600);
    }
  }

  /* ------------------------------------------------------------------------
     4. Four-Stage Circuit × AI Core Interactive Switcher
     ------------------------------------------------------------------------ */
  const board = document.getElementById('journey-core');
  const stageNodes = Array.from(document.querySelectorAll('[data-stage-btn]'));
  const proofTabs = Array.from(document.querySelectorAll('[data-proof-tab]'));
  const proofPanes = Array.from(document.querySelectorAll('[data-proof-pane]'));
  const statusEl = document.getElementById('stage-proof-status');

  if (board && stageNodes.length) {
    let activeStage = 1; // 1-based; default Stage 2 ("协作") so real screenshot is immediately stunning, or 0? Let's start at Stage 2 ("协作") or Stage 1? Wait: let's start at Stage 2 (real screenshot + diff overlay!) or Stage 1? Let's check: Stage 2 shows real 2x WebP approval-inbox + approval-diff right away! Actually let's start at index 1 (Stage 2) or index 0 (Stage 1)? Let's check prompt: "自动循环高亮 4 个阶段（也可点击/悬停任意阶段卡）... 第 2 阶段同时展示审批待办 + 写操作安全确认浮层...". Starting at Stage 2 (`stage="2"`) looks super impressive on first scroll because it showcases the real 2x app screenshot + floating diff confirmation immediately!
    let pauseUntil = 0;
    let hovered = false;

    const labels = [
      '第一阶段 · 接入（1 / 4）',
      '第二阶段 · 协作（2 / 4）',
      '第三阶段 · 沉淀（3 / 4）',
      '第四阶段 · 自治（4 / 4）'
    ];

    const selectStage = (idx, manual) => {
      activeStage = idx;
      if (manual) pauseUntil = Date.now() + 14000;
      board.dataset.branch = idx < 2 ? 'top' : 'bottom';

      stageNodes.forEach((btn, i) => {
        const on = i === idx;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
      proofTabs.forEach((tab, i) => {
        const on = i === idx;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', String(on));
      });
      proofPanes.forEach((pane, i) => {
        pane.classList.toggle('is-active', i === idx);
      });
      if (statusEl) statusEl.textContent = labels[idx] || '';
    };

    stageNodes.forEach((btn, i) => {
      btn.addEventListener('click', () => selectStage(i, true));
      btn.addEventListener('mouseenter', () => { hovered = true; selectStage(i, false); });
      btn.addEventListener('mouseleave', () => { hovered = false; });
    });
    proofTabs.forEach((tab, i) => {
      tab.addEventListener('click', () => selectStage(i, true));
    });

    selectStage(activeStage, false);

    if (!reducedMotion) {
      setInterval(() => {
        if (hovered || document.hidden || Date.now() < pauseUntil) return;
        selectStage((activeStage + 1) % stageNodes.length, false);
      }, 5600);
    }
  }

  /* ------------------------------------------------------------------------
     5. Bento Live Activity Stream Subtle Highlight Cycle
     ------------------------------------------------------------------------ */
  const streamItems = Array.from(document.querySelectorAll('.stream-item'));
  if (streamItems.length) {
    let sIdx = 0;
    let sHovered = false;
    const setStream = (idx) => {
      sIdx = idx;
      streamItems.forEach((el, i) => el.classList.toggle('is-active', i === idx));
    };
    streamItems.forEach((el, i) => {
      el.addEventListener('mouseenter', () => { sHovered = true; setStream(i); });
      el.addEventListener('mouseleave', () => { sHovered = false; });
    });
    if (!reducedMotion) {
      setInterval(() => {
        if (sHovered || document.hidden) return;
        setStream((sIdx + 1) % streamItems.length);
      }, 3400);
    }
  }
})();
