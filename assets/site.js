/* tanibergen.online — estelikter. */
(function () {
  "use strict";

  var doc = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && "IntersectionObserver" in window) doc.classList.add("motion");

  var PORTRAITS = [
    "previews/photos/me/d31bf371-c019-4ffc-9ce9-630375167175.webp",
    "previews/photos/me/IMG_5148_Original.webp",
    "previews/photos/me/IMG_9519.webp"
  ];

  // ---------- Data ----------

  var source = Array.isArray(window.TANIBERGEN_WORKS) ? window.TANIBERGEN_WORKS : [];
  var seen = Object.create(null);
  var works = source.filter(function (w) {
    if (!w || !w.file || seen[w.file]) return false;
    seen[w.file] = true;
    return true;
  });
  var meta = {};

  function ratio(file) {
    var m = meta[file];
    return m && m.width && m.height ? m.width / m.height : 2 / 3;
  }
  function small(file) { return "previews/" + file; }
  function large(file) { return "cut-previews/" + file; }
  function srcset(file) { return small(file) + " 960w, " + large(file) + " 1800w"; }
  function pad3(n) { return String(n).padStart(3, "0"); }
  function slug(file) { return file.replace(/^photos\//, "").replace(/\.webp$/i, "").replace("/", "-"); }

  // ---------- Elements ----------

  var sequenceEl = document.getElementById("sequence");
  var tableEl = document.getElementById("lighttable");
  var archiveEl = document.getElementById("archive");
  var modeButtons = Array.prototype.slice.call(document.querySelectorAll(".mode-btn"));
  var titleEl = document.getElementById("title");

  // ---------- Image element ----------

  var revealObserver = doc.classList.contains("motion")
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("in"); revealObserver.unobserve(e.target); }
        });
      }, { rootMargin: "0px 0px -4% 0px", threshold: 0.01 })
    : null;

  function photo(index, sizes, opts) {
    var w = works[index];
    var m = meta[w.file] || { width: 1280, height: 1920 };
    var b = document.createElement("button");
    b.type = "button";
    b.className = "ph";
    b.setAttribute("aria-label", "Open photograph " + pad3(index + 1));
    b.dataset.index = index;
    var img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    img.loading = opts && opts.eager ? "eager" : "lazy";
    img.draggable = false;
    img.width = m.width;
    img.height = m.height;
    if (opts && opts.thumb) {
      img.src = small(w.file);
    } else {
      img.sizes = sizes;
      img.srcset = srcset(w.file);
      img.src = large(w.file);
    }
    var done = function () { img.classList.add("is-loaded"); };
    img.addEventListener("load", done);
    img.addEventListener("error", done);
    if (img.complete && img.naturalWidth) done();
    b.appendChild(img);
    if (revealObserver && !(opts && opts.thumb)) revealObserver.observe(b);
    return b;
  }

  // ---------- Sequence ----------

  function buildSequence() {
    var groups = [];
    var byName = {};
    works.forEach(function (w, i) {
      if (i === 0) return; // opening self-portrait lives above
      var key = w.series || "Series";
      if (!byName[key]) { byName[key] = { name: key, items: [] }; groups.push(byName[key]); }
      byName[key].items.push(i);
    });

    var frag = document.createDocumentFragment();
    groups.forEach(function (g, gi) {
      var section = document.createElement("section");
      section.className = "chapter";
      section.setAttribute("aria-label", "Series " + (gi + 1));

      var head = document.createElement("header");
      head.className = "chapter-head";
      var no = document.createElement("h2");
      no.className = "chapter-no";
      no.textContent = String(gi + 1).padStart(2, "0");
      var count = document.createElement("span");
      count.className = "chapter-count";
      count.textContent = g.items.length + (g.items.length === 1 ? " frame" : " frames");
      head.appendChild(no);
      head.appendChild(count);
      section.appendChild(head);

      // Feature: the first landscape frame of the series, shown at full width.
      var featureAt = -1;
      for (var k = 0; k < g.items.length; k++) {
        if (ratio(works[g.items[k]].file) > 1.2) { featureAt = k; break; }
      }
      var rest = g.items.slice();
      if (featureAt > -1 && g.items.length > 3) {
        var fi = rest.splice(featureAt, 1)[0];
        var feature = document.createElement("div");
        feature.className = "feature";
        var fp = photo(fi, "100vw");
        fp.style.setProperty("--r", ratio(works[fi].file).toFixed(4));
        feature.appendChild(fp);
        section.appendChild(feature);
      }

      var sheet = document.createElement("div");
      sheet.className = "sheet" + (rest.length <= 4 ? " is-small" : "");
      rest.forEach(function (i) {
        sheet.appendChild(photo(i, "(max-width: 760px) 50vw, 33vw"));
      });
      section.appendChild(sheet);
      frag.appendChild(section);
    });
    sequenceEl.appendChild(frag);
  }

  // ---------- Index (light table, justified rows, never cropped) ----------

  var tableBuilt = false, tableRows = null, tableWidth = 0;

  function buildTable() {
    if (tableBuilt) return;
    tableBuilt = true;
    var head = document.createElement("header");
    head.className = "lt-head";
    var h = document.createElement("h2");
    h.textContent = "Index";
    var p = document.createElement("p");
    p.textContent = pad3(works.length) + " frames";
    head.appendChild(h);
    head.appendChild(p);
    tableEl.appendChild(head);
    tableRows = document.createElement("div");
    tableRows.className = "lt-rows";
    tableEl.appendChild(tableRows);
    tableEl._items = works.map(function (_, i) { return photo(i, null, { thumb: true }); });
    layoutTable(true);
  }

  function layoutTable(force) {
    if (!tableBuilt || tableEl.hidden) return;
    var width = tableRows.clientWidth;
    if (!width || (!force && Math.abs(width - tableWidth) < 1)) return;
    tableWidth = width;
    var gap = 6;
    var target = width < 600 ? 92 : width < 1100 ? 140 : 180;
    var items = tableEl._items;
    var frag = document.createDocumentFragment();
    var row = [], sum = 0;

    function flush(last) {
      if (!row.length) return;
      var free = width - gap * (row.length - 1);
      var h = last ? Math.min(target, free / sum) : free / sum;
      var r = document.createElement("div");
      r.className = "lt-row";
      row.forEach(function (it) {
        var w = Math.floor(it.r * h * 100) / 100;
        it.el.style.width = w + "px";
        it.el.style.height = Math.floor(h * 100) / 100 + "px";
        r.appendChild(it.el);
      });
      frag.appendChild(r);
      row = []; sum = 0;
    }

    items.forEach(function (el, i) {
      var r = ratio(works[i].file);
      row.push({ el: el, r: r });
      sum += r;
      if (sum * target + gap * (row.length - 1) >= width) flush(false);
    });
    flush(true);
    tableRows.textContent = "";
    tableRows.appendChild(frag);
  }

  // ---------- Mode switch ----------

  var mode = "sequence";
  function setMode(next, scroll) {
    if (next === mode) {
      if (scroll) archiveEl.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      return;
    }
    mode = next;
    modeButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === mode)); });
    try { localStorage.setItem("tanibergen-mode", mode); } catch (e) {}
    var apply = function () {
      sequenceEl.hidden = mode !== "sequence";
      tableEl.hidden = mode !== "index";
      if (mode === "index") { buildTable(); layoutTable(true); }
      if (scroll) {
        var first = (mode === "index" ? tableEl : sequenceEl).firstElementChild || archiveEl;
        var y = first.getBoundingClientRect().top + window.pageYOffset - (document.getElementById("bar").offsetHeight || 0) - 24;
        if (window.pageYOffset > y || scroll === "force") window.scrollTo(0, y);
      }
      archiveEl.classList.remove("is-switching");
    };
    if (reduceMotion || !scroll) { apply(); return; }
    archiveEl.classList.add("is-switching");
    setTimeout(apply, 220);
  }
  modeButtons.forEach(function (b) {
    b.addEventListener("click", function () { setMode(b.dataset.mode, "force"); });
  });

  // ---------- Title fit ----------

  function fitTitle() {
    if (!titleEl) return;
    var word = titleEl.querySelector(".title-word"), dot = titleEl.querySelector(".dot");
    var parent = titleEl.parentElement, cs = getComputedStyle(parent);
    var avail = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    titleEl.style.fontSize = "100px";
    var w = dot.getBoundingClientRect().right - word.getBoundingClientRect().left;
    if (w) titleEl.style.fontSize = Math.floor((avail / w) * 100 * 100) / 100 + "px";
  }

  // ---------- Viewer ----------

  var viewer = document.getElementById("viewer");
  var vImg = document.getElementById("viewer-img");
  var vClose = document.getElementById("viewer-close");
  var vPrev = document.getElementById("viewer-prev");
  var vNext = document.getElementById("viewer-next");
  var active = 0, lastFocus = null, savedY = 0, token = 0, swapTimer = 0;
  var preloaded = {};

  function preload(i) {
    var f = works[(i + works.length) % works.length].file;
    if (preloaded[f]) return;
    var im = new Image();
    im.decoding = "async";
    im.src = f;
    preloaded[f] = im;
  }

  function show(i, animate) {
    active = (i + works.length) % works.length;
    var file = works[active].file;
    var my = ++token;
    var put = function () {
      // Show the high-quality preview at once, then switch to the untouched original.
      vImg.src = large(file);
      vImg.alt = active === 0 ? "Self-portrait, Aizat Tanibergen" : "Photograph " + pad3(active + 1) + " by Aizat Tanibergen";
      var orig = preloaded[file] || new Image();
      preloaded[file] = orig;
      var swap = function () { if (my === token) vImg.src = file; };
      if (orig.complete && orig.naturalWidth) swap();
      else { orig.onload = swap; if (!orig.src) orig.src = file; }
      vImg.classList.remove("is-swapping");
      try { history.replaceState(null, "", "#" + slug(file)); } catch (e) {}
    };
    clearTimeout(swapTimer);
    if (animate && !reduceMotion) {
      vImg.classList.add("is-swapping");
      swapTimer = setTimeout(put, 160);
    } else put();
    preload(active + 1);
    preload(active - 1);
  }

  function lock() {
    savedY = window.pageYOffset;
    document.body.style.position = "fixed";
    document.body.style.top = -savedY + "px";
    document.body.style.left = "0";
    document.body.style.right = "0";
  }
  function unlock() {
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    var prev = doc.style.scrollBehavior;
    doc.style.scrollBehavior = "auto";
    window.scrollTo(0, savedY);
    doc.style.scrollBehavior = prev;
  }

  function open(i) {
    if (!works.length) return;
    if (!viewer.hidden) { show(i, true); return; }
    lastFocus = document.activeElement;
    lock();
    viewer.hidden = false;
    viewer.classList.remove("is-open");
    void viewer.offsetWidth;
    viewer.classList.add("is-open");
    show(i, false);
    vClose.focus({ preventScroll: true });
  }

  function close(byPointer) {
    if (viewer.hidden) return;
    token++;
    clearTimeout(swapTimer);
    viewer.hidden = true;
    viewer.classList.remove("is-open");
    viewer.style.removeProperty("--veil");
    vImg.style.removeProperty("--dx");
    vImg.style.removeProperty("--dy");
    vImg.classList.remove("is-swapping", "is-settling");
    vImg.removeAttribute("src");
    unlock();
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (lastFocus && lastFocus.focus) {
      lastFocus.focus({ preventScroll: true });
      if (byPointer && lastFocus.blur) lastFocus.blur();
    }
    lastFocus = null;
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".ph, #opening-photo");
    if (!t) return;
    var idx = t.id === "opening-photo" ? 0 : +t.dataset.index;
    open(idx);
  });
  vClose.addEventListener("click", function () { close(true); });
  vPrev.addEventListener("click", function () { if (!dragged) show(active - 1, true); });
  vNext.addEventListener("click", function () { if (!dragged) show(active + 1, true); });

  document.addEventListener("keydown", function (e) {
    if (viewer.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); close(false); }
    else if (e.key === "ArrowRight") { e.preventDefault(); show(active + 1, true); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); show(active - 1, true); }
    else if (e.key === "Tab") {
      // Keep focus inside the dialog.
      var f = [vClose, vPrev, vNext];
      var at = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  // Touch: follow the finger, swipe sideways to move, pull down to dismiss.
  var t0 = null, axis = null, dragged = false;
  viewer.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) { t0 = null; return; }
    t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    axis = null; dragged = false;
    vImg.classList.remove("is-settling");
  }, { passive: true });
  viewer.addEventListener("touchmove", function (e) {
    if (!t0 || e.touches.length !== 1) return;
    var dx = e.touches[0].clientX - t0.x, dy = e.touches[0].clientY - t0.y;
    if (!axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (!axis) return;
    dragged = true;
    if (axis === "x") vImg.style.setProperty("--dx", dx * 0.9 + "px");
    else if (dy > 0) {
      vImg.style.setProperty("--dy", dy + "px");
      viewer.style.setProperty("--veil", Math.max(0.25, 1 - dy / 500).toFixed(3));
    }
  }, { passive: true });
  viewer.addEventListener("touchend", function (e) {
    if (!t0) return;
    var p = e.changedTouches[0];
    var dx = p.clientX - t0.x, dy = p.clientY - t0.y;
    t0 = null;
    if (axis === "y" && dy > 110) { close(true); }
    else if (axis === "x" && Math.abs(dx) > 56) {
      vImg.style.removeProperty("--dx");
      show(active + (dx < 0 ? 1 : -1), true);
    } else {
      vImg.classList.add("is-settling");
      vImg.style.removeProperty("--dx");
      vImg.style.removeProperty("--dy");
      viewer.style.removeProperty("--veil");
    }
    setTimeout(function () { dragged = false; }, 0);
  });
  viewer.addEventListener("touchcancel", function () {
    t0 = null;
    vImg.style.removeProperty("--dx");
    vImg.style.removeProperty("--dy");
    viewer.style.removeProperty("--veil");
  });

  function openFromHash() {
    var h = (location.hash || "").slice(1);
    if (!/^\d+-\d+$/.test(h)) return;
    for (var i = 0; i < works.length; i++) if (slug(works[i].file) === h) { open(i); return; }
  }

  // ---------- About portrait ----------

  function setupAbout() {
    var img = document.getElementById("about-image");
    if (!img) return;
    img.src = PORTRAITS[Math.floor(Math.random() * PORTRAITS.length)];
    img.addEventListener("load", function () {
      img.width = img.naturalWidth;
      img.height = img.naturalHeight;
    });
  }

  // ---------- Boot ----------

  function boot() {
    var count = document.getElementById("opening-count");
    if (count) count.textContent = "001 — " + pad3(works.length);
    buildSequence();
    var stored = null;
    try { stored = localStorage.getItem("tanibergen-mode"); } catch (e) {}
    if (stored === "index") setMode("index", false);
    setupAbout();
    openFromHash();
    window.addEventListener("hashchange", function () { if (viewer.hidden) openFromHash(); });

    var rt = 0;
    window.addEventListener("resize", function () {
      cancelAnimationFrame(rt);
      rt = requestAnimationFrame(function () { fitTitle(); layoutTable(false); });
    });
  }

  fitTitle();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTitle);
  requestAnimationFrame(function () { document.body.classList.add("is-ready"); });

  fetch("previews/metadata.json", { cache: "force-cache" })
    .then(function (r) { return r.ok ? r.json() : {}; })
    .catch(function () { return {}; })
    .then(function (m) { meta = m || {}; boot(); });
})();
