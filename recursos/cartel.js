const ticker = document.querySelector('.ticker');
const track = ticker.querySelector('.ticker-track');
const repeat = track.firstElementChild.cloneNode(true);
repeat.setAttribute('aria-hidden', 'true');
track.append(repeat);
ticker.classList.add('ticker-ready');

const coverVideo = document.querySelector('.cover-media video');
const cover = document.querySelector('.cover');
const poster = cover.querySelector('.poster');
poster.addEventListener('focusin', () => {
  for (const animation of cover.getAnimations({ subtree: true })) animation.finish();
});

if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  coverVideo.autoplay = false;
  coverVideo.pause();
}

const projects = document.querySelector('#proyectos');
const stage = projects.querySelector('.project-stage');
const rows = Array.from(projects.querySelectorAll('.project-row'));
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let scrollCard = 0;
let activeCard = -1;
let scrollFrame = 0;

function showCard(index) {
  if (index === activeCard) return;
  rows[activeCard]?.classList.remove('is-active');
  rows[index].classList.add('is-active');
  activeCard = index;
}

function updateProjects() {
  scrollFrame = 0;
  if (!projects.classList.contains('project-sequence')) return;
  const bounds = projects.getBoundingClientRect();
  const travel = bounds.height - stage.offsetHeight;
  const progress = Math.max(0, Math.min(1, -bounds.top / travel));
  scrollCard = Math.min(rows.length - 1, Math.floor(progress * rows.length));
  projects.classList.toggle('has-started', bounds.top <= 0.5);
  showCard(scrollCard);
}

function configureProjects() {
  const enable = !motionPreference.matches && window.innerHeight >= 550;
  projects.classList.toggle('project-sequence', enable);
  if (enable) {
    showCard(scrollCard);
    // Con texto ampliado, usa la lista continua si las tarjetas no caben.
    if (stage.offsetHeight > window.innerHeight + 1) {
      projects.classList.remove('project-sequence');
    }
  }
  updateProjects();
}

window.addEventListener('scroll', () => {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateProjects);
}, { passive: true });

rows.forEach((row, index) => {
  row.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse' && projects.matches('.project-sequence.has-started')) {
      showCard(index);
    }
  });
  row.addEventListener('focus', () => {
    if (!projects.classList.contains('project-sequence')) return;
    const bounds = projects.getBoundingClientRect();
    const travel = bounds.height - stage.offsetHeight;
    const top = window.scrollY + bounds.top + travel * (index + 0.5) / rows.length;
    if (lenis) lenis.scrollTo(top, { immediate: true });
    else window.scrollTo(0, top);
    updateProjects();
  });
});
projects.querySelector('.project-list').addEventListener('pointerleave', () => showCard(scrollCard));
window.addEventListener('resize', configureProjects);
motionPreference.addEventListener('change', configureProjects);
configureProjects();
document.fonts.ready.then(configureProjects);

const service = document.querySelector('#servicio');
function animateServicePhotos() {
  const stack = service.querySelector('.photo-stack');
  const photos = [stack.firstElementChild, ...service.querySelector('template').content.children];
  let nextIndex = 1;
  let inView = false;
  let timer = 0;
  let loading = false;

  async function addPhoto() {
    if (loading) return;
    loading = true;
    const photo = new Image();
    photo.alt = '';
    photo.src = photos[nextIndex].src;
    nextIndex = (nextIndex + 1) % photos.length;
    try {
      await photo.decode();
      if (timer) {
        stack.append(photo);
        if (stack.childElementCount > 3) stack.firstElementChild.remove();
      }
    } catch {
      // Si falla una foto, conserva la anterior y continúa con la siguiente.
    } finally {
      loading = false;
    }
  }

  function updatePlayback() {
    clearInterval(timer);
    timer = inView && !document.hidden && !motionPreference.matches
      ? window.setInterval(addPhoto, 850)
      : 0;
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updatePlayback();
  }).observe(stack);
  document.addEventListener('visibilitychange', updatePlayback);
  motionPreference.addEventListener('change', updatePlayback);
}
animateServicePhotos();
const serviceTitle = service.querySelector('h2');
function prepareLetters(element, offset = 0) {
  const text = element.textContent;
  const letters = document.createElement('span');
  letters.setAttribute('aria-hidden', 'true');
  Array.from(text).forEach((character, index) => {
    const letter = document.createElement('span');
    letter.className = 'typed-letter';
    letter.textContent = character;
    letter.style.setProperty('--letter-delay', (offset + index * 23) + 'ms');
    letters.append(letter);
  });
  element.replaceChildren(letters);
  return offset + letters.childElementCount * 23;
}

serviceTitle.setAttribute('aria-label', serviceTitle.textContent);
service.style.setProperty('--copy-delay', prepareLetters(serviceTitle) + 'ms');
const projectTitle = projects.querySelector('h2');
projectTitle.setAttribute('aria-label', projectTitle.textContent);
const firstPhraseTime = prepareLetters(projectTitle.querySelector('.project-opening'));
prepareLetters(projectTitle.querySelector('.project-response'), firstPhraseTime + 90);

const titleObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.closest('section').classList.add('typing-started');
      titleObserver.unobserve(entry.target);
    }
  }
}, { rootMargin: '0px 0px -15% 0px' });
for (const title of [serviceTitle, projectTitle]) {
  title.closest('section').classList.add('typing-ready');
  titleObserver.observe(title);
}

const scenes = [...document.querySelectorAll('main > section')];
const sceneObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    entry.target.classList.toggle('scene-entering', entry.isIntersecting);
  }
}, { rootMargin: '0px 0px -12% 0px' });
scenes.slice(1).forEach(section => sceneObserver.observe(section));

