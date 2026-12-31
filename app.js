/* Think Musical — Clean Mobile-First Controller (v4) */
window.dataLayer = window.dataLayer || [];

const TM_CONFIG = {
  WEB3FORMS_ACCESS_KEY: "b05e858e-fc37-4547-8711-971bc419485c",
  WHATSAPP_PHONE: "918149784158",

  // Student performance YouTube IDs (active across index, guitar, and piano pages)
  YOUTUBE_VIDEOS: {
    believer_duet: "_YmkU2a5dhQ",  // Horizontal guitar + keyboard duet
    group_jam: "iuLXRmzznQU",      // 3-student studio band jam
    electric_solo: "nm7JYjvlJ6Y",  // Electric guitar solo
    kids_keyboard: "WGqk7I0m-zw",  // 4-student keyboard class
    adult_melody: "8aKLBDTAfNU",   // Adult learner Bollywood melody
  }
};

function tmEscape(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function getUtmParams() {
  const qs = new URLSearchParams(window.location.search);
  return {
    utm_source: qs.get("utm_source") || "google_ads",
    utm_medium: qs.get("utm_medium") || "cpc",
    utm_campaign: qs.get("utm_campaign") || "",
    utm_term: qs.get("utm_term") || "",
    gclid: qs.get("gclid") || "",
  };
}

// ---------- Hero Muted Video (.mp4 -> .mov -> JPG poster fallback) ----------
function initHeroVideo() {
  const card = document.querySelector(".hero-media");
  if (!card) return;
  const video = card.querySelector("video");
  const btn = card.querySelector(".video-toggle");
  if (!video) return;

  const sources = Array.from(video.querySelectorAll("source"));
  let failed = 0;
  const fallback = () => card.classList.add("use-fallback");

  sources.forEach((src) => {
    src.addEventListener("error", () => {
      failed += 1;
      if (failed >= sources.length) fallback();
    });
  });

  video.addEventListener("loadeddata", () => card.classList.remove("use-fallback"));
  setTimeout(() => {
    if (video.readyState === 0 && video.networkState === 3) fallback();
  }, 2500);

  video.muted = true;
  const p = video.play();
  if (p && typeof p.catch === "function") {
    p.catch(() => { if (btn) btn.textContent = "Play"; });
  }

  if (btn) {
    btn.addEventListener("click", () => {
      if (video.paused) {
        video.play().catch(() => {});
        btn.textContent = "Pause";
      } else {
        video.pause();
        btn.textContent = "Play";
      }
    });
  }
}

// ---------- Smart Floating Bottom CTA Bar ----------
function initFloatingCta() {
  const bar = document.getElementById("floatingCta");
  const heroBtn = document.getElementById("heroCta");
  const bookSection = document.getElementById("book");
  if (!bar || !heroBtn) return;

  let passedHero = false;
  let bookVisible = false;

  function syncVisibility() {
    const show = passedHero && !bookVisible;
    bar.classList.toggle("is-visible", show);
    bar.setAttribute("aria-hidden", show ? "false" : "true");
  }

  if ("IntersectionObserver" in window) {
    const heroObs = new IntersectionObserver((entries) => {
      const entry = entries[0];
      passedHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      syncVisibility();
    }, { threshold: 0 });
    heroObs.observe(heroBtn);

    if (bookSection) {
      const bookObs = new IntersectionObserver((entries) => {
        bookVisible = entries[0].isIntersecting;
        syncVisibility();
      }, { threshold: 0.12 });
      bookObs.observe(bookSection);
    }
  } else {
    window.addEventListener("scroll", () => {
      passedHero = heroBtn.getBoundingClientRect().bottom < 0;
      bookVisible = bookSection ? (bookSection.getBoundingClientRect().top < window.innerHeight && bookSection.getBoundingClientRect().bottom > 0) : false;
      syncVisibility();
    }, { passive: true });
  }
}

// ---------- Card 3 Video Slot (Animated WhatsApp mock until MP4 exists) ----------
function initProgressCardVideo() {
  const slot = document.querySelector(".wa-media-slot");
  if (!slot) return;
  const video = slot.querySelector("video");
  if (!video) return;

  video.addEventListener("loadeddata", () => {
    slot.classList.remove("use-mock");
    video.muted = true;
    video.play().catch(() => {});
  });
}

// ---------- Scroll-Driven Horizontal Glide ("Inside the program" 4 Cards) ----------
function initHorizontalProgramScroll() {
  const zone = document.getElementById("programPinZone");
  const viewport = document.getElementById("programViewport");
  const track = document.getElementById("programTrack");
  const dots = Array.from(document.querySelectorAll(".hscroll-dot"));
  if (!zone || !viewport || !track) return;

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  let ticking = false;
  function updateGlide() {
    ticking = false;
    const rect = zone.getBoundingClientRect();
    const scrollable = Math.max(1, zone.offsetHeight - window.innerHeight);
    const raw = -rect.top / scrollable;
    const progress = Math.max(0, Math.min(1, raw));

    const maxShift = Math.max(0, track.scrollWidth - viewport.clientWidth + 16);
    const shiftX = progress * maxShift;
    track.style.transform = `translate3d(${-shiftX.toFixed(1)}px, 0, 0)`;

    if (dots.length) {
      const activeIdx = Math.min(dots.length - 1, Math.round(progress * (dots.length - 1)));
      dots.forEach((d, idx) => d.classList.toggle("active", idx === activeIdx));
    }
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateGlide);
    }
  }, { passive: true });
  window.addEventListener("resize", updateGlide, { passive: true });
  updateGlide();
}

