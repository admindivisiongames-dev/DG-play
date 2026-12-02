(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.querySelector('.gb-nav');
  const menu = document.querySelector('.gb-menu');

  menu?.addEventListener('click', () => {
    const open = nav.classList.toggle('gb-menu-open');
    menu.setAttribute('aria-expanded', String(open));
    menu.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
  });

  nav?.querySelectorAll('nav a').forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('gb-menu-open');
      menu?.setAttribute('aria-expanded', 'false');
      if (menu) menu.innerHTML = '<i class="fa-solid fa-bars"></i>';
    });
  });

  const revealItems = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('gb-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('gb-visible'));
  }

  // Gentle perspective tilt: the movement is intentionally limited for comfort.
  const tiltStage = document.querySelector('[data-tilt]');
  const portrait = document.querySelector('[data-tilt-card]');
  if (tiltStage && portrait && !reduceMotion && window.matchMedia('(pointer:fine)').matches) {
    tiltStage.addEventListener('pointermove', event => {
      const rect = tiltStage.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      portrait.style.setProperty('--my', (x * 9).toFixed(2) + 'deg');
      portrait.style.setProperty('--mx', (y * -7).toFixed(2) + 'deg');
    });
    tiltStage.addEventListener('pointerleave', () => {
      portrait.style.setProperty('--my', '0deg');
      portrait.style.setProperty('--mx', '0deg');
    });
  }

  // Skill cards get a small 3D response on desktop, never on touch screens.
  if (!reduceMotion && window.matchMedia('(pointer:fine)').matches) {
    document.querySelectorAll('[data-depth]').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(700px) rotateY(${(x * 5).toFixed(2)}deg) rotateX(${(y * -5).toFixed(2)}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }
})();