// site.js — 作品の色、実際のサイトに切り替わる画面、カーソル、表示の演出
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const setPointer = () => { root.classList.toggle('has-hover', fine.matches); root.classList.toggle('no-hover', !fine.matches); };
  setPointer();
  fine.addEventListener('change', setPointer);

  // ---- 読み込み時の演出 ----
  document.querySelectorAll('.reel li').forEach((li, i) => li.style.setProperty('--i', i));
  Promise.race([
    document.fonts ? Promise.all([document.fonts.load('1em "Archivo Black"', 'K'), document.fonts.ready]) : Promise.resolve(),
    new Promise((resolve) => setTimeout(resolve, 1200)),
  ]).catch(() => {}).then(() => requestAnimationFrame(() => root.classList.add('is-ready')));

  // ---- 文字を1字ずつに分ける（読み上げは元の文のまま） ----
  // 1字ずつの箱にすると書体のカーニングが効かなくなるので、Switzer 500 の字形を測って決めた
  // 字間の補正をここで足す（単位は 1/1000em。となり合う字の間の白い面積をそろえる）
  const KERN = {
    Ev: -6, ve: -4, Lu: -24, um: 6, mo: 2, os: -2, Mu: 2, us: -2, sk: 0, Be: -2, ea: -8, au: -4, ut: 4, ty: 44,
    Po: -10, or: 0, rt: 46, tf: 44, fo: 2, ol: 2, li: 8, io: 4, Su: 0, uk: 6, ki: -12, im: 8, ma: -4, Ke: -46, es: 0, sh: 2, hi: 6, ik: 8,
    Pl: -6, la: 0, ay: -22, ye: -14, er: -2, Ha: -6, ac: 0, co: -6,
    iy: -6, yo: -12, ot: 2, to: -8, oi: 4, is: 0, ii: 8, i1: -34, 11: -72, 12: -36, 24: -52, '4@': -6, '@g': 4, gm: 6, ai: 4, il: 8, 'l.': -14, '.c': -30, om: 4,
  };
  function split(el) {
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    let i = 0;
    text.split(' ').forEach((word, n) => { // 単語の途中では折り返さない
      if (n) { el.append(' '); i += 1; }
      const box = document.createElement('span');
      box.setAttribute('aria-hidden', 'true');
      if (text.includes(' ')) box.style.cssText = 'display:inline-block;white-space:nowrap';
      [...word].forEach((c, at) => {
        const span = document.createElement('span');
        span.className = 'ch';
        span.style.setProperty('--c', i++);
        const kern = KERN[word[at - 1] + c];
        if (kern) span.style.marginLeft = kern / 1000 + 'em';
        span.textContent = c;
        box.append(span);
      });
      el.append(box);
    });
  }
  document.querySelectorAll('.work-title').forEach((title) => {
    split(title);
    title.addEventListener('pointerenter', () => {
      if (reduced.matches || title.classList.contains('is-waving')) return;
      title.classList.add('is-waving');
      setTimeout(() => title.classList.remove('is-waving'), 700 + title.textContent.length * 35);
    });
  });
  const mailText = document.querySelector('.mail > span:first-child');
  if (mailText) split(mailText);

  // ---- 序：指した作品の色に、ページ全体が染まる ----
  const reelLinks = [...document.querySelectorAll('.reel a[data-work]')];
  const reel = document.querySelector('.reel');
  function paint(link) {
    if (!link) { ['--page', '--fg'].forEach((name) => root.style.removeProperty(name)); return; }
    const style = getComputedStyle(link);
    root.style.setProperty('--page', style.getPropertyValue('--tint'));
    root.style.setProperty('--fg', style.getPropertyValue('--on'));
  }
  reelLinks.forEach((a) => {
    a.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') paint(a); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) paint(a); });
  });
  reel.addEventListener('pointerleave', () => paint(null));
  reel.addEventListener('focusout', () => paint(null));
  reel.addEventListener('click', () => paint(null));

  // ---- ヘッダーの現在地・進み具合、画面の奥行き ----
  const works = [...document.querySelectorAll('.work')];
  const nowNo = document.querySelector('.bar-now-no');
  const nowTitle = document.querySelector('.bar-now-title');
  const navLinks = [...document.querySelectorAll('.bar-nav a')];
  const about = document.getElementById('about');
  const contact = document.getElementById('contact');
  const floaters = [...document.querySelectorAll('.stage:not(.stage-hacolio) .shot-sp, .stage .shot-photo, .about-photo img')];
  let ticking = false;

  function update() {
    ticking = false;
    const line = innerHeight * .5;
    const current = works.find((w) => {
      const r = w.getBoundingClientRect();
      return r.top <= line && r.bottom > line;
    });
    root.classList.toggle('is-in-work', Boolean(current));
    if (current) {
      nowNo.textContent = current.id.slice(-2);
      nowTitle.textContent = current.dataset.title;
    }
    if (scrollY > innerHeight * .6) paint(null);

    const section = contact.getBoundingClientRect().top < line ? 'contact'
      : about.getBoundingClientRect().top < line ? 'about' : current ? 'works' : '';
    navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + section));

    // スマホ画面や写真が、少し遅れてついてくる
    if (!reduced.matches) {
      floaters.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > innerHeight + 200) return;
        const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
        el.style.setProperty('--py', (p * (el.closest('.about-photo') ? r.height * -.015 : 40)).toFixed(1) + 'px');
      });
    }
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  update();

  // ---- スクロールで現れる ----
  const groups = [
    ['.work-head', false], ['.stage', false], ['.lead', false], ['.points section', true], ['.grow', false], ['.study', false], ['.work-fig', false], ['.work-foot .demo-box, .work-foot .thumbs li, .info', false],
    ['.about-photo', false], ['.about-text', false], ['.contact > *:not(footer, .is-letter)', true],
  ];
  const targets = [];
  groups.forEach(([selector, stagger]) => {
    document.querySelectorAll(selector).forEach((el, i) => {
      el.classList.add('rv');
      if (stagger) el.style.setProperty('--i', i % 6);
      targets.push(el);
    });
  });
  if ('IntersectionObserver' in window && !reduced.matches) {
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    targets.forEach((el) => io.observe(el));
  } else {
    targets.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- 強調の帯：紹介文が読める高さまで来たら、1度だけ引く ---------- */
  const marks = document.querySelectorAll('.mk:not(.is-drawn)');
  if ('IntersectionObserver' in window && !reduced.matches) {
    const draw = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      draw.unobserve(entry.target);
      // 文字が浮かび上がってから引き始める
      setTimeout(() => entry.target.classList.add('is-drawn'), 450);
    }), { rootMargin: '0px 0px -22% 0px' });
    marks.forEach((el) => draw.observe(el));
  } else {
    marks.forEach((el) => el.classList.add('is-drawn'));
  }

  // ---- Bon君：画面に見えるのは1体まで。前の1体が見えなくなるまで、次を出さない ----
  const bons = [...document.querySelectorAll('.hero .bon')];
  const spots = [...document.querySelectorAll('.bon-spot')];
  if ('IntersectionObserver' in window) {
    const inView = new Set();
    let shown = null;
    const letter = document.querySelector('.is-letter');
    // 画面の端に炎だけ見えた段階では走り出さない。
    let readyToRun = false;
    function deliver() {
      if (shown !== letter || !readyToRun || letter.classList.contains('has-run')) return;
      if (reduced.matches) letter.classList.add('has-run');
      else letter.classList.add('delivering');
    }
    function finish() {
      letter.classList.add('has-run');
      letter.classList.remove('delivering');
    }
    letter.addEventListener('animationend', (event) => {
      if (event.animationName === 'bon-deliver') finish();
    });
    reduced.addEventListener('change', () => {
      if (reduced.matches && letter.classList.contains('delivering')) finish();
    });
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((entry) => inView[entry.isIntersecting ? 'add' : 'delete'](entry.target));
      const deliveryEntry = entries.find((entry) => entry.target === letter);
      if (deliveryEntry) readyToRun = deliveryEntry.intersectionRatio >= .9;
      const first = bons.find((el) => inView.has(el)); // 名前からのぞく1体は、いつも出ている
      if (first) shown = first;
      else if (!inView.has(shown)) shown = spots.find((el) => inView.has(el)) || null;
      spots.forEach((el) => el.classList.toggle('is-on', el === shown));
      deliver();
    }, { threshold: [0, .9] });
    [...bons, ...spots].forEach((el) => watch.observe(el));
  }

  // ---- 過去と現在：つまみで見比べる ----
  document.querySelectorAll('.grow').forEach((grow) => {
    const cmp = grow.querySelector('.cmp');
    const range = cmp.querySelector('input');
    const [now, old] = cmp.querySelectorAll('img');
    let frame = 0;
    const set = (x) => { cmp.style.setProperty('--x', x); range.setAttribute('aria-valuetext', `過去の画面 ${Math.round(x)}%`); };
    // 過去の画面から、現在の画面へ開いていき、真ん中で止まる
    function sweep() {
      cancelAnimationFrame(frame);
      range.value = 50;
      if (reduced.matches) { set(50); return; }
      const start = performance.now();
      const step = (t) => {
        const p = Math.min(1, Math.max(0, (t - start - 350) / 1100));
        set(100 - 50 * (1 - (1 - p) ** 4));
        if (p < 1) frame = requestAnimationFrame(step);
      };
      set(100);
      frame = requestAnimationFrame(step);
    }
    range.addEventListener('input', () => { cancelAnimationFrame(frame); set(Number(range.value)); });
    const items = [...grow.querySelectorAll('.grow-list li')];
    let turn = 0;
    items.forEach((li) => {
      const button = li.querySelector('button');
      const load = () => ['old', 'new'].forEach((k) => { new Image().src = button.dataset[k]; });
      button.addEventListener('pointerenter', load, { once: true });
      button.addEventListener('click', async () => {
        if (li.classList.contains('is-on')) { sweep(); return; }
        items.forEach((x) => { x.classList.toggle('is-on', x === li); x.querySelector('button').setAttribute('aria-expanded', String(x === li)); });
        const mine = ++turn;
        const next = [button.dataset.new, button.dataset.old].map((src) => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); });
        await Promise.all(next);
        if (mine !== turn) return; // 読み込み中に、ほかの項目が押された
        const title = button.textContent;
        [[now, 'new'], [old, 'old']].forEach(([img, k]) => { img.src = button.dataset[k]; img.alt = img.alt.replace(/：.*/, '：' + title); });
        sweep();
      });
    });
    if ('IntersectionObserver' in window) {
      const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); sweep(); } }, { threshold: .5 });
      seen.observe(cmp);
    }
  });

  // ---- カーソル：指している物に合わせて、何ができるかを添える ----
  const cursor = document.querySelector('.cursor');
  const cursorLabel = cursor.querySelector('span');
  const label = (selector, text) => document.querySelectorAll(selector).forEach((el) => { el.dataset.cursor = text; });
  label('.reel a', '見る');
  label('.screen[data-live]', '触ってみる');
  label('.screen[data-sound]', '音ありで開く');
  label('.screen.is-slides', 'ほかの画面へ');
  label('.demo', '再生');
  label('.cmp', '左右に動かす');
  label('.thumbs a', '拡大');
  label('.pin', '選ぶ');
  label('.mail', 'メールを書く');
  const mouse = { x: -100, y: -100 };
  const pos = { x: -100, y: -100 };
  let cursorFrame = 0;
  function moveCursor() {
    const ease = reduced.matches ? 1 : .22;
    pos.x += (mouse.x - pos.x) * ease;
    pos.y += (mouse.y - pos.y) * ease;
    cursor.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    cursorFrame = Math.abs(mouse.x - pos.x) + Math.abs(mouse.y - pos.y) > .2 ? requestAnimationFrame(moveCursor) : 0;
  }
  function setLabel(target) {
    const host = target && target.closest ? target.closest('[data-cursor]') : null;
    const active = Boolean(host && host.classList.contains('is-active'));
    const text = host && !active ? host.dataset.cursor : '';
    if (cursorLabel.textContent !== text) cursorLabel.textContent = text;
    cursor.classList.toggle('has-label', Boolean(text));
    cursor.classList.toggle('is-hidden', active);
  }
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    mouse.x = event.clientX; mouse.y = event.clientY;
    if (!cursorFrame) cursorFrame = requestAnimationFrame(moveCursor);
    setLabel(event.target);
  }, { passive: true });
  // スクロールで下の物が入れ替わったら、添える言葉も直す
  let labelTimer = 0;
  window.addEventListener('scroll', () => {
    if (!fine.matches || mouse.x < 0 || labelTimer) return;
    labelTimer = setTimeout(() => { labelTimer = 0; setLabel(document.elementFromPoint(mouse.x, mouse.y)); }, 120);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));

  // ---- 拡大表示（ほかの画面）と、全画面のサイト ----
  const viewer = document.querySelector('.viewer');
  const vImg = viewer.querySelector('img');
  const vFrame = viewer.querySelector('iframe');
  const vCap = viewer.querySelector('figcaption');
  const canDialog = typeof viewer.showModal === 'function';
  function openSite(url, text) {
    if (!canDialog) { window.open(url, '_blank', 'noopener'); return; }
    viewer.classList.add('is-site');
    vFrame.title = text;
    vFrame.src = url;
    vCap.textContent = text;
    viewer.showModal();
  }
  if (canDialog) {
    document.querySelectorAll('.thumbs a').forEach((a) => {
      a.addEventListener('click', (event) => {
        event.preventDefault();
        const img = a.querySelector('img');
        viewer.classList.remove('is-site');
        vImg.src = a.getAttribute('href');
        vImg.alt = img ? img.alt : '';
        vCap.textContent = a.textContent.trim();
        viewer.showModal();
        viewer.scrollTop = 0;
      });
    });
    viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', (event) => { if (event.target === viewer || event.target.tagName === 'FIGURE') viewer.close(); });
    viewer.addEventListener('close', () => { vImg.removeAttribute('src'); vFrame.removeAttribute('src'); });
  }

  // ---- 作品の画面：乗せると実際のサイトに切り替わり、押すと操作できる ----
  const LIVE_WIDTH = 1440;
  const sizer = 'ResizeObserver' in window
    ? new ResizeObserver((entries) => entries.forEach(({ target, contentRect }) => target.style.setProperty('--k', String(contentRect.width / LIVE_WIDTH))))
    : null;

  document.querySelectorAll('.screen[data-live]').forEach((screen) => {
    const shot = screen.querySelector('.screen-shot');
    const title = screen.closest('.work').dataset.title;
    screen.style.setProperty('--ratio', String(shot.getAttribute('width') / shot.getAttribute('height')));
    screen.style.setProperty('--k', String(screen.clientWidth / LIVE_WIDTH || .5));
    if (sizer) sizer.observe(screen);
    const sound = 'sound' in screen.dataset; // 音が出る作品は、押すまで読み込まない
    let frame = null;
    let timer = 0;

    function load() {
      if (frame) return;
      frame = document.createElement('iframe');
      frame.className = 'screen-live';
      frame.title = `${title}（実際のサイト）`;
      frame.tabIndex = -1;
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-forms');
      if (sound) frame.allow = 'autoplay';
      frame.addEventListener('load', () => frame.classList.add('is-loaded'), { once: true });
      frame.src = screen.dataset.live;
      screen.append(frame);
    }
    screen.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse' || sound) return;
      timer = setTimeout(() => { load(); screen.classList.add('is-live'); }, 220);
    });
    screen.addEventListener('pointerleave', () => {
      clearTimeout(timer);
      const used = screen.classList.contains('is-active');
      screen.classList.remove('is-live', 'is-active');
      if (used && frame) { frame.remove(); frame = null; } // 操作したあとに離れたら閉じる（音も止まる）
    });
    screen.addEventListener('click', (event) => {
      if (event.target.closest('.screen-open') || !fine.matches) return;
      load();
      screen.classList.add('is-live', 'is-active');
      screen.style.removeProperty('--rx'); screen.style.removeProperty('--ry');
      setLabel(screen);
    });
    // タッチの端末では、全画面で実際のサイトを開く
    screen.querySelector('.screen-open').addEventListener('click', () => openSite(screen.dataset.live, `${title}（実際のサイト）`));
  });

  // 画面の傾き：カーソルの位置に合わせて、ほんの少しだけ
  document.querySelectorAll('.stage:not(.stage-hacolio)').forEach((stage) => {
    const screen = stage.querySelector('.screen');
    if (!screen) return;
    stage.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || reduced.matches || screen.classList.contains('is-active')) return;
      const r = screen.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width - .5;
      const y = (event.clientY - r.top) / r.height - .5;
      screen.style.setProperty('--ry', (x * 4).toFixed(2) + 'deg');
      screen.style.setProperty('--rx', (y * -3).toFixed(2) + 'deg');
    });
    stage.addEventListener('pointerleave', () => { screen.style.removeProperty('--rx'); screen.style.removeProperty('--ry'); });
  });

  // 実際のサイトがない作品は、乗せている間ほかの画面に切り替わる
  document.querySelectorAll('.screen.is-slides').forEach((screen) => {
    let timer = 0;
    screen.addEventListener('pointerenter', () => {
      screen.classList.add('is-sliding');
      timer = setInterval(() => screen.classList.toggle('is-sliding'), 1800);
    });
    screen.addEventListener('pointerleave', () => { clearInterval(timer); screen.classList.remove('is-sliding'); });
  });

  // ---- Hacolio：オンボーディングの街。建物を選び、もう一度押すと中へ ----
  const pins = [...document.querySelectorAll('.pin')];
  const note = document.querySelector('.town-note');
  pins.forEach((pin) => {
    pin.addEventListener('click', () => {
      const name = pin.querySelector('span').textContent;
      if (pin.classList.contains('is-active') && pin.dataset.picked) {
        note.textContent = `「${name}」の中へ。アプリでは部屋や棚をたどって、しまった場所まで行けます`;
        if (!reduced.matches) pin.querySelector('b').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'ease-out' });
        return;
      }
      pins.forEach((p) => { p.classList.toggle('is-active', p === pin); p.setAttribute('aria-pressed', String(p === pin)); delete p.dataset.picked; });
      pin.dataset.picked = '1';
      note.textContent = `「${name}」を選びました。もう一度押すと中に入れます`;
    });
  });

  // ---- 操作デモ：押したときに初めて動画を読み込む ----
  document.querySelectorAll('.demo[data-src]').forEach((button) => {
    button.addEventListener('click', () => {
      const video = document.createElement('video');
      video.className = 'demo-video';
      video.controls = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.poster = button.dataset.poster;
      video.setAttribute('aria-label', button.dataset.label || '操作デモ');
      video.src = button.dataset.src;
      button.replaceWith(video);
      video.play().catch(() => {});
      video.focus();
    });
  });

  // ---- 制作過程の動画：見えている間だけ再生する。自分で止めたら、押すまで動かさない ----
  document.querySelectorAll('.study-film').forEach((film) => {
    const video = film.querySelector('video');
    const toggle = film.querySelector('.study-toggle');
    if (!('IntersectionObserver' in window)) return; // 標準の操作ボタンのまま使う
    let visible = false;
    let wanted = !reduced.matches; // 動きを減らす設定では、完成した形の静止画を出しておく
    video.controls = false;
    video.muted = true;
    toggle.hidden = false;
    const paint = () => {
      toggle.textContent = video.paused ? '再生' : '一時停止';
      toggle.classList.toggle('is-playing', !video.paused);
      toggle.setAttribute('aria-label', video.paused ? '比較動画を再生' : '比較動画を一時停止');
    };
    const sync = () => {
      if (visible && wanted) video.play().catch(paint); // 自動再生できない端末では「再生」のまま残る
      else video.pause();
    };
    ['play', 'pause'].forEach((type) => video.addEventListener(type, paint));
    toggle.addEventListener('click', () => { wanted = video.paused; sync(); });
    reduced.addEventListener('change', () => { wanted = !reduced.matches; sync(); });
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: .35 }).observe(video);
    paint();
  });

  // ---- メールアドレスをコピー ----
  const toast = document.querySelector('.toast');
  let toastTimer = 0;
  function say(text) {
    toast.textContent = text;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2200);
  }
  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        say('メールアドレスをコピーしました');
      } catch {
        say(button.dataset.copy);
      }
    });
  });
})();
