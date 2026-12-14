const root = document.documentElement;
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

const motionToggle = document.getElementById('motionToggle');
let motionOverride = null;
try { motionOverride = localStorage.getItem('portfolio-motion'); } catch { /* Storage is optional. */ }
function motionEnabled() {
  return !motionPreference.matches && motionOverride !== 'off';
}
function syncMotion() {
  const enabled = motionEnabled();
  root.dataset.motion = enabled ? 'on' : 'off';
  motionToggle.setAttribute('aria-pressed', String(!enabled));
  motionToggle.setAttribute('aria-label', enabled ? 'Turn animations off' : 'Turn animations on');
  motionToggle.querySelector('span').textContent = enabled ? 'on' : 'off';
  if (!enabled) document.querySelectorAll('.reveal.animate').forEach(el => el.classList.add('visible'));
}
motionToggle.addEventListener('click', () => {
  motionOverride = motionEnabled() ? 'off' : 'on';
  try { localStorage.setItem('portfolio-motion', motionOverride); } catch { /* Storage is optional. */ }
  syncMotion();
});
motionPreference.addEventListener('change', syncMotion);
syncMotion();

// Keep the real label accessible; its rolling duplicate is purely visual.
document.querySelectorAll('.nav__links a, .btn, .text-link').forEach(link => {
  const node = Array.from(link.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
  if (!node) return;
  const wrap = document.createElement('span');
  wrap.className = 'roll-label';
  const original = document.createElement('span');
  original.className = 'roll-label__text';
  original.textContent = node.textContent.trim();
  const copy = original.cloneNode(true);
  copy.className = 'roll-label__copy';
  copy.setAttribute('aria-hidden', 'true');
  wrap.append(original, copy);
  node.replaceWith(wrap);
});

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.06 });
  document.querySelectorAll('.reveal').forEach(el => {
    if (motionEnabled()) el.classList.add('animate');
    revealObserver.observe(el);
  });
  document.querySelectorAll('.skills-grid, .edu-grid, .contact-list, .services-grid').forEach(grid => {
    Array.from(grid.children).forEach((el, index) => el.style.setProperty('--reveal-delay', `${(index % 3) * 65}ms`));
  });
}

// Keep the skill bars in sync with each card, including below the mobile fold.
document.querySelectorAll('.skill-card__fill').forEach(fill => {
  fill.style.width = fill.dataset.width;
});

const navToggle = document.getElementById('navToggle');
const mobileMenu = document.getElementById('mobileMenu');
function closeMobileMenu(returnFocus = false) {
  mobileMenu.classList.remove('open');
  mobileMenu.inert = true;
  navToggle.setAttribute('aria-expanded', 'false');
  if (returnFocus) navToggle.focus();
}
closeMobileMenu();
navToggle.addEventListener('click', () => {
  if (mobileMenu.classList.contains('open')) closeMobileMenu();
  else {
    mobileMenu.inert = false;
    mobileMenu.classList.add('open');
    navToggle.setAttribute('aria-expanded', 'true');
  }
});
mobileMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMobileMenu()));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileMenu.classList.contains('open')) closeMobileMenu(true);
});
document.addEventListener('click', event => {
  if (mobileMenu.classList.contains('open') && !mobileMenu.contains(event.target) && !navToggle.contains(event.target)) closeMobileMenu();
});
window.matchMedia('(min-width: 901px)').addEventListener('change', event => { if (event.matches) closeMobileMenu(); });

const nav = document.getElementById('nav');
const backToTop = document.getElementById('backToTop');
const timeline = document.querySelector('.timeline');
const milestones = [...timeline.querySelectorAll('.timeline__dot')];
function drawTimeline() {
  const bounds = timeline.getBoundingClientRect();
  const end = milestones.at(-1).getBoundingClientRect().top + 5;
  const start = bounds.top + 36;
  const cursor = motionEnabled() ? innerHeight * .62 : end;
  const length = Math.max(1, end - start);
  timeline.style.setProperty('--track', length + 'px');
  timeline.style.setProperty('--draw', Math.min(1, Math.max(0, (cursor - start) / length)));
  milestones.forEach(dot => dot.classList.toggle('reached', dot.getBoundingClientRect().top + 5 <= cursor));
}
const progress = document.querySelector('.scroll-progress');
const navLinks = document.querySelectorAll('.nav__links a, .mobile-menu a');
const sections = Array.from(document.querySelectorAll('section[id]'));
let scheduled = false;
function updateFrame() {
  const scrollY = window.scrollY;
  const maxScroll = root.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${maxScroll > 0 ? scrollY / maxScroll : 0})`;
  nav.classList.toggle('nav--scrolled', scrollY > 10);
  backToTop.classList.toggle('visible', scrollY > 600);
  const active = sections.filter(section => section.getBoundingClientRect().top <= window.innerHeight * .45).at(-1);
  if (active) navLinks.forEach(link => link.classList.toggle('active', link.hash === `#${active.id}`));
  drawTimeline();
  scheduled = false;
}
function scheduleFrame() {
  if (!scheduled) { scheduled = true; requestAnimationFrame(updateFrame); }
}
window.addEventListener('scroll', scheduleFrame, { passive: true });
window.addEventListener('resize', scheduleFrame, { passive: true });
backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: motionEnabled() ? 'smooth' : 'instant' }));
new ResizeObserver(scheduleFrame).observe(timeline);
new MutationObserver(scheduleFrame).observe(root, {attributes:true, attributeFilter:['data-motion']});
updateFrame();

