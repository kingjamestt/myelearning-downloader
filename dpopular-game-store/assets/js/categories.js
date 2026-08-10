/* =============================================================
   Renders the category cards on the home page and the packages
   page, straight from data.js so there is only one list to edit.
   ============================================================= */

(function () {
  "use strict";

  var CATEGORIES = window.CATEGORIES || [];
  var GAMES = (window.GAMES || []).filter(function (g) {
    return !g.hidden;
  });

  function countIn(catId) {
    return GAMES.filter(function (g) {
      return g.categories.indexOf(catId) !== -1;
    }).length;
  }

  /* ---------------- home page: compact cards ---------------- */
  var grid = document.getElementById("category-grid");
  if (grid) {
    grid.innerHTML = CATEGORIES.map(function (c) {
      return (
        '<a class="card cat-card" href="games.html?category=' +
        c.id +
        '">' +
        '<div class="ico" aria-hidden="true">' +
        c.icon +
        "</div>" +
        '<p class="short">' +
        c.short +
        "</p>" +
        "<h3>" +
        c.name +
        "</h3>" +
        "<p>" +
        c.blurb +
        "</p>" +
        '<span class="more">' +
        countIn(c.id) +
        " games →</span>" +
        "</a>"
      );
    }).join("");
  }

  /* ---------------- packages page: detailed cards ---------------- */
  var list = document.getElementById("package-list");
  if (list) {
    list.innerHTML = CATEGORIES.map(function (c) {
      var samples = GAMES.filter(function (g) {
        return g.categories.indexOf(c.id) !== -1;
      })
        .slice(0, 4)
        .map(function (g) {
          return '<li class="tag">' + g.name + "</li>";
        })
        .join("");

      return (
        '<article class="card" id="' +
        c.id +
        '">' +
        '<div class="ico" style="font-size:2rem" aria-hidden="true">' +
        c.icon +
        "</div>" +
        '<p class="short" style="color:var(--accent);font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em">' +
        c.short +
        " · " +
        countIn(c.id) +
        " games</p>" +
        "<h3>" +
        c.name +
        "</h3>" +
        '<p class="muted" style="font-size:0.95rem">' +
        c.blurb +
        "</p>" +
        '<p class="muted" style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:8px">Good for</p>' +
        '<ul class="tag-list" style="margin-bottom:16px">' +
        c.goodFor
          .map(function (g) {
            return '<li class="tag tag-brand">' + g + "</li>";
          })
          .join("") +
        "</ul>" +
        '<p class="muted" style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:8px">Games include</p>' +
        '<ul class="tag-list" style="margin-bottom:18px">' +
        samples +
        "</ul>" +
        '<div class="btn-row" style="margin-top:auto">' +
        '<a class="btn btn-ghost btn-sm" href="games.html?category=' +
        c.id +
        '">See the games</a>' +
        '<a class="btn btn-primary btn-sm" href="book.html?category=' +
        c.id +
        '">Book this package</a>' +
        "</div>" +
        "</article>"
      );
    }).join("");
  }

  /* ---------------- home page stat counters ---------------- */
  var statGames = document.getElementById("stat-games");
  if (statGames) statGames.textContent = GAMES.length + "+";
  var statCats = document.getElementById("stat-cats");
  if (statCats) statCats.textContent = String(CATEGORIES.length);
})();
