/* ============================================================
   MARTIN-JUNIOR MAMADOU — PORTFOLIO
   script.js : Navbar · Burger menu · Scroll actif · Animations
   ============================================================ */

/* ── ÉLÉMENTS DU DOM ─────────────────────────────────────────── */
const header     = document.querySelector('header[role="banner"]');
const navbar     = document.querySelector('.navbar');
const toggle     = document.querySelector('.navbar__toggle');
const navLinks   = document.querySelectorAll('.navbar__links a');
const sections   = document.querySelectorAll('main section[id]');

/* ── 1. MENU BURGER (mobile) ─────────────────────────────────── */
toggle.addEventListener('click', () => {
  const isOpen = navbar.classList.toggle('navbar--open');
  toggle.setAttribute('aria-expanded', isOpen);
  toggle.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');

  // Animer les 3 barres en croix
  const bars = toggle.querySelectorAll('span');
  if (isOpen) {
    bars[0].style.transform = 'translateY(7px) rotate(45deg)';
    bars[1].style.opacity   = '0';
    bars[2].style.transform = 'translateY(-7px) rotate(-45deg)';
  } else {
    bars[0].style.transform = '';
    bars[1].style.opacity   = '';
    bars[2].style.transform = '';
  }
});

// Fermer le menu quand on clique sur un lien (mobile)
navLinks.forEach(link => {
  link.addEventListener('click', () => {
    navbar.classList.remove('navbar--open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Ouvrir le menu');
    const bars = toggle.querySelectorAll('span');
    bars[0].style.transform = '';
    bars[1].style.opacity   = '';
    bars[2].style.transform = '';
  });
});

// Fermer le menu si on clique en dehors
document.addEventListener('click', (e) => {
  if (navbar.classList.contains('navbar--open') && !navbar.contains(e.target)) {
    navbar.classList.remove('navbar--open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

/* ── 2. NAVBAR : FOND AU SCROLL ──────────────────────────────── */
const onScroll = () => {
  if (window.scrollY > 20) {
    header.style.background = 'rgba(8, 11, 16, 0.97)';
  } else {
    header.style.background = 'rgba(8, 11, 16, 0.85)';
  }

  highlightNavLink();
};

window.addEventListener('scroll', onScroll, { passive: true });

/* ── 3. LIEN ACTIF DANS LA NAVBAR AU SCROLL ──────────────────── */
const highlightNavLink = () => {
  let currentId = '';
  const scrollY = window.scrollY + 100; // offset pour la navbar fixe

  sections.forEach(section => {
    if (scrollY >= section.offsetTop) {
      currentId = section.getAttribute('id');
    }
  });

  navLinks.forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('href') === `#${currentId}`) {
      link.classList.add('active');
    }
  });
};

/* ── 4. ANIMATIONS AU SCROLL (Intersection Observer) ─────────── */

// On cible tous les éléments à animer à l'entrée
const animatedEls = document.querySelectorAll(
  '.project-card, .service-card, .skills__card, .stat, .timeline__item, .process__step'
);

// On ajoute la classe de départ (invisible, décalé vers le bas)
animatedEls.forEach(el => {
  el.style.opacity    = '0';
  el.style.transform  = 'translateY(24px)';
  el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity   = '1';
      entry.target.style.transform = 'translateY(0)';
      observer.unobserve(entry.target); // on n'anime qu'une seule fois
    }
  });
}, {
  threshold: 0.12, // déclenche quand 12% de l'élément est visible
});

animatedEls.forEach(el => observer.observe(el));

/* ── 5. ANIMATION DU HERO AU CHARGEMENT ──────────────────────── */
window.addEventListener('DOMContentLoaded', () => {
  const heroEls = document.querySelectorAll(
    '.hero__eyebrow, .hero__name, .hero__title, .hero__desc, .hero__actions, .hero__stats'
  );

  heroEls.forEach((el, i) => {
    el.style.opacity   = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = `opacity 0.6s ease ${i * 0.12}s, transform 0.6s ease ${i * 0.12}s`;

    // Déclenche après un court délai pour que le navigateur applique le style initial
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.opacity   = '1';
        el.style.transform = 'translateY(0)';
      });
    });
  });
});

/* ── 6. FORMULAIRE DE CONTACT (AJAX → send.php) ──────────────── */
const form = document.querySelector('.contact__form');

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const btn     = form.querySelector('button[type="submit"]');
    const nom     = form.querySelector('#contact-nom').value.trim();
    const email   = form.querySelector('#contact-email').value.trim();
    const message = form.querySelector('#contact-message').value.trim();

    //  Validation côté client
    if (!nom || !email || !message) {
      showNotif('Merci de remplir tous les champs obligatoires.', 'error');
      return;
    }

    if (!isValidEmail(email)) {
      showNotif('Adresse email invalide.', 'error');
      return;
    }

    //  État de chargement
    btn.disabled   = true;
    btn.innerHTML  = '<i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> Envoi en cours...';

    //  Envoi AJAX vers send.php
    try {
      const formData = new FormData(form);

      const response = await fetch('send.php', {
        method: 'POST',
        body:   formData,
      });

      const data = await response.json();

      if (data.success) {
        showNotif(data.message, 'success');
        form.reset();
      } else {
        showNotif(data.message, 'error');
      }

    } catch (err) {
      // Erreur réseau ou serveur inaccessible
      showNotif('Impossible de joindre le serveur. Contactez-moi directement par email.', 'error');
    } finally {
      // Toujours réactiver le bouton
      btn.disabled  = false;
      btn.innerHTML = '<i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Envoyer le message';
    }
  });
}

// Validation email
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Notification toast
const showNotif = (message, type) => {
  // Supprimer une notif existante
  document.querySelector('.notif')?.remove();

  const notif = document.createElement('div');
  notif.className = `notif notif--${type}`;
  notif.setAttribute('role', 'alert');
  notif.setAttribute('aria-live', 'polite');
  notif.textContent = message;

  // Styles inline pour que ça fonctionne sans classe CSS supplémentaire
  Object.assign(notif.style, {
    position:     'fixed',
    bottom:       '2rem',
    right:        '2rem',
    padding:      '1rem 1.5rem',
    borderRadius: '6px',
    fontFamily:   'Space Mono, monospace',
    fontSize:     '0.85rem',
    fontWeight:   '700',
    zIndex:       '9999',
    maxWidth:     '340px',
    lineHeight:   '1.5',
    boxShadow:    '0 8px 30px rgba(0,0,0,0.4)',
    animation:    'slideIn 0.3s ease',
    background:   type === 'success' ? '#0d3b1f' : '#3b0d0d',
    color:        type === 'success' ? '#3fb950' : '#f85149',
    border:       `1px solid ${type === 'success' ? '#238636' : '#da3633'}`,
  });

  document.body.appendChild(notif);

  // Disparaît après 4 secondes
  setTimeout(() => {
    notif.style.opacity   = '0';
    notif.style.transform = 'translateX(20px)';
    notif.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    setTimeout(() => notif.remove(), 300);
  }, 4000);
};

// Injection de l'animation keyframe pour le toast
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { opacity: 0; transform: translateX(20px); }
    to   { opacity: 1; transform: translateX(0); }
  }
`;
document.head.appendChild(style);