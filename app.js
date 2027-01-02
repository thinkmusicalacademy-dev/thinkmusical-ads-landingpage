/* Think Musical — Clean Mobile-First & Widescreen Controller (v5) */
window.dataLayer = window.dataLayer || [];

const TM_CONFIG = {
  WEB3FORMS_ACCESS_KEY: "b05e858e-fc37-4547-8711-971bc419485c",
  WHATSAPP_PHONE: "918149784158",

  // Verified Student Performance YouTube IDs (active across index, guitar, and piano pages)
  YOUTUBE_VIDEOS: {
    piano_solo: "ofyd86DZw58",     // Vertical iPhone piano performance
    kids_keyboard: "nm7JYjvlJ6Y",  // Group kids playing song on keyboard
    electric_solo: "WGqk7I0m-zw",  // Emotive electric guitar solo
    group_jam: "iuLXRmzznQU",      // 3 students (2 guitars + 1 piano) playing Bones
    adult_melody: "8aKLBDTAfNU",   // Girl playing guitar song
    believer_duet: "_YmkU2a5dhQ",  // Horizontal guitar + keyboard duet (Believer)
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

// ---------- Card 3 Video Slot (Live Retina iPhone WhatsApp UI unless optional MP4 added) ----------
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

// ---------- Scroll-Driven Horizontal Glide ("Inside the program" 4 Full-Screen Cards) ----------
// Locks layout metrics on width change only so iOS Safari address-bar expansion never shrinks or twitches cards
function initHorizontalProgramScroll() {
  const zone = document.getElementById("programPinZone");
  const sticky = document.getElementById("programSticky");
  const viewport = document.getElementById("programViewport");
  const track = document.getElementById("programTrack");
  if (!zone || !viewport || !track) return;

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  let cachedW = 0;
  let scrollable = 1;
  let maxShift = 0;

  const GLIDE_END = 0.84; // Hold the centered last card calmly for the final 16% of scroll before releasing down

  function measure() {
    const stickyH = sticky ? sticky.offsetHeight : window.innerHeight;
    scrollable = Math.max(1, zone.offsetHeight - stickyH);
    const padLeft = parseFloat(window.getComputedStyle(viewport).paddingLeft) || 0;
    const visibleTrackW = Math.max(1, viewport.clientWidth - padLeft);
    const lastCard = track.lastElementChild;

    if (window.innerWidth < 768 && lastCard) {
      // Stop the final card dead-center with equal left & right margins on mobile
      const centeredLeft = (viewport.clientWidth - lastCard.offsetWidth) * 0.5;
      maxShift = Math.max(0, (padLeft + lastCard.offsetLeft) - centeredLeft);
    } else {
      maxShift = Math.max(0, track.scrollWidth - visibleTrackW);
    }
    cachedW = window.innerWidth;
  }

  let ticking = false;
  function updateGlide() {
    ticking = false;
    const rect = zone.getBoundingClientRect();
    const raw = Math.max(0, Math.min(1, -rect.top / scrollable));
    const progress = Math.min(1, raw / GLIDE_END);
    const shiftX = progress * maxShift;
    track.style.transform = `translate3d(${-shiftX.toFixed(1)}px, 0, 0)`;
  }

  function onResize() {
    // Ignore vertical-only Safari address bar resize events so cards stay 100% locked while scrolling up!
    if (Math.abs(window.innerWidth - cachedW) <= 2) return;
    measure();
    updateGlide();
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateGlide);
    }
  }, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("load", () => { measure(); updateGlide(); }, { passive: true });

  measure();
  updateGlide();
}