const processSection = document.querySelector('#proceso');
const stepStage = processSection.querySelector('.step-stage');
const steps = [...stepStage.querySelectorAll('.step-card')];

function stepStops() {
  const bounds = processSection.getBoundingClientRect();
  const top = window.scrollY + bounds.top;
  const interval = (processSection.clientHeight - stepStage.offsetHeight) / (steps.length - 1);
  return steps.map((_, index) => top + interval * index);
}

function updateStep() {
  if (!processSection.classList.contains('is-paged')) return;
  const stops = stepStops();
  const current = stops.findLastIndex((stop, i) => i === 0 || window.scrollY >= (stops[i - 1] + stop) / 2);
  steps.forEach((card, i) => {
    card.classList.toggle('is-current', i === current);
    card.classList.toggle('is-stacked', i < current);
  });
}

function configureSteps() {
  processSection.classList.toggle('is-paged', !motionPreference.matches);
  if (stepStage.offsetHeight > document.documentElement.clientHeight + 1) {
    processSection.classList.remove('is-paged');
  }
  updateStep();
}
window.addEventListener('scroll', updateStep, { passive: true });
window.addEventListener('resize', configureSteps);
motionPreference.addEventListener('change', configureSteps);
document.fonts.ready.then(configureSteps);
configureSteps();

function sceneDestination(start, direction) {
  const height = document.documentElement.clientHeight;
  const stops = scenes.flatMap((section, index) => {
    if (section === processSection && section.classList.contains('is-paged')) return stepStops();
    return index === 0 ? 0 : window.scrollY + section.getBoundingClientRect().top;
  });
  const index = stops.findLastIndex(top => top <= start + 2);
  if (direction > 0) {
    const next = stops[index + 1];
    if (next !== undefined && next - start <= height + 12) return next;
  } else {
    if (processSection.classList.contains('is-paged')) {
      const bounds = processSection.getBoundingClientRect();
      if (start >= window.scrollY + bounds.top && start <= window.scrollY + bounds.bottom + 2) {
        const previous = stops.findLast(top => top < start - 2);
        if (previous !== undefined && start - previous <= height + 12) return previous;
      }
    }
    if (index > 0 && start - stops[index] <= 12) return Math.max(stops[index - 1], stops[index] - height);
  }
  return null;
}

function canAdvance(event) {
  return !motionPreference.matches && !event.ctrlKey && !event.defaultPrevented &&
    !event.target.closest?.('input, textarea, select, dialog, [contenteditable="true"]');
}

function moveToScene(top) {
  if (lenis) lenis.scrollTo(top, { duration: 0.6 });
  else window.scrollTo({ top, behavior: 'smooth' });
}

let wheelDistance = 0;
let wheelDirection = 0;
let consumedWheel = false;
let wheelTimer;
window.addEventListener('wheel', event => {
  if (!canAdvance(event) || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
  const direction = Math.sign(event.deltaY);
  if (direction !== wheelDirection) {
    consumedWheel = false;
    wheelDistance = 0;
  }
  wheelDirection = direction;
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => { consumedWheel = false; wheelDistance = 0; }, 180);
  if (consumedWheel) {
    event.preventDefault();
    return;
  }
  const target = sceneDestination(window.scrollY, direction);
  if (target === null) return;
  wheelDistance += Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
  event.preventDefault();
  if (wheelDistance >= 32) {
    consumedWheel = true;
    moveToScene(target);
  }
}, { passive: false });

// Un gesto asignado a una tarjeta ya tiene destino. Lenis suaviza el resto.
const lenis = window.Lenis ? new Lenis({
  autoRaf: true,
  virtualScroll: ({ event }) => !event.defaultPrevented && !motionPreference.matches,
  prevent: node => node.matches('dialog, textarea, select, input, [contenteditable="true"]')
}) : null;

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!lenis || !link || !link.hash || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target) return;
  const destination = document.getElementById(link.hash.slice(1));
  if (!destination) return;
  event.preventDefault();
  lenis.reset();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  const screens = Math.abs(destination.getBoundingClientRect().top) / window.innerHeight;
  lenis.scrollTo(destination, {
    duration: Math.min(1.7, 0.75 + screens * 0.15),
    easing: t => t * t * (3 - 2 * t),
    onComplete: () => {
      if (!destination.hasAttribute('tabindex')) destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
    }
  });
});
window.addEventListener('popstate', () => lenis?.reset());
motionPreference.addEventListener('change', () => lenis?.reset());

let swipe;
window.addEventListener('touchstart', event => {
  swipe = null;
  if (canAdvance(event) && event.touches.length === 1) {
    const touch = event.touches[0];
    swipe = { x: touch.clientX, y: touch.clientY, scroll: window.scrollY };
  }
}, { passive: true });
window.addEventListener('touchcancel', () => { swipe = null; });
processSection.addEventListener('touchmove', event => {
  if (!swipe || event.touches.length !== 1 || !processSection.classList.contains('is-paged')) return;
  const touch = event.touches[0];
  const distance = swipe.y - touch.clientY;
  if (event.cancelable && Math.abs(distance) > Math.abs(touch.clientX - swipe.x) &&
      sceneDestination(swipe.scroll, Math.sign(distance)) !== null) {
    event.preventDefault();
  }
}, { passive: false });
window.addEventListener('touchend', event => {
  if (!swipe) return;
  const start = swipe;
  swipe = null;
  const touch = event.changedTouches[0];
  const distance = start.y - touch.clientY;
  if (Math.abs(distance) < 32 || Math.abs(distance) < Math.abs(start.x - touch.clientX)) return;
  const direction = Math.sign(distance);
  const target = sceneDestination(start.scroll, direction);
  if (target !== null && (target - window.scrollY) * direction > 0) {
    moveToScene(target);
  }
}, { passive: true });
