document.addEventListener('DOMContentLoaded', () => {
  /* ===== CONFIG =====
     Paste the real WhatsApp community invite link here (e.g. https://chat.whatsapp.com/XXXX).
     Until then, "Join the Community" opens a pre-filled email request instead. */
  const JOIN_URL = '';
  const JOIN_EMAIL = 'ladiesleadershiplogistics@gmail.com';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  $('#year').textContent = new Date().getFullYear();

  /* Scroll reveal */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
  }), { threshold: 0.14, rootMargin: '0px 0px -50px 0px' });
  $$('.reveal-up').forEach(el => io.observe(el));

  /* Scroll progress + chip nav visibility */
  const bar = $('#scrollProgress'), chipNav = $('#chipNav'), hero = $('.chero');
  const onScroll = () => {
    const h = document.documentElement;
    const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    bar.style.transform = 'scaleX(' + Math.min(1, p) + ')';
    chipNav.classList.toggle('is-visible', window.scrollY > hero.offsetHeight * 0.6);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* Active chip */
  const chips = $$('[data-chip]');
  const map = new Map(chips.map(c => [c.getAttribute('href').slice(1), c]));
  const so = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) {
      chips.forEach(c => c.classList.remove('is-active'));
      const c = map.get(e.target.id); if (c) c.classList.add('is-active');
    }
  }), { rootMargin: '-45% 0px -50% 0px' });
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) so.observe(s); });

  /* Cursor spotlight on cards */
  $$('.spot').forEach(el => el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  /* Toast */
  const toast = $('#toast'), toastMsg = $('#toastMsg'); let tt;
  function showToast(html) {
    toastMsg.innerHTML = html; toast.classList.add('is-visible');
    clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('is-visible'), 4800);
  }

  /* Join button */
  const joinBtn = $('#joinBtn');
  joinBtn.addEventListener('click', e => {
    if (JOIN_URL) { joinBtn.href = JOIN_URL; joinBtn.target = '_blank'; joinBtn.rel = 'noopener'; return; }
    e.preventDefault();
    const subject = encodeURIComponent('Request to join Beyond Operations');
    const body = encodeURIComponent('Hi team,\n\nI would like to join the Beyond Operations community.\n\nName:\nRole / organisation:\nCity / country:\nWhat I hope to learn or contribute:\n');
    showToast('Opening an email to request your invite…');
    setTimeout(() => { window.location.href = 'mailto:' + JOIN_EMAIL + '?subject=' + subject + '&body=' + body; }, 600);
  });
});
