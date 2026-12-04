// ── PROGRESS BAR ────────────────────────────────────────
let scrollUpdatePending = false;
function updateScrollUI() {
  if (scrollUpdatePending) return;
  scrollUpdatePending = true;
  window.requestAnimationFrame(() => {
    const bar = document.getElementById('progress');
    const nav = document.getElementById('nav');
    const scrollY = window.scrollY;
    if (bar) {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (total > 0 ? (scrollY / total) * 100 : 0) + '%';
    }
    if (nav) {
      nav.classList.toggle('is-scrolled', scrollY > 12);
      if (!document.body.classList.contains('aiph-page')) {
        nav.style.boxShadow = scrollY > 20 ? '0 2px 24px rgba(0,0,0,0.06)' : 'none';
      }
    }
    scrollUpdatePending = false;
  });
}
window.addEventListener('scroll', updateScrollUI, { passive: true });

// ── MENU MOBILE : ouverture, fermeture et interactions ──
const burger = document.getElementById('burger');
const mobileMenu = document.getElementById('mobileMenu');

function setMobileMenuState(isOpen) {
  if (!burger || !mobileMenu) return;
  mobileMenu.classList.toggle('open', isOpen);
  burger.classList.toggle('open', isOpen);
  burger.setAttribute('aria-expanded', String(isOpen));
  burger.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
  mobileMenu.setAttribute('aria-hidden', String(!isOpen));
  mobileMenu.inert = !isOpen;
  document.body.classList.toggle('menu-open', isOpen);
}

if (burger && mobileMenu) {
  setMobileMenuState(false);

  burger.addEventListener('click', () => {
    setMobileMenuState(!mobileMenu.classList.contains('open'));
  });

  // Un clic/toucher en dehors du bouton et du panneau ferme le menu.
  document.addEventListener('pointerdown', event => {
    if (!mobileMenu.classList.contains('open')) return;
    if (burger.contains(event.target) || mobileMenu.contains(event.target)) return;
    closeMobile();
  });

  // Escape ferme le menu et rend le focus au bouton.
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !mobileMenu.classList.contains('open')) return;
    closeMobile();
    burger.focus();
  });
}

function closeMobile() {
  setMobileMenuState(false);
}

