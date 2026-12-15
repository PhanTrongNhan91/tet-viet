let tet;
const clock = ['days', 'hours', 'minutes', 'seconds'].map(id => document.getElementById(id));
const greeting = document.getElementById('greeting');
const countdown = document.getElementById('countdown');
const timezone = document.getElementById('timezone');
function updateClock() {
  const remaining = Math.max(0, Math.ceil((tet - Date.now()) / 1000));
  const values = [
    Math.floor(remaining / 86400),
    Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60,
    remaining % 60
  ];
  clock.forEach((element, index) => {
    const value = String(values[index]).padStart(2, '0');
    if (element.textContent === value) return;
    element.textContent = value;
    animateEffect(element, { distance: 9, duration: 310, opacity: .45 });
  });
  if (remaining === 0 && greeting.hidden) {
    greeting.hidden = false;
    animateEffect(greeting, { distance: 16, duration: 620 });
  } else {
    greeting.hidden = remaining > 0;
  }
  countdown.hidden = timezone.hidden = remaining === 0;
  return remaining;
}

const canvas = document.getElementById('fireworks');
const ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const effectsButton = document.getElementById('effects-toggle');
let effectsPaused = false;
try {
  effectsPaused = localStorage.getItem('tet-effects-paused') === '1';
} catch {
  // The setting applies for this visit when storage is unavailable.
}
function effectsReduced() {
  return effectsPaused || motion.matches;
}
const activeEffects = new Map();
function animateEffect(element, { distance = 12, duration = 450, opacity = .72 } = {}) {
  if (effectsReduced() || document.hidden || typeof element.animate !== 'function') return;
  activeEffects.get(element)?.cancel();
  const animation = element.animate([
    { transform: `translateY(${distance}px)`, opacity },
    { transform: 'translateY(0)', opacity: 1 }
  ], { duration, easing: 'cubic-bezier(.22,.75,.25,1)' });
  activeEffects.set(element, animation);
  animation.addEventListener('finish', () => {
    if (activeEffects.get(element) === animation) activeEffects.delete(element);
  }, { once: true });
}

function showEffectsSetting() {
  document.documentElement.classList.toggle('effects-paused', effectsPaused);
  effectsButton.setAttribute('aria-pressed', String(effectsPaused));
  effectsButton.textContent = effectsPaused ? 'Bật lại hiệu ứng' : 'Tạm dừng hiệu ứng';
}
showEffectsSetting();
const colors = ['#ffd987', '#ff7857', '#ffbb6d', '#fff0bb', '#ed5070'];
const ro = new ResizeObserver(resize);
let width, height, frame, lastTime;
let particles = [];
function resize() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}
if (ctx) {
  resize();
  ro.observe(canvas);
}
function burst(x, y) {
  const color = colors[Math.floor(Math.random() * colors.length)];
  for (let index = 0; index < 55; index++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 5.6;
    particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 33 + Math.random() * 40, color
    });
  }
  if (particles.length > 1000) particles = particles.slice(-1000);
  if (!frame) frame = requestAnimationFrame(draw);
}
function draw(time) {
  const step = lastTime ? Math.min(2, (time - lastTime) / 16.67) : 1;
  lastTime = time;
  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = 1.45;
  ctx.lineCap = 'round';
  for (const spark of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, spark.life / 30));
    ctx.strokeStyle = spark.color;
    ctx.beginPath();
    ctx.moveTo(spark.x, spark.y);
    ctx.lineTo(spark.x - spark.vx * 2.1, spark.y - spark.vy * 2.1);
    ctx.stroke();
    spark.x += spark.vx * step;
    spark.y += spark.vy * step;
    spark.vx *= .984 ** step;
    spark.vy = spark.vy * .984 ** step + .045 * step;
    spark.life -= step;
  }
  particles = particles.filter(spark => spark.life > 0);
  frame = particles.length ? requestAnimationFrame(draw) : 0;
  if (!frame) {
    lastTime = 0;
    ctx.clearRect(0, 0, width, height);
  }
}
let pendingBursts = [];
function launchFireworks(positions) {
  if (!ctx) return;
  pendingBursts.forEach(clearTimeout);
  if (effectsReduced()) {
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    for (let index = 0; index < 45; index++) {
      ctx.fillStyle = colors[index % colors.length];
      ctx.fillText('✦', Math.random() * width, Math.random() * height);
    }
    pendingBursts = [setTimeout(() => ctx.clearRect(0, 0, width, height), 1800)];
    return;
  }
  pendingBursts = positions.map(([x, y], index) =>
    setTimeout(() => burst(width * x, height * y), index * 185)
  );
}

