'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const choose = (group, active) => group.forEach(item =>
  item.setAttribute('aria-pressed', String(item === active)));

const menu = $('#nav');
const toggle = $('#menuToggle');
function setMenu(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.querySelector('use').setAttribute('href', open ? '#ico-close' : '#ico-menu');
}
toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
document.addEventListener('click', e => {
  if (!e.target.closest('#menuToggle')) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('header')) setMenu(false);
});
const navLinks = $$('#nav a');
const sections = navLinks.map(a => $(a.hash));
const reading = $('.reading');
const distance = reading.querySelector('i');
let selectedNav = 0;
let updating = false;
function markSection() {
  let current = 0;
  const limit = $('header').offsetHeight + Math.min(130, window.innerHeight * .22);
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= limit) current = index;
  });
  const length = document.documentElement.scrollHeight - innerHeight;
  if (Math.ceil(scrollY) >= length - 2) current = sections.length - 1;
  reading.classList.toggle('started', scrollY > 6);
  distance.style.width = Math.max(0,Math.min(1,scrollY / Math.max(1,length))) * 100 + '%';
  if (selectedNav !== current) {
    navLinks[selectedNav].removeAttribute('aria-current');
    navLinks[current].setAttribute('aria-current', 'location');
    selectedNav = current;
  }
  updating = false;
}
function refreshNav() {
  if (updating) return;
  updating = true;
  requestAnimationFrame(markSection);
}
window.addEventListener('scroll', refreshNav, {passive:true});
window.addEventListener('resize', refreshNav);
if ('ResizeObserver' in window) new ResizeObserver(refreshNav).observe(document.body);
markSection();

// Select real captures. Seek into the same cut as the cover button.
const shots = [
  ['分裂', 7, '红球一分为二，左侧出现分身视角，黄球暂列第一', $('#shotText').textContent],
  ['拉拢', 9, '黄球被拉回，右侧排行榜上的红球来到第一', '我趁黄球还在附近打出「拉拢」。黄球被拉回，右侧的实时排名里，红球从第二升到第一。'],
  ['选择分身', 12, '左侧分身视角亮起黄框，本体和其他球挤在一起', '本体被球群缠住，分身已经冲上坡。我点选左上角的小窗，留下分身。黄框表示选择已生效。']
];
const steps = $$('.steps button');
steps.forEach((step, i) => step.addEventListener('click', () => {
  const [name, seconds, alt, caption] = shots[i];
  choose(steps, step);
  $('#shotPhoto').src = 'assets/move-' + step.dataset.shot + '.jpg';
  $('#shotPhoto').alt = alt;
  $('#zoomShot').href = $('#shotPhoto').src;
  $('#zoomShot').setAttribute('aria-label', '放大查看' + name + '画面');
  $('#shotText').textContent = caption;
  $('.shot').dataset.start = seconds;
  $('.shot').hash = 't=' + seconds;
  $('.shot').setAttribute('aria-label', '从' + name + '操作开始看实机');
}));

// Mirror the single-round reward + payout - stake in pre_race_rules.gd.
const outcomes = [$('#win'), $('#lose')];
function settle() {
  const reward = Number($('#rank').value);
  const stake = Number($('#stake').value);
  const payout = $('#win').getAttribute('aria-pressed') === 'true' ? 2 * stake : 0;
  const delta = reward + payout - stake;
  $('#amount').value = stake;
  outcomes.forEach(button => { button.disabled = stake === 0; });
  $('#formula').textContent = stake === 0 ? '名次奖 ' + reward + '，本局未下注' :
    '名次奖 ' + reward + ' ＋ 返还 ' + payout + ' − 本金 ' + stake;
  $('#net').textContent = (delta > 0 ? '+' : '') + delta;
  $('#net').classList.toggle('negative', delta < 0);
  $('#compare').textContent = delta === 30 ? '和不下注的第一名收益相同。' :
    '比不下注的第一名' + (delta > 30 ? '多' : '少') + '赚 ' + Math.abs(delta - 30) + ' 枚筹码。';
}
outcomes.forEach(button => button.addEventListener('click', () => {
  choose(outcomes, button);
  settle();
}));
$('.calculator').addEventListener('input', settle);
$('.calculator').addEventListener('submit', event => event.preventDefault());
settle();

const waterRule = $('.current');
const versionButtons = $$('.versions button');
$('.versions').hidden = false;
versionButtons.forEach(button => button.addEventListener('click', () => {
  choose(versionButtons,button);
  waterRule.dataset.version = button.dataset.version;
  $('#currentCaption').textContent = button.dataset.version === 'before'
    ? '水流与领跑的弹珠重叠。'
    : '水流在领跑者前方 2 米生成。';
}));

const maps = $$('.thumbs button');
const mapLink = $('#mapLink');
maps.forEach((btn, i) => btn.addEventListener('click', () => {
  choose(maps, btn);
  const title = btn.querySelector('span').textContent;
  $('#mapImage').src = btn.querySelector('img').src;
  $('#mapImage').alt = title + '赛道，俯视实机画面';
  mapLink.href = $('#mapImage').src;
  mapLink.setAttribute('aria-label', '放大' + title + '实机画面');
  $('#mapName').textContent = title;
  $('#mapN').textContent = '0' + (i + 1) + ' / 05';
  $('#mapDesc').textContent = btn.dataset.desc;
}));

