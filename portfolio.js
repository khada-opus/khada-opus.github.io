const motionAllowed = window.matchMedia('(prefers-reduced-motion: no-preference)');
const pageRoot = document.documentElement;

function startHeroBackground() {
  const hero = document.querySelector('.hero');
  const canvas = hero.querySelector('.hero-particles');
  const context = canvas.getContext('2d');
  if (!context) return;

  let width = 0;
  let height = 0;
  let frame = 0;
  let previousTime = 0;
  let onScreen = true;
  let startedAt;
  const duration = 4100;
  const particles = Array.from({ length: 90 }, (_, index) => ({
    x: Math.random(),
    y: Math.random(),
    speed: 10 + 24 * Math.random(),
    length: index % 4 === 0 ? 12 + 17 * Math.random() : 1 + 4 * Math.random(),
    alpha: 0.17 + 0.45 * Math.random(),
  }));

  function paint(elapsed) {
    context.clearRect(0, 0, width, height);
    context.lineCap = 'round';
    const count = Math.min(particles.length, Math.floor(width / 20) + 19);

    for (let index = 0; index < count; index += 1) {
      const particle = particles[index];
      particle.x = (particle.x + elapsed * particle.speed / width) % 1;
      particle.y = (particle.y + 1 - elapsed * particle.speed * 0.44 / height) % 1;
      const x = particle.x * (width + 44) - 22;
      const y = particle.y * (height + 44) - 22;
      const contrast = 0.52 + Math.abs(particle.x - 0.5) * 0.96;

      context.strokeStyle = 'rgba(170, 236, 255, ' + particle.alpha * contrast + ')';
      context.lineWidth = particle.length > 10 ? 1.1 : 1.5;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x - particle.length, y + particle.length * 0.44);
      context.stroke();
    }
  }

  function tick(now) {
    startedAt ??= now;
    const elapsed = previousTime ? Math.min(now - previousTime, 42) / 1000 : 0;
    previousTime = now;
    paint(elapsed);
    frame = now - startedAt < duration ? requestAnimationFrame(tick) : 0;
  }

  function sync() {
    const allowed = motionAllowed.matches;
    canvas.hidden = !allowed;

    const timeRemaining = startedAt === undefined || performance.now() - startedAt < duration;
    if (allowed && onScreen && !document.hidden && timeRemaining && width && height) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    }
  }

  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    if (!width || !height) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (motionAllowed.matches) paint(0);
    sync();
  }

  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    visibility.observe(hero);
  }

  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(hero);
  } else {
    window.addEventListener('resize', resize);
  }
  document.addEventListener('visibilitychange', sync);
  motionAllowed.addEventListener('change', sync);
  resize();
}

startHeroBackground();

const projectDialog = document.querySelector('#project-dialog');
const projects = Array.from(document.querySelectorAll('[data-project]'), card => ({
  card,
  title: card.querySelector('[data-title]').textContent,
  artwork: card.querySelector('.game-art'),
  visits: card.querySelector('[data-visits]').textContent,
  description: card.querySelector('[data-role]').textContent,
  link: card.querySelector('[data-preview]'),
  details: card.querySelector('[data-project-details]'),
}));

if (typeof projectDialog.showModal === 'function') {
  const dialogCover = projectDialog.querySelector('.dialog-cover');
  const dialogTitle = projectDialog.querySelector('#dialog-title');
  const dialogRole = projectDialog.querySelector('.dialog-role');
  const dialogVisits = projectDialog.querySelector('.dialog-visits');
  const dialogDetails = projectDialog.querySelector('.dialog-details');
  const dialogPlay = projectDialog.querySelector('.dialog-play');
  projectDialog.setAttribute('closedby', 'any');

  let current;
  function showProject(index) {
      current = (index + projects.length) % projects.length;
      const project = projects[current];
      projectDialog.querySelector('.browse span').textContent = (current + 1) + ' / ' + projects.length;
      dialogCover.src = project.artwork.src;
      dialogTitle.textContent = project.title;
      dialogRole.textContent = project.description;
      dialogVisits.textContent = project.visits;
      dialogDetails.replaceChildren(project.details.content.cloneNode(true));
      dialogPlay.href = project.link.href;

      projectDialog.scrollTop = 0;
  }

  projects.forEach((project, index) => {
    project.link.setAttribute('aria-haspopup', 'dialog');
    project.link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showProject(index);
      projectDialog.showModal();
    });
  });

  const [previous, next] = projectDialog.querySelectorAll('.browse button');
  previous.onclick = () => showProject(current - 1);
  next.onclick = () => showProject(current + 1);
  projectDialog.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowLeft') previous.click();
    if (event.key === 'ArrowRight') next.click();
  });
}

const header = document.querySelector('.site-header');
const sectionLinks = Array.from(document.querySelectorAll('.site-header nav a'), link => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));
let currentSection;
let scrollFrame = 0;

function updateScroll() {
  scrollFrame = 0;
  const viewport = window.innerHeight;
  const scrollDistance = Math.max(0, window.scrollY);
  const scrollLimit = Math.max(0, pageRoot.scrollHeight - viewport);
  const activationLine = Math.max(95, viewport * 0.33);
  header.classList.toggle('scrolled', scrollDistance > 24);
  let nextSection;
  for (const item of sectionLinks) {
    if (item.section.getBoundingClientRect().top > activationLine) break;
    nextSection = item;
  }

  if (scrollLimit > 0 && scrollDistance >= scrollLimit - 2) {
    // On tall screens both final anchors can share the same scroll position.
    const target = sectionLinks.find(item => item.link.hash === location.hash);
    nextSection = target && target.section.getBoundingClientRect().top >= 75
      ? target : sectionLinks.at(-1);
  }

  if (currentSection !== nextSection) {
    currentSection?.link.removeAttribute('aria-current');
    nextSection?.link.setAttribute('aria-current', 'location');
    currentSection = nextSection;
  }
}

function scheduleScroll() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}

window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', scheduleScroll);
window.addEventListener('hashchange', scheduleScroll);
if ('ResizeObserver' in window) new ResizeObserver(scheduleScroll).observe(document.body);
scheduleScroll();

const copyButton = document.querySelector('#copy-discord');
const discordHandle = document.querySelector('#discord-handle');
const copyStatus = document.querySelector('#copy-status');
let copyFeedbackTimer;

if (navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    copyStatus.textContent = '';
    try {
      await navigator.clipboard.writeText(discordHandle.textContent);
      clearTimeout(copyFeedbackTimer);
      copyButton.dataset.copied = '';
      copyButton.textContent = 'Copied';
      copyStatus.dataset.success = '';
      copyStatus.textContent = 'Discord username copied.';
      copyFeedbackTimer = setTimeout(() => {
        delete copyButton.dataset.copied;
        copyButton.textContent = 'Copy';
        copyStatus.textContent = '';
      }, 2400);
    } catch {
      clearTimeout(copyFeedbackTimer);
      delete copyButton.dataset.copied;
      copyButton.textContent = 'Copy';
      delete copyStatus.dataset.success;
      copyStatus.textContent = 'Select the username and copy it manually.';
    }
  });
}
