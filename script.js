// Keep the footer year current.
document.querySelectorAll('.year').forEach(el => el.textContent = new Date().getFullYear());

const assets = new URL('assets/', document.currentScript.src);

// Remember the language a visitor picks.
document.querySelectorAll('.lang a').forEach(link => {
  link.addEventListener('click', () => {
    try { localStorage.setItem('joys-lang', link.dataset.lang) } catch (error) {}
  });
});

const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
}

menu.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));

document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

document.querySelectorAll('[data-dialog]').forEach(button => {
  const dialog = document.getElementById(button.dataset.dialog);
  button.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
});

navigation.addEventListener('focusout', event => {
  if (event.relatedTarget && !navigation.contains(event.relatedTarget) && event.relatedTarget !== menu) {
    setMenu(false);
  }
});

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const explorer = document.querySelector('.flavours');
const turntable = explorer.querySelector('.turntable');
const canvas = turntable.querySelector('canvas');
const context = canvas.getContext('2d');
const flavours = [...document.querySelectorAll('[data-flavour]')];
const labels = new Map();
let angle = 0;
let spinFrame;

// Map each screen column onto the visible half of the cylindrical label.
// The wordmark is 41.65% of the way along the print artwork, excluding bleed.
const columns = Array.from({ length: canvas.width }, (_, x) => {
  const radius = canvas.width / 2;
  return Math.asin((x + 0.5 - radius) / radius) / (Math.PI * 2);
});
const sheen = context.createLinearGradient(0, 0, canvas.width, 0);
[
  [0, '#fff3d990'], [.04, '#fff1cb4a'], [.1, '#af561117'], [.28, '#fff6db42'],
  [.51, '#fff5e107'], [.84, '#6d260a45'], [.95, '#6d260a22'], [1, '#fffce977']
].forEach(([offset, color]) => sheen.addColorStop(offset, color));

function drawLabel(degrees) {
  angle = (degrees % 360 + 360) % 360;
  turntable.setAttribute('aria-valuenow', Math.round(angle));
  turntable.setAttribute('aria-valuetext', Math.round(angle) + '°');
  turntable.classList.toggle('turned', angle > 1 && angle < 359);

  const label = labels.get(explorer.dataset.active);
  if (!label?.naturalWidth) return;
  const offset = .4165 + angle / 360;
  for (let x = 0; x < canvas.width; x++) {
    const source = (columns[x] + offset) % 1;
    context.drawImage(label, source * (label.width - 1), 0, 1, label.height, x, 0, 1, canvas.height);
  }
  context.fillStyle = sheen;
  context.fillRect(0, 0, canvas.width, canvas.height);
}

function loadLabels() {
  for (const link of flavours) {
    const key = link.dataset.flavour;
    const label = new Image();
    labels.set(key, label);
    label.onload = () => {
      if (key === explorer.dataset.active) drawLabel(angle);
    };
    label.src = new URL('etiquette-' + key + '.webp', assets);
  }
}

function spinTo(target, duration) {
  cancelAnimationFrame(spinFrame);
  if (reducedMotion.matches) {
    drawLabel(target);
    return;
  }
  const start = performance.now();
  const from = angle;
  function tick(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = (1 - Math.cos(progress * Math.PI)) / 2;
    drawLabel(from + (target - from) * eased);
    if (progress < 1) spinFrame = requestAnimationFrame(tick);
  }
  spinFrame = requestAnimationFrame(tick);
}

function selectFlavour(link, direction = 1) {
  const key = link.dataset.flavour;
  if (key === explorer.dataset.active) return;

  cancelAnimationFrame(spinFrame);
  explorer.dataset.active = key;
  explorer.querySelector('.counter b').textContent = String(flavours.indexOf(link) + 1).padStart(2, '0');
  explorer.querySelectorAll('[data-recipe]').forEach(part => {
    part.hidden = part.dataset.recipe !== key;
  });

  turntable.querySelector('img').src = link.querySelector('img').src;
  context.clearRect(0, 0, canvas.width, canvas.height);
  drawLabel(0);
  if (reducedMotion.matches) return;
  drawLabel(65 * direction);
  spinTo(angle - 65 * direction, 560);
  turntable.animate([
    { transform: 'translateX(' + 30 * direction + '%) rotate(' + 15 * direction + 'deg) scale(.8)' },
    { transform: 'none' }
  ], { duration: 650, easing: 'cubic-bezier(.18,.92,.3,1.15)' });
}

