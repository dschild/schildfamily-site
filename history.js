/*
  Schild Family History — shared interaction layer for /history/*.
  Requires history-data.js (window.HistoryData) to be loaded first.
  Handles: research-status badges, related-entity strips, the
  source drawer, and the document viewer. All progressive
  enhancement — every page works and reads correctly with this
  file absent; this only adds the interactive layer on top.
*/
(function () {
  var D = window.HistoryData || { people: {}, places: {}, stories: {}, events: [], archive: {}, sources: {}, eventSources: {} };

  /* ---------- Research status badges ---------- */
  var STATUS_ICON = {
    confirmed: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8.5l3 3 7-7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    probable: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.6"/><path d="M8 5v3.4M8 10.6h.01" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    researching: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="6.5" cy="6.5" r="4" stroke="currentColor" stroke-width="1.6"/><path d="M9.4 9.4L13 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
  };
  var STATUS_LABEL = { confirmed: "Confirmed", probable: "Probable", researching: "Researching" };

  /* First-and-last initials, skipping middle initials ("W.") and
     generational suffixes ("Jr.", "III") so longer names still
     produce a clean two-letter portrait monogram. */
  function initialsFor(name) {
    var words = name.split(" ").filter(function (w) {
      return !/^[A-Z]\.$/.test(w) && !/^(Jr|Sr|II|III|IV)\.?$/i.test(w);
    });
    if (words.length === 0) words = name.split(" ");
    return words.map(function (w) { return w[0]; }).join("").slice(0, 2);
  }

  function statusBadgeHTML(status) {
    var s = STATUS_LABEL[status] ? status : "researching";
    return '<span class="h-status ' + s + '">' + STATUS_ICON[s] + STATUS_LABEL[s] + "</span>";
  }

  document.querySelectorAll("[data-status-mount]").forEach(function (el) {
    el.innerHTML = statusBadgeHTML(el.getAttribute("data-status-mount"));
  });

  /* ---------- Related-entity strips (data-driven, so a new story/person
     automatically shows up everywhere it's referenced, without hand
     editing every page that links to it) ---------- */
  function personCardHTML(id) {
    var p = D.people[id];
    if (!p) return "";
    var initials = initialsFor(p.name);
    return (
      '<a class="h-entity-card" href="/history/people/' + id + '/">' +
      '<span class="h-entity-portrait" aria-hidden="true">' + initials + "</span>" +
      '<span class="h-entity-text"><span class="h-entity-name">' + p.name + "</span>" +
      '<span class="h-entity-sub">' + p.years + " &middot; " + p.role + "</span></span>" +
      "</a>"
    );
  }

  function personProfileCardHTML(id) {
    var p = D.people[id];
    if (!p) return "";
    var initials = initialsFor(p.name);
    return (
      '<a class="h-entity-card" href="/history/people/' + id + '/" style="align-items:flex-start;">' +
      '<span class="h-entity-portrait" aria-hidden="true">' + initials + "</span>" +
      '<span class="h-entity-text"><span class="h-entity-name">' + p.name + "</span>" +
      '<span class="h-entity-sub">' + p.years + " &middot; " + p.role + "</span>" +
      '<span class="h-entity-context">' + p.summary + "</span></span>" +
      "</a>"
    );
  }

  var storyCover = {
    "alfred-schild": ["Alfred Schild", "Physics · Relativity", "alfred"],
    "rolf-schild": ["Rolf Schild", "Engineering · Medical technology", "rolf"]
  };

  function storyCardHTML(id) {
    var s = D.stories[id];
    if (!s) return "";
    var cover = storyCover[id];
    var visual = cover
      ? '<span class="h-story-type-cover h-story-type-cover--' + cover[2] +
        '"><span class="h-story-type-label">From the archive</span><span class="h-story-type-name">' + cover[0] +
        '</span><span class="h-story-type-topic">' + cover[1] + '</span></span>'
      : s.cardImage
        ? '<img src="' + s.cardImage.src + '" alt="" loading="lazy" decoding="async" width="' + s.cardImage.width + '" height="' + s.cardImage.height + '">'
        : docFrameSVG();
    return (
      '<a class="h-story-card" href="/history/stories/' + id + '/">' +
      '<span class="h-story-card-visual" aria-hidden="true">' + visual + "</span>" +
      '<span class="h-story-card-body">' +
      '<span class="h-story-card-eyebrow">' + s.dateRange + "</span>" +
      '<span class="h-story-card-title">' + s.title + "</span>" +
      '<span class="h-story-card-meta">' + s.location + "</span>" +
      '<span class="h-story-card-teaser">' + s.teaser + "</span>" +
      "</span></a>"
    );
  }

  function placeCardHTML(id) {
    var p = D.places[id];
    if (!p) return "";
    return (
      '<a class="h-entity-card" href="/history/places/' + id + '/">' +
      '<span class="h-entity-portrait" aria-hidden="true">' + placePinSVGSmall() + "</span>" +
      '<span class="h-entity-text"><span class="h-entity-name">' + p.name + "</span>" +
      '<span class="h-entity-sub">' + p.region + "</span></span>" +
      "</a>"
    );
  }

  function renderMount(el) {
    var kind = el.getAttribute("data-related");
    var id = el.getAttribute("data-id");
    var html = "";
    if (kind === "stories-for-person" && D.people[id]) {
      html = D.people[id].stories.map(storyCardHTML).join("");
    } else if (kind === "stories-for-place" && D.places[id]) {
      html = D.places[id].stories.map(storyCardHTML).join("");
    } else if (kind === "people-for-story" && D.stories[id]) {
      html = D.stories[id].people.map(personCardHTML).join("");
    } else if (kind === "places-for-story" && D.stories[id]) {
      html = D.stories[id].places.map(placeCardHTML).join("");
    } else if (kind === "people-for-place" && D.places[id]) {
      html = D.places[id].people.map(personCardHTML).join("");
    } else if (kind === "featured-stories" || kind === "more-stories" || kind === "all-stories") {
      var featured = ["alfred-schild", "rolf-schild", "early-schilds-fredericksburg"];
      var storyIds = featured.concat(Object.keys(D.stories).filter(function (storyId) {
        return featured.indexOf(storyId) === -1;
      }));
      if (kind === "featured-stories") {
        storyIds = featured;
      } else if (kind === "more-stories") {
        storyIds = storyIds.filter(function (storyId) {
          return storyId !== id && D.stories[storyId];
        }).slice(0, 3);
      }
      html = storyIds.map(storyCardHTML).join("");
    } else if (kind === "all-people") {
      html = Object.keys(D.people).map(function (pid) { return personProfileCardHTML(pid); }).join("");
    } else if (kind === "all-places") {
      html = Object.keys(D.places).map(placeCardHTML).join("");
    }
    if (html) {
      el.innerHTML = html;
    } else if (el.hasAttribute("data-empty-text")) {
      el.innerHTML = '<p class="h-empty-note">' + el.getAttribute("data-empty-text") + "</p>";
    }
  }

  document.querySelectorAll("[data-related]").forEach(renderMount);

  /* Catalog filters use the hand-authored records already on the page.
     Title/description and archive relationships come from the same data
     as the rest of the history site. No query leaves the visitor's device. */
  var entityDecoder = document.createElement("textarea");

  function plain(text) {
    entityDecoder.innerHTML = text || "";
    return entityDecoder.value;
  }

  function normalized(text) {
    return plain(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }

  function entityText(ids, entities, field) {
    return (ids || []).map(function (id) {
      return entities[id] && entities[id][field] || "";
    }).join(" ");
  }

  function linkedIds(row, group) {
    var route = new RegExp("/history/" + group + "/([^/]+)/?(?:index[.]html)?$");
    return Array.from(row.querySelectorAll("a[href]")).flatMap(function (a) {
      var match = a.host === location.host && a.protocol === location.protocol && a.pathname.match(route);
      return match ? [match[1]] : [];
    });
  }

  function relatedTitle(row, selector) {
    var title = row.querySelector(selector);
    return title ? title.textContent : "";
  }

  function decadeFor(value) {
    var year = String(value || "").match(/\b(1[0-9]{3}|20[0-9]{2})/);
    return year ? Math.floor(Number(year[0]) / 10) * 10 : null;
  }

  document.querySelectorAll("[data-history-catalog]").forEach(function (catalog) {
    var controls = catalog.querySelector("[data-catalog-controls]");
    var isTimeline = catalog.getAttribute("data-history-catalog") === "timeline";
    var dataStories = Object.keys(D.stories);
    var eventsByTitle = new Map((D.events || []).map(function (event) {
      return [normalized(event.title), event];
    }));
    var rows = Array.from(catalog.querySelectorAll(isTimeline ? ".h-vtimeline-item" : ".h-archive-list .h-archive-card")).map(function (row) {
      var button = row.querySelector("[data-viewer]");
      var docId = button ? button.getAttribute("data-viewer") : "";
      var record = D.archive[docId] || {};
      var event = isTimeline ? eventsByTitle.get(normalized(relatedTitle(row, ".h-vtimeline-title"))) : null;
      var peopleIds = linkedIds(row, "people").concat(event ? event.people || [] : record.people || []);
      var placeIds = linkedIds(row, "places").concat(event ? event.places || [] : record.place ? [record.place] : []);
      var storyIds = linkedIds(row, "stories").concat(event && event.story ? [event.story] : []);
      if (!isTimeline) {
        storyIds = storyIds.concat(dataStories.filter(function (id) {
          return (D.stories[id].documents || []).indexOf(docId) !== -1;
        }));
      }
      var people = entityText(peopleIds, D.people, "name");
      var places = entityText(placeIds, D.places, "name");
      var stories = entityText(storyIds, D.stories, "title");
      return {
        element: row,
        decade: decadeFor(isTimeline ? relatedTitle(row, ".h-vtimeline-date") :
          record.date || relatedTitle(row, ".h-archive-type")),
        fields: {
          people: normalized(people), places: normalized(places), stories: normalized(stories),
          all: normalized([row.textContent, people, places, stories].join(" "))
        }
      };
    });

    if (!controls || !rows.length) return;
    var input = controls.querySelector("#catalog-search");
    var field = controls.querySelector("#catalog-field");
    var jumps = controls.querySelector("[data-catalog-jumps]");
    var count = controls.querySelector("[data-catalog-count]");
    var activeDecade = null;

    function render() {
      var terms = normalized(input.value).split(/\s+/).filter(Boolean);
      var firstInDecade = new Map();
      var shown = 0;
      rows.forEach(function (row) {
        var matches = terms.every(function (term) { return row.fields[field.value].indexOf(term) >= 0; });
        if (matches && row.decade !== null && !firstInDecade.has(row.decade)) firstInDecade.set(row.decade, row.element);
        row.element.hidden = !matches || (activeDecade !== null && row.decade !== activeDecade);
        if (!row.element.hidden) shown++;
      });
      // The buttons persist across input modes; visual state and link targets
      // follow the first currently visible result for each decade.
      jumps.querySelectorAll("a").forEach(function (link) {
        var date = Number(link.getAttribute("data-decade"));
        var target = firstInDecade.get(date);
        link.hidden = !target;
        if (date === activeDecade) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
        if (target) {
          rows.forEach(function (row) {
            if (row.element.id === "decade-" + date && row.element !== target) row.element.removeAttribute("id");
          });
          target.id = "decade-" + date;
          target.tabIndex = -1;
        }
      });
      var noun = isTimeline ? (shown === 1 ? "event" : "events") : (shown === 1 ? "record" : "records");
      count.textContent = shown ? shown + " " + noun + " shown" +
        (activeDecade !== null ? " · " + activeDecade + "s" : "") + "." :
        "No " + noun + " match. Try another search or clear filters.";
    }

    Array.from(new Set(rows.map(function (row) { return row.decade; }).filter(function (date) { return date !== null; })))
      .sort(function (a, b) { return a - b; })
      .forEach(function (date) {
        var link = document.createElement("a");
        link.href = "#decade-" + date;
        link.textContent = date + "s";
        link.setAttribute("data-decade", date);
        link.addEventListener("click", function () {
          if (!isTimeline) {
            activeDecade = date;
            render();
          }
        });
        jumps.appendChild(link);
      });
    input.addEventListener("input", function () { activeDecade = null; render(); });
    field.addEventListener("change", function () { activeDecade = null; render(); });
    controls.querySelector("[data-catalog-reset]").addEventListener("click", function () {
      input.value = "";
      field.value = "all";
      activeDecade = null;
      render();
      if (location.hash.indexOf("#decade-") === 0) history.replaceState(null, "", location.pathname + location.search);
      input.focus();
    });
    controls.hidden = false;
    render();
    if (/^#decade-\d{4}$/.test(location.hash)) {
      var initialTarget = document.getElementById(location.hash.slice(1));
      if (initialTarget) {
        if (!isTimeline) {
          activeDecade = Number(location.hash.slice(8));
          render();
        }
        initialTarget.scrollIntoView();
      }
    }
  });

  /* ---------- Small reusable SVGs (document frame / place pin) ---------- */
  function docFrameSVG() {
    return (
      '<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="presentation">' +
      '<rect width="320" height="180" fill="#1b1712"/>' +
      '<rect x="24" y="24" width="120" height="132" fill="none" stroke="#a9812f" stroke-width="1.5" opacity="0.55"/>' +
      '<line x1="40" y1="52" x2="128" y2="52" stroke="#d8b466" stroke-width="1.5" opacity="0.7"/>' +
      '<line x1="40" y1="68" x2="128" y2="68" stroke="#8c8272" stroke-width="1" opacity="0.55"/>' +
      '<line x1="40" y1="82" x2="112" y2="82" stroke="#8c8272" stroke-width="1" opacity="0.55"/>' +
      '<line x1="40" y1="96" x2="120" y2="96" stroke="#8c8272" stroke-width="1" opacity="0.55"/>' +
      '<circle cx="230" cy="90" r="46" fill="none" stroke="#a9812f" stroke-width="1.5" opacity="0.5"/>' +
      '<path d="M230 66v48M206 90h48" stroke="#d8b466" stroke-width="1.5" opacity="0.6"/>' +
      "</svg>"
    );
  }

  function placePinSVGSmall() {
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M12 2C8 2 5 5 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-4-3-7-7-7z" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="9" r="2.4" stroke="currentColor" stroke-width="1.5"/></svg>';
  }

  /* ---------- Source drawer ---------- */
  var scrim, drawer, lastFocused;

  function ensureDrawer() {
    if (drawer) return;
    scrim = document.createElement("div");
    scrim.className = "h-drawer-scrim";
    drawer = document.createElement("div");
    drawer.className = "h-drawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-label", "Sources");
    drawer.innerHTML =
      '<div class="h-drawer-head"><h3>Sources</h3><button type="button" class="h-drawer-close" aria-label="Close sources">&times;</button></div>' +
      '<div class="h-drawer-body"></div>';
    document.body.appendChild(scrim);
    document.body.appendChild(drawer);
    scrim.addEventListener("click", closeDrawer);
    drawer.querySelector(".h-drawer-close").addEventListener("click", closeDrawer);
  }

  function openDrawer(sourceIds, triggerEl) {
    ensureDrawer();
    lastFocused = triggerEl || document.activeElement;
    var body = drawer.querySelector(".h-drawer-body");
    body.innerHTML = sourceIds
      .map(function (id) {
        var s = D.sources[id];
        if (!s) return "";
        return (
          '<div class="h-source-item">' +
          '<p class="h-source-item-title">' + s.title + "</p>" +
          '<p class="h-source-item-note">' + s.note + "</p>" +
          statusBadgeHTML(s.status) +
          "</div>"
        );
      })
      .join("") || '<p class="h-source-item-note">No sources on file yet for this item.</p>';
    scrim.classList.add("open");
    drawer.classList.add("open");
    document.body.classList.add("h-lock");
    drawer.querySelector(".h-drawer-close").focus();
    document.addEventListener("keydown", onDrawerKeydown);
  }

  function closeDrawer() {
    if (!drawer) return;
    scrim.classList.remove("open");
    drawer.classList.remove("open");
    document.body.classList.remove("h-lock");
    document.removeEventListener("keydown", onDrawerKeydown);
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  function onDrawerKeydown(e) {
    if (e.key === "Escape") closeDrawer();
  }

  document.querySelectorAll("[data-sources]").forEach(function (btn) {
    var ids = btn.getAttribute("data-sources").split(",").map(function (s) { return s.trim(); });
    btn.addEventListener("click", function () { openDrawer(ids, btn); });
  });

  /* ---------- Document viewer ---------- */
  var viewerEl, viewerLastFocused;

  function ensureViewer() {
    if (viewerEl) return;
    viewerEl = document.createElement("div");
    viewerEl.className = "h-viewer";
    viewerEl.setAttribute("role", "dialog");
    viewerEl.setAttribute("aria-modal", "true");
    viewerEl.innerHTML =
      '<div class="h-viewer-bar"><h3></h3><button type="button" class="h-viewer-close" aria-label="Close record">&times;</button></div>' +
      '<div class="h-viewer-body"><div class="h-viewer-inner"></div></div>';
    document.body.appendChild(viewerEl);
    viewerEl.querySelector(".h-viewer-close").addEventListener("click", closeViewer);
    viewerEl.addEventListener("keydown", function (e) { if (e.key === "Escape") closeViewer(); });
  }

  function openViewer(recordId, triggerEl) {
    var rec = D.archive[recordId];
    if (!rec) return;
    ensureViewer();
    viewerLastFocused = triggerEl || document.activeElement;
    viewerEl.querySelector(".h-viewer-bar h3").textContent = rec.title;

    var peopleHTML = rec.people.map(function (pid) {
      var p = D.people[pid];
      return p ? '<a href="/history/people/' + pid + '/" class="h-link" style="display:inline-block;margin-right:1rem;">' + p.name + "</a>" : "";
    }).join("");

    var sourceIds = D.eventSources[recordId] || [];
    var sourcesHTML = sourceIds.map(function (id) {
      var s = D.sources[id];
      return s ? '<p style="margin:0 0 0.6rem;">' + s.title + "</p>" : "";
    }).join("") || "<p>Source citation still being completed.</p>";

    var imageHTML = rec.image ?
      '<div class="h-viewer-image"><img src="' + rec.image.src + '" alt="' + rec.image.alt + '" loading="lazy"></div>' +
      '<p class="h-viewer-image-credit">' + rec.image.credit + "</p>" :
      '<div class="h-viewer-noimage">' +
      '<svg viewBox="0 0 40 40" fill="none"><rect x="5" y="4" width="30" height="32" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M11 13h18M11 20h18M11 27h11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
      "<p>" + (rec.pendingNote || "No digital scan on file yet &mdash; the details below are drawn from family research notes.") + "</p>" +
      "</div>";

    viewerEl.querySelector(".h-viewer-inner").innerHTML =
      imageHTML +
      '<div class="h-viewer-tabs" role="tablist">' +
      '<button type="button" class="h-viewer-tab" role="tab" aria-selected="true" data-tab="transcript">Transcription</button>' +
      '<button type="button" class="h-viewer-tab" role="tab" aria-selected="false" data-tab="sources">Sources</button>' +
      "</div>" +
      '<div class="h-viewer-panel active" data-panel="transcript">' +
      "<h4>What this record shows</h4><p>" + rec.transcription + "</p>" +
      "<h4>Associated people</h4><p>" + (peopleHTML || "None on file.") + "</p>" +
      "</div>" +
      '<div class="h-viewer-panel" data-panel="sources">' +
      "<h4>Sources</h4>" + sourcesHTML +
      "</div>";

    viewerEl.querySelectorAll(".h-viewer-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        viewerEl.querySelectorAll(".h-viewer-tab").forEach(function (t) { t.setAttribute("aria-selected", "false"); });
        viewerEl.querySelectorAll(".h-viewer-panel").forEach(function (p) { p.classList.remove("active"); });
        tab.setAttribute("aria-selected", "true");
        viewerEl.querySelector('.h-viewer-panel[data-panel="' + tab.getAttribute("data-tab") + '"]').classList.add("active");
      });
    });

    viewerEl.classList.add("open");
    document.body.classList.add("h-lock");
    viewerEl.querySelector(".h-viewer-close").focus();
  }

  function closeViewer() {
    if (!viewerEl) return;
    viewerEl.classList.remove("open");
    document.body.classList.remove("h-lock");
    if (viewerLastFocused && typeof viewerLastFocused.focus === "function") viewerLastFocused.focus();
  }

  document.querySelectorAll("[data-viewer]").forEach(function (btn) {
    btn.addEventListener("click", function () { openViewer(btn.getAttribute("data-viewer"), btn); });
  });

  window.HistoryUI = { statusBadgeHTML: statusBadgeHTML, docFrameSVG: docFrameSVG, openDrawer: openDrawer, openViewer: openViewer };
})();