// ---------- Winding Scroll-Draw Path ("What happens in the trial") ----------
// Syncs the crimson progress line tip and 01/02/03 node fills to the exact center of the screen (50% vh)
function initTrialJourney() {
  const wrap = document.getElementById("trialJourney");
  const activePath = document.getElementById("journeyPathActive");
  const steps = Array.from(document.querySelectorAll(".journey-step"));
  if (!wrap || !steps.length) return;

  let pathLen = 0;
  const pathSamples = [];
  if (activePath && typeof activePath.getTotalLength === "function") {
    pathLen = activePath.getTotalLength();
    activePath.style.strokeDasharray = `${pathLen}`;
    activePath.style.strokeDashoffset = `${pathLen}`;

    const sampleCount = 240;
    for (let i = 0; i <= sampleCount; i += 1) {
      const len = (i / sampleCount) * pathLen;
      const pt = activePath.getPointAtLength(len);
      pathSamples.push({ len, x: pt.x, y: pt.y });
    }
  }

  function findSpineLenForSvgY(targetSvgY) {
    if (!pathSamples.length) return 0;
    let bestLen = 0;
    let bestDist = Infinity;
    for (let i = 0; i < pathSamples.length; i += 1) {
      const p = pathSamples[i];
      const dy = p.y - targetSvgY;
      const dx = p.x - 200; // central spine x=200 in 0..400 viewBox
      const d = dy * dy + 0.25 * dx * dx;
      if (d < bestDist) {
        bestDist = d;
        bestLen = p.len;
      }
    }
    return bestLen;
  }

  let ticking = false;
  function updateJourney() {
    ticking = false;
    const rect = wrap.getBoundingClientRect();
    const vh = window.innerHeight;
    const focusY = vh * 0.50; // Exact vertical center of screen
    const wrapH = Math.max(1, rect.height);

    // Measure actual pixel center of each step's numbered node (01, 02, 03)
    const anchors = [{ y: rect.top, len: 0 }];
    steps.forEach((step) => {
      const node = step.querySelector(".journey-node") || step;
      const nRect = node.getBoundingClientRect();
      const nodeCenterY = nRect.top + nRect.height * 0.5;

      // Light up step & reveal card right as its node reaches screen center; reverses when scrolling up
      step.classList.toggle("is-active", nodeCenterY <= focusY + 12);

      if (pathLen > 0) {
        const relY = Math.max(0, Math.min(1, (nodeCenterY - rect.top) / wrapH));
        const nodeLen = Math.max(anchors[anchors.length - 1].len, findSpineLenForSvgY(relY * 860));
        anchors.push({ y: nodeCenterY, len: nodeLen });
      }
    });
    anchors.push({ y: rect.bottom, len: pathLen });

    if (activePath && pathLen > 0) {
      let drawnLen = 0;
      if (focusY <= anchors[0].y) {
        drawnLen = 0;
      } else if (focusY >= anchors[anchors.length - 1].y) {
        drawnLen = pathLen;
      } else {
        for (let i = 0; i < anchors.length - 1; i += 1) {
          const a = anchors[i];
          const b = anchors[i + 1];
          if (focusY >= a.y && focusY <= b.y) {
            const span = Math.max(1, b.y - a.y);
            const t = (focusY - a.y) / span;
            drawnLen = a.len + t * (b.len - a.len);
            break;
          }
        }
      }
      activePath.style.strokeDashoffset = `${Math.max(0, pathLen - drawnLen).toFixed(1)}`;
    }
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateJourney);
    }
  }, { passive: true });
  window.addEventListener("resize", updateJourney, { passive: true });
  updateJourney();
}

