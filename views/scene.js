// Scenes: for a moment the island itself becomes a character (Yovy, or the Drop) with a card
// beside it — the adhan, a glass of water, a focus session. The island's own morph (size and
// place) does the transformation; the skin, face, limbs and props fade in after it.
(() => {
  const card = $('#scene-card');
  const face = $('.sc-face');
  const bar = $('.sc-bar b');
  const PROPS = ['cap', 'rug', 'band', 'laptop', 'glass'];
  let total = 0;
  let current = null;
  let hardEndAt = 0;
  let fallbackTimer = null;
  let blinkTimer = null;

  function classes(on, s) {
    island.classList.toggle('sc-Yovy', on && s?.who !== 'drop');
    island.classList.toggle('sc-drop', on && s?.who === 'drop');
    for (const p of PROPS) island.classList.toggle(`p-${p}`, on && s?.props?.includes(p));
    for (const a of ['rest', 'fold', 'type', 'hold']) island.classList.toggle(`arms-${a}`, on && (s?.arms || 'rest') === a);
    island.classList.toggle('glow-gold', on && s?.tone === 'gold');
  }

  function end(how = 'closed') {
    bridge.suppressHover?.();
    state.closedAt = Date.now();
    state.sceneUntil = 0;
    card.classList.remove('on');
    card.style.display = 'none'; // Force hide immediately!
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    if (blinkTimer) {
      clearTimeout(blinkTimer);
      blinkTimer = null;
    }
    const s = current;
    current = null;
    if (s && how !== 'button') s.onClose?.();
    classes(false, s);
    // Force reset hover and mode so island does not spring open to 'expanded'
    state.hover = false;
    state.pinned = false;
    island.classList.remove('scene', 'sc-Yovy', 'sc-drop', 'glow-gold');
    render();
    if (typeof reportRect === 'function') reportRect(true);
  }

  window.playScene = (s) => {
    current = s;
    classes(true, s);
    card.style.display = ''; // Re-enable display
    card.className = `scene-card ${s.tone || 'gold'}`;
    card.lang = s.lang || 'en';
    card.dir = s.lang === 'ar' ? 'rtl' : 'ltr';
    $('#sc-badge').textContent = s.badge || '';
    const title = $('#sc-title');
    title.textContent = s.title || '';
    title.classList.toggle('quran', !!s.quran);
    $('#sc-sub').innerHTML = s.sub || '';
    const btn = $('#sc-btn');
    btn.hidden = !s.button;
    if (s.button) btn.textContent = s.button.label;

    total = s.ms || 25000;
    const now = Date.now();
    state.sceneUntil = now + total;
    hardEndAt = now + total + 60000;

    if (fallbackTimer) clearTimeout(fallbackTimer);
    fallbackTimer = setTimeout(() => {
      end('timeout');
    }, total + 1000);

    bar.style.width = '100%';
    state.hover = false;
    render();
    positionIsland();
    requestAnimationFrame(() => {
      card.classList.add('on');
      if (typeof reportRect === 'function') reportRect(true);
    });
    if (typeof reportRect === 'function') {
      reportRect(true);
      setTimeout(() => reportRect(true), 60);
      setTimeout(() => reportRect(true), 150);
      setTimeout(() => reportRect(true), 300);
      setTimeout(() => reportRect(true), 500);
    }
    startBlink();
    return true;
  };
  window.sceneShowing = () => !!current;
  window.endScene = end;
  if (typeof globalThis !== 'undefined') {
    globalThis.sceneShowing = window.sceneShowing;
    globalThis.playScene = window.playScene;
    globalThis.endScene = window.endScene;
  }

  // Dismiss on close button (instant first-click response on pointerdown & click)
  const doCloseScene = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    end('close-btn');
  };
  const scCloseBtn = $('#sc-close');
  if (scCloseBtn) {
    scCloseBtn.addEventListener('pointerdown', doCloseScene);
    scCloseBtn.addEventListener('mousedown', doCloseScene);
    scCloseBtn.addEventListener('click', doCloseScene);
    scCloseBtn.addEventListener('mouseup', doCloseScene);
  }

  // Action button (instant execution on first pointerdown, mousedown, or click)
  const scBtn = $('#sc-btn');
  if (scBtn) {
    let handled = false;
    const doBtn = (e) => {
      if (handled) return;
      handled = true;
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      const fn = current?.button?.onClick;
      end('button');
      try { fn?.(); } catch (err) { console.error(err); }
      setTimeout(() => { handled = false; }, 600);
    };
    scBtn.addEventListener('pointerdown', doBtn);
    scBtn.addEventListener('mousedown', doBtn);
    scBtn.addEventListener('click', doBtn);
    window.handleScBtn = doBtn;
  }

  // Prevent clicks inside the scene card from dismissing accidentally
  card.addEventListener('pointerdown', (e) => e.stopPropagation());
  card.addEventListener('mousedown', (e) => e.stopPropagation());
  card.addEventListener('click', (e) => e.stopPropagation());

  // Clicking on the pet island itself dismisses the scene
  island.addEventListener('pointerdown', () => {
    if (current || state.sceneUntil > Date.now()) end('island-pointerdown');
  });
  island.addEventListener('click', () => {
    if (current || state.sceneUntil > Date.now()) end('island-click');
  });

  // Pressing Escape dismisses active scene
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (current || state.sceneUntil > Date.now())) end('escape');
  });

  // countdown tick (pauses when hovering so the user can click easily)
  setInterval(() => {
    if (!current) return;
    const now = Date.now();
    if (state.hover) {
      state.sceneUntil = Math.min(state.sceneUntil + 250, hardEndAt);
      return;
    }
    if (now >= state.sceneUntil || now >= hardEndAt) return end('timed-out');
    bar.style.width = `${Math.max(0, (state.sceneUntil - now) / total) * 100}%`;
  }, 250);

  function startBlink() {
    clearTimeout(blinkTimer); // a scene replacing another must not add a second loop
    if (!current) return;
    face.classList.add('blink');
    setTimeout(() => face.classList.remove('blink'), 130);
    blinkTimer = setTimeout(startBlink, 3000 + Math.random() * 2000);
  }
})();