function step(direction) {
  const index = flavours.findIndex(link => link.dataset.flavour === explorer.dataset.active);
  selectFlavour(flavours[(index + direction + flavours.length) % flavours.length], direction);
}

flavours.forEach(link => link.addEventListener('click', () => selectFlavour(link)));
explorer.querySelector('.next').addEventListener('click', () => step(1));
explorer.querySelector('.prev').addEventListener('click', () => step(-1));
explorer.querySelector('.spin').addEventListener('click', () => {
  spinTo(reducedMotion.matches ? angle + 90 : angle + 360, 1850);
});

turntable.addEventListener('keydown', event => {
  const controls = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, Home: -angle, End: 360 - angle };
  if (!(event.key in controls)) return;
  event.preventDefault();
  cancelAnimationFrame(spinFrame);
  drawLabel(angle + controls[event.key]);
});

// Drag the can to read the label. Swipe elsewhere on the stage to switch flavours.
let gesture;
explorer.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
  const rotating = turntable.contains(event.target);
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, rotating, angle };
  if (rotating) cancelAnimationFrame(spinFrame);
  event.target.setPointerCapture(event.pointerId);
});

explorer.addEventListener('pointermove', event => {
  if (!gesture?.rotating || event.pointerId !== gesture.id) return;
  const distance = event.clientX - gesture.x;
  drawLabel(gesture.angle - distance * 180 / turntable.offsetWidth);
});

explorer.addEventListener('pointerup', event => {
  if (event.pointerId !== gesture?.id) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  if (!gesture.rotating && Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) {
    step(dx < 0 ? 1 : -1);
  }
  gesture = null;
});
explorer.addEventListener('pointercancel', () => { gesture = null });

const nearExplorer = new IntersectionObserver(entries => {
  if (!entries[0].isIntersecting) return;
  nearExplorer.disconnect();
  loadLabels();
}, { rootMargin: '350px' });
nearExplorer.observe(explorer);

const scene = document.querySelector('.scene');
scene.addEventListener('pointermove', event => {
  if (reducedMotion.matches || event.pointerType !== 'mouse') return;
  const bounds = scene.getBoundingClientRect();
  scene.style.setProperty('--dx', ((event.clientX - bounds.left) / bounds.width - .5) * 14 + 'px');
  scene.style.setProperty('--dy', ((event.clientY - bounds.top) / bounds.height - .5) * 14 + 'px');
});
scene.addEventListener('pointerleave', () => {
  scene.style.removeProperty('--dx');
  scene.style.removeProperty('--dy');
});

// Floating "back to top" button.
const toTop = document.querySelector('.to-top');
if (toTop) {
  toTop.hidden = false;
  const darkAreas = [...document.querySelectorAll('footer, .ribbon, .about-ribbon')];
  const showToTop = () => {
    toTop.classList.toggle('shown', scrollY > innerHeight * .8);
    // Turn cream while it sits over a brown section, so it stays visible.
    const button = toTop.getBoundingClientRect();
    const middle = (button.top + button.bottom) / 2;
    const over = darkAreas.filter(area => {
      const box = area.getBoundingClientRect();
      return middle > box.top && middle < box.bottom;
    });
    toTop.classList.toggle('on-dark', over.length > 0);
    toTop.classList.toggle('expanded', over.some(area => area.matches('footer')));
  };
  addEventListener('scroll', showToTop, { passive: true });
  showToTop();
  toTop.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    document.querySelector('.brand').focus({ preventScroll: true });
  });
}

// Keep the header visible, and make it slimmer once the page scrolls.
const header = document.querySelector(".site-header");
// It hides while scrolling down and comes back as soon as you scroll up.
let lastScroll = scrollY;
const compactHeader = () => {
  const y = Math.max(scrollY, 0);
  header.classList.toggle("compact", y > 40);
  const menuOpen = document.querySelector("#navigation").classList.contains("open");
  if (y > lastScroll + 6 && y > 160 && !menuOpen) header.classList.add("tucked");
  else if (y < lastScroll - 6 || y <= 160) header.classList.remove("tucked");
  if (Math.abs(y - lastScroll) > 6) lastScroll = y;
};
addEventListener("scroll", compactHeader, { passive: true });
compactHeader();