// ---------- Student Performance Clips (Tall Cards + Prev/Next Arrows) ----------
function initStudentVideos() {
  const carousel = document.getElementById("studentClipsGrid");
  if (!carousel) return;

  const cards = Array.from(carousel.querySelectorAll(".perf-card"));
  cards.forEach((card) => {
    const key = card.dataset.ytKey;
    const ytId = (TM_CONFIG.YOUTUBE_VIDEOS[key] || "").trim();
    const frame = card.querySelector(".perf-frame");
    const img = frame ? frame.querySelector("img") : null;
    if (!frame) return;

    if (!ytId) {
      frame.classList.add("is-placeholder");
      frame.setAttribute("aria-disabled", "true");
      frame.removeAttribute("tabindex");
      if (img) img.src = "assets/img/video-placeholder-tall.png";
      return;
    }

    frame.classList.remove("is-placeholder");
    frame.removeAttribute("aria-disabled");
    frame.setAttribute("tabindex", "0");
    if (img) img.src = `https://i.ytimg.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg`;

    const activate = () => {
      frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0" title="Student performance clip" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      window.dataLayer.push({ event: "student_video_play", video_key: key });
    };

    frame.addEventListener("click", activate, { once: true });
    frame.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    }, { once: true });
  });

  const prevBtn = document.getElementById("perfPrevBtn");
  const nextBtn = document.getElementById("perfNextBtn");
  const scrollByCard = (dir) => {
    const firstCard = cards[0];
    const step = firstCard ? firstCard.getBoundingClientRect().width + 16 : 300;
    carousel.scrollBy({ left: dir * step, behavior: "smooth" });
  };
  if (prevBtn) prevBtn.addEventListener("click", () => scrollByCard(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => scrollByCard(1));
}

// ---------- WhatsApp Click Tracking ----------
function initWhatsAppTracking() {
  document.querySelectorAll('a[href*="wa.me/"]').forEach((a) => {
    a.addEventListener("click", () => {
      window.dataLayer.push({
        event: "whatsapp_click",
        page_type: document.body.dataset.page || "home",
        cta_location: a.dataset.cta || "general",
      });
    });
  });
}

