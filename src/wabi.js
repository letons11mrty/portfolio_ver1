import './work-page-switch.js';

// wabi.js — サイト全体の動き。
// 動きはすべて「紙が下から上へ送られる」向きで、表紙⇄制作ノートの切り替えと揃える。
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---- 読み込み時：書体が揃ってから序を送り出す ----
  const ready = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 800))]).then(() => {
    requestAnimationFrame(() => root.classList.add('is-loaded'));
  });

  // ---- デモ動画：最初はサムネイルとボタンだけ。押すと動画を読み込む ----
  document.querySelectorAll('.w-demo').forEach((box) => {
    const { src, poster, label } = box.dataset;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'w-demo-btn';
    const thumbnail = document.createElement('img');
    thumbnail.className = 'w-demo-thumb';
    thumbnail.src = poster;
    thumbnail.alt = '';
    thumbnail.loading = 'lazy';
    const caption = document.createElement('span');
    caption.textContent = '操作デモを再生する';
    btn.append(thumbnail, caption);
    btn.setAttribute('aria-label', `${label}を再生する`);
    btn.addEventListener('click', () => {
      const v = document.createElement('video');
      v.src = src;
      v.poster = poster;
      v.controls = true;
      v.preload = 'metadata';
      v.muted = true;
      v.playsInline = true;
      v.loop = true;
      v.setAttribute('aria-label', `${label}（無音）`);
      v.addEventListener('play', () => {
        document.querySelectorAll('.w-demo video').forEach((other) => {
          if (other !== v) other.pause();
        });
      });
      v.addEventListener('error', () => {
        const message = document.createElement('p');
        message.className = 'w-demo-error';
        message.setAttribute('role', 'status');
        message.textContent = '動画を読み込めませんでした。もう一度お試しください。';
        box.replaceChildren(btn, message);
      }, { once: true });
      box.replaceChildren(v);
      v.play().catch(() => {});
    });
    box.appendChild(btn);
  });

  // ---- 作品の表紙を、操作できない飾りとして複製する ----
  function coverClone(work) {
    const source = work.querySelector('.project-cover');
    const shell = document.createElement('div');
    shell.className = 'w-banner-shell w-cover-clone';
    const cover = document.createElement('div');
    cover.className = source.className;
    cover.innerHTML = source.innerHTML;
    cover.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    cover.querySelectorAll('img').forEach((img) => { img.alt = ''; });
    shell.append(cover);
    shell.setAttribute('aria-hidden', 'true');
    shell.inert = true;
    return shell;
  }

  // ---- 作品一覧：各カードに作品のバナーを常に表示する ----
  // バナーは横長の構図（幅 720px）で組み、カードの幅に合わせて縮小する。
  const RENDER_WIDTH = 720;
  const cards = [...document.querySelectorAll('.w-card[data-work]')];
  const resize = 'ResizeObserver' in window
    ? new ResizeObserver((entries) => entries.forEach(({ target, contentRect }) => {
      target.style.setProperty('--s', String(contentRect.width / RENDER_WIDTH));
    }))
    : null;
  cards.forEach((card) => {
    const media = card.querySelector('.w-card-media');
    const work = document.getElementById(card.dataset.work);
    if (!media || !work) return;
    const zoom = document.createElement('span');
    zoom.className = 'w-card-zoom';
    zoom.append(coverClone(work));
    media.append(zoom);
    media.style.setProperty('--s', String(media.clientWidth / RENDER_WIDTH));
    if (resize) resize.observe(media);
  });

  // ---- ヘッダー：いまどの作品を見ているか／ページ全体の進み具合 ----
  const nowNum = document.querySelector('.w-now-num');
  const nowTitle = document.querySelector('.w-now-title');
  const works = [...document.querySelectorAll('.w-work')];
  const navLinks = [...document.querySelectorAll('.w-nav a')];
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href')));
  const worksEnd = document.getElementById('about');
  let ticking = false;

  function updateHeader() {
    ticking = false;
    const line = innerHeight * .45;
    const current = works.find((work) => {
      const r = work.getBoundingClientRect();
      return r.top <= line && r.bottom > line;
    });
    if (current) {
      nowNum.textContent = current.dataset.num;
      nowTitle.textContent = current.querySelector('.w-work-title h2').textContent;
    }
    root.classList.toggle('is-in-work', Boolean(current));

    const max = document.documentElement.scrollHeight - innerHeight;
    root.style.setProperty('--progress', max > 0 ? (scrollY / max).toFixed(4) : 0);

    // 作品一覧〜最後の作品までは「作品」、以降は各章
    let active = -1;
    sections.forEach((section, i) => {
      if (section && section.getBoundingClientRect().top <= line) active = i;
    });
    if (active === 0 && worksEnd && worksEnd.getBoundingClientRect().top <= line) active = 1;
    navLinks.forEach((a, i) => a.classList.toggle('is-current', i === active));
  }
  const requestHeader = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateHeader); }
  };
  window.addEventListener('scroll', requestHeader, { passive: true });
  window.addEventListener('resize', requestHeader);
  updateHeader();

  // ---- スクロールで現れる（下から送られる） ----
  const groups = [
    ['.w-section-head', false],
    ['.w-index-list li', true],
    ['.w-work-media', false],
    ['.w-work-body > *', true],
    ['.w-about-portrait', false],
    ['.w-about-body', false],
    ['.w-mail, .w-social, .w-foot', true],
  ];
  const targets = [];
  groups.forEach(([selector, stagger]) => {
    const found = document.querySelectorAll(selector);
    found.forEach((el, i) => {
      el.classList.add('w-reveal');
      if (stagger) el.style.setProperty('--i', String(Math.min(i % 8, 6)));
      targets.push(el);
    });
  });
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px' }
  );
  targets.forEach((el) => io.observe(el));
})();
