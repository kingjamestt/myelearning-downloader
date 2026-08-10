/* =============================================================
   Booking page: package summary, validation, and delivery of the
   enquiry to the business (WhatsApp + email, or a form endpoint).
   ============================================================= */

(function () {
  "use strict";

  var form = document.getElementById("booking-form");
  if (!form) return;

  var CFG = window.SITE_CONFIG || {};
  var pkgList = document.getElementById("selected-games");
  var pkgEmpty = document.getElementById("package-empty");
  var categorySelect = document.getElementById("category");
  var dateInput = document.getElementById("event-date");
  var success = document.getElementById("booking-success");
  var successLinks = document.getElementById("success-links");

  /* ---------------- prefill from the URL (?type=…&category=…) ---------------- */
  var params = new URLSearchParams(location.search);

  /* ---------------- package chips ---------------- */
  function paintPackage() {
    var ids = window.Store.getPackage();
    pkgEmpty.hidden = ids.length > 0;
    pkgList.innerHTML = ids
      .map(function (id) {
        var g = window.Store.gameById(id);
        if (!g) return "";
        return (
          "<li>" +
          window.Store.icon(g) +
          " " +
          g.name +
          '<button type="button" data-remove="' +
          id +
          '" aria-label="Remove ' +
          g.name +
          '">✕</button></li>'
        );
      })
      .join("");
  }

  pkgList.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-remove]");
    if (!btn) return;
    window.Store.remove(btn.dataset.remove);
    paintPackage();
  });

  document.addEventListener("package:change", paintPackage);

  /* ---------------- category options ---------------- */
  categorySelect.innerHTML =
    '<option value="">Select a package…</option>' +
    (window.CATEGORIES || [])
      .map(function (c) {
        return '<option value="' + c.id + '">' + c.icon + " " + c.name + "</option>";
      })
      .join("") +
    '<option value="custom">🧩 Custom package (I picked my own games)</option>' +
    '<option value="unsure">🤔 Not sure yet — please advise</option>';

  var wantedCategory = params.get("category");
  if (wantedCategory) categorySelect.value = wantedCategory;
  else if (window.Store.getPackage().length) categorySelect.value = "custom";

  /* ---------------- request type ---------------- */
  var wantedType = params.get("type");
  if (wantedType) {
    var radio = form.querySelector('input[name="requestType"][value="' + wantedType + '"]');
    if (radio) radio.checked = true;
  }

  function syncTypeFields() {
    var type = (form.querySelector('input[name="requestType"]:checked') || {}).value;
    var isEnquiry = type === "enquiry";
    document.querySelectorAll("[data-when-booking]").forEach(function (el) {
      el.hidden = isEnquiry;
      el.querySelectorAll("input, select, textarea").forEach(function (input) {
        input.disabled = isEnquiry;
      });
    });
  }

  form.querySelectorAll('input[name="requestType"]').forEach(function (r) {
    r.addEventListener("change", syncTypeFields);
  });

  /* ---------------- earliest bookable date ---------------- */
  var notice = Number(CFG.minNoticeDays || 0);
  var earliest = new Date();
  earliest.setDate(earliest.getDate() + notice);
  dateInput.min = earliest.toISOString().slice(0, 10);

  /* ---------------- validation ---------------- */
  function fieldOf(input) {
    return input.closest(".field") || input.closest("fieldset");
  }

  function validate() {
    var firstBad = null;
    form.querySelectorAll("[required]").forEach(function (input) {
      if (input.disabled) return;
      var wrap = fieldOf(input);
      var ok = input.checkValidity() && String(input.value).trim() !== "";
      if (wrap) wrap.classList.toggle("invalid", !ok);
      if (!ok && !firstBad) firstBad = input;
    });
    if (firstBad) {
      firstBad.focus();
      firstBad.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    return !firstBad;
  }

  form.addEventListener("input", function (e) {
    var wrap = fieldOf(e.target);
    if (wrap && wrap.classList.contains("invalid") && e.target.checkValidity()) {
      wrap.classList.remove("invalid");
    }
  });

  /* ---------------- build the message ---------------- */
  function collect() {
    var data = Object.fromEntries(new FormData(form).entries());
    var cat = window.Store.categoryById(data.category);
    var games = window.Store.getPackage()
      .map(function (id) {
        var g = window.Store.gameById(id);
        return g ? g.name : null;
      })
      .filter(Boolean);

    var typeLabels = {
      rental: "Game rental",
      hosting: "Event hosting (staffed)",
      enquiry: "General enquiry",
    };

    return {
      raw: data,
      typeLabel: typeLabels[data.requestType] || "Enquiry",
      categoryLabel: cat ? cat.name : data.category === "custom" ? "Custom package" : data.category === "unsure" ? "Not sure yet" : "",
      games: games,
    };
  }

  function messageText(info) {
    var d = info.raw;
    var lines = [];
    lines.push("*New booking request — " + (CFG.businessName || "") + "*");
    lines.push("");
    lines.push("Type: " + info.typeLabel);
    if (info.categoryLabel) lines.push("Package: " + info.categoryLabel);
    if (d.eventType) lines.push("Occasion: " + d.eventType);
    if (d.eventDate) lines.push("Date: " + d.eventDate + (d.eventTime ? " at " + d.eventTime : ""));
    if (d.duration) lines.push("Duration: " + d.duration);
    if (d.guests) lines.push("Guests: " + d.guests);
    if (d.location) lines.push("Location: " + d.location);
    if (d.setup) lines.push("Delivery/setup: " + d.setup);
    if (info.games.length) {
      lines.push("");
      lines.push("Games selected (" + info.games.length + "):");
      info.games.forEach(function (g) {
        lines.push("• " + g);
      });
    }
    lines.push("");
    lines.push("Name: " + d.name);
    lines.push("Phone: " + d.phone);
    if (d.email) lines.push("Email: " + d.email);
    if (d.message) {
      lines.push("");
      lines.push("Notes: " + d.message);
    }
    return lines.join("\n");
  }

  /* ---------------- submit ---------------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) return;

    var info = collect();
    var text = messageText(info);
    var waHref = "https://wa.me/" + (CFG.whatsapp || "") + "?text=" + encodeURIComponent(text);
    var mailHref =
      "mailto:" +
      (CFG.email || "") +
      "?subject=" +
      encodeURIComponent("Booking request — " + info.raw.name) +
      "&body=" +
      encodeURIComponent(text.replace(/\*/g, ""));

    function showSuccess() {
      successLinks.innerHTML =
        '<a class="btn btn-wa" href="' +
        waHref +
        '" target="_blank" rel="noopener">Send on WhatsApp</a>' +
        '<a class="btn btn-ghost" href="' +
        mailHref +
        '">Send by email instead</a>';
      success.hidden = false;
      form.hidden = true;
      success.scrollIntoView({ block: "center", behavior: "smooth" });
      /* The chosen games stay saved so the customer can review them. */
    }

    if (CFG.formEndpoint) {
      var payload = Object.assign({}, info.raw, {
        _subject: "Booking request — " + info.raw.name,
        packageLabel: info.categoryLabel,
        gamesSelected: info.games.join(", "),
        summary: text,
      });
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = "Sending…";
      fetch(CFG.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      })
        .catch(function () {
          /* If the email service is down the WhatsApp hand-off below still works. */
        })
        .then(function () {
          btn.disabled = false;
          btn.textContent = "Send my booking request";
          showSuccess();
        });
      return;
    }

    /* No form endpoint configured: hand straight over to WhatsApp. */
    window.open(waHref, "_blank", "noopener");
    showSuccess();
  });

  /* ---------------- go ---------------- */
  paintPackage();
  syncTypeFields();
})();