// ── VIDÉO EMPLOI : chargement à la demande ──────────────
// Le lecteur Canva n'est chargé qu'après une action volontaire du visiteur.
document.querySelectorAll('.emploi-video-launch').forEach(button => {
  button.addEventListener('click', () => {
    const frame = button.closest('.emploi-video-frame');
    const source = frame && frame.dataset.videoSrc;
    if (!frame || !source) return;

    // Sans accord pour les contenus intégrés, le visiteur est redirigé vers Canva.
    if (!(window.aiphCookiePreferences && window.aiphCookiePreferences.categories && window.aiphCookiePreferences.categories.external)) {
      window.open(source, '_blank', 'noopener,noreferrer');
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.src = source;
    iframe.title = "Présentation vidéo de l'AIPH";
    iframe.loading = 'lazy';
    iframe.allow = 'fullscreen; autoplay';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.replaceChildren(iframe);
  });
});

// ── FADE-UP OBSERVER ────────────────────────────────────
function observeFadeUps() {
  const elements = document.querySelectorAll('.fade-up');
  if (!('IntersectionObserver' in window)) {
    elements.forEach(el => el.classList.add('visible'));
    return;
  }
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  elements.forEach(el => obs.observe(el));
}
observeFadeUps();

// ── HISTOIRE AIPH : barre droite au centre, progression au scroll ──
(function initHistoryRail() {
  const timeline = document.getElementById('historyTimeline');
  if (!timeline) return;

  const svg = document.getElementById('historyRail');
  const base = document.getElementById('historyRailBase');
  const progress = document.getElementById('historyRailProgress');
  const markers = Array.from(timeline.querySelectorAll('.history-marker'));
  if (!svg || !base || !progress || markers.length < 2) return;

  let totalLength = 0;
  let markerPositions = [];
  let resizeTimer = null;
  let scrollPending = false;

  function buildRail() {
    const bounds = timeline.getBoundingClientRect();
    if (bounds.width < 10 || bounds.height < 10) return;

    // Une seule ligne droite au centre, quel que soit l'écran.
    const centerX = bounds.width / 2;
    const height = Math.max(1, bounds.height);
    const path = 'M ' + centerX + ' 0 L ' + centerX + ' ' + height;

    svg.setAttribute('viewBox', '0 0 ' + Math.max(1, bounds.width) + ' ' + height);
    base.setAttribute('d', path);
    progress.setAttribute('d', path);
    totalLength = progress.getTotalLength();
    progress.style.strokeDasharray = String(totalLength);

    markerPositions = markers.map(marker => {
      const rect = marker.getBoundingClientRect();
      return rect.top - bounds.top + rect.height / 2;
    });

    updateRail();
  }

  function updateRail() {
    if (!totalLength) return;
    const bounds = timeline.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const progressPoint = viewportHeight * 0.68 - bounds.top;
    const amount = Math.min(1, Math.max(0, progressPoint / bounds.height));

    progress.style.strokeDashoffset = String(totalLength * (1 - amount));
    markers.forEach((marker, index) => {
      marker.classList.toggle('is-active', markerPositions[index] <= totalLength * amount + 1);
    });
  }

  function scheduleUpdate() {
    if (scrollPending) return;
    scrollPending = true;
    window.requestAnimationFrame(() => {
      updateRail();
      scrollPending = false;
    });
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(buildRail, 160);
  }, { passive: true });
  window.addEventListener('load', buildRail, { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildRail);
  buildRail();
})();

// ── AVIS GOOGLE MAPS : navigation des témoignages ────────
(function initGoogleReviews() {
  const card = document.getElementById('googleReviewCard');
  const prev = document.getElementById('googleReviewPrev');
  const next = document.getElementById('googleReviewNext');
  const index = document.getElementById('googleReviewIndex');
  const total = document.getElementById('googleReviewTotal');
  if (!card || !prev || !next || !index || !total) return;

  const reviews = [
    {
      quote: "J’ai fait appel aux services de AIPH pour un enlèvement à destination de la déchèterie. Je les ai appelés ce matin à 8 h et ils étaient là une heure plus tard ! L’équipe est extrêmement réactive et les collaborateurs sont sympathiques et compétents. Je recommande !",
      name: "Abdelhamid Drif", rating: 5
    },
    {
      quote: "Super satisfait de la prestation effectuée ce jour chez-moi. Personnel très sympathique et surtout très très consciencieux. Merci.",
      name: "Guy Clement", rating: 5
    }
  ];
  let current = 0;
  total.textContent = String(reviews.length).padStart(2, '0');

  function addText(parent, tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = value;
    parent.appendChild(el);
    return el;
  }
  function render() {
    const review = reviews[current];
    card.classList.add('is-changing');
    window.setTimeout(() => {
      card.replaceChildren();
      const stars = addText(card, 'div', 'google-review-stars', '★'.repeat(review.rating));
      stars.setAttribute('role', 'img');
      stars.setAttribute('aria-label', review.rating + ' étoiles sur 5');
      const quote = addText(card, 'blockquote', 'google-review-quote', '« ' + review.quote + ' »');
      quote.setAttribute('lang', 'fr');
      const footer = document.createElement('div');
      footer.className = 'google-review-footer';
      const person = document.createElement('div');
      person.className = 'google-review-person';
      addText(person, 'strong', '', review.name);
      footer.append(person);
      card.append(stars, quote, footer);
      index.textContent = String(current + 1).padStart(2, '0');
      card.classList.remove('is-changing');
    }, 160);
  }
  function move(direction) {
    current = (current + direction + reviews.length) % reviews.length;
    render();
  }
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
})();

// ── PRESTA TABS (prestations.html only) ─────────────────
document.querySelectorAll('.presta-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.presta-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.presta-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    const panel = document.getElementById('panel-' + tab.dataset.panel);
    if (panel) panel.classList.add('active');
  });
});

