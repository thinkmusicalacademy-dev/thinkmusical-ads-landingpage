/* Think Musical — Clean Mobile-First Controller */
window.dataLayer = window.dataLayer || [];

const TM_CONFIG = {
  WEB3FORMS_ACCESS_KEY: "b05e858e-fc37-4547-8711-971bc419485c",
  WHATSAPP_PHONE: "918149784158",

  // Paste 11-character YouTube video IDs below tonight.
  // Blank slots stay visible as clean black video placeholders until an ID is added.
  YOUTUBE_VIDEOS: {
    believer_duet: "",    // Horizontal guitar + keyboard jam
    group_jam: "",        // 3-student studio band jam
    electric_solo: "",    // Electric guitar solo
    kids_keyboard: "",    // 4-student keyboard class
    adult_melody: "",     // Adult learner Bollywood melody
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

// ---------- Card 3 Video Slot (Stays on clean WhatsApp mock until MP4 exists) ----------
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

// ---------- Subtle Sticky Stack Depth Animation ----------
function initStackScroll() {
  const cards = Array.from(document.querySelectorAll(".stack-card"));
  if (!cards.length) return;

  let ticking = false;
  function updateDepth() {
    ticking = false;
    for (let i = 0; i < cards.length; i += 1) {
      const next = cards[i + 1];
      if (!next) {
        cards[i].style.transform = "scale(1)";
        cards[i].classList.remove("is-buried");
        continue;
      }
      const curTop = cards[i].getBoundingClientRect().top;
      const nextTop = next.getBoundingClientRect().top;
      const dist = nextTop - curTop;
      const overlapStart = 280;
      if (dist < overlapStart) {
        const progress = Math.max(0, Math.min(1, (overlapStart - dist) / overlapStart));
        const scale = 1 - progress * 0.04;
        cards[i].style.transform = `scale(${scale.toFixed(3)})`;
        cards[i].classList.toggle("is-buried", progress > 0.35);
      } else {
        cards[i].style.transform = "scale(1)";
        cards[i].classList.remove("is-buried");
      }
    }
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateDepth);
    }
  }, { passive: true });
  updateDepth();
}

// ---------- Student Performance Clips (Visible Blank Black Placeholder Until YT ID Set) ----------
function initStudentVideos() {
  const grid = document.getElementById("studentClipsGrid");
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll(".yt-card"));
  cards.forEach((card) => {
    const key = card.dataset.ytKey;
    const ytId = (TM_CONFIG.YOUTUBE_VIDEOS[key] || "").trim();
    const frame = card.querySelector(".yt-frame");
    const img = frame ? frame.querySelector("img") : null;
    if (!frame) return;

    if (!ytId) {
      // Keep visible with blank black image placeholder
      frame.classList.add("is-placeholder");
      frame.setAttribute("aria-disabled", "true");
      frame.removeAttribute("tabindex");
      if (img) img.src = "assets/img/video-placeholder.png";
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
}

// ---------- Trial Steps Scroll Reveal ----------
function initTrialReveal() {
  const items = Array.from(document.querySelectorAll(".trial-card"));
  if (!items.length) return;

  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in-view"));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

  items.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.95) el.classList.add("in-view");
    else io.observe(el);
  });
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
  initProgressCardVideo();
  initStackScroll();
  initStudentVideos();
  initTrialReveal();
  initWhatsAppTracking();
  initBookingForm();
  initThankYouPage();
});