// Native links remain available if dialog or inline media are unavailable.
const viewer = $('#viewer');
const video = $('video');
const photo = $('#fullMap');
const direct = $('#direct');
const prepare = (event, title, info) => {
  if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return false;
  event.preventDefault();
  $('#caption').textContent = title;
  $('#videoInfo').textContent = info;
  direct.href = event.currentTarget.href;
  return true;
};
$$('[data-film]').forEach(anchor => anchor.addEventListener('click', event => {
  if (!prepare(event, '弹珠派对 · 分裂与拉拢', '实机演示　/　00:24')) return;
  video.hidden = false;
  video.src = anchor.href.split('#')[0];
  const start = Number(anchor.dataset.start || 0);
  if (start) video.currentTime = start;
  viewer.showModal();
  const playing = video.play();
  if (playing) playing.catch(() => {});
}));
video.addEventListener('error', () => {
  if (viewer.open && !video.hidden) $('#videoInfo').textContent = '未能播放，请单独打开视频';
});
// Keep related captures together and preserve each video's independent play control.
const galleryControls = $('#galleryControls');
let slides = [];
let index = 0;
function showSlide(target) {
  if (!slides.length) return;
  index = (target + slides.length) % slides.length;
  const item = slides[index];
  photo.src = item.src;
  photo.alt = item.alt;
  direct.href = item.src;
  $('#caption').textContent = item.title;
  $('#photoIndex').textContent = (index + 1) + ' / ' + slides.length;
}
function openGallery(event, items, current) {
  if (!prepare(event, '', '')) return;
  slides = items;
  showSlide(current);
  galleryControls.hidden = false;
  photo.hidden = false;
  viewer.showModal();
}
$$('[data-group]').forEach(anchor => anchor.addEventListener('click', event => {
  const group = $$('[data-group]').filter(item => item.dataset.group === anchor.dataset.group);
  openGallery(event, group.map(item => ({
    title: item.dataset.title, src: item.href, alt: item.querySelector('img')?.alt || item.dataset.title
  })), group.indexOf(anchor));
}));
mapLink.addEventListener('click', event => {
  openGallery(event, maps.map(btn => ({
    title: btn.querySelector('span').textContent, src: btn.querySelector('img').src, alt: btn.dataset.desc
  })), maps.findIndex(btn => btn.getAttribute('aria-pressed') === 'true'));
});
$('#zoomShot').addEventListener('click', event => {
  openGallery(event, shots.map(([name, seconds, alt], i) => ({
    title: name + ' · 00:' + String(seconds).padStart(2,'0'), src: 'assets/move-' + (i + 1) + '.jpg', alt
  })), steps.findIndex(btn => btn.getAttribute('aria-pressed') === 'true'));
});
$('#previousPhoto').addEventListener('click', () => showSlide(index - 1));
$('#nextPhoto').addEventListener('click', () => showSlide(index + 1));
viewer.addEventListener('keydown', event => {
  if (!slides.length || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  showSlide(index + (event.key === 'ArrowRight' ? 1 : -1));
});
let touchStart;
photo.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
photo.addEventListener('touchend', event => {
  if (!touchStart || event.touches.length) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) showSlide(index + (dx < 0 ? 1 : -1));
}, {passive:true});
photo.addEventListener('touchcancel', () => {
  touchStart = null;
});
viewer.addEventListener('click', event => {
  if (event.target === viewer || event.target.closest('.close')) viewer.close();
});
viewer.addEventListener('close', () => {
  slides = [];
  galleryControls.hidden = true;
  video.pause();
  video.hidden = photo.hidden = true;
  video.removeAttribute('src');
  video.load();
  photo.removeAttribute('src');
});
let clearCopy;
const trial = $('#trial');
const trialStatus = $('.trial-status');
const trialHint = trialStatus.textContent;
const trialUrl = $('#trialUrl');
const trialButton = $('.try-game');
trialButton.addEventListener('click', event => {
  if (!trial.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  trialStatus.textContent = trialHint;
  trialUrl.hidden = true;
  trial.showModal();
});
$('#dismissTrial').addEventListener('click', () => trial.close());
trial.addEventListener('click', event => {
  if (event.target === trial) trial.close();
});
$('#copyTrial').addEventListener('click', async () => {
  const link = $('#zipLink').href;
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    trialUrl.value = link;
    trialUrl.hidden = false;
    trialUrl.focus();
    trialUrl.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    if (!copied) {
      trialStatus.textContent = '请长按下方链接，手动复制到电脑下载。';
      return;
    }
    trialUrl.hidden = true;
    $('#copyTrial').focus();
  }
  trialStatus.textContent = '下载链接已复制，可在 Windows 电脑上打开。';
});
$('#copy').addEventListener('click', async () => {
  const email = $('.email').textContent.trim();
  let copied = false;
  try {
    await navigator.clipboard.writeText(email);
    copied = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('.email'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) selection.removeAllRanges();
  }
  $('#copied').textContent = copied ? '邮箱已复制' : '邮箱已选中，请手动复制';
  clearTimeout(clearCopy);
  clearCopy = setTimeout(() => { $('#copied').textContent = ''; }, 3000);
});
