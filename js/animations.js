/**
 * Scroll Reveal & Navbar Scroll Effects (Respects prefers-reduced-motion)
 */
document.addEventListener('DOMContentLoaded', () => {
  const navbar = document.querySelector('.navbar-luxury');
  if (navbar) {
    const onScroll = () => {
      navbar.classList.toggle('scrolled', window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  const revealEls = document.querySelectorAll('.reveal');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealEls.forEach((el) => observer.observe(el));

  // Prevent Bootstrap modal aria-hidden focus warning when closing modals
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-bs-dismiss="modal"]') && document.activeElement) {
      document.activeElement.blur();
    }
  });
  document.addEventListener('hide.bs.modal', (e) => {
    if (document.activeElement && e.target.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  });
});
