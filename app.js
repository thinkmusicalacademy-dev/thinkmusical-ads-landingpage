/* Think Musical — Clean Mobile-First Controller (v4) */
window.dataLayer = window.dataLayer || [];

const TM_CONFIG = {
  WEB3FORMS_ACCESS_KEY: "b05e858e-fc37-4547-8711-971bc419485c",
  WHATSAPP_PHONE: "918149784158",

  // Student performance YouTube IDs (active across index, guitar, and piano pages)
  YOUTUBE_VIDEOS: {
    piano_solo: "ofyd86DZw58",     // Vertical iPhone piano performance
    kids_keyboard: "nm7JYjvlJ6Y",  // Group kids playing song on keyboard (IMG_9362)
    electric_solo: "WGqk7I0m-zw",  // Emotive electric guitar solo (IMG_6083)
    group_jam: "iuLXRmzznQU",      // 3 students (2 guitars + 1 piano) playing Bones (IMG_6752)
    adult_melody: "8aKLBDTAfNU",   // Girl playing guitar song (IMG_9310)
    believer_duet: "_YmkU2a5dhQ",  // Horizontal guitar + keyboard duet (Believer, IMG_6219)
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
// Dynamically routes the SVG track through open gutters & inter-card gaps (zero overlap on mobile & desktop)
// and syncs the crimson progress tip + 01/02/03 nodes to the vertical center of the screen (50% vh)
function initTrialJourney() {
  const wrap = document.getElementById("trialJourney");
  const svg = wrap ? wrap.querySelector(".journey-svg") : null;
  const basePath = wrap ? wrap.querySelector(".journey-path-base") : null;
  const activePath = document.getElementById("journeyPathActive");
  const steps = wrap ? Array.from(wrap.querySelectorAll(".journey-step")) : [];
  if (!wrap || !svg || !basePath || !activePath || !steps.length) return;

  let pathLen = 0;
  let nodeLens = [];

  function findClosestLength(targetX, targetY, minLen) {
    if (!pathLen) return 0;
    const sampleCount = 320;
    let bestLen = minLen;
    let bestDist = Infinity;
    for (let i = 0; i <= sampleCount; i += 1) {
      const len = (i / sampleCount) * pathLen;
      if (len < minLen) continue;
      const pt = activePath.getPointAtLength(len);
      const dx = pt.x - targetX;
      const dy = pt.y - targetY;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        bestLen = len;
      }
    }
    return bestLen;
  }

  function buildJourneyPath() {
    const wRect = wrap.getBoundingClientRect();
    const W = Math.max(1, Math.round(wRect.width));
    const H = Math.max(1, Math.round(wrap.offsetHeight));

    const nodes = steps.map((step) => {
      const node = step.querySelector(".journey-node") || step;
      const nRect = node.getBoundingClientRect();
      return {
        x: nRect.left - wRect.left + nRect.width * 0.5,
        y: nRect.top - wRect.top + nRect.height * 0.5,
      };
    });

    const cards = steps.map((step) => {
      const card = step.querySelector(".journey-card") || step;
      const cRect = card.getBoundingClientRect();
      return {
        top: cRect.top - wRect.top,
        bottom: cRect.bottom - wRect.top,
      };
    });

    let d = "";
    const isDesktopSpine = nodes.length >= 2 && Math.abs(nodes[0].x - nodes[1].x) < 12;

    if (isDesktopSpine) {
      // Desktop: clean central spine passing dead-center through 01 -> 02 -> 03 inside the 80px center lane
      const midX = nodes[0].x;
      const startY = Math.max(0, nodes[0].y - 36);
      const endY = Math.min(H, cards[cards.length - 1].bottom + 12);
      d = `M ${midX.toFixed(1)} ${startY.toFixed(1)} L ${midX.toFixed(1)} ${endY.toFixed(1)}`;
    } else {
      // Mobile: true snake path traveling down open side gutters and across open horizontal gaps between cards
      const startY = Math.max(4, nodes[0].y - 28);
      d = `M ${nodes[0].x.toFixed(1)} ${startY.toFixed(1)}`;

      for (let i = 0; i < nodes.length - 1; i += 1) {
        const xA = nodes[i].x;
        const xB = nodes[i + 1].x;
        const gapTop = cards[i].bottom;
        const gapBot = cards[i + 1].top;
        const gapMid = (gapTop + gapBot) * 0.5;
        const availY = Math.max(10, (gapBot - gapTop) * 0.5 - 4);
        const availX = Math.max(10, Math.abs(xB - xA) * 0.35);
        const r = Math.min(22, availY, availX);
        const dir = xB > xA ? 1 : -1;

        d += ` L ${xA.toFixed(1)} ${(gapMid - r).toFixed(1)}`;
        d += ` Q ${xA.toFixed(1)} ${gapMid.toFixed(1)}, ${(xA + dir * r).toFixed(1)} ${gapMid.toFixed(1)}`;
        d += ` L ${(xB - dir * r).toFixed(1)} ${gapMid.toFixed(1)}`;
        d += ` Q ${xB.toFixed(1)} ${gapMid.toFixed(1)}, ${xB.toFixed(1)} ${(gapMid + r).toFixed(1)}`;
      }

      // Finish cleanly down the last gutter and curve toward center above the roadmap CTA button
      const lastNode = nodes[nodes.length - 1];
      const lastCardBottom = cards[cards.length - 1].bottom;
      const centerX = W * 0.5;
      const finishY = Math.min(H - 4, lastCardBottom + 20);
      const rEnd = Math.min(20, Math.max(8, finishY - lastCardBottom + 8), Math.abs(lastNode.x - centerX) * 0.4);
      const dirEnd = centerX > lastNode.x ? 1 : -1;

      d += ` L ${lastNode.x.toFixed(1)} ${(finishY - rEnd).toFixed(1)}`;
      d += ` Q ${lastNode.x.toFixed(1)} ${finishY.toFixed(1)}, ${(lastNode.x + dirEnd * rEnd).toFixed(1)} ${finishY.toFixed(1)}`;
      d += ` L ${centerX.toFixed(1)} ${finishY.toFixed(1)}`;
    }

    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    basePath.setAttribute("d", d);
    activePath.setAttribute("d", d);

    if (typeof activePath.getTotalLength === "function") {
      pathLen = activePath.getTotalLength();
      activePath.style.strokeDasharray = `${pathLen.toFixed(1)}`;
      nodeLens = [];
      let prevLen = 0;
      nodes.forEach((n) => {
        const l = findClosestLength(n.x, n.y, prevLen);
        nodeLens.push(l);
        prevLen = l;
      });
    }
  }

  let ticking = false;
  function updateJourney() {
    ticking = false;
    const rect = wrap.getBoundingClientRect();
    const vh = window.innerHeight;
    const focusY = vh * 0.50; // Exact vertical center of screen

    const anchors = [{ y: rect.top, len: 0 }];
    steps.forEach((step, idx) => {
      const node = step.querySelector(".journey-node") || step;
      const nRect = node.getBoundingClientRect();
      const nodeCenterY = nRect.top + nRect.height * 0.5;

      // Light up step circle & highlight card right as its node reaches screen center; reverses when scrolling up
      step.classList.toggle("is-active", nodeCenterY <= focusY + 12);

      if (pathLen > 0 && typeof nodeLens[idx] === "number") {
        anchors.push({ y: nodeCenterY, len: nodeLens[idx] });
      }
    });
    anchors.push({ y: rect.bottom, len: pathLen });

    if (pathLen > 0) {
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

  const rebuild = () => {
    buildJourneyPath();
    updateJourney();
  };

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateJourney);
    }
  }, { passive: true });
  window.addEventListener("resize", rebuild, { passive: true });
  window.addEventListener("load", rebuild, { passive: true });

  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(rebuild);
    ro.observe(wrap);
  }

  rebuild();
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
      frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0&playsinline=1" title="Student performance clip" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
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

  const options = Array.from(form.querySelectorAll(".inst-option, .inst-chip"));
  options.forEach((opt) => {
    opt.addEventListener("click", () => {
      selectedInstrument = opt.dataset.value;
      options.forEach((o) => {
        const active = o === opt;
        o.classList.toggle("selected", active);
        o.setAttribute("aria-pressed", active ? "true" : "false");
      });
      showErr("");
    });
  });

  // Graceful fallback for instrument circle photos (.png -> .jpg -> studio fallback)
  form.querySelectorAll(".inst-avatar img").forEach((img) => {
    img.addEventListener("error", () => {
      const stage = Number(img.dataset.errStage || "0");
      if (stage === 0 && img.dataset.fallbackJpg) {
        img.dataset.errStage = "1";
        img.src = img.dataset.fallbackJpg;
      } else if (stage <= 1 && img.dataset.fallbackStudio) {
        img.dataset.errStage = "2";
        img.src = img.dataset.fallbackStudio;
      }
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