// ---------- Simple 1-Step Booking Form (Name · Age · Instrument) ----------
function initBookingForm() {
  const form = document.getElementById("trialForm");
  if (!form) return;

  let selectedInstrument = form.dataset.defaultInstrument || "Guitar";
  const errBox = document.getElementById("formError");

  function showErr(msg) {
    if (!errBox) return;
    if (!msg) { errBox.textContent = ""; errBox.classList.remove("show"); return; }
    errBox.textContent = msg;
    errBox.classList.add("show");
  }

  form.querySelectorAll(".inst-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      selectedInstrument = chip.dataset.value;
      form.querySelectorAll(".inst-chip").forEach((c) => c.classList.toggle("selected", c === chip));
      showErr("");
    });
  });

  const ageEl = document.getElementById("leadAge");
  if (ageEl) {
    ageEl.addEventListener("input", () => {
      ageEl.value = ageEl.value.replace(/\D/g, "").slice(0, 2);
      showErr("");
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameEl = document.getElementById("leadName");
    const submitBtn = document.getElementById("btnSubmitLead");

    const name = (nameEl?.value || "").trim();
    const ageStr = (ageEl?.value || "").trim();
    const ageNum = parseInt(ageStr, 10);

    if (name.length < 2) {
      showErr("Please enter your name.");
      nameEl?.focus();
      return;
    }
    if (!ageStr || Number.isNaN(ageNum) || ageNum < 3 || ageNum > 99) {
      showErr("Please enter a valid age (3–99).");
      ageEl?.focus();
      return;
    }

    showErr("");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Booking...";
    }

    const utm = getUtmParams();
    const pageSource = document.body.dataset.page || "home";
    const payload = {
      name,
      age: ageNum,
      instrument: selectedInstrument,
      page_source: pageSource,
      ...utm,
    };

    try {
      sessionStorage.setItem("tm_last_lead", JSON.stringify(payload));
    } catch (_) {}

    if (TM_CONFIG.WEB3FORMS_ACCESS_KEY) {
      const fd = new FormData();
      fd.append("access_key", TM_CONFIG.WEB3FORMS_ACCESS_KEY);
      fd.append("subject", `Free Trial Request — ${name} (${ageNum}, ${selectedInstrument})`);
      fd.append("from_name", "Think Musical Landing Page");
      Object.entries(payload).forEach(([k, v]) => fd.append(k, String(v || "")));

      try {
        await fetch("https://api.web3forms.com/submit", { method: "POST", body: fd });
      } catch (_) {}
    }

    window.dataLayer.push({
      event: "lead_form_submit_redirect",
      instrument: selectedInstrument,
      page_type: pageSource,
    });

    window.location.href = "thank-you.html";
  });
}

// ---------- Confirmation Page -> Big WhatsApp Date/Time Picker CTA ----------
function initThankYouPage() {
  const summary = document.getElementById("tySummary");
  const bigBtn = document.getElementById("tyBigWaBtn");
  if (!summary || !bigBtn) return;

  let lead = null;
  try {
    lead = JSON.parse(sessionStorage.getItem("tm_last_lead") || "null");
  } catch (_) {}

  window.dataLayer.push({
    event: "lead_form_submitted",
    instrument: lead?.instrument || "",
  });

  if (lead && lead.name) {
    summary.innerHTML = `
      <div><strong>Name:</strong> ${tmEscape(lead.name)}</div>
      <div><strong>Age:</strong> ${tmEscape(lead.age)}</div>
      <div><strong>Instrument:</strong> ${tmEscape(lead.instrument)}</div>
    `;
    const msg = `Hi Prashant Sir, I'd like to pick a date & time for my Free ${lead.instrument} Trial Class.\nName: ${lead.name}\nAge: ${lead.age}`;
    bigBtn.href = `https://wa.me/${TM_CONFIG.WHATSAPP_PHONE}?text=${encodeURIComponent(msg)}`;
  } else {
    summary.innerHTML = `<div>Your trial request is saved. Tap below to pick a date and time directly on WhatsApp.</div>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initHeroVideo();
  initFloatingCta();
  initProgressCardVideo();
  initHorizontalProgramScroll();
  initTrialJourney();
  initStudentVideos();
  initWhatsAppTracking();
  initBookingForm();
  initThankYouPage();
});