// ── CONTACT FORM (contact.html only) ────────────────────
async function submitForm() {
  const req = ['f_prenom', 'f_nom', 'f_email', 'f_objet', 'f_msg'];
  let valid = true;
  req.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!el.value.trim()) { el.style.borderColor = '#e24b4a'; valid = false; }
    else el.style.borderColor = '';
  });
  if (!valid) return;

  const submitBtn = document.querySelector('#formContent .btn-primary');
  const originalText = submitBtn ? submitBtn.textContent : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Envoi en cours...';
  }

  const formData = new FormData();
  formData.append('access_key', 'a1c37fc6-4e8b-47f1-8fe7-ea66a23f6a88');
  formData.append('prenom', document.getElementById('f_prenom').value.trim());
  formData.append('nom', document.getElementById('f_nom').value.trim());
  formData.append('email', document.getElementById('f_email').value.trim());
  formData.append('telephone', document.getElementById('f_tel') ? document.getElementById('f_tel').value.trim() : '');
  formData.append('objet', document.getElementById('f_objet').value);
  formData.append('message', document.getElementById('f_msg').value.trim());
  formData.append('subject', 'Nouveau message depuis le site AIPH54');
  formData.append('from_name', 'Formulaire de contact AIPH54');

  try {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      body: formData
    });
    const data = await response.json();

    if (response.ok && data.success) {
      // Mesure du prospect uniquement si le visiteur a accepté la mesure d'audience.
      // Aucun champ du formulaire ni aucune donnée personnelle n'est envoyé à Google.
      if (window.aiphCookiePreferences?.categories?.analytics === true) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'generate_lead' });
      }
      document.getElementById('formContent').style.display = 'none';
      document.getElementById('formSuccess').style.display = 'block';
    } else {
      throw new Error(data.message || 'Erreur inconnue renvoyée par Web3Forms');
    }
  } catch (error) {
    alert("Une erreur est survenue lors de l'envoi. Merci de réessayer ou de nous contacter directement par téléphone.");
    console.error('Erreur envoi formulaire :', error);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }
}

function resetForm() {
  ['f_prenom','f_nom','f_email','f_tel','f_objet','f_msg'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('formContent').style.display = 'block';
  document.getElementById('formSuccess').style.display = 'none';
}

// ── CONSENTEMENT GOOGLE PAR DÉFAUT ─────────────────────
// Aucun tag Google n'est téléchargé tant que la mesure d'audience
// n'a pas été acceptée dans le bandeau.
window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function() { window.dataLayer.push(arguments); };
window.gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied'
});
window.gtag('js', new Date());

