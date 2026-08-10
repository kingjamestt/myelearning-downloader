/* =============================================================
   Games page: search, filter, detail modal, "add to my package".
   ============================================================= */

(function () {
  "use strict";

  var grid = document.getElementById("game-grid");
  if (!grid) return;

  var chipBar = document.getElementById("category-chips");
  var searchInput = document.getElementById("search");
  var typeSelect = document.getElementById("filter-type");
  var placeSelect = document.getElementById("filter-place");
  var sortSelect = document.getElementById("sort");
  var countEl = document.getElementById("result-count");
  var clearBtn = document.getElementById("clear-filters");
  var basketBar = document.getElementById("basket-bar");
  var basketCount = document.getElementById("basket-count");
  var clearPackage = document.getElementById("clear-package");
  var dialog = document.getElementById("game-dialog");

  var GAMES = (window.GAMES || []).filter(function (g) {
    return !g.hidden;
  });
  var CATEGORIES = window.CATEGORIES || [];

  var state = {
    category: new URLSearchParams(location.search).get("category") || "all",
    search: "",
    type: "all",
    place: "all",
    sort: "name",
  };

  /* ---------------- filter controls ---------------- */
  function buildChips() {
    var all = [{ id: "all", name: "All games", icon: "🎯" }].concat(CATEGORIES);
    chipBar.innerHTML = all
      .map(function (c) {
        var n =
          c.id === "all"
            ? GAMES.length
            : GAMES.filter(function (g) {
                return g.categories.indexOf(c.id) !== -1;
              }).length;
        return (
          '<button type="button" class="chip" role="switch" data-cat="' +
          c.id +
          '" aria-pressed="' +
          (state.category === c.id) +
          '">' +
          c.icon +
          " " +
          c.name +
          " <span class='muted'>(" +
          n +
          ")</span></button>"
        );
      })
      .join("");
  }

  function buildSelect(select, values, label) {
    select.innerHTML =
      '<option value="all">' +
      label +
      "</option>" +
      values
        .map(function (v) {
          return '<option value="' + v + '">' + v + "</option>";
        })
        .join("");
  }

  function uniq(key) {
    var seen = [];
    GAMES.forEach(function (g) {
      if (g[key] && seen.indexOf(g[key]) === -1) seen.push(g[key]);
    });
    return seen.sort();
  }

  /* ---------------- filtering ---------------- */
  function matches(game) {
    if (state.category !== "all" && game.categories.indexOf(state.category) === -1) return false;
    if (state.type !== "all" && game.type !== state.type) return false;
    if (state.place !== "all" && game.place.indexOf(state.place) === -1) return false;
    if (state.search) {
      var hay = (game.name + " " + game.blurb + " " + game.type + " " + game.categories.join(" ")).toLowerCase();
      var ok = state.search
        .toLowerCase()
        .split(/\s+/)
        .every(function (word) {
          return hay.indexOf(word) !== -1;
        });
      if (!ok) return false;
    }
    return true;
  }

  function minPlayers(game) {
    var m = String(game.players).match(/\d+/);
    return m ? parseInt(m[0], 10) : 99;
  }

  function sortGames(list) {
    var copy = list.slice();
    if (state.sort === "players") {
      copy.sort(function (a, b) {
        return minPlayers(a) - minPlayers(b) || a.name.localeCompare(b.name);
      });
    } else if (state.sort === "type") {
      copy.sort(function (a, b) {
        return a.type.localeCompare(b.type) || a.name.localeCompare(b.name);
      });
    } else {
      copy.sort(function (a, b) {
        return a.name.localeCompare(b.name);
      });
    }
    return copy;
  }

  /* ---------------- rendering ---------------- */
  var TAGS_ON_CARD = 3;

  function cardHTML(game) {
    var inList = window.Store.has(game.id);
    var catNames = game.categories
      .slice(0, TAGS_ON_CARD)
      .map(function (id) {
        var c = window.Store.categoryById(id);
        return c ? '<li class="tag">' + c.name + "</li>" : "";
      })
      .join("");
    var extra = game.categories.length - TAGS_ON_CARD;
    if (extra > 0) catNames += '<li class="tag">+' + extra + " more</li>";

    return (
      '<article class="card game-card' +
      (inList ? " in-list" : "") +
      '" data-id="' +
      game.id +
      '">' +
      '<div class="thumb" aria-hidden="true">' +
      window.Store.icon(game) +
      "</div>" +
      "<h3>" +
      game.name +
      "</h3>" +
      '<p class="meta">👥 ' +
      game.players +
      " &nbsp;•&nbsp; 🎂 " +
      game.ages +
      " &nbsp;•&nbsp; " +
      game.place +
      "</p>" +
      '<p class="blurb">' +
      game.blurb +
      "</p>" +
      '<ul class="tag-list" style="margin-bottom:14px">' +
      (game.adult ? '<li class="tag tag-adult">18+</li>' : "") +
      catNames +
      "</ul>" +
      '<div class="actions">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="details">Details</button>' +
      '<button type="button" class="btn btn-sm ' +
      (inList ? "btn-added" : "btn-primary") +
      '" data-action="toggle">' +
      (inList ? "✓ Added" : "+ Add") +
      "</button>" +
      "</div>" +
      "</article>"
    );
  }

  function render() {
    var list = sortGames(GAMES.filter(matches));

    grid.innerHTML = list.length
      ? list.map(cardHTML).join("")
      : "";

    var empty = document.getElementById("empty-state");
    empty.hidden = list.length > 0;

    countEl.textContent =
      list.length + (list.length === 1 ? " game" : " games") + (state.category !== "all" || state.search || state.type !== "all" || state.place !== "all" ? " match your filters" : " in the collection");

    chipBar.querySelectorAll(".chip").forEach(function (chip) {
      chip.setAttribute("aria-pressed", String(chip.dataset.cat === state.category));
    });
  }

  function paintBasket() {
    var n = window.Store.getPackage().length;
    basketCount.textContent = n + (n === 1 ? " game" : " games");
    basketBar.classList.toggle("show", n > 0);
    document.body.classList.toggle("has-basket", n > 0);
  }

  /* ---------------- detail modal ---------------- */
  function openDialog(game) {
    var cats = game.categories
      .map(function (id) {
        var c = window.Store.categoryById(id);
        return c ? '<li class="tag">' + c.icon + " " + c.name + "</li>" : "";
      })
      .join("");

    dialog.querySelector(".modal-body").innerHTML =
      '<button type="button" class="modal-close" data-close aria-label="Close">✕</button>' +
      '<div class="thumb" aria-hidden="true">' +
      window.Store.icon(game) +
      "</div>" +
      "<h2 id='dialog-title' style='font-size:1.5rem'>" +
      game.name +
      "</h2>" +
      "<p class='muted'>" +
      game.blurb +
      "</p>" +
      '<ul class="spec-list">' +
      "<li><div>Players</div><b>" +
      game.players +
      "</b></li>" +
      "<li><div>Ages</div><b>" +
      game.ages +
      "</b></li>" +
      "<li><div>Setting</div><b>" +
      game.place +
      "</b></li>" +
      "<li><div>Space needed</div><b>" +
      game.space +
      "</b></li>" +
      "</ul>" +
      "<p class='muted' style='font-size:0.85rem;margin-bottom:6px'>Good for</p>" +
      '<ul class="tag-list" style="margin-bottom:18px">' +
      (game.adult ? '<li class="tag tag-adult">Adults only 18+</li>' : "") +
      cats +
      "</ul>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn ' +
      (window.Store.has(game.id) ? "btn-added" : "btn-primary") +
      '" data-action="toggle" data-id="' +
      game.id +
      '">' +
      (window.Store.has(game.id) ? "✓ In my package" : "+ Add to my package") +
      "</button>" +
      '<a class="btn btn-ghost" href="book.html">Book a date</a>' +
      "</div>";

    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  /* ---------------- events ---------------- */
  chipBar.addEventListener("click", function (e) {
    var chip = e.target.closest(".chip");
    if (!chip) return;
    state.category = chip.dataset.cat;
    var url = new URL(location.href);
    if (state.category === "all") url.searchParams.delete("category");
    else url.searchParams.set("category", state.category);
    history.replaceState(null, "", url);
    render();
  });

  grid.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    var id = e.target.closest(".game-card").dataset.id;
    var game = window.Store.gameById(id);
    if (btn.dataset.action === "details") {
      openDialog(game);
    } else {
      var added = window.Store.toggle(id);
      window.Store.toast(added ? "Added " + game.name : "Removed " + game.name);
      render();
    }
  });

  dialog.addEventListener("click", function (e) {
    if (e.target.closest("[data-close]")) {
      dialog.close();
      return;
    }
    var btn = e.target.closest('[data-action="toggle"]');
    if (btn) {
      var game = window.Store.gameById(btn.dataset.id);
      var added = window.Store.toggle(btn.dataset.id);
      window.Store.toast(added ? "Added " + game.name : "Removed " + game.name);
      render();
      openDialog(game);
    }
  });

  var searchTimer;
  searchInput.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      state.search = searchInput.value.trim();
      render();
    }, 140);
  });

  typeSelect.addEventListener("change", function () {
    state.type = typeSelect.value;
    render();
  });
  placeSelect.addEventListener("change", function () {
    state.place = placeSelect.value;
    render();
  });
  sortSelect.addEventListener("change", function () {
    state.sort = sortSelect.value;
    render();
  });

  clearBtn.addEventListener("click", function () {
    state = { category: "all", search: "", type: "all", place: "all", sort: "name" };
    searchInput.value = "";
    typeSelect.value = "all";
    placeSelect.value = "all";
    sortSelect.value = "name";
    history.replaceState(null, "", location.pathname);
    render();
  });

  clearPackage.addEventListener("click", function () {
    window.Store.clear();
    window.Store.toast("Package cleared");
    render();
  });

  document.addEventListener("package:change", paintBasket);

  /* ---------------- go ---------------- */
  buildChips();
  buildSelect(typeSelect, uniq("type"), "All game types");
  buildSelect(placeSelect, ["Indoor", "Outdoor"], "Indoor or outdoor");
  render();
  paintBasket();
})();