// ---------- Fluid Calligraphy Ribbon ("What happens in the trial") ----------
// Smooth sweeping cubic Bezier ribbon routed strictly through open side gutters & inter-card gaps
// (zero card overlap on mobile or desktop), finishing in a musical loop into the finish badge.
// Syncs ribbon tip, glowing halo dot, and 01/02/03 nodes to exact viewport center (50% vh).
function initTrialJourney() {
  const wrap = document.getElementById("trialJourney");
  const svg = wrap ? wrap.querySelector(".journey-svg") : null;
  const basePath = wrap ? wrap.querySelector(".journey-path-base") : null;
  const glowPath = wrap ? wrap.querySelector(".journey-path-glow") : null;
  const activePath = document.getElementById("journeyPathActive");
  const tipHalo = document.getElementById("journeyTipHalo");
  const tipDot = document.getElementById("journeyTipDot");
  const steps = wrap ? Array.from(wrap.querySelectorAll(".journey-step")) : [];
  const finishEl = document.getElementById("journeyFinish");
  if (!wrap || !svg || !basePath || !activePath || !steps.length) return;

  let pathLen = 0;
  let nodeLens = [];
  let finishLen = 0;

  function findClosestLength(targetX, targetY, minLen) {
    if (!pathLen) return 0;
    const sampleCount = 360;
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

    const finBadge = finishEl ? finishEl.querySelector(".journey-finish-badge") : null;
    const finPt = finBadge
      ? {
          x: finBadge.getBoundingClientRect().left - wRect.left + finBadge.getBoundingClientRect().width * 0.5,
          y: finBadge.getBoundingClientRect().top - wRect.top + finBadge.getBoundingClientRect().height * 0.5,
        }
      : { x: W * 0.5, y: H - 24 };

    let d = "";
    const isDesktopCenter = nodes.length >= 2 && Math.abs(nodes[0].x - nodes[1].x) < 12;

    if (isDesktopCenter) {
      // Desktop: fluid musical calligraphy ribbon weaving gently down the 120px center corridor
      const cx = nodes[0].x;
      const sway = 26;
      const startY = Math.max(2, nodes[0].y - 54);
      d = `M ${(cx + 38).toFixed(1)} ${startY.toFixed(1)} C ${(cx + 6).toFixed(1)} ${startY.toFixed(1)}, ${cx.toFixed(1)} ${(nodes[0].y - 26).toFixed(1)}, ${cx.toFixed(1)} ${nodes[0].y.toFixed(1)}`;

      for (let i = 0; i < nodes.length - 1; i += 1) {
        const yA = nodes[i].y;
        const yB = nodes[i + 1].y;
        const dy = yB - yA;
        const dir = i % 2 === 0 ? 1 : -1; // graceful alternating S-sway inside open corridor
        d += ` C ${(cx + dir * sway).toFixed(1)} ${(yA + dy * 0.34).toFixed(1)}, ${(cx - dir * sway).toFixed(1)} ${(yA + dy * 0.66).toFixed(1)}, ${cx.toFixed(1)} ${yB.toFixed(1)}`;
      }

      // Decorative sweeping loop below node 03 into the centered finish music badge
      const yLast = nodes[nodes.length - 1].y;
      const yLoopMid = (yLast + finPt.y) * 0.52;
      d += ` C ${(cx + 6).toFixed(1)} ${(yLast + 68).toFixed(1)}, ${(cx + 88).toFixed(1)} ${(yLoopMid + 34).toFixed(1)}, ${(cx + 58).toFixed(1)} ${(yLoopMid - 18).toFixed(1)}`;
      d += ` C ${(cx + 30).toFixed(1)} ${(yLoopMid - 64).toFixed(1)}, ${(cx - 18).toFixed(1)} ${(yLoopMid + 14).toFixed(1)}, ${finPt.x.toFixed(1)} ${finPt.y.toFixed(1)}`;
    } else {
      // Mobile: organic calligraphy ribbon flowing smoothly along open side gutters & sweeping across inter-card gaps
      const x0 = nodes[0].x;
      const y0 = nodes[0].y;
      const entryY = Math.max(4, y0 - 40);
      // Graceful curved ribbon entry into node 01
      d = `M ${(x0 - 34).toFixed(1)} ${entryY.toFixed(1)} C ${(x0 - 2).toFixed(1)} ${entryY.toFixed(1)}, ${x0.toFixed(1)} ${(y0 - 20).toFixed(1)}, ${x0.toFixed(1)} ${y0.toFixed(1)}`;

      for (let i = 0; i < nodes.length - 1; i += 1) {
        const xA = nodes[i].x;
        const yA = nodes[i].y;
        const xB = nodes[i + 1].x;
        const yB = nodes[i + 1].y;
        const gapTop = cards[i].bottom;
        const gapBot = cards[i + 1].top;
        const gapMid = (gapTop + gapBot) * 0.5;
        const midX = (xA + xB) * 0.5;
        const gutterEdge = i % 2 === 0 ? Math.min(W - 6, xA + 10) : Math.max(6, xA - 10);

        // Gentle organic glide down the open side gutter to just above the gap
        d += ` C ${gutterEdge.toFixed(1)} ${(yA + (gapTop - yA) * 0.5).toFixed(1)}, ${xA.toFixed(1)} ${(gapTop - 16).toFixed(1)}, ${xA.toFixed(1)} ${gapTop.toFixed(1)}`;

        // Fluid S-curve ribbon sweep across the open horizontal gap (zero card overlap!)
        d += ` C ${xA.toFixed(1)} ${(gapMid + 6).toFixed(1)}, ${(midX + (xA - midX) * 0.35).toFixed(1)} ${(gapMid - 10).toFixed(1)}, ${midX.toFixed(1)} ${gapMid.toFixed(1)}`;
        d += ` C ${(midX + (xB - midX) * 0.35).toFixed(1)} ${(gapMid + 10).toFixed(1)}, ${xB.toFixed(1)} ${(gapMid - 6).toFixed(1)}, ${xB.toFixed(1)} ${gapBot.toFixed(1)}`;

        // Glide smoothly into next numbered circle
        d += ` C ${xB.toFixed(1)} ${(gapBot + (yB - gapBot) * 0.5).toFixed(1)}, ${xB.toFixed(1)} ${(yB - 14).toFixed(1)}, ${xB.toFixed(1)} ${yB.toFixed(1)}`;
      }

      // Decorative Artium-style calligraphy loop in open space below Card 3 -> centered music badge
      const lastN = nodes[nodes.length - 1];
      const cBot = cards[cards.length - 1].bottom;
      const gapEndMid = (cBot + finPt.y) * 0.5;
      const loopRight = Math.min(W - 10, lastN.x + 12);

      d += ` C ${loopRight.toFixed(1)} ${(lastN.y + (cBot - lastN.y) * 0.55).toFixed(1)}, ${lastN.x.toFixed(1)} ${(cBot - 10).toFixed(1)}, ${lastN.x.toFixed(1)} ${(cBot + 6).toFixed(1)}`;
      d += ` C ${lastN.x.toFixed(1)} ${(gapEndMid + 26).toFixed(1)}, ${(finPt.x + 18).toFixed(1)} ${(gapEndMid - 28).toFixed(1)}, ${(finPt.x + 56).toFixed(1)} ${(gapEndMid + 4).toFixed(1)}`;
      d += ` C ${(finPt.x + 88).toFixed(1)} ${(gapEndMid + 28).toFixed(1)}, ${(finPt.x + 16).toFixed(1)} ${(finPt.y - 26).toFixed(1)}, ${finPt.x.toFixed(1)} ${finPt.y.toFixed(1)}`;
    }

    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    basePath.setAttribute("d", d);
    if (glowPath) glowPath.setAttribute("d", d);
    activePath.setAttribute("d", d);

    if (typeof activePath.getTotalLength === "function") {
      pathLen = activePath.getTotalLength();
      activePath.style.strokeDasharray = `${pathLen.toFixed(1)}`;
      if (glowPath) glowPath.style.strokeDasharray = `${pathLen.toFixed(1)}`;

      nodeLens = [];
      let prevLen = 0;
      nodes.forEach((n) => {
        const l = findClosestLength(n.x, n.y, prevLen);
        nodeLens.push(l);
        prevLen = l;
      });
      finishLen = pathLen;
    }
  }

  let ticking = false;
  function updateJourney() {
    ticking = false;
    const rect = wrap.getBoundingClientRect();
    const vh = window.innerHeight;
    const focusY = vh * 0.52; // Calibrated right to vertical center of screen

    const anchors = [{ y: rect.top, len: 0 }];
    steps.forEach((step, idx) => {
      const node = step.querySelector(".journey-node") || step;
      const nRect = node.getBoundingClientRect();
      const nodeCenterY = nRect.top + nRect.height * 0.5;

      step.classList.toggle("is-active", nodeCenterY <= focusY + 18);

      if (pathLen > 0 && typeof nodeLens[idx] === "number") {
        anchors.push({ y: nodeCenterY, len: nodeLens[idx] });
      }
    });

    if (finishEl) {
      const fBadge = finishEl.querySelector(".journey-finish-badge") || finishEl;
      const fRect = fBadge.getBoundingClientRect();
      const fCenterY = fRect.top + fRect.height * 0.5;
      finishEl.classList.toggle("is-active", fCenterY <= focusY + 26);
      anchors.push({ y: fCenterY, len: finishLen });
    } else {
      anchors.push({ y: rect.bottom, len: pathLen });
    }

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

      const offset = Math.max(0, pathLen - drawnLen).toFixed(1);
      activePath.style.strokeDashoffset = offset;
      if (glowPath) glowPath.style.strokeDashoffset = offset;

      // Move glowing tip marker along the leading edge of the ribbon
      if (tipDot && tipHalo) {
        const showTip = drawnLen > 4 && drawnLen < pathLen - 4;
        tipDot.style.opacity = showTip ? "1" : "0";
        tipHalo.style.opacity = showTip ? "1" : "0";
        if (showTip) {
          const pt = activePath.getPointAtLength(drawnLen);
          tipDot.setAttribute("cx", pt.x.toFixed(1));
          tipDot.setAttribute("cy", pt.y.toFixed(1));
          tipHalo.setAttribute("cx", pt.x.toFixed(1));
          tipHalo.setAttribute("cy", pt.y.toFixed(1));
        }
      }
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
  let lastJourneyW = window.innerWidth;
  window.addEventListener("resize", () => { if (Math.abs(window.innerWidth - lastJourneyW) > 2) { lastJourneyW = window.innerWidth; rebuild(); } }, { passive: true });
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
    const step = firstCard ? firstCard.getBoundingClientRect().width + 16 : 320;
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

// ---------- Simple 1-Step Booking Form (Name · Age · 2-Circle Guitar/Piano Picker) ----------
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
