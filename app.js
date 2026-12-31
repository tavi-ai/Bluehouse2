(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const menu = $('#menuButton');
  const nav = $('#siteNav');
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') === 'true';
      menu.setAttribute('aria-expanded', String(!open));
      menu.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation');
      nav.classList.toggle('open', !open);
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      menu.setAttribute('aria-expanded', 'false');
      menu.setAttribute('aria-label', 'Open navigation');
      nav.classList.remove('open');
    }));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        menu.setAttribute('aria-expanded', 'false');
        menu.setAttribute('aria-label', 'Open navigation');
        nav.classList.remove('open');
        menu.focus();
      }
    });
  }

  // Contact destinations are read from the public clinic configuration so they can be corrected in one place.
  const config = window.BLUEHOUSE_CONFIG || {};
  const digits = value => String(value || '').replace(/\D/g, '');
  const validNumber = value => /^234[0-9]{10}$/.test(digits(value));
  document.querySelectorAll('[data-phone]').forEach(link => {
    const number = digits(config.clinicPhone);
    if (validNumber(number)) link.href = `tel:+${number}`;
    else { link.removeAttribute('href'); link.setAttribute('aria-disabled', 'true'); }
  });
  document.querySelectorAll('[data-whatsapp]').forEach(link => {
    const number = digits(config.whatsappNumber);
    if (validNumber(number)) {
      const original = new URL(link.href, location.href);
      const message = original.searchParams.get('text') || 'Hello Bluehouse Clinic, I would like to make an enquiry.';
      link.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    } else { link.removeAttribute('href'); link.setAttribute('aria-disabled', 'true'); }
  });

  // A restrained reveal: content remains visible when motion is disabled or JavaScript is unavailable.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const revealTargets = document.querySelectorAll('.doctor-photo-placeholder,.doctor-copy,.visit-heading,.visit-content,.location-copy,.location-panel,.contact-band-inner');
    revealTargets.forEach((element, index) => {
      element.style.transitionDelay = `${Math.min(index, 4) * 65}ms`;
      element.classList.add('reveal-pending');
    });
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('reveal-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealTargets.forEach(element => observer.observe(element));
  }
})();