const celebrationPositions = [[.19,.26],[.81,.25],[.35,.14],[.68,.18],[.14,.46],[.86,.43],[.52,.13]];
const ambientPositions = [[.17,.24],[.83,.26],[.26,.40],[.73,.38]];
const automaticInterval = 8000;
let heroVisible = false;
let lastLaunch = -Infinity;
let celebrateNewYear = false;

document.getElementById('launch').addEventListener('click', () => {
  lastLaunch = performance.now();
  launchFireworks(celebrationPositions);
});

function playAutomaticFireworks() {
  if (!heroVisible || document.hidden || effectsReduced()) return;
  const now = performance.now();
  if (!celebrateNewYear && now - lastLaunch < automaticInterval) return;
  launchFireworks(celebrateNewYear ? celebrationPositions : ambientPositions);
  lastLaunch = now;
  celebrateNewYear = false;
}

effectsButton.addEventListener('click', () => {
  effectsPaused = !effectsPaused;
  try {
    localStorage.setItem('tet-effects-paused', effectsPaused ? '1' : '0');
  } catch {
    // Keep the setting in memory for this visit.
  }
  showEffectsSetting();
  if (!effectsPaused) {
    playAutomaticFireworks();
    return;
  }
  stopEffects();
});

const petals = document.getElementById('hoa-mai-petals');
const atmosphere = petals.closest('.festival-atmosphere');
const luckySparks = document.getElementById('lucky-sparks');
let sparkCleanup;
for (let index = 0; index < 12; index++) {
  const petal = document.createElement('i');
  const x = index < 6 ? 4 + index * 5 : 71 + (index - 6) * 5;
  petal.style.setProperty('--x', `${x}%`);
  petal.style.setProperty('--size', `${6 + index % 4 * 2}px`);
  petal.style.setProperty('--drift', `${(index % 2 ? 1 : -1) * (25 + index * 5)}px`);
  petal.style.setProperty('--fall-time', `${12 + index % 5 * 2}s`);
  petal.style.setProperty('--fall-delay', `${-1.63 * index}s`);
  petals.append(petal);
}

function scatterLuckySparks() {
  if (effectsReduced() || document.hidden) return;
  clearTimeout(sparkCleanup);
  const pieces = Array.from({ length: 12 }, (_, index) => {
    const spark = document.createElement('i');
    const angle = index / 12 * 2 * Math.PI;
    const radius = 56 + index % 3 * 24;
    spark.style.setProperty('--spark-x', `${Math.cos(angle) * radius}px`);
    spark.style.setProperty('--spark-y', `${Math.sin(angle) * radius}px`);
    spark.style.setProperty('--spark-delay', `${index % 3 * 45}ms`);
    return spark;
  });
  luckySparks.replaceChildren(...pieces);
  sparkCleanup = setTimeout(() => luckySparks.replaceChildren(), 950);
}

function stopEffects() {
  clearTimeout(sparkCleanup);
  luckySparks.replaceChildren();
  pendingBursts.forEach(clearTimeout);
  if (frame) cancelAnimationFrame(frame);
  frame = lastTime = 0;
  particles = [];
  ctx?.clearRect(0, 0, width, height);
  for (const animation of activeEffects.values()) animation.cancel();
  activeEffects.clear();
}

motion.addEventListener('change', () => {
  if (effectsReduced()) stopEffects();
  else playAutomaticFireworks();
});

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      animateEffect(entry.target, { distance: 14, duration: 540, opacity: .75 });
    }
  }, { threshold: .12 });
  document.querySelectorAll('main > section:not(.hero)').forEach(section => reveal.observe(section));
}
animateEffect(document.getElementById('hero-title'), { distance: 14, duration: 640 });

