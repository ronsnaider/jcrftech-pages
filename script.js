/* =========================================================
   JCRF Tech Solutions — Interacciones, Scroll & Modal
   ========================================================= */
(() => {
  'use strict';

  /* ---------- Fallback de logo ---------- */
  document.querySelectorAll('.logo-box img').forEach((img) => {
    const fail = () => img.parentElement.classList.add('is-fallback');
    if (img.complete && img.naturalWidth === 0) fail();
    img.addEventListener('error', fail, { once: true });
  });

  /* ---------- Atenuación del fondo al hacer scroll + estado del header ---------- */
  const header = document.querySelector('.site-header');
  const updateScrollState = () => {
    const y = window.scrollY;
    if (header) header.classList.toggle('is-scrolled', y > 12);
    const range = Math.max(window.innerHeight * 0.72, 320);
    const fade = Math.max(0.06, 1 - y / range);
    document.documentElement.style.setProperty('--bg-scroll-fade', fade.toFixed(3));
  };
  updateScrollState();
  window.addEventListener('scroll', updateScrollState, { passive: true });
  window.addEventListener('resize', updateScrollState, { passive: true });

  /* ---------- Presentación en vídeo (Intro) & acoplamiento al fondo ---------- */
  const introOverlay = document.getElementById('intro-overlay');
  const introStage = document.getElementById('intro-stage');
  const introVideo = document.getElementById('intro-video');
  const soundBtn = document.getElementById('intro-sound-btn');
  const soundLabel = document.getElementById('intro-sound-label');
  const skipBtn = document.getElementById('intro-skip-btn');
  const progressBar = document.getElementById('intro-progress-bar');
  const bgLogoArt = document.getElementById('bg-logo-art');
  const replayBtn = document.getElementById('hero-replay-btn');

  if (introOverlay && introVideo && introStage) {
    let isDocking = false;

    const updateSoundUI = () => {
      const unmuted = !introVideo.muted;
      soundBtn.classList.toggle('is-unmuted', unmuted);
      soundBtn.setAttribute('aria-pressed', String(unmuted));
      soundLabel.textContent = unmuted ? 'Sonido activo' : 'Activar sonido';
    };

    const toggleSound = () => {
      introVideo.muted = !introVideo.muted;
      if (!introVideo.muted && introVideo.paused) {
        introVideo.play().catch(() => {});
      }
      updateSoundUI();
    };

    const resetStageStyles = () => {
      introStage.style.top = '';
      introStage.style.left = '';
      introStage.style.width = '';
      introStage.style.height = '';
      introStage.style.transform = '';
    };

    const dockIntoHero = () => {
      if (isDocking || introOverlay.classList.contains('is-hidden')) return;
      isDocking = true;

      if (window.scrollY > 10) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }

      if (introVideo.duration && introVideo.currentTime < introVideo.duration - 0.4) {
        try { introVideo.currentTime = Math.max(0, introVideo.duration - 0.25); } catch {}
      }
      introVideo.pause();

      const startRect = introStage.getBoundingClientRect();
      introStage.style.top = `${startRect.top}px`;
      introStage.style.left = `${startRect.left}px`;
      introStage.style.width = `${startRect.width}px`;
      introStage.style.height = `${startRect.height}px`;
      introStage.style.transform = 'translate(0, 0)';

      void introStage.offsetWidth;

      if (bgLogoArt) {
        const targetRect = bgLogoArt.getBoundingClientRect();
        introStage.style.top = `${targetRect.top}px`;
        introStage.style.left = `${targetRect.left}px`;
        introStage.style.width = `${targetRect.width}px`;
        introStage.style.height = `${targetRect.height}px`;
        bgLogoArt.classList.add('is-docking-target');
      }

      introOverlay.classList.add('is-docking');
      document.body.classList.remove('is-intro-active');
      updateScrollState();

      window.setTimeout(() => {
        introOverlay.classList.add('is-hidden');
        introOverlay.classList.remove('is-docking');
        resetStageStyles();
        isDocking = false;
      }, 1100);

      window.setTimeout(() => {
        if (bgLogoArt) bgLogoArt.classList.remove('is-docking-target');
      }, 1250);
    };

    const startIntro = (withSound = false) => {
      isDocking = false;
      resetStageStyles();
      introOverlay.classList.remove('is-hidden', 'is-docking');
      document.body.classList.add('is-intro-active');
      if (progressBar) progressBar.style.width = '0%';

      introVideo.currentTime = 0;
      introVideo.muted = !withSound;
      updateSoundUI();

      const playPromise = introVideo.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          introVideo.muted = true;
          updateSoundUI();
          introVideo.play().catch(() => dockIntoHero());
        });
      }
    };

    introVideo.addEventListener('timeupdate', () => {
      if (!progressBar || !introVideo.duration) return;
      const pct = Math.min(100, (introVideo.currentTime / introVideo.duration) * 100);
      progressBar.style.width = `${pct}%`;
    });

    introVideo.addEventListener('ended', dockIntoHero);
    introVideo.addEventListener('error', dockIntoHero);
    soundBtn.addEventListener('click', toggleSound);
    introVideo.addEventListener('click', toggleSound);
    skipBtn.addEventListener('click', dockIntoHero);

    if (replayBtn) {
      replayBtn.addEventListener('click', () => startIntro(true));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !introOverlay.classList.contains('is-hidden')) {
        dockIntoHero();
      }
    });

    startIntro(false);
  }

  /* ---------- Menú móvil ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('main-nav');

  if (toggle && nav) {
    const setMenu = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      nav.classList.toggle('is-open', open);
    };

    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
    window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => {
      if (e.matches) setMenu(false);
    });
  }

  /* ---------- Enlace activo según sección visible & Reveal on scroll ---------- */
  const links = [...document.querySelectorAll('.main-nav ul a')];
  const sections = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);

  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((l) => {
          const active = l.getAttribute('href') === `#${entry.target.id}`;
          l.classList.toggle('is-active', active);
          if (active) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));

    const revealer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('is-visible');
        obs.unobserve(el);
        const done = (ev) => {
          if (ev.target !== el || ev.propertyName !== 'opacity') return;
          el.style.transitionDelay = '';
          el.classList.remove('reveal', 'is-visible');
          el.removeEventListener('transitionend', done);
        };
        el.addEventListener('transitionend', done);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

    document.querySelectorAll('.reveal').forEach((el) => {
      const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
      el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 3) * 65}ms`;
      revealer.observe(el);
    });
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Termómetro / Contador de Votos ---------- */
  const STORAGE_KEY = 'jcrf_lab_votes_v1';
  const baseCounts = {
    vigia: 128,
    anonimiza: 78,
    firmalo: 43,
    dockpulse: 34,
    streetturbo: 52,
    vector89: 46,
  };
  const projectLabels = {
    anonimiza: 'Anonimiza DLP',
    firmalo: 'Firmalo',
    dockpulse: 'DockPulse WMS',
  };

  let userVotes = {};
  try {
    userVotes = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch {
    userVotes = {};
  }

  const totalVotesDisplay = document.getElementById('total-votes-display');
  const topProjectDisplay = document.getElementById('top-project-display');

  const renderVotes = () => {
    let total = 0;
    let topKey = 'anonimiza';
    let topVal = -1;

    Object.keys(baseCounts).forEach((key) => {
      const voted = !!userVotes[key];
      const count = baseCounts[key] + (voted ? 1 : 0);
      total += count;

      if (projectLabels[key] && count > topVal) {
        topVal = count;
        topKey = key;
      }

      document.querySelectorAll(`[data-count-for="${key}"]`).forEach((el) => {
        el.textContent = String(count);
      });

      document.querySelectorAll(`.lab-vote-btn[data-project="${key}"]`).forEach((btn) => {
        btn.classList.toggle('is-voted', voted);
        btn.setAttribute('aria-pressed', String(voted));
        const label = btn.querySelector('.vote-label');
        if (label) {
          const defLabel = btn.getAttribute('data-label-default') || 'Impulsar';
          const votedLabel = btn.getAttribute('data-label-voted') || 'Impulsado';
          label.textContent = voted ? votedLabel : defLabel;
        }
      });
    });

    if (totalVotesDisplay) totalVotesDisplay.textContent = String(total);
    if (topProjectDisplay && projectLabels[topKey]) {
      topProjectDisplay.textContent = projectLabels[topKey];
    }
  };

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.lab-vote-btn');
    if (!btn) return;
    const key = btn.getAttribute('data-project');
    if (!key) return;
    userVotes[key] = !userVotes[key];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userVotes));
    } catch {}
    renderVotes();
  });

  renderVotes();

  /* ---------- Pop-up flotante de proyecto (#lab-modal) ---------- */
  const labModal = document.getElementById('lab-modal');
  const labModalMeta = document.getElementById('lab-modal-meta');
  const labModalMedia = document.getElementById('lab-modal-media');
  const labModalTitle = document.getElementById('lab-modal-title');
  const labModalBody = document.getElementById('lab-modal-body');
  const labModalClose = document.getElementById('lab-modal-close');
  let lastFocusedElement = null;

  const closeLabModal = () => {
    if (!labModal || labModal.hidden) return;
    labModal.hidden = true;
    document.body.classList.remove('is-modal-open');
    if (labModalMeta) labModalMeta.innerHTML = '';
    if (labModalMedia) labModalMedia.innerHTML = '';
    if (labModalBody) labModalBody.innerHTML = '';
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
  };

  const openLabModal = (card, triggerEl) => {
    if (!labModal || !labModalMeta || !labModalMedia || !labModalTitle || !labModalBody) return;
    lastFocusedElement = triggerEl || document.activeElement;

    const sourceVideo = card.querySelector('.lab-preview-video');
    const titleEl = card.querySelector('.lab-title');
    const subEl = card.querySelector('.lab-sub');
    const details = card.querySelector('.lab-card-details');

    labModalMeta.innerHTML = '';
    labModalMedia.innerHTML = '';
    labModalTitle.innerHTML = '';
    labModalBody.innerHTML = '';

    if (sourceVideo) {
      if (sourceVideo.tagName === 'VIDEO') {
        const video = document.createElement('video');
        video.src = sourceVideo.getAttribute('src') || '';
        const poster = sourceVideo.getAttribute('poster');
        if (poster) video.poster = poster;
        video.autoplay = true;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        labModalMedia.appendChild(video);
        video.play().catch(() => {});
      } else if (sourceVideo.tagName === 'IMG') {
        const img = document.createElement('img');
        img.src = sourceVideo.getAttribute('src') || '';
        img.alt = sourceVideo.getAttribute('alt') || '';
        labModalMedia.appendChild(img);
      }
    }

    if (titleEl) {
      labModalTitle.appendChild(document.createTextNode(titleEl.textContent || ''));
    }
    if (subEl) {
      const subSpan = document.createElement('span');
      subSpan.className = 'lab-sub';
      subSpan.textContent = subEl.textContent || '';
      labModalTitle.appendChild(subSpan);
    }

    if (details) {
      const topMeta = details.querySelector('.lab-card-top');
      if (topMeta) labModalMeta.innerHTML = topMeta.innerHTML;

      [...details.children].forEach((child) => {
        if (child.classList.contains('lab-card-top')) return;
        labModalBody.appendChild(child.cloneNode(true));
      });
    }

    labModal.hidden = false;
    document.body.classList.add('is-modal-open');
    renderVotes();
    if (labModalClose) labModalClose.focus();
  };

  if (labModal) {
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-open-modal]');
      if (!trigger) return;
      const card = trigger.closest('.lab-card[data-project-card]');
      if (card) openLabModal(card, trigger);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !labModal.hidden) {
        closeLabModal();
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-open-modal]')) {
        const card = e.target.closest('.lab-card[data-project-card]');
        if (card) {
          e.preventDefault();
          openLabModal(card, e.target);
        }
      }
    });

    labModal.addEventListener('click', (e) => {
      if (e.target.closest('[data-close-modal]')) closeLabModal();
    });
  }

  /* ---------- Modal legal (Aviso legal, Privacidad y Cookies) ---------- */
  const legalModal = document.getElementById('legal-modal');
  const legalModalTitle = document.getElementById('legal-modal-title');
  const legalModalClose = document.getElementById('legal-modal-close');
  const legalTitles = {
    aviso: 'Aviso legal',
    privacidad: 'Política de privacidad',
    cookies: 'Política de cookies y almacenamiento local',
  };
  let lastLegalTrigger = null;

  const setLegalTab = (key) => {
    if (!legalModal) return;
    if (legalModalTitle && legalTitles[key]) {
      legalModalTitle.textContent = legalTitles[key];
    }
    legalModal.querySelectorAll('[data-legal-tab]').forEach((tab) => {
      const active = tab.getAttribute('data-legal-tab') === key;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    legalModal.querySelectorAll('[data-legal-panel]').forEach((panel) => {
      panel.hidden = panel.getAttribute('data-legal-panel') !== key;
    });
  };

  const closeLegalModal = () => {
    if (!legalModal || legalModal.hidden) return;
    legalModal.hidden = true;
    document.body.classList.remove('is-modal-open');
    if (lastLegalTrigger && typeof lastLegalTrigger.focus === 'function') {
      lastLegalTrigger.focus();
    }
    lastLegalTrigger = null;
  };

  const openLegalModal = (key, triggerEl) => {
    if (!legalModal) return;
    lastLegalTrigger = triggerEl || document.activeElement;
    setLegalTab(key || 'aviso');
    legalModal.hidden = false;
    document.body.classList.add('is-modal-open');
    if (legalModalClose) legalModalClose.focus();
  };

  if (legalModal) {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-open-legal]');
      if (link) {
        e.preventDefault();
        openLegalModal(link.getAttribute('data-open-legal'), link);
        return;
      }
      const tab = e.target.closest('[data-legal-tab]');
      if (tab && legalModal.contains(tab)) {
        setLegalTab(tab.getAttribute('data-legal-tab'));
        return;
      }
      if (e.target.closest('[data-close-legal]')) {
        closeLegalModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !legalModal.hidden) {
        closeLegalModal();
      }
    });
  }

  /* ---------- Enlaces placeholder sin saltos ---------- */
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-noop-link]')) {
      e.preventDefault();
    }
  });

  /* ---------- Enlace directo "Quiero probarlo" -> Preselecciona el formulario ---------- */
  const topicInput = document.getElementById('topic');
  const topicPills = document.querySelectorAll('.topic-pill');
  const messageField = document.getElementById('message');

  const setActiveTopic = (topicText) => {
    if (topicInput) topicInput.value = topicText;
    topicPills.forEach((pill) => {
      pill.classList.toggle('is-active', pill.getAttribute('data-topic') === topicText);
    });
  };

  topicPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      setActiveTopic(pill.getAttribute('data-topic') || '');
    });
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-select-project]');
    if (!link) return;
    const proj = link.getAttribute('data-select-project');
    setActiveTopic('Probar un proyecto del Laboratorio');
    if (messageField && proj && !messageField.value.trim()) {
      messageField.value = `Hola, me gustaría recibir novedades o probar la versión beta de "${proj}".`;
    }
    closeLabModal();
  });

  /* ---------- Formulario de contacto ---------- */
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  if (form && status) {
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const rules = {
      name: (v) => (v.trim().length >= 2 ? '' : 'Indica tu nombre o empresa (mín. 2 caracteres).'),
      email: (v) => (!v.trim() ? 'El correo es obligatorio.' : EMAIL_RE.test(v.trim()) ? '' : 'Introduce un correo válido (ej. tu@correo.com).'),
      message: (v) => (v.trim().length >= 10 ? '' : 'Cuéntanos un poco más (mín. 10 caracteres).'),
      privacy: (_, el) => (el.checked ? '' : 'Debes aceptar la política de privacidad.'),
    };

    const validateField = (el) => {
      const rule = rules[el.name];
      if (!rule) return true;
      const msg = rule(el.value, el);
      const field = el.closest('.field');
      const err = field.querySelector('.field-error');
      field.classList.toggle('is-invalid', !!msg);
      field.classList.toggle('is-valid', !msg);
      el.setAttribute('aria-invalid', String(!!msg));
      if (err) err.textContent = msg;
      return !msg;
    };

    Object.keys(rules).forEach((name) => {
      const el = form.elements[name];
      if (!el) return;
      el.addEventListener('blur', () => { if (el.value || el.type === 'checkbox') validateField(el); });
      el.addEventListener('input', () => { if (el.closest('.field').classList.contains('is-invalid')) validateField(el); });
      el.addEventListener('change', () => validateField(el));
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.className = 'form-status';
      status.textContent = '';

      const fields = Object.keys(rules).map((n) => form.elements[n]).filter(Boolean);
      const results = fields.map(validateField);
      const firstInvalid = fields[results.indexOf(false)];
      if (firstInvalid) {
        firstInvalid.focus();
        status.classList.add('is-error');
        status.textContent = 'Revisa los campos marcados.';
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = 'Enviando…';

      try {
        await new Promise((r) => setTimeout(r, 900));

        form.reset();
        form.querySelectorAll('.field').forEach((f) => f.classList.remove('is-valid', 'is-invalid'));
        setActiveTopic('Probar un proyecto del Laboratorio');
        status.classList.add('is-success');
        status.textContent = '✓ Mensaje recibido. Gracias por ponerte en contacto.';
      } catch {
        status.classList.add('is-error');
        status.textContent = 'No se pudo enviar. Escríbenos a contacto@jcrftech.com.';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitLabel) submitLabel.textContent = 'Enviar mensaje';
      }
    });
  }

  /* ---------- Contador discreto de visitantes ---------- */
  const visitorCounter = document.getElementById('visitor-counter');
  const visitorNum = document.getElementById('visitor-num');
  if (visitorCounter && visitorNum) {
    const VISITOR_KEY = 'jcrf_visitor_number';
    const renderVisitor = (n) => {
      if (!Number.isInteger(n) || n < 1) return;
      visitorNum.textContent = `#${n.toLocaleString('es-ES')}`;
      visitorCounter.hidden = false;
    };

    let stored = 0;
    try {
      stored = Number.parseInt(localStorage.getItem(VISITOR_KEY) || '0', 10);
    } catch {
      stored = 0;
    }

    if (Number.isInteger(stored) && stored > 0) {
      renderVisitor(stored);
    } else {
      fetch('/api/visit', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!data || !Number.isInteger(data.count) || data.count < 1) return;
          try {
            localStorage.setItem(VISITOR_KEY, String(data.count));
          } catch {}
          renderVisitor(data.count);
        })
        .catch(() => {});
    }
  }

  /* ---------- Año dinámico ---------- */
  const year = document.getElementById('year');
  if (year) year.textContent = String(Math.max(2026, new Date().getFullYear()));
})();
