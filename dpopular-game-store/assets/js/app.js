/* =============================================================
   Shared site behaviour: nav, contact details, "My Package" list.
   No frameworks, no build step.
   ============================================================= */

(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var STORAGE_KEY = "dpgs.package.v1";

  /* ---------------- storage helpers ---------------- */
  function readPackage() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function writePackage(list) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      /* private browsing — the list just won't persist */
    }
    document.dispatchEvent(new CustomEvent("package:change", { detail: list }));
  }

  var Store = {
    config: CFG,
    getPackage: readPackage,
    has: function (id) {
      return readPackage().indexOf(id) !== -1;
    },
    add: function (id) {
      var list = readPackage();
      if (list.indexOf(id) === -1) list.push(id);
      writePackage(list);
    },
    remove: function (id) {
      writePackage(
        readPackage().filter(function (x) {
          return x !== id;
        })
      );
    },
    toggle: function (id) {
      if (Store.has(id)) {
        Store.remove(id);
        return false;
      }
      Store.add(id);
      return true;
    },
    clear: function () {
      writePackage([]);
    },
    gameById: function (id) {
      return (window.GAMES || []).filter(function (g) {
        return g.id === id;
      })[0];
    },
    categoryById: function (id) {
      return (window.CATEGORIES || []).filter(function (c) {
        return c.id === id;
      })[0];
    },
    /* Emoji used as a stand-in for a photo. Replace the card markup with
       <img> tags once the store supplies real game photos. */
    icon: function (game) {
      var byType = {
        Board: "🎲",
        Card: "🃏",
        Giant: "🧱",
        Outdoor: "🥏",
        Arcade: "🕹️",
        Party: "🎉",
        Sports: "🏓",
      };
      return byType[game.type] || "🎮";
    },
    toast: function (msg) {
      var el = document.getElementById("toast");
      if (!el) return;
      el.textContent = msg;
      el.classList.add("show");
      clearTimeout(el._t);
      el._t = setTimeout(function () {
        el.classList.remove("show");
      }, 2200);
    },
  };

  window.Store = Store;

  /* ---------------- contact details from config.js ---------------- */
  function fillConfig() {
    var waText = encodeURIComponent(
      "Hi " + (CFG.businessName || "") + "! I saw your website and I'd like to know more about renting games."
    );

    var links = {
      whatsapp: "https://wa.me/" + (CFG.whatsapp || "") + "?text=" + waText,
      tel: "tel:+" + (CFG.whatsapp || ""),
      email: "mailto:" + (CFG.email || ""),
      instagram: CFG.instagram || "#",
    };

    document.querySelectorAll("[data-config]").forEach(function (el) {
      var val = CFG[el.getAttribute("data-config")];
      if (val !== undefined && val !== null && val !== "") el.textContent = val;
    });

    document.querySelectorAll("[data-link]").forEach(function (el) {
      var href = links[el.getAttribute("data-link")];
      if (href) el.setAttribute("href", href);
    });

    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ---------------- mobile nav ---------------- */
  function initNav() {
    var toggle = document.querySelector(".nav-toggle");
    var links = document.getElementById("nav-links");
    if (!toggle || !links) return;
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------------- nav badge showing package size ---------------- */
  function initBadge() {
    function paint() {
      var n = readPackage().length;
      document.querySelectorAll("[data-package-count]").forEach(function (el) {
        el.textContent = String(n);
        el.hidden = n === 0;
      });
    }
    document.addEventListener("package:change", paint);
    paint();
  }

  document.addEventListener("DOMContentLoaded", function () {
    fillConfig();
    initNav();
    initBadge();
  });
})();
