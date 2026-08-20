const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

// ----- Custom Cursor -----
// Skip entirely on touch devices / reduced-motion — CSS already falls back
// to the native cursor for those cases, so there's no point tracking mousemove.
if (!isCoarsePointer && !prefersReducedMotion) {
  const cursor = document.getElementById('cursor');
  const trail  = document.getElementById('trail');

  cursor.style.opacity = '0';
  trail.style.opacity  = '0';

  let mouseX = 0, mouseY = 0;
  let trailX = 0, trailY = 0;
  let hasMoved = false;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    if (!hasMoved) {
      // First move: snap the trail straight to the cursor instead of easing in from (0,0)
      hasMoved = true;
      trailX = mouseX;
      trailY = mouseY;
      cursor.style.opacity = '1';
      trail.style.opacity  = '1';
    }

    // The dot itself tracks the mouse 1:1, every frame — no lag
    cursor.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;
  });

  // The ring eases toward the cursor's position on every animation frame instead of
  // via stacked setTimeouts, which used to pile up and fire out of order under load.
  // The catch-up amount is scaled by the actual time between frames so the motion
  // stays consistent instead of feeling slower/laggier on lower-refresh-rate displays.
  let lastFrameTime = performance.now();
  function animateTrail(now) {
    const dt = Math.min(now - lastFrameTime, 50); // clamp to avoid a big jump after a stall
    lastFrameTime = now;
    // 30% catch-up per 16.67ms (60fps) frame, scaled for other refresh rates
    const catchUp = 1 - Math.pow(0.7, dt / 16.67);
    trailX += (mouseX - trailX) * catchUp;
    trailY += (mouseY - trailY) * catchUp;
    trail.style.transform = `translate(${trailX}px, ${trailY}px) translate(-50%, -50%)`;
    requestAnimationFrame(animateTrail);
  }
  requestAnimationFrame(animateTrail);

  document.addEventListener('mouseleave', () => {
    cursor.style.opacity = '0';
    trail.style.opacity  = '0';
  });

  document.addEventListener('mouseenter', () => {
    if (hasMoved) {
      cursor.style.opacity = '1';
      trail.style.opacity  = '1';
    }
  });
}

// ----- Scroll Reveal -----
// Only animate if IntersectionObserver is supported and NOT a file:// origin
// (Safari blocks IntersectionObserver on file:// URLs)
const isFileProtocol = window.location.protocol === 'file:';
const supportsIO = 'IntersectionObserver' in window;

if (supportsIO && !isFileProtocol && !prefersReducedMotion) {
  // Add .animate class so elements start hidden
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('animate'));

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0,
    rootMargin: '0px 0px -60px 0px'
  });

  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

  // Safety fallback: force-show anything still hidden after 2s
  setTimeout(() => {
    document.querySelectorAll('.reveal.animate:not(.visible)').forEach((el) => {
      el.classList.add('visible');
    });
  }, 2000);
}
// If file:// or no IO support or reduced-motion → elements stay visible (opacity: 1) by default

// ----- Skill Bar Animation -----
if (supportsIO) {
  const skillObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.querySelectorAll('.skill-card__fill').forEach((fill) => {
          const targetWidth = fill.getAttribute('data-width');
          setTimeout(() => {
            fill.style.transition = prefersReducedMotion ? 'none' : 'width 1.2s ease';
            fill.style.width = targetWidth;
          }, 200);
        });
        skillObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.skills-grid').forEach((el) => skillObserver.observe(el));
}

// ----- Mobile Menu -----
const navToggle = document.getElementById('navToggle');
const mobileMenu = document.getElementById('mobileMenu');

function closeMobileMenu() {
  mobileMenu.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
}

function openMobileMenu() {
  mobileMenu.classList.add('open');
  navToggle.setAttribute('aria-expanded', 'true');
}

navToggle.addEventListener('click', () => {
  const isOpen = mobileMenu.classList.contains('open');
  isOpen ? closeMobileMenu() : openMobileMenu();
});

mobileMenu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', closeMobileMenu);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMobileMenu();
});

// ----- Nav scroll shadow + active-link scroll-spy -----
const nav = document.getElementById('nav');
const navLinks = document.querySelectorAll('.nav__links a, .mobile-menu a');
const sections = Array.from(document.querySelectorAll('section[id]'));

function setActiveLink(id) {
  navLinks.forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
  });
}

if (supportsIO) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) setActiveLink(entry.target.id);
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

  sections.forEach((section) => sectionObserver.observe(section));
}

window.addEventListener('scroll', () => {
  nav.classList.toggle('nav--scrolled', window.scrollY > 10);
}, { passive: true });

// ----- Back to top -----
const backToTop = document.getElementById('backToTop');

window.addEventListener('scroll', () => {
  backToTop.classList.toggle('visible', window.scrollY > 600);
}, { passive: true });

backToTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
});