// ── CONSENTEMENT COOKIES AIPH : BANDEAU FIXE DISCRET ────
(function initAiphCookieBar() {
  const STORAGE_KEY = 'aiph-cookie-consent-v1';
  const CONSENT_DURATION_MS = 183 * 24 * 60 * 60 * 1000;
  const GTM_CONTAINER_ID = 'GTM-TPKRNZ76';
  const GOOGLE_MAPS_EMBED_URL = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2592.6146818168168!2d5.849874977532773!3d49.47289485726467!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x47eacb6cc0da83bf%3A0x63e7a2e79bbd714e!2sAIPH!5e0!3m2!1sfr!2sfr!4v1795964407698!5m2!1sfr!2sfr';
  const bar = document.getElementById('aiph-cookie-bar');
  const banner = document.getElementById('aiph-cookie-banner');
  const settings = document.getElementById('aiph-cookie-settings');
  const analyticsInput = document.getElementById('aiph-cookie-analytics');
  const externalInput = document.getElementById('aiph-cookie-external');
  const googleMapContainer = document.getElementById('aiph-google-map');
  if (!bar || !banner || !settings || !analyticsInput || !externalInput) return;

  function readConsent() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!value || value.version !== 1 || !value.expiresAt || value.expiresAt <= Date.now()) return null;
      return {
        version: 1,
        savedAt: value.savedAt,
        expiresAt: value.expiresAt,
        categories: {
          essential: true,
          analytics: value.categories?.analytics === true,
          external: value.categories?.external === true
        }
      };
    } catch (error) {
      return null;
    }
  }

  let consent = readConsent();

  function publish() {
    window.aiphCookiePreferences = consent;
  }

  function showBanner() {
    banner.hidden = false;
    settings.hidden = true;
    bar.hidden = false;
  }

  function showSettings() {
    analyticsInput.checked = consent?.categories.analytics === true;
    externalInput.checked = consent?.categories.external === true;
    banner.hidden = true;
    settings.hidden = false;
    bar.hidden = false;
  }

  function hideBar() {
    bar.hidden = true;
  }

  function renderGoogleMap() {
    if (!googleMapContainer || googleMapContainer.querySelector('iframe')) return;

    const fallback = document.createElement('div');
    fallback.className = 'contact-map-consent';

    const heading = document.createElement('strong');
    heading.textContent = 'Carte Google Maps';

    const message = document.createElement('p');
    message.textContent = "La carte est fournie par Google. En l’affichant, votre navigateur contacte Google, qui reçoit notamment votre adresse IP et des informations techniques sur votre navigateur et votre appareil. Google peut également utiliser des cookies et autres traceurs.";

    const privacyLink = document.createElement('a');
    privacyLink.href = 'https://policies.google.com/privacy?hl=fr';
    privacyLink.target = '_blank';
    privacyLink.rel = 'noopener noreferrer';
    privacyLink.textContent = 'Consulter la politique de confidentialité de Google';

    const loadButton = document.createElement('button');
    loadButton.type = 'button';
    loadButton.className = 'btn btn-primary';
    loadButton.textContent = 'Afficher la carte Google Maps';
    loadButton.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.className = 'contact-map-iframe';
      iframe.src = GOOGLE_MAPS_EMBED_URL;
      iframe.title = 'Localisation de l’AIPH sur Google Maps';
      iframe.width = '600';
      iframe.height = '450';
      iframe.style.border = '0';
      iframe.allowFullscreen = true;
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      googleMapContainer.replaceChildren(iframe);
    });

    fallback.append(heading, message, privacyLink, loadButton);
    googleMapContainer.replaceChildren(fallback);
  }

  function loadGoogleTagManager() {
    if (window.aiphGtmLoaded) return;
    window.aiphGtmLoaded = true;

    // Démarre le conteneur après la mise à jour du consentement.
    window.dataLayer.push({
      'gtm.start': new Date().getTime(),
      event: 'gtm.js'
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_CONTAINER_ID;
    script.dataset.aiphConsent = 'analytics';
    document.head.appendChild(script);
  }

  function updateGoogleConsent(allowed) {
    // Seule la mesure d'audience peut être accordée ici.
    // Les autorisations publicitaires restent refusées.
    window.gtag('consent', 'update', {
      analytics_storage: allowed ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });

    if (allowed) loadGoogleTagManager();
  }

  function loadClarity() {
    if (window.aiphClarityLoaded) {
      if (typeof window.clarity === 'function') {
        window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      }
      return;
    }
    window.aiphClarityLoaded = true;
    window.clarity = window.clarity || function() {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.clarity.ms/tag/zkvh2whr0j';
    script.dataset.aiphConsent = 'analytics';
    document.head.appendChild(script);
  }

  function clearClarityCookies() {
    const domains = [location.hostname, '.' + location.hostname];
    if (location.hostname.endsWith('aiph54.fr')) domains.push('aiph54.fr', '.aiph54.fr');
    ['_clck', '_clsk'].forEach(name => {
      document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax';
      domains.forEach(domain => {
        document.cookie = name + '=; Max-Age=0; path=/; domain=' + domain + '; SameSite=Lax';
      });
    });
  }

  function updateClarity(allowed) {
    if (allowed) {
      loadClarity();
      return;
    }
    clearClarityCookies();
    if (window.aiphClarityLoaded && typeof window.clarity === 'function') {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
    }
  }

  function updateAnalyticsTools(allowed) {
    updateGoogleConsent(allowed);
    updateClarity(allowed);
  }

  function saveConsent(choices) {
    const now = Date.now();
    consent = {
      version: 1,
      savedAt: now,
      expiresAt: now + CONSENT_DURATION_MS,
      categories: {
        essential: true,
        analytics: choices.analytics === true,
        external: choices.external === true
      }
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch (error) {
      // Le choix reste appliqué pour la page actuelle si le stockage local est indisponible.
    }
    publish();
    updateAnalyticsTools(consent.categories.analytics);
    hideBar();
  }

  document.getElementById('aiph-cookie-accept')?.addEventListener('click', () => {
    saveConsent({ analytics: true, external: true });
  });
  document.getElementById('aiph-cookie-decline')?.addEventListener('click', () => {
    saveConsent({ analytics: false, external: false });
  });
  document.getElementById('aiph-cookie-personalise')?.addEventListener('click', showSettings);
  document.getElementById('aiph-cookie-save')?.addEventListener('click', () => {
    saveConsent({
      analytics: analyticsInput.checked,
      external: externalInput.checked
    });
  });
  document.getElementById('aiph-cookie-reject-all')?.addEventListener('click', () => {
    saveConsent({ analytics: false, external: false });
  });
  document.getElementById('aiph-cookie-accept-all')?.addEventListener('click', () => {
    saveConsent({ analytics: true, external: true });
  });
  document.getElementById('aiph-cookie-back')?.addEventListener('click', showBanner);

  // Le lien de gestion reste uniquement dans le pied de page, jamais en bouton flottant.
  document.getElementById('footerCookieSettings')?.addEventListener('click', showSettings);

  publish();
  renderGoogleMap();
  if (consent) {
    updateAnalyticsTools(consent.categories.analytics);
    hideBar();
  } else {
    clearClarityCookies();
    updateGoogleConsent(false);
    showBanner();
  }
})();
