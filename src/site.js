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
      nowNo.textContent = current.querySelector('.work-no').textContent;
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
    // ページの途中へ飛んだとき（再読み込みや戻る操作）は、切り抜いた面が「見えていない」と判定されることがあるので、止まったところで見直す
    let settle = 0;
    const reveal = () => targets.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight * .9) { el.classList.add('is-in'); io.unobserve(el); }
    });
    window.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(reveal, 160); }, { passive: true });
  } else {
    targets.forEach((el) => el.classList.add('is-in'));
  }

  // ---- Hacolioの使い方：見えている間だけ、画面を押して次へ進む ----
  const narrow = window.matchMedia('(max-width: 760px)');
  const inView = (el, on, off) => {
    if (!('IntersectionObserver' in window)) { on(); return; }
    new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off && off()), { threshold: .35 }).observe(el);
  };
  document.querySelectorAll('[data-flow]').forEach((flow) => {
    const steps = [...flow.children];
    let at = -1; let timer = 0; let seen = false; let held = false;
    const show = (i) => {
      at = i;
      steps.forEach((li, n) => { li.classList.toggle('is-on', n <= i); li.classList.toggle('is-now', n === i); li.classList.remove('is-tap'); });
    };
    const wait = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
    const play = () => {
      if (!seen || held) return;
      if (at >= steps.length - 1) { if (narrow.matches) wait(() => { show(0); wait(play, 900); }, 2600); return; } // PCは並べたまま、スマホはくり返す
      const go = () => { show(at + 1); wait(play, narrow.matches ? 1500 : 750); };
      if (at >= 0 && 'tap' in steps[at].dataset) { steps[at].classList.add('is-tap'); wait(go, 460); } else go();
    };
    if (reduced.matches) show(narrow.matches ? 0 : steps.length - 1);
    else inView(flow, () => { seen = true; play(); }, () => { seen = false; clearTimeout(timer); steps.forEach((li) => li.classList.remove('is-tap')); });
    steps.forEach((li, i) => li.querySelector('button').addEventListener('click', () => {
      clearTimeout(timer);
      if (reduced.matches) { if (narrow.matches) show(i); return; }
      show(i); held = narrow.matches; // スマホで選んだら、その画面で止める
      wait(play, 750);
    }));
    narrow.addEventListener('change', () => { held = false; if (reduced.matches) show(narrow.matches ? 0 : steps.length - 1); else play(); });
  });
  document.querySelectorAll('[data-seen]').forEach((el) => inView(el, () => el.classList.add('is-on')));
  document.querySelectorAll('[data-tab]').forEach((tab) => {
    let timer = 0;
    if (reduced.matches) { tab.classList.add('is-open'); return; }
    const list = () => { tab.classList.remove('is-open'); timer = setTimeout(tap, 1500); };
    const tap = () => { tab.classList.add('is-tap'); timer = setTimeout(() => { tab.classList.add('is-open'); timer = setTimeout(() => { tab.classList.remove('is-tap'); timer = setTimeout(list, 2800); }, 700); }, 460); };
    inView(tab, () => { clearTimeout(timer); timer = setTimeout(tap, 900); }, () => { clearTimeout(timer); tab.classList.remove('is-tap', 'is-open'); });
  });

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

  // ---- 連絡先のBon君：封筒を持って歩き、のぞいた子につまずいて、封筒が舞い落ちる。一度だけ ----
  function bonTrip(lane) {
    const lerp=(a,b,t)=>a+(b-a)*t
    function clearFall(){
      $('mail').firstElementChild.setAttribute('stroke-width',2.5)
      $('ankles').removeAttribute('d')
      $('trunk').removeAttribute('transform')
      $('contour').setAttribute('d','M24 111a36 26.5 0 1 0 72 0a36 26.5 0 1 0 -72 0')
      for (const id of ['rear','front']) $(id).removeAttribute('transform')
      for (const id of ['blink','thud','oh','gasp']) $(id).style.opacity='0'
      $('eyeL').style.opacity=1
      $('blink').removeAttribute('transform')
      $('smile').style.opacity=1
    }
    // 胸の前面だけに描く。封筒と手は模様より手前に重ねる。
    function showChest(depth,tip=0) {
      const side=Math.sqrt(Math.max(0,1-depth*depth))
      const visible=depth>.32 && tip<1
      $('chestMark').style.visibility=visible?'visible':'hidden'
      if (!visible) return
      const width=depth*smooth((depth-.32)/.21)
      trans('chestMark','translate('+(60+27*side)+' '+(112+tip*24)+') scale('+width+' '+(1-tip)+')')
      $('chestMark').style.opacity=smooth((depth-.32)/.19)*(1-smooth((tip-.78)/.22))
    }
    function trip(ms){
      const hit=478, release=188, impact=ms-hit
      const lean=clamp((ms-108)/(hit-108)), fall=lean*lean
      const bump=Math.sin(pi*clamp(impact/178))
      const stop=1-(1-clamp(impact/226))**2
      const catchToe=smooth(ms/90), flinch=smooth((ms-56)/136)
      const gasp=smooth((ms-18)/56)*(1-smooth((ms-428)/84))
      const angle=81*fall-6*bump
      const bx=60+44*(.56*lean+.44*fall)+11*stop+3*catchToe*(1-lean)
      const by=111-4*Math.sin(pi*lean)+3*fall-3*bump+2*catchToe-2*flinch
      const px=bx+40*Math.sin(angle*rad)-3*gasp
      const tuck=smooth((impact-110)/215)
      const py=by-40*Math.cos(angle*rad)+2.6*fall-4*bump-3*gasp
      trans('torso','translate('+bx+' '+by+') rotate('+angle+') translate(-60 -111)')
      const unrotate='translate(60 111) rotate('+(-angle)+') translate('+(-bx)+' '+(-by)+')'
      trans('front',unrotate);trans('rear',unrotate)
      // 転ぶ直前の驚き、着地、顔を伏せたままの静止。
      const tilt=1.5+6*catchToe-16*flinch+flinch*8*smooth((ms-312)/110)+34*fall-5*bump+34*tuck
      trans('head',unrotate+' translate('+px+' '+py+') rotate('+tilt+') translate(-60 -71)')
      const wave=clamp(impact/460)
      trans('fire','translate(5 1) rotate('+(-12-26*fall+15*bump-14*tuck+13*Math.sin(3*pi*wave)*(1-wave))+' 54 41)')
      const wince=smooth((impact+95)/40)
      $('gasp').style.opacity=gasp
      $('smile').style.opacity=1-Math.max(gasp,wince)
      $('snout').style.opacity=1-wince
      $('eyeL').style.opacity=1-wince
      $('eyeR').style.opacity=1-wince
      $('blink').style.opacity=wince
      // 伏せたときも両目が腕の上に見える位置に。着地の表情を保つ。
      const settle=smooth((impact-32)/290)
      trans('blink','translate('+(76-5*settle)+' '+(68-1.5*settle)+') rotate('+(-48*settle)+') translate(-76 -68)')
      // 先に上体が前に倒れ、足先が遅れて着地。

      // 背中とおなかを横から見た輪郭。着地の前後は頭とは別に腰がついてくる。
      const sideView=smooth((ms-150)/308)
      const rest=smooth((impact-110)/280)
      const plant=smooth((ms-350)/128)
      const hipX=bx-60, hipY=by-111
      const baseY=lerp(137.5+hipY,150,plant)
      const arch=lerp(84.5+hipY,96+6*Math.sin(pi*clamp((impact+35)/122))-3*bump+1*rest,sideView)
      const rear=lerp(24,22,sideView)
      const front=96+11*sideView
      const low=baseY-hipY, high=arch-hipY
      const mid=(high+low)/2, half=(low-high)/2
      const dx=60-rear, dy=front-60
      const k=.55228475
      const bend=sideView
      const sag=mid+4*bend
      trans('trunk',unrotate+' translate('+hipX+' '+hipY+')')
      $('contour').setAttribute('d',[
        'M',rear,sag,
        'C',rear,mid-half*k,60-(k+.05*bend)*dx,high,60,high,
        'C',60+dy*k,high,front,mid-half*k,front,mid,
        'C',front,mid+half*k,60+dy*(k+.46*bend),low,60,low,
        'C',60-(k+.20*bend)*dx,low,rear,sag+half*(k-.08*bend),rear,sag,'Z'
      ].join(' '))
      showChest(.602,smooth((ms-152)/141))
      const kick=smooth((ms-67)/(hit-67))
      const trap=smooth((ms-128)/(hit-128))
      const trail=lerp(42+24*fall,hipX+21,kick)
      const back=lerp(78,hipX+20,trap)
      sole('left',trail,lerp(40*Math.sin(pi*.72*lean),32+5*bump-14*rest,kick),-kick*(54+12*bump-30*rest))
      sole('right',back,trap*(9+3*bump-5*rest),-trap*(25-16*rest))

      // 短い後ろ足を腰に沿わせたまま、つま先だけ遅れて着地させる。
      const lY=142-lerp(40*Math.sin(pi*.72*lean),32+5*bump-14*rest,kick)
      const rY=142-trap*(9+3*bump-5*rest)
      $('ankles').setAttribute('d','M'+trail+' '+lY+' Q'+(trail+5)+' '+(lY+4)+' '+(bx-18)+' '+(mid+hipY)+' M'+back+' '+rY+' L'+(bx-12*trap)+' '+(mid+hipY+3))

      // 抱えていた封筒を放り上げ、頂点を過ぎると左右に揺らしながら降ろす。
      const air=ms-release
      const carry=clamp(ms/release)
      const up=clamp(air/408), down=clamp((air-408)/2050)
      const toss=clamp((carry-.22)/.78)
      const startX=90.35+5*carry+37*toss*toss
      const startY=111.8+4*Math.sin(pi*carry)-30*toss*toss
      const apexX=lerp(219,253,clamp((landing-344)/104))
      const apexY=-2, travel=landing-apexX
      const swing=down*4.4*pi
      const drift=travel*(1-(1-down)**1.34)
      const sail= Math.sin(pi*down)**.72
      const flutter=sail*Math.sin(swing)
      const x=startX+(apexX-132.35)*up*(1.52-.52*up)+drift+31*flutter
      const sink=down-.06*(1-Math.exp(-down/.06))*(1-down)
      // 右角が先に触れ、紙の反対側が遅れて静かに下りる。
      const flatten=smooth((down-.76)/.24)
      const lay=clamp((air-2458)/175)
      const closing=(1-lay)**2
      const sway=lerp(-3.2,-21,toss)-12*Math.sin(up*pi)+31*smooth(up)-10*smooth(down/.32)+25*Math.cos(swing)*sail
      const tiltMail=lerp(sway,7*closing,flatten)
      const sheet=1-.52*sail*(.5+.5*Math.sin(swing+.4))-.22*Math.sin(pi*up)**2
      const pitch=lerp(sheet,.145+.055*closing,flatten)
      const plane=.777+.223*smooth(up)-.13*sail*Math.cos(swing)**2
      const skew=-.21*flatten
      const theta=tiltMail*rad
      const ax=plane*Math.cos(theta), ay=plane*Math.sin(theta)
      const bxPaper=skew*Math.cos(theta)-pitch*Math.sin(theta)
      const byPaper=skew*Math.sin(theta)+pitch*Math.cos(theta)
      const height=27.5*Math.abs(ay)+11.5*Math.abs(byPaper)+3.5*Math.hypot(ay,byPaper)
      const stroke=2.5-1.12*flatten
      $('mail').firstElementChild.setAttribute('stroke-width',stroke)
      const contact=150-height-.5*stroke*128/bon.getBoundingClientRect().width
      const freeY=startY+(apexY-81.8)*up*(2-up)+(134.5-apexY)*sink-4.5*Math.sin(2*swing)*sail
      const y=lerp(freeY,contact-(1-down)*142,flatten)
      trans('mail','matrix('+[ax,ay,bxPaper,byPaper,x,y].join(' ')+')')
      // 手の放す位置を封筒に合わせ、両手で体を受け止める。
      const open=smooth(air/224)
      for(const [arm,hand,dir] of [['arms','handL',-1],['farArm','handR',1]]){
        const sx=bx+dir*14.4*(1-fall)+11*fall, sy=by-9+fall*(dir<0?19:12)
        const reach=dir<0?26:39
        const wristX=startX-4+dir*22.2*Math.cos(tiltMail*rad)+10*smooth(air/105)
        const wristY=startY+dir*22.2*Math.sin(tiltMail*rad)-3*dir-16*Math.sin(pi*clamp(air/175))
        const hx=lerp(wristX,px+reach,open)
        const hy=lerp(wristY,141.2-4*bump,open)
        const elbowX=sx+5+20*smooth(ms/release)
        const elbowY=lerp(125-14*toss,141,open)
        $(arm).setAttribute('d','M'+sx+' '+sy+' Q'+elbowX+' '+elbowY+' '+hx+' '+hy)
        trans(hand,'translate('+hx+' '+hy+') rotate('+lerp(tiltMail,0,open)+') scale('+(1-dir*.13)+' 1)')
      }
      $('thud').style.opacity=smooth((impact+10)/32)*(1-smooth((impact-63)/125))
      trans('thud','translate('+(px+62)+' '+(126-10*clamp(impact/170))+') scale('+(.52+.55*clamp(impact/78))+')')
      $('oh').style.opacity=smooth((ms-12)/54)*(1-smooth((ms-166)/108))
      trans('oh','translate('+(px+32)+' '+(py-29)+') scale('+(.63+.5*gasp)+')')
    }
    const $ = (id) => document.getElementById(id)
    const bon = lane.querySelector('.postman')
    const pi=Math.PI, rad=pi/180, clamp=x=>Math.min(1,Math.max(0,x))
    const smooth=x=>clamp(x)**2*(3-2*clamp(x))
    const trans=(name,transform)=>$(name).setAttribute('transform',transform)
    let landing, steps, stride, distance, beat = 380, clock = 0, last = 0, frame = 0
    function measure(){
      const unit=bon.getBoundingClientRect().width/128
      const span=lane.getBoundingClientRect().width/unit
      landing=Math.max(344,Math.min(448,span*.32))
      distance=span-landing-36
      $("trip-point").style.transform="translateX("+(distance*unit)+"px)"
      steps=2*Math.max(2,Math.round(distance/89))
      stride=(distance-36)/(steps-1)
    }
    function sole(node,x,lift,angle){
      const cx=Number($(node).getAttribute("cx"))
      trans(node,'translate('+x+' '+(142-lift)+') rotate('+angle+') translate('+(-cx)+' -142)')
    }
    // 境目の下から顔を出し、足先に気づくと引っ込む。
    function peek(ms) {
      const start=Math.max(-1680,-steps*380-210)
      const rise=smooth((ms-start)/250)
      const over=Math.sin(Math.PI*clamp((ms-start-120)/240))
      const scare=smooth((ms+340)/110)
      const hide=.21*smooth((ms+207)/91)+.79*smooth((ms+106)/263)
      const pop=3.8*over+2.8*scare
      const x=107-2*rise-5.6*hide
      const y=150+42*(1-rise)-pop+47*hide
      trans('pipsqueak','translate('+x+' '+y+')')
      trans('littleHead','rotate('+(-7*rise+11*scare-12*hide)+' 0 -3)')
      trans('paws','translate('+x+' '+(150+8*(1-smooth((ms-start+36)/148))+9*smooth((ms+172)/119))+')')
      const glance=smooth((ms-start-72)/440)
      trans('pupils','translate('+(-1.7+.8*glance)+' '+(-.8-1.45*glance)+')')
      const blink=smooth((ms-start-433)/44)*(1-smooth((ms-start-492)/49))
      const shut=smooth((ms+174)/41)
      trans('tinyEyes','translate(0 -11) scale(1 '+(1+.13*scare-.9*blink)+') translate(0 11)')
      $('tinyEyes').style.opacity=1-shut
      $('squint').style.opacity=shut
      $('tinyAlert').style.opacity=scare*(1-smooth((ms+146)/114))
    }
    function pose(time){
      clearFall()
      peek((time-360-beat*steps)*380/beat)
      let phase=clamp((time-360)/(beat*steps))*steps
      const i=Math.min(steps-1,Math.floor(phase)), t=phase-i, side=i%2?-1:1
      const pin=78+i*stride, from=i===0?36:stride,to=i===steps-1?36:stride
      const swing=smooth((t-.085)/.81)
      const lift=Math.sin(pi*clamp((t-.065)/.85))**2
      const x=pin-60+((to+from)*(.43*t+.57*smooth(t))-from)/2
      const pivot=pin-x
      const free=pivot-from+(from+to)*swing
      const offset=(bon.getBoundingClientRect().width/128)*x
      bon.style.transform='translateX('+offset+'px)'
      sole(i%2?'left':'right',pivot,0,0)
      sole(i%2?'right':'left',free,15*lift,17*Math.sin(2*pi*swing))
      // 片足に体重を移す。着地前に上半身が少し沈む。
      const roll=side*4.7*lift
      const rise=3.1*lift-2.15*Math.sin(pi*clamp((t-.79)/.21))**2
      trans('torso','translate('+pivot+' '+(150-rise)+') rotate('+roll+') translate('+(-pivot)+' -150)')
      // 画面右が進行方向。角度は右向きを基準に、手前を負、奥を正とする。
      const start=smooth(time/360),end=0
      const walking=start*(1-end)
      const turn=delay=>Math.tanh(1.15*Math.cos(pi*(phase-delay)))/Math.tanh(1.15)
      const chest=(-40+(29-26*turn(0))*walking)*rad
      const face=(-48+(34-32*turn(.068))*walking)*rad
      const depth=-Math.sin(chest)
      const towards=-Math.sin(face)
      const lead=Math.cos(chest)
      showChest(depth)
      trans('head','rotate('+(-.42*roll + 2.5*depth)+' 60 91)')
      // 横顔になると奥の目が頭の向こうへ回り、手前の目だけが見える。
      const nearX=60+35*Math.cos(face-.71)
      trans('eyeL','translate('+nearX+' '+(65.5+2.6*towards)+') scale('+(.62+.46*towards)+' '+(.87+.14*towards)+')')
      const farAngle=face+.51
      const farWidth=Math.max(0,-Math.sin(farAngle))
      trans('eyeR','translate('+(60+36*Math.cos(farAngle)-6*farWidth)+' '+(65.5+1.8*towards)+') scale('+(.02+1.55*farWidth)+' .70)')
      $('eyeR').style.opacity=smooth(farWidth/.046)
      const muzzle=Math.max(0,Math.sin(.21-face))
      trans('snout','translate('+(60+37.8*Math.cos(face-.06))+' '+(76+2.3*towards)+') scale('+muzzle+' .91)')
      $('snout').style.opacity=smooth(muzzle/.24)
      trans('fire','translate('+(8*Math.cos(face))+' '+(2*towards)+') rotate('+(-.85*roll-8*walking-5*turn(.24)*walking)+' 54 41)')
      // 両手は封筒を抱えたまま。紙の厚みを残し、裏側からは封を隠す。
      const paper=chest-.23
      const paperDepth=-Math.sin(paper)
      const middle=60+38*lead, y=110-1.5*lift+3*depth
      const tilt=-roll*.46-8+8*depth
      const width=Math.hypot(paperDepth,.16)
      trans('mail','translate('+middle+' '+y+') rotate('+tilt+') scale('+width+' 1)')
      $('seal').style.opacity=smooth(paperDepth/.105)
      for(const [name,dir] of [['handL',-1],['handR',1]]){
        const dx=dir*29*paperDepth
        const hx=middle+dx-4, hy=y+dx*Math.sin(tilt*rad)-dir*3.8*lead
        const shoulder=60+dir*24*depth
        const elbow=shoulder+7
        $(dir<0?'arms':'farArm').setAttribute('d','M'+shoulder+' 102 Q'+elbow+' 125 '+hx+' '+hy)
        const size=1-dir*.16*lead
        trans(name,'translate('+hx+' '+hy+') rotate('+tilt+') scale('+size+')')
      }
      const elapsed=time-360-beat*steps
      if(elapsed>=0) trip(elapsed*380/beat)
    }
    function duration(){return 360+beat*(steps+3220/380)}
    function duration() { return 360 + beat * (steps + 3220 / 380) }
    const visible = () => bon.getBoundingClientRect().width > 0
    function tick(now) {
      clock = Math.min(duration(), clock + (last ? Math.min(65, now - last) : 0))
      last = now
      pose(clock)
      if (clock < duration()) frame = requestAnimationFrame(tick)
    }
    // 画面幅が変わったら、同じ進み具合のまま歩幅を測り直す
    function still() {
      if (!visible()) return
      const progress = steps ? clock / duration() : 0
      measure(); clock = progress * duration(); pose(clock)
    }
    window.addEventListener('resize', still)
    still()
    return {
      run() { if (!visible()) return; cancelAnimationFrame(frame); measure(); clock = 0; last = 0; frame = requestAnimationFrame(tick) },
      finish() { cancelAnimationFrame(frame); if (!visible()) return; measure(); clock = duration(); pose(clock) },
    }
  }

  // ---- Bon君：画面に見えるのは1体まで。前の1体が見えなくなるまで、次を出さない ----
  const bons = [...document.querySelectorAll('.hero .bon')];
  const spots = [...document.querySelectorAll('.bon-spot')];
  if ('IntersectionObserver' in window) {
    const inView = new Set();
    let shown = null;
    const letter = document.querySelector('.is-letter');
    const trip = letter && bonTrip(letter);
    // 画面の端に炎だけ見えた段階では走り出さない。
    let readyToRun = false, ran = false;
    function deliver() {
      if (!trip || shown !== letter || !readyToRun || ran) return;
      ran = true;
      if (!reduced.matches) trip.run(); // 動きを減らす設定では、封筒を持って立つ1枚のまま
    }
    reduced.addEventListener('change', () => { if (reduced.matches && ran) trip.finish(); });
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
  label('.phones', '次の画面へ');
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
    const active = Boolean(host && host.classList.contains('is-active') && !host.classList.contains('pin'));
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

  // ---- Hacolio：街の建物を選び、もう一度押すと中へ。スマホの画面も、その場所の画面に切り替わる ----
  const pins = [...document.querySelectorAll('.pin')];
  const note = document.querySelector('.town-note');
  const phones = document.querySelector('.phones');
  if (pins.length && phones) {
    const views = [...phones.querySelectorAll('.sp-view')];
    const town = { note: note.textContent, shots: views.map((v) => ({ src: v.firstElementChild.getAttribute('src'), alt: v.firstElementChild.alt })) };
    const places = pins.map((p) => ({
      note: p.dataset.note,
      shots: [{ src: p.dataset.leftSrc, alt: p.dataset.leftAlt }, { src: p.dataset.rightSrc, alt: p.dataset.rightAlt }],
    }));
    let picked = -1;  // 1回押して選んだ建物
    let inside = -1;  // いま中にいる建物（-1は街）
    let turn = 0;
    const load = ({ src, alt }) => {
      const img = new Image(780, 1688);
      img.alt = alt;
      img.src = src;
      return img.decode().then(() => img, () => img);
    };
    const hint = () => {
      pins.forEach((p, n) => { p.dataset.cursor = picked !== n ? '選ぶ' : inside === n ? '街に戻る' : '中に入る'; });
      setLabel(document.querySelector('.pin:hover, .phones:hover'));
    };
    const choose = (i) => pins.forEach((p, n) => { p.classList.toggle('is-active', n === i); p.setAttribute('aria-pressed', String(n === i)); });

    async function show(i) {
      const back = i < 0;
      const place = back ? town : places[i];
      inside = i;
      picked = i;
      choose(back ? 0 : i); // 街の画面では、はじめと同じく自宅が選ばれている
      note.textContent = place.note;
      hint();
      const my = ++turn;
      const next = await Promise.all(place.shots.map(load));
      if (my !== turn) return; // 読み込みを待つ間に、別の建物へ進んだ
      views.forEach((view, n) => {
        const old = view.lastElementChild;
        view.querySelectorAll('img').forEach((img) => { if (img !== old) img.remove(); });
        view.append(next[n]);
        if (reduced.matches) { old.remove(); return; }
        const side = back ? -1 : 1;
        const time = { duration: 520, delay: n * 90, easing: 'cubic-bezier(.22, .8, .2, 1)', fill: 'backwards' };
        old.animate([{ transform: 'none' }, { transform: `translateX(${side * -28}%)` }], { ...time, fill: 'both' });
        next[n].animate([{ transform: `translateX(${side * 100}%)` }, { transform: 'none' }], time).finished.then(() => old.remove(), () => {});
      });
      // スマホでは街の下に画面があるので、見えていなければ見える分だけ送る
      const under = phones.getBoundingClientRect().top - note.getBoundingClientRect().bottom >= 0;
      const hidden = views[0].getBoundingClientRect().bottom + 16 - innerHeight;
      if (under && hidden > 0) scrollBy({ top: hidden, behavior: reduced.matches ? 'auto' : 'smooth' });
    }

    pins.forEach((pin, i) => {
      pin.addEventListener('click', () => {
        const name = pin.querySelector('span').textContent;
        if (picked === i && inside === i) { show(-1); return; }
        if (picked === i) {
          if (!reduced.matches) pin.querySelector('b').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'ease-out' });
          show(i);
          return;
        }
        picked = i;
        choose(i);
        hint();
        places[i].shots.forEach(load); // 次に押したとき、すぐ切り替わるように
        note.textContent = inside === i ? places[i].note : `「${name}」を選びました。もう一度押すと中に入れます`;
      });
    });
    // スマホの絵を押しても、自宅 → 会社 → 実家 → 街 の順に進む
    phones.addEventListener('click', () => show(inside + 1 < places.length ? inside + 1 : -1));
  }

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
