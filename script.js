(function () {
  var CONFIG = {
    web3formsKey: "b05e858e-fc37-4547-8711-971bc419485c",
    sheetsWebhookUrl:
      "https://script.google.com/macros/s/AKfycbxFwXi5AZUPhJASxKh4XpXozL_VVon3wMZBq3hZ5oVa_1M1A3dkWOipnom22ktjigYylA/exec",
    whatsappNumber: "918149784158"
  };

  // 1. Capture and persist UTM / GCLID parameters across pages in this session
  var params = new URLSearchParams(window.location.search);
  var trackingKeys = ["utm_campaign", "utm_content", "utm_term", "gclid", "type"];
  var tracking = {};

  trackingKeys.forEach(function (key) {
    var val = params.get(key);
    if (val) {
      sessionStorage.setItem("tm_" + key, val);
      tracking[key] = val;
    } else {
      tracking[key] = sessionStorage.getItem("tm_" + key) || "";
    }
  });

  // Determine page identity & mode (Studio vs Home Tuition)
  var body = document.body;
  var pageKey = body.getAttribute("data-page") || "general"; // general | guitar | piano
  var isHomeMode =
    params.get("type") === "home" ||
    tracking.utm_campaign.toLowerCase().indexOf("home") !== -1;

  // 2. Dynamic Home Tuition Mode (triggered by ?type=home or utm_campaign=home)
  if (isHomeMode) {
    var badge = document.getElementById("hero-badge");
    var title = document.getElementById("hero-title");
    var subtitle = document.getElementById("hero-subtitle");

    if (badge && badge.getAttribute("data-home-text")) {
      badge.textContent = badge.getAttribute("data-home-text");
    }
    if (title && title.getAttribute("data-home-text")) {
      title.textContent = title.getAttribute("data-home-text");
    }
    if (subtitle && subtitle.getAttribute("data-home-text")) {
      subtitle.textContent = subtitle.getAttribute("data-home-text");
    }

    // Highlight Home Tuition pricing card
    var groupCard = document.getElementById("card-group");
    var homeCard = document.getElementById("card-home");
    if (groupCard) groupCard.classList.remove("is-featured");
    if (homeCard) homeCard.classList.add("is-featured");

    // Pre-select Home Tuition in form dropdown
    var sessionSelect = document.getElementById("session_type");
    if (sessionSelect) {
      sessionSelect.value = "Home Tuition (Rs. 1,250/session - Within 1 km)";
    }
  }

  // 3. Build dynamic WhatsApp links with attribution Ref codes
  function getRefCode() {
    var prefix = isHomeMode ? "HT" : "ST";
    var inst = "GEN";
    if (pageKey === "guitar") inst = "GTR";
    if (pageKey === "piano") inst = "PNO";
    return prefix + "-" + inst;
  }

  function getWhatsAppMessage() {
    var ref = getRefCode();
    if (pageKey === "guitar" && isHomeMode) {
      return (
        "Hi Think Musical, I'm inquiring about Guitar Home Tuition near Poonam Nagar / JVLR (Rs. 1,250/session). [Ref: " +
        ref +
        "]"
      );
    }
    if (pageKey === "piano" && isHomeMode) {
      return (
        "Hi Think Musical, I'm inquiring about Piano/Keyboard Home Tuition near Poonam Nagar / JVLR (Rs. 1,250/session). [Ref: " +
        ref +
        "]"
      );
    }
    if (pageKey === "guitar") {
      return (
        "Hi Think Musical, I'd like to book a Free Guitar Demo Class at your Andheri East studio. [Ref: " +
        ref +
        "]"
      );
    }
    if (pageKey === "piano") {
      return (
        "Hi Think Musical, I'd like to book a Free Piano/Keyboard Demo Class at your Andheri East studio. [Ref: " +
        ref +
        "]"
      );
    }
    return (
      "Hi Think Musical, I'd like to book a Free Guitar/Piano Demo Class at your Andheri East studio. [Ref: " +
      ref +
      "]"
    );
  }

  var waUrl =
    "https://wa.me/" +
    CONFIG.whatsappNumber +
    "?text=" +
    encodeURIComponent(getWhatsAppMessage());

  var waLinks = document.querySelectorAll(".wa-link");
  waLinks.forEach(function (el) {
    el.setAttribute("href", waUrl);
  });

  // 4. Pricing card quick-select buttons scroll smoothly to form and pre-fill session type
  var planButtons = document.querySelectorAll("[data-select-session]");
  planButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var val = btn.getAttribute("data-select-session");
      var select = document.getElementById("session_type");
      if (select && val) {
        select.value = val;
      }
    });
  });

  // 5. Dual Form Submission: Web3Forms (Email) + Google Apps Script (Google Sheet)
  var form = document.getElementById("demo-form");
  if (form) {
    var submitBtn = document.getElementById("submit-btn");
    var statusEl = document.getElementById("form-status");

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var name = (form.elements["name"].value || "").trim();
      var rawPhone = (form.elements["phone"].value || "").trim();
      var cleanPhone = rawPhone.replace(/[^\d]/g, "");
      var instrument = form.elements["instrument"].value;
      var sessionType = form.elements["session_type"].value;

      if (name.length < 2) {
        statusEl.textContent = "Please enter your name.";
        statusEl.className = "form-status error";
        return;
      }

      if (cleanPhone.length < 10) {
        statusEl.textContent = "Please enter a valid 10-digit mobile number.";
        statusEl.className = "form-status error";
        return;
      }

      // Lock button while submitting
      submitBtn.disabled = true;
      submitBtn.textContent = "Booking Free Demo...";
      statusEl.textContent = "";
      statusEl.className = "form-status";

      var refCode = getRefCode();
      var utmCampaign = tracking.utm_campaign || (isHomeMode ? "home" : "studio");
      var utmContent = tracking.utm_content || pageKey;
      var utmTerm = tracking.utm_term || "";
      var gclid = tracking.gclid || "";
      var pageUrl = window.location.href;

      // Payload A: Google Sheets (Apps Script doPost reads e.parameter)
      var sheetParams = new URLSearchParams();
      sheetParams.append("name", name);
      sheetParams.append("phone", cleanPhone);
      sheetParams.append("instrument", instrument);
      sheetParams.append("session_type", sessionType);
      sheetParams.append("utm_campaign", utmCampaign);
      sheetParams.append("utm_content", utmContent);
      sheetParams.append("utm_term", utmTerm);
      sheetParams.append("gclid", gclid);
      sheetParams.append("page_url", pageUrl);

      var sheetRequest = fetch(CONFIG.sheetsWebhookUrl, {
        method: "POST",
        mode: "no-cors",
        body: sheetParams
      });

      // Payload B: Web3Forms (Instant email notification)
      var web3Payload = {
        access_key: CONFIG.web3formsKey,
        subject: "New Free Demo Lead [" + refCode + "] - " + name,
        from_name: "Think Musical Landing Page",
        name: name,
        phone: cleanPhone,
        instrument: instrument,
        session_type: sessionType,
        ref_code: refCode,
        utm_campaign: utmCampaign,
        utm_content: utmContent,
        utm_term: utmTerm,
        gclid: gclid,
        page_url: pageUrl,
        botcheck: form.elements["botcheck"] ? form.elements["botcheck"].checked : false
      };

      var web3Request = fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(web3Payload)
      }).then(function (res) {
        return res.json();
      });

      Promise.allSettled([web3Request, sheetRequest]).then(function (results) {
        var web3Res = results[0];
        var web3Ok =
          web3Res.status === "fulfilled" &&
          web3Res.value &&
          web3Res.value.success;
        var sheetOk = results[1].status === "fulfilled";

        if (web3Ok || sheetOk) {
          sessionStorage.setItem("tm_lead_name", name);
          sessionStorage.setItem("tm_lead_instrument", instrument);
          sessionStorage.setItem("tm_lead_ref", refCode);
          window.location.href = "thank-you.html";
        } else {
          submitBtn.disabled = false;
          submitBtn.textContent = "Book My Free Demo Class";
          statusEl.innerHTML =
            'Could not submit right now. Please tap <a href="' +
            waUrl +
            '" target="_blank" rel="noopener">WhatsApp</a> or call 81497 84158.';
          statusEl.className = "form-status error";
        }
      });
    });
  }
})();