if (ctx) {
  const visibility = new IntersectionObserver(([entry]) => {
    heroVisible = entry.intersectionRatio >= .25;
    atmosphere.classList.toggle('in-view', entry.isIntersecting);
    if (heroVisible) playAutomaticFireworks();
  }, { threshold: .25 });
  visibility.observe(canvas);
  document.addEventListener('visibilitychange', playAutomaticFireworks);
  setInterval(playAutomaticFireworks, 1000);
}

let clockTimer;
function startClock(target) {
  clearInterval(clockTimer);
  celebrateNewYear = false;
  tet = target;
  if (updateClock()) {
    clockTimer = setInterval(() => {
      if (updateClock()) return;
      clearInterval(clockTimer);
      celebrateNewYear = true;
      playAutomaticFireworks();
    }, 250);
  }
}
const updateGreetingCard = setupGreetingCard();
const updateHolidayCalendar = setupHolidayCalendar();
setupFullscreenCountdown();
openSharedGreetingCard();
setupEventPicker((target, event) => {
  startClock(target);
  updateGreetingCard(event);
  updateHolidayCalendar(target, event);
});
setupBirthZodiac();

const stage = document.getElementById('stage');
const dance = document.getElementById('dance');
const confetti = stage.querySelector('.confetti');
const drum = document.getElementById('drum');
let audio;
let drumEnabled = false;

drum.addEventListener('click', async () => {
  if (drumEnabled) {
    drumEnabled = false;
    drum.setAttribute('aria-pressed', 'false');
    audio.suspend().catch(() => {});
    return;
  }
  drum.disabled = true;
  try {
    audio ??= new AudioContext();
    await audio.resume();
    drumEnabled = true;
    drum.setAttribute('aria-pressed', 'true');
    if (!dance.disabled) drumHit(true);
  } catch {
    drum.textContent = 'Âm thanh không khả dụng';
  } finally {
    drum.disabled = false;
  }
});

function drumHit(accent) {
  if (!drumEnabled || document.hidden) return;
  const start = audio.currentTime;
  const skin = audio.createOscillator();
  const overtone = audio.createOscillator();
  const volume = audio.createGain();
  skin.frequency.setValueAtTime(accent ? 145 : 116, start);
  skin.frequency.exponentialRampToValueAtTime(49, start + .21);
  overtone.type = 'triangle';
  overtone.frequency.setValueAtTime(205, start);
  overtone.frequency.exponentialRampToValueAtTime(75, start + .10);
  volume.gain.setValueAtTime(.001, start);
  volume.gain.exponentialRampToValueAtTime(accent ? .22 : .12, start + .013);
  volume.gain.exponentialRampToValueAtTime(.001, start + .26);
  skin.connect(volume);
  overtone.connect(volume);
  volume.connect(audio.destination);
  skin.start(start);
  overtone.start(start);
  skin.stop(start + .27);
  overtone.stop(start + .14);
  skin.onended = () => volume.disconnect();
}
dance.addEventListener('click', () => {
  dance.disabled = true;
  dance.textContent = '✦ Lân đang múa';
  stage.classList.add('dancing');
  drumHit(true);
  let beat = 0;
  const beatTimer = setInterval(() => {
    beat++;
    drumHit(beat % 2 === 0);
  }, 360);
  for (let index = 0; index < 40; index++) {
    const piece = document.createElement('i');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[index % colors.length];
    piece.style.setProperty('--duration', `${1.3 + Math.random() * 2}s`);
    piece.style.setProperty('--delay', `${Math.random() * 2}s`);
    piece.style.setProperty('--drift', `${Math.random() * 120 - 60}px`);
    if (effectsReduced()) piece.style.top = `${Math.random() * 85}%`;
    confetti.append(piece);
  }
  setTimeout(() => {
    clearInterval(beatTimer);
    stage.classList.remove('dancing');
    confetti.replaceChildren();
    dance.textContent = '▷ Múa lân lần nữa';
    dance.disabled = false;
  }, 5700);
});

