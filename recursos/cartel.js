const masthead = document.querySelector('.masthead');
const navTools = masthead.querySelector('.nav-tools');
const sectionNav = navTools.querySelector('nav');

const sectionLinks = [...masthead.querySelectorAll('nav a, .contact-link')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1))
}));
let navigationObserver;

function observeNavigation() {
  const headerHeight = navTools.offsetHeight;
  document.documentElement.style.setProperty('--masthead-height', headerHeight + 'px');
  navigationObserver?.disconnect();

  // La siguiente sección pasa a ser la actual al entrar en el tercio superior visible.
  const visibleSections = new Set();
  const bottomInset = Math.max(0, Math.round((window.innerHeight - headerHeight) * 2 / 3));
  navigationObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visibleSections.add(entry.target);
      else visibleSections.delete(entry.target);
    }
    const current = sectionLinks.findLast(({ section }) => visibleSections.has(section));
    const activeTab = current?.link;
    const inNav = sectionNav.contains(activeTab ?? null);
    if (inNav) {
      sectionNav.style.setProperty('--indicator-x', activeTab.offsetLeft + 'px');
      sectionNav.style.setProperty('--indicator-width', activeTab.offsetWidth + 'px');
    }
    sectionNav.classList.toggle('has-current', inNav);
    for (const item of sectionLinks) {
      if (item === current) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    }
  }, { rootMargin: `-${headerHeight}px 0px -${bottomInset}px 0px` });
  for (const { section } of sectionLinks) navigationObserver.observe(section);
}
new ResizeObserver(observeNavigation).observe(navTools);
window.addEventListener('resize', observeNavigation);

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

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
if (motionPreference.matches) {
  coverVideo.autoplay = false;
  coverVideo.pause();
}

let smoothScroll;
function configureSmoothScroll() {
  smoothScroll?.destroy();
  smoothScroll = undefined;
  if (motionPreference.matches || !window.Lenis) return;
  smoothScroll = new Lenis({
    autoRaf: true,
    lerp: 0.075,
    prevent: element => element.matches('dialog, textarea, select, input, [contenteditable="true"]')
  });
}
configureSmoothScroll();
motionPreference.addEventListener('change', configureSmoothScroll);

// Deja que el enlace lleve a su destino aunque la rueda siga en movimiento.
document.addEventListener('click', event => {
  if (event.target.closest('a[href^="#"]')) smoothScroll?.reset();
});
window.addEventListener('popstate', () => smoothScroll?.reset());

const projects = document.querySelector('#proyectos');
const rows = Array.from(projects.querySelectorAll('.project-row'));
let activeCard = -1;
let hoverTimer = 0;
let lastPointerX;
let lastPointerY;

function cancelCardHover() {
  clearTimeout(hoverTimer);
  hoverTimer = 0;
}

function showCard(index) {
  if (index === activeCard) return;
  rows.forEach((row, i) => {
    const expanded = i === index;
    row.classList.toggle('is-active', expanded);
    const button = row.querySelector('.project-toggle');
    if (button) {
      button.setAttribute('aria-expanded', String(expanded));
      button.setAttribute('aria-disabled', String(expanded));
      row.querySelector('.project-detail').inert = !expanded;
    }
  });
  activeCard = index;
}

function configureProjects() {
  const enable = !motionPreference.matches && window.innerHeight >= 550;
  if (projects.classList.contains('project-sequence') !== enable) {
    cancelCardHover();
    projects.classList.toggle('project-sequence', enable);
    rows.forEach((row, index) => {
      const heading = row.querySelector('h3');
      const detail = row.querySelector('.project-detail');
      if (enable) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'project-toggle';
        button.textContent = heading.textContent;
        detail.id = 'detalle-evento-' + (index + 1);
        button.setAttribute('aria-controls', detail.id);
        heading.replaceChildren(button);
        row.removeAttribute('tabindex');
      } else {
        heading.replaceChildren(heading.textContent);
        detail.inert = false;
        row.tabIndex = 0;
      }
    });
    activeCard = -1;
    if (enable) showCard(0);
  }
}

rows.forEach((row, index) => {
  const card = row.querySelector('.project-copy');
  card.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !projects.classList.contains('project-sequence')) return;
    // Una tarjeta puede moverse bajo un puntero quieto al desplegarse su vecina.
    if (event.clientX === lastPointerX && event.clientY === lastPointerY) return;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    if (index === activeCard || hoverTimer) return;
    hoverTimer = window.setTimeout(() => {
      hoverTimer = 0;
      if (card.matches(':hover')) showCard(index);
    }, 140);
  });
  card.addEventListener('pointerleave', () => {
    if (hoverTimer) {
      cancelCardHover();
      lastPointerX = lastPointerY = undefined;
    }
  });
  card.addEventListener('click', () => {
    cancelCardHover();
    if (projects.classList.contains('project-sequence')) showCard(index);
  });
});
window.addEventListener('resize', configureProjects);
motionPreference.addEventListener('change', configureProjects);
configureProjects();
document.fonts.ready.then(configureProjects);

const service = document.querySelector('#servicio');
function animateServicePhotos() {
  const stack = service.querySelector('.photo-stack');
  const photos = [stack.firstElementChild, ...service.querySelector('template').content.children];
  let nextIndex = 1;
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
    timer = !document.hidden && !motionPreference.matches
      ? window.setInterval(addPhoto, 850)
      : 0;
  }
  updatePlayback();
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