// Place each preview on the far arc of a rotating cylinder.
const ribbon = document.querySelector('.ribbon');
const panelCount = ribbon.children.length;
let phase = .5, last = 0, frame = 0, inView = true;
function renderArc(time) {
  frame = 0;
  const running = motionEnabled() && inView && !document.hidden;
  if (running && last) phase = (phase + Math.min(time - last, 50) / 2550) % panelCount;
  last = running ? time : 0;
  const scale = innerWidth <= 700 ? 1.85 : 1;
  Array.from(ribbon.children).forEach((panel, index) => {
    const slot = (index + phase + panelCount / 2) % panelCount - panelCount / 2;
    panel.style.visibility = Math.abs(slot) > 3.7 ? 'hidden' : 'visible';
    const angle = slot * .31;
    const x = 68 * Math.sin(angle) * scale;
    const z = 68 * (1 - Math.cos(angle)) * scale - 12;
    panel.style.transform = `translate(-50%,-50%) translate3d(${x}vw,0,${z}vw) rotateY(${-angle}rad)`;
  });
  if (running) frame = requestAnimationFrame(renderArc);
}
function refreshArc() {
  cancelAnimationFrame(frame);
  renderArc(performance.now());
}
new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; refreshArc(); }).observe(ribbon);
new MutationObserver(refreshArc).observe(root, {attributes:true, attributeFilter:['data-motion']});
document.addEventListener('visibilitychange', refreshArc);
window.addEventListener('resize', refreshArc);
refreshArc();

// Scroll progress drives the arch, its connector strokes and the counters together.
const journey = document.querySelector('.journey');
const stage = journey.querySelector('.journey-stage');
const counts = [...stage.querySelectorAll('.metric strong span')].map(el => ({el, value:Number(el.textContent)}));
const clamp = x => Math.max(0, Math.min(1,x));
function updateJourney() {
  const distance = journey.offsetHeight - stage.offsetHeight;
  const progress = motionEnabled() && distance > 0 ? clamp(-journey.getBoundingClientRect().top / distance) : 1;
  const t = clamp(progress / .54);
  const arch = t*t*t*(10 + t*(-15 + 6*t));
  const reveal = clamp((progress - .42) / .47);
  const style = stage.style;
  style.setProperty('--arch-progress',arch);
  style.setProperty('--x', arch*35+'%');
  style.setProperty('--y', arch*18+'%');
  style.setProperty('--r', arch*50+'vw');
  const copy = stage.querySelector('.journey-copy');
  const bottom = copy.offsetTop + copy.offsetHeight;
  style.setProperty('--mt', arch*Math.max(0,copy.offsetTop-80)+'px');
  style.setProperty('--mb', arch*Math.max(0,stage.offsetHeight-bottom-12)+'px');
  style.setProperty('--mx', arch*7+'%');
  style.setProperty('--show', clamp(reveal*4));
  style.setProperty('--line', 1-clamp(reveal*2));
  counts.forEach(({el,value}) => {
    const number = String(Math.round(value*(1-(1-reveal)**2)));
    if (el.textContent !== number) el.textContent = number;
  });
}
window.addEventListener('scroll', updateJourney, {passive:true});
window.addEventListener('resize', updateJourney);
new MutationObserver(updateJourney).observe(root,{attributes:true,attributeFilter:['data-motion']});
document.fonts.ready.then(updateJourney);
updateJourney();


// Keep the choice of project and screen magnification under visitor control.
const projects = [...document.querySelectorAll('.spotlight')];
const picker = document.querySelector('.work-picker');
const controls = document.querySelector('.work-controls');
const viewer = document.querySelector('.viewer');
let selected = 0;
function selectProject(index) {
  selected = (index + projects.length) % projects.length;
  projects.forEach((item, i) => {
    item.hidden = i !== selected;
    picker.children[i].setAttribute('aria-pressed', String(i === selected));
  });
  controls.querySelector('span').textContent = '0' + (selected + 1) + ' / 0' + projects.length;
}
projects.forEach((item, i) => {
  const name = item.querySelector('h3').textContent;
  const button = document.createElement('button');
  button.textContent = name;
  button.addEventListener('click', () => selectProject(i));
  picker.append(button);
  item.querySelector('button.screens')?.addEventListener('click', () => {
    const preview = viewer.querySelector('img');
    preview.src = item.querySelector('img').src;
    preview.alt = name + ' app screenshot';
    viewer.querySelector('strong').textContent = name;
    viewer.showModal();
  });
});
viewer.querySelector('button').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
controls.querySelectorAll('button').forEach((button,i) => {
  button.addEventListener('click', () => selectProject(selected + (i ? 1 : -1)));
});
selectProject(0);
picker.hidden = controls.hidden = false;

// About occupies a sticky scroll sequence. Direct navigation opens its completed panel.
function openAbout(behavior = 'instant') {
  const section = document.getElementById('story');
  const stage = section.querySelector('.journey-stage');
  const distance = Math.max(0, section.offsetHeight - stage.offsetHeight);
  const offset = distance ? distance * .94 : -parseFloat(getComputedStyle(root).scrollPaddingTop);
  window.scrollTo({top:section.offsetTop + offset, behavior});
}
document.querySelectorAll('a[href="#story"]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    if (location.hash !== '#story') history.pushState(null, '', '#story');
    closeMobileMenu();
    openAbout(motionEnabled() ? 'smooth' : 'instant');
  });
});
window.addEventListener('hashchange', () => { if(location.hash === '#story') openAbout(); });
window.addEventListener('popstate', () => { if(location.hash === '#story') openAbout(); });
document.fonts.ready.then(() => { if(location.hash === '#story') openAbout(); });
