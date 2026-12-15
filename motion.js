(() => {
  'use strict';
  const get = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const root = document.documentElement;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const control = get('#motion');
  const scene = get('.scene');
  const effects = new Set();
  let muted = false;
  try { muted = localStorage.getItem('zf-motion') === 'off'; } catch {}
  const quiet = () => preference.matches || muted;
  const play = (node, frames, duration = 340) => {
    if (quiet() || !node.animate) return;
    const animation = node.animate(frames, {duration, easing:'cubic-bezier(.22,.73,.25,1)'});
    effects.add(animation);
    const cleanup = () => effects.delete(animation);
    animation.oncancel = animation.onfinish = cleanup;
  };
  function syncPreference() {
    root.classList.toggle('quiet',quiet());
    control.hidden = preference.matches;
    control.title = quiet() ? '开启网页动效' : '关闭网页动效';
    control.setAttribute('aria-pressed',String(!quiet()));
    if (quiet()) {
      effects.forEach(animation => animation.cancel());
      resetView();
    }
  }
  control.addEventListener('click', () => {
    muted = !muted;
    try { localStorage.setItem('zf-motion', muted ? 'off' : 'on'); } catch {}
    syncPreference();
  });
  preference.addEventListener?.('change', syncPreference);
  syncPreference();

  // Screen-space parallax is small, so the artwork stays under its hit targets.
  function resetView() {
    scene.style.removeProperty('--px');
    scene.style.removeProperty('--py');
  }
  const hero = get('.hero');
  hero.addEventListener('pointermove', e => {
    if (quiet() || e.pointerType !== 'mouse' || scene.classList.contains('divided')) return;
    const bounds = hero.getBoundingClientRect();
    scene.style.setProperty('--px', (e.clientX / innerWidth - .5) * 24 + 'px');
    scene.style.setProperty('--py', ((e.clientY - bounds.top) / bounds.height - .5) * 21 + 'px');
  },{passive:true});
  hero.addEventListener('pointerleave', resetView);

  // Interactive illustration of Split. No game state is read or saved.
  const demo = get('.demo');
  const trigger = get('.split-key');
  const tap = get('.tap-red');
  const label = trigger.querySelector('span');
  const countdown = trigger.querySelector('b');
  const choices = all('.ball-choice');
  const message = get('#announcement');
  let state = 'idle';
  let chosen = null;
  let deadline = 0;
  let interval = 0;
  let pendingReset = 0;
  const names = ['本体','分身'];
  function display(text, description) {
    label.textContent = text;
    trigger.setAttribute('aria-label',description || text);
  }
  function tick() {
    if (state !== 'choose') return;
    const left = Math.ceil((deadline - performance.now())/1000);
    if (left <= 0) { finishChoice(); return; }
    if (countdown.textContent !== left+'s') countdown.textContent = left+'s';
  }
  function idle() {
    clearInterval(interval);
    clearTimeout(pendingReset);
    state = 'idle';
    scene.classList.remove('divided','has-pick','settled','kept-copy');
    tap.hidden = false;
    choices.forEach(btn => btn.hidden = true);
    countdown.hidden = true;
    trigger.removeAttribute('aria-disabled');
    display('试试分裂', '试试分裂，六秒内选择一颗红球保留');
  }
  function begin() {
    idle();
    resetView();
    chosen = null;
    state = 'choose';
    deadline = performance.now() + 6000;
    tap.hidden = true;
    choices.forEach(btn => {
      btn.hidden = false;
      btn.setAttribute('aria-pressed','false');
    });
    scene.classList.add('divided');
    display('选一颗保留');
    trigger.setAttribute('aria-disabled','true');
    countdown.hidden = false;
    message.textContent = '红球已分裂。六秒内可改选本体或分身，超时未选将保留领先的球。';
    tick();
    interval = setInterval(tick,100);
    if (trigger.matches(':focus-visible')) choices[0].focus({preventScroll:true});
  }
  function finishChoice() {
    clearInterval(interval);
    state = 'settled';
    // The second marble is further along the bend in this illustration.
    const keep = chosen ?? 1;
    const restoreFocus = choices.includes(document.activeElement);
    scene.classList.remove('divided','has-pick');
    scene.classList.toggle('kept-copy', keep === 1);
    scene.classList.add('settled');
    choices.forEach(btn => btn.hidden = true);
    countdown.hidden = true;
    tap.hidden = false;
    trigger.removeAttribute('aria-disabled');
    const result = chosen === null ? '分身领先，自动保留' : '已保留' + names[keep];
    display(result, result + '，点击再试一次');
    message.textContent = result;
    if (restoreFocus) trigger.focus({preventScroll:true});
    pendingReset = setTimeout(idle,2050);
  }
  tap.addEventListener('click', begin);
  trigger.addEventListener('click', () => {
    if (state !== 'choose') begin();
  });
  choices.forEach((btn,i) => btn.addEventListener('click', () => {
    if (state !== 'choose') return;
    if (performance.now() >= deadline) { finishChoice(); return; }
    chosen = i;
    choices.forEach((node,j) => node.setAttribute('aria-pressed', String(j === i)));
    scene.classList.add('has-pick');
    display('已选' + names[i] + '，可改选');
    message.textContent = '已选中' + names[i] + '，倒计时结束前可改选。';
    play(btn.querySelector('span'),[{scale:'.85'},{scale:'1.13'},{scale:'1'}],300);
  }));
  demo.addEventListener('keydown',event => {
    if (event.key !== 'Escape' || state === 'idle') return;
    idle();
    trigger.focus({preventScroll:true});
  });
  demo.hidden = false;

  // Single-pass entrance cues. Text and actual values are always present.
  const refill = get('.refill');
  const rerun = get('.rerun');
  rerun.hidden = false;
  rerun.addEventListener('click', () => {
    refill.classList.remove('run');
    void refill.offsetWidth;
    refill.classList.add('run');
  });
  const lights = get('.lights');
  for (let i = 0; i < 31; i++) {
    const spark = document.createElement('i');
    spark.style.cssText = '--x:' + (i*37 % 99) + '%;--y:' + (i*23 % 93 + 4) +
      '%;--size:' + (i % 4 + 1) + 'px;--period:' + (5+i%6) + 's;--delay:-' + (i*.73) + 's';
    lights.append(spark);
  }
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) if (isIntersecting) {
        if (!quiet()) target.classList.add('run');
        reveal.unobserve(target);
      }
    },{threshold:.18});
    all('.stills,.section-title,.test-chart,.refill').forEach(el => reveal.observe(el));
    const ambient = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        target.classList.toggle('offstage',!isIntersecting);
        if (!isIntersecting && target === scene && state !== 'idle') idle();
      }
    });
    ambient.observe(scene);
    ambient.observe(lights);
  }

  // The result updates synchronously in site.js, even while the gesture is ongoing.
  const net = get('#net');
  let previous = Number(net.textContent);
  function updateChips() {
    const current = Number(net.textContent);
    if (previous === current || quiet()) { previous = current; return; }
    const up = current > previous;
    previous = current;
    play(net,[{transform:'scale(.91)'},{transform:'scale(1.09)'},{transform:'scale(1)'}],265);
    play(get('.chips'),[{translate:'0 -5px'},{translate:up?'0 -13px':'0 0'},{translate:'0 -5px'}],320);
  }
  get('.calculator').addEventListener('input', updateChips);
  all('.toggle button').forEach(btn => btn.addEventListener('click',updateChips));

  function stepTransition(selector, caption) {
    const buttons = all(selector);
    let last = 0;
    buttons.forEach((button,i) => button.addEventListener('click', () => {
      if (last === i) return;
      last = i;
      play(get(caption),[{opacity:.55,translate:'0 5px'},{opacity:1,translate:'0 0'}]);
      if (button.matches('[data-shot]')) {
        play(button.querySelector('.mini-card,.mini-ball'),[
          {transform:'translateY(3px) rotate(-16deg)'},{transform:'translateY(-5px) rotate(6deg)'},{transform:'none'}
        ],410);
      }
    }));
  }
  stepTransition('.steps button','#shotText');
  stepTransition('.thumbs button','.tracks figcaption');
  all('#mapImage,#shotPhoto,#fullMap').forEach(image => {
    let initial = !image.complete && image.hasAttribute('src');
    image.addEventListener('load', () => {
      if (initial) { initial=false; return; }
      play(image,[{opacity:.55,transform:'scale(1.023)'},{opacity:1,transform:'scale(1)'}],285);
    });
  });
})();