const wish = document.getElementById('wish');
const envelope = document.getElementById('envelope');
const openEnvelope = document.getElementById('open-envelope');
const copyWish = document.getElementById('copy-wish');
const copyStatus = document.getElementById('copy-status');
const group = document.getElementById('wish-group');
const library = document.querySelector('.wish-library');
const libraryLabel = document.getElementById('wish-library-label');
const wishList = document.getElementById('wish-list');
const libraryStatus = document.getElementById('library-status');
const wishSearch = document.getElementById('wish-search');
const wishSearchCount = document.getElementById('wish-search-count');
const allWishes = Object.values(tetWishes).flat();
const prompt = wish.textContent;
let pool = allWishes;
let remainingWishes = [];
let lastWish;

function searchText(text) {
  return text.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim();
}

function renderWishList() {
  const query = searchText(wishSearch.value);
  const results = query ? pool.filter(text => searchText(text).includes(query)) : pool;
  wishSearchCount.textContent = results.length ? `${results.length} lời chúc` : 'Không tìm thấy lời chúc phù hợp.';
  wishList.replaceChildren(...results.map(text => {
    const item = document.createElement('li');
    const message = document.createElement('p');
    const copy = document.createElement('button');
    message.textContent = text;
    copy.type = 'button';
    copy.className = 'outline-button';
    copy.textContent = 'Sao chép';
    copy.addEventListener('click', () => copyMessage(message, libraryStatus));
    const use = document.createElement('a');
    use.href = '#thiep-tet';
    use.className = 'outline-button';
    use.textContent = 'Dùng cho thiệp';
    use.addEventListener('click', () => {
      const cardWish = document.getElementById('card-wish');
      cardWish.value = text;
      cardWish.dispatchEvent(new Event('input', { bubbles:true }));
    });
    const actions = document.createElement('div');
    actions.className = 'wish-item-actions';
    actions.append(copy, use);
    item.append(message, actions);
    return item;
  }));
}

group.addEventListener('change', () => {
  pool = tetWishes[group.value] ?? allWishes;
  remainingWishes = [];
  wish.textContent = prompt;
  envelope.classList.remove('open');
  openEnvelope.textContent = 'Mở lì xì';
  copyWish.hidden = true;
  copyStatus.textContent = '';
  libraryStatus.textContent = '';
  libraryLabel.textContent = `Xem tất cả ${pool.length} lời chúc`;
  if (library.open) renderWishList();
});

wishSearch.addEventListener('input', () => {
  libraryStatus.textContent = '';
  renderWishList();
});

library.addEventListener('toggle', () => {
  if (library.open) renderWishList();
});

openEnvelope.addEventListener('click', () => {
  if (remainingWishes.length === 0) remainingWishes = pool.slice();
  const previousIndex = remainingWishes.indexOf(lastWish);
  const skipPrevious = previousIndex >= 0 && remainingWishes.length > 1;
  let index = Math.floor(Math.random() * (remainingWishes.length - Number(skipPrevious)));
  if (skipPrevious && index >= previousIndex) index++;
  lastWish = remainingWishes.splice(index, 1)[0];
  wish.textContent = lastWish;
  envelope.classList.add('open');
  scatterLuckySparks();
  animateEffect(wish, { distance: 10, duration: 520, opacity: .45 });
  openEnvelope.textContent = 'Mở lì xì khác';
  copyWish.hidden = false;
  copyStatus.textContent = '';
});

copyWish.addEventListener('click', () => copyMessage(wish, copyStatus));

async function copyMessage(message, status) {
  const text = message.textContent;
  status.textContent = '';
  const stillCurrent = () => message.isConnected && message.textContent === text;
  try {
    await navigator.clipboard.writeText(text);
    if (stillCurrent()) status.textContent = 'Đã sao chép lời chúc.';
  } catch {
    if (!stillCurrent()) return;
    const range = document.createRange();
    range.selectNodeContents(message);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Lời chúc đã được chọn. Bạn có thể sao chép từ trình duyệt.';
  }
}
