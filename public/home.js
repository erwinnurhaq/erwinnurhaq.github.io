// erwww.in — home page console: deck mode, canvas field, custom cursor.
// External file (CSP blocks inline scripts). No dependencies, no build step.
(function () {
  "use strict";

  var root = document.documentElement;
  var body = document.body;
  if (!root || !body) return;

  var scenes = Array.prototype.slice.call(document.querySelectorAll(".scene[data-scene]"));
  var menuItems = Array.prototype.slice.call(document.querySelectorAll(".scenemenu-item[data-goto]"));
  var sceneMenu = document.getElementById("scenemenu");
  var sceneMenuMark = sceneMenu ? sceneMenu.querySelector(".scenemenu-mark") : null;
  var stage = document.getElementById("stage");
  var progress = document.getElementById("progress");
  var deckCount = document.querySelector(".deck-count");
  var fieldCanvas = document.getElementById("field");
  var wipeEl = document.getElementById("wipe");

  var reduceMq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var fineMq = window.matchMedia ? window.matchMedia("(pointer: fine)") : { matches: false };

  if (wipeEl && reduceMq && reduceMq.matches) {
    if (wipeEl.parentNode) wipeEl.parentNode.removeChild(wipeEl);
    wipeEl = null;
  }

  var isDeck = false;
  var current = 0;
  var transitioning = false;
  var transitionTimer = 0;
  var leavingScene = null;
  var wheelAcc = 0;
  var activeNum = null;
  var activeMeta = null;
  var rafId = 0;
  var running = false;
  var lastFrameTs = 0;
  var fieldStride = 1;
  var fieldFrames = 0;
  var fieldSlowRun = 0;
  var fieldFastRun = 0;
  var fieldEma = 16;
  var fieldStartTs = 0;
  var lastDrawTs = 0;

  var flowIndex = 0;
  var flowObserver = null;

  var TR = 700;
  var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };

  function clamp(n, a, b) { return n < a ? a : n > b ? b : n; }

  function setInert(el, on) {
    if (!el) return;
    try { el.inert = !!on; } catch (e) {}
    if (on) el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  }

  // ------------------------------------------------------------
  // 1. Mode gate
  // ------------------------------------------------------------
  function deckEligible() {
    if (!scenes.length) return false;
    var w = window.innerWidth || root.clientWidth || 0;
    var h = window.innerHeight || root.clientHeight || 0;
    var fine = !!(fineMq && fineMq.matches);
    var reduce = !!(reduceMq && reduceMq.matches);
    return (fine || w >= 1024) && w >= 1024 && h >= 700 && !reduce;
  }
  function flowFieldEligible() {
    if (isDeck) return false;
    if (!scenes.length) return false;
    if (reduceMq && reduceMq.matches) return false;
    var w = window.innerWidth || root.clientWidth || 0;
    var h = window.innerHeight || root.clientHeight || 0;
    return w > 0 && w <= 1023 && h >= 320;
  }
  function fieldOn() { return isDeck || flowFieldEligible(); }

  function syncField() {
    if (fieldOn()) {
      ensureCanvas();
      if (!isDeck) ensureFlowObserver();
      startLoop();
    } else {
      stopLoop();
      if (ctx) clearCanvas();
    }
  }

  var resizeRaf = 0;
  var resizeTimer = 0;
  function evaluateMode() {
    var on = deckEligible();
    if (on !== isDeck) setDeck(on);
    syncField();
  }
  function onReduceChange() {
    if (reduceMq && reduceMq.matches) {
      if (wipeEl && wipeEl.parentNode) wipeEl.parentNode.removeChild(wipeEl);
      wipeEl = null;
    }
    evaluateMode();
    syncField();
  }
  function onResize() {
    if (!resizeRaf) {
      resizeRaf = requestAnimationFrame(function () {
        resizeRaf = 0;
        evaluateMode();
        if (isDeck) positionMenuMark();
      });
    }
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (fieldOn()) resizeCanvas();
      if (isDeck) positionMenuMark();
    }, 140);
  }
  window.addEventListener("resize", onResize, { passive: true });
  if (reduceMq && reduceMq.addEventListener) reduceMq.addEventListener("change", onReduceChange);
  else if (reduceMq && reduceMq.addListener) reduceMq.addListener(onReduceChange);
  if (fineMq && fineMq.addEventListener) {
    fineMq.addEventListener("change", function () {
      evaluateMode();
      if (isDeck) {
        if (fineMq.matches) mountCursor();
        else unmountCursor();
      }
    });
  }

  function setDeck(on) {
    if (on === isDeck) return;
    isDeck = !!on;
    if (isDeck) {
      root.classList.add("is-deck");
      var start = sceneIndexFromHash();
      if (start < 0) start = 0;
      clearTimeout(transitionTimer);
      transitioning = false;
      wheelAcc = 0;
      for (var i = 0; i < scenes.length; i++) {
        scenes[i].classList.remove("is-active", "is-leaving");
        setInert(scenes[i], true);
        setChildStagger(scenes[i]);
      }
      goTo(start, { force: true, initial: true });
      positionMenuMark();
      if (fineMq.matches && !(reduceMq && reduceMq.matches)) mountCursor();
      ensureCanvas();
      startLoop();
    } else {
      exitDeck();
    }
  }

  function exitDeck() {
    root.classList.remove("is-deck");
    clearTimeout(transitionTimer);
    transitioning = false;
    leavingScene = null;
    wheelAcc = 0;
    stopLoop();
    unmountCursor();
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (progress) progress.style.transform = "scaleX(0)";
    try { delete body.dataset.scene; } catch (e) { body.removeAttribute("data-scene"); }
    activeNum = null;
    activeMeta = null;
    pointerSeen = false;
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i];
      s.classList.remove("is-active", "is-leaving");
      setInert(s, false);
      var n = s.querySelector(".scene-num");
      var m = s.querySelector(".scene-meta");
      if (n) n.style.transform = "";
      if (m) m.style.transform = "";
    }
    if (ctx) clearCanvas();
  }

  // ------------------------------------------------------------
  // 2. Scene state machine
  // ------------------------------------------------------------
  function positionMenuMark() {
    if (!isDeck || !sceneMenu || !sceneMenuMark) return;
    var activeBtn = sceneMenu.querySelector('.scenemenu-item[aria-current="true"]');
    if (!activeBtn && menuItems[current]) activeBtn = menuItems[current];
    if (!activeBtn) return;
    sceneMenuMark.style.width = activeBtn.offsetWidth + "px";
    sceneMenuMark.style.transform = "translateX(" + activeBtn.offsetLeft + "px)";
  }

  function setChildStagger(scene) {
    var b = scene.querySelector(".scene-body");
    if (!b) return;
    var kids = b.children;
    for (var i = 0; i < kids.length; i++) {
      if (!kids[i].getAttribute("data-ci-set")) {
        kids[i].style.setProperty("--ci", String(i));
        kids[i].setAttribute("data-ci-set", "1");
      }
    }
  }

  function splitHeading(heading) {
    if (!heading || heading.getAttribute("data-split") === "1") return;
    var label = (heading.textContent || "").replace(/\s+/g, " ").trim();
    if (label) heading.setAttribute("aria-label", label);
    var charIndex = 0;

    function splitNode(node) {
      if (node.nodeType === 3) {
        var text = node.nodeValue || "";
        if (!text) return null;
        var frag = document.createDocumentFragment();
        var parts = text.split(/(\s+)/);
        for (var p = 0; p < parts.length; p++) {
          var part = parts[p];
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            var word = document.createElement("span");
            word.className = "word";
            word.setAttribute("aria-hidden", "true");
            for (var k = 0; k < part.length; k++) {
              var ch = document.createElement("span");
              ch.className = "ch";
              ch.setAttribute("aria-hidden", "true");
              ch.textContent = part.charAt(k);
              ch.style.setProperty("--i", String(charIndex));
              charIndex++;
              word.appendChild(ch);
            }
            frag.appendChild(word);
          }
        }
        return frag;
      }
      if (node.nodeType === 1) {
        var el = node.cloneNode(false);
        el.setAttribute("aria-hidden", "true");
        var child = node.firstChild;
        while (child) {
          var nxt = child.nextSibling;
          var res = splitNode(child);
          if (res) el.appendChild(res);
          child = nxt;
        }
        return el;
      }
      return null;
    }

    var frag = document.createDocumentFragment();
    var child = heading.firstChild;
    while (child) {
      var nxt = child.nextSibling;
      var res = splitNode(child);
      if (res) frag.appendChild(res);
      child = nxt;
    }
    while (heading.firstChild) heading.removeChild(heading.firstChild);
    heading.appendChild(frag);
    heading.setAttribute("data-split", "1");
  }

  function sceneIndexFromHash() {
    var h = (window.location.hash || "").replace(/^#/, "");
    if (!h) return -1;
    for (var i = 0; i < scenes.length; i++) {
      if (scenes[i].id === h) return i;
    }
    return -1;
  }

  function triggerWipe() {
    if (!wipeEl || (reduceMq && reduceMq.matches)) return;
    wipeEl.classList.remove("is-wiping");
    void wipeEl.offsetWidth;
    wipeEl.classList.add("is-wiping");
  }

  function goTo(index, opts) {
    if (!scenes.length) return;
    opts = opts || {};
    var force = !!opts.force;
    index = clamp(index | 0, 0, scenes.length - 1);
    if (force) {
      if (transitioning) { transitioning = false; clearTimeout(transitionTimer); }
    } else if (transitioning) {
      return;
    }
    var next = scenes[index];
    if (!next) return;
    var prev = scenes[current];
    var prevWasActive = !!(prev && prev.classList.contains("is-active"));
    if (!force && prevWasActive && index === current) return;

    if (leavingScene) {
      leavingScene.classList.remove("is-leaving");
      setInert(leavingScene, true);
      leavingScene = null;
    }

    if (prev && prev !== next && prevWasActive) {
      prev.classList.remove("is-active");
      prev.classList.add("is-leaving");
      setInert(prev, true);
      leavingScene = prev;
    } else if (prev && prev !== next) {
      prev.classList.remove("is-active");
      setInert(prev, true);
    }

    next.classList.remove("is-leaving");
    next.classList.add("is-active");
    setInert(next, false);

    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i];
      if (s !== next && s !== leavingScene) {
        s.classList.remove("is-active", "is-leaving");
        setInert(s, true);
      }
    }

    current = index;
    body.dataset.scene = String(index + 1);
    activeNum = next.querySelector(".scene-num");
    activeMeta = next.querySelector(".scene-meta");
    setChildStagger(next);
    splitHeading(next.querySelector("h1, h2"));

    for (var t = 0; t < menuItems.length; t++) {
      var item = menuItems[t];
      var n = parseInt(item.getAttribute("data-goto"), 10);
      if (n === index + 1) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
    }
    positionMenuMark();
    if (progress) progress.style.transform = "scaleX(" + ((index + 1) / scenes.length) + ")";
    if (deckCount) deckCount.textContent = pad2(index + 1) + " / " + pad2(scenes.length);

    if (next.id) {
      try { window.history.replaceState(null, "", "#" + next.id); } catch (e) {}
    }
    triggerWipe();

    if (!opts.initial) {
      transitioning = true;
      clearTimeout(transitionTimer);
      transitionTimer = setTimeout(function () {
        transitioning = false;
        wheelAcc = 0;
        if (leavingScene) {
          leavingScene.classList.remove("is-leaving");
          setInert(leavingScene, true);
          leavingScene = null;
        }
      }, TR);
    } else {
      transitioning = false;
    }
  }

  // ------------------------------------------------------------
  // 3. Navigation
  // ------------------------------------------------------------
  function stepScene(dir) {
    if (!isDeck || !scenes.length) return;
    var target = clamp(current + dir, 0, scenes.length - 1);
    if (target !== current) goTo(target, { source: "key" });
  }

  function onWheel(ev) {
    if (!isDeck) return;
    if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
    if (transitioning) { wheelAcc = 0; return; }
    var dy = ev.deltaY;
    if (ev.deltaMode === 1) dy *= 16;
    else if (ev.deltaMode === 2) dy *= (window.innerHeight || 800);
    wheelAcc += dy;
    if (Math.abs(wheelAcc) >= 40) {
      var dir = wheelAcc > 0 ? 1 : -1;
      wheelAcc = 0;
      var target = clamp(current + dir, 0, scenes.length - 1);
      if (target !== current) goTo(target, { source: "wheel" });
    }
  }
  window.addEventListener("wheel", onWheel, { passive: true });

  function onKeydown(ev) {
    if (!isDeck) return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.shiftKey) return;
    var t = ev.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    var key = ev.key;
    if (key === " " || key === "Spacebar" || key === "Space") {
      if (t && (t.tagName === "BUTTON" || t.tagName === "A")) return;
      ev.preventDefault();
      stepScene(1);
      return;
    }
    if (key === "ArrowDown" || key === "ArrowRight" || key === "PageDown") {
      ev.preventDefault(); stepScene(1); return;
    }
    if (key === "ArrowUp" || key === "ArrowLeft" || key === "PageUp") {
      ev.preventDefault(); stepScene(-1); return;
    }
    if (key === "Home") { ev.preventDefault(); goTo(0, { source: "key" }); return; }
    if (key === "End") { ev.preventDefault(); goTo(scenes.length - 1, { source: "key" }); return; }
    if (key && key.length === 1 && key >= "1" && key <= "9") {
      var n = parseInt(key, 10);
      if (n >= 1 && n <= scenes.length) { ev.preventDefault(); goTo(n - 1, { source: "key" }); }
    }
  }
  window.addEventListener("keydown", onKeydown);

  function onMenuItemClick(ev) {
    var item = ev.currentTarget;
    var n = parseInt(item.getAttribute("data-goto"), 10);
    var idx = n - 1;
    if (idx < 0 || idx >= scenes.length) return;
    if (isDeck) {
      goTo(idx, { source: "menu" });
    } else {
      var s = scenes[idx];
      if (s && s.scrollIntoView) {
        try { s.scrollIntoView({ behavior: (reduceMq && reduceMq.matches) ? "auto" : "smooth", block: "start" }); }
        catch (e) { s.scrollIntoView(); }
      }
    }
  }
  for (var mi = 0; mi < menuItems.length; mi++) menuItems[mi].addEventListener("click", onMenuItemClick);

  window.addEventListener("hashchange", function () {
    if (!isDeck) return;
    var idx = sceneIndexFromHash();
    if (idx >= 0) goTo(idx, { source: "hash" });
  });

  // ------------------------------------------------------------
  // 4 + 5. Canvas field, pointer parallax, custom cursor
  // ------------------------------------------------------------
  var SPREAD = 1.35;
  var NEAR = 1.55;
  var FAR = 26;
  var MID_Z = 8;
  var ALPHA_MAX = 0.58;
  var FLOW_ALPHA_SCALE = 0.5; // scales field alpha in flow mode (mobile) only
  var BUCKET_LEVELS = [
    ALPHA_MAX * 1 / 6,
    ALPHA_MAX * 2 / 6,
    ALPHA_MAX * 3 / 6,
    ALPHA_MAX * 4 / 6,
    ALPHA_MAX * 5 / 6,
    ALPHA_MAX
  ];
  var PARAM_KEYS = ["pitch", "amp", "fx", "fz", "flow", "wave", "wvx", "wvz", "wvt", "quant", "funnel", "camY"];
  var CONFIGS = [
    { pitch: 0.18, amp: 0.20, fx: 1.15, fz: 0.55, flow: 0.55, wave: 0.62, wvx: 0.18, wvz: 0.60, wvt: 1.05, quant: 0, funnel: 0, camY: 1.02 },
    { pitch: 0.12, amp: 0.055, fx: 1.50, fz: 0.90, flow: 0.25, wave: 0.28, wvx: 0.05, wvz: 0.45, wvt: 0.55, quant: 0, funnel: 0, camY: 0.96 },
    { pitch: 0.33, amp: 0.44, fx: 1.35, fz: 0.50, flow: 1.15, wave: 0.90, wvx: 0.25, wvz: 0.82, wvt: 1.90, quant: 0, funnel: 0, camY: 1.12 },
    { pitch: 0.20, amp: 0.26, fx: 0.75, fz: 0.40, flow: 0.75, wave: 1.55, wvx: 2.40, wvz: 0.16, wvt: 2.30, quant: 0, funnel: 0, camY: 1.02 },
    { pitch: 0.16, amp: 0.20, fx: 1.00, fz: 0.80, flow: 0.35, wave: 0.40, wvx: 0.10, wvz: 0.50, wvt: 0.70, quant: 0.075, funnel: 0, camY: 1.00 },
    { pitch: 0.22, amp: 0.18, fx: 1.10, fz: 0.60, flow: 0.65, wave: 0.55, wvx: 0.15, wvz: 0.55, wvt: 1.00, quant: 0, funnel: 0.55, camY: 1.05 }
  ];
  var cur = {};
  (function () {
    var src = CONFIGS[0];
    for (var i = 0; i < PARAM_KEYS.length; i++) cur[PARAM_KEYS[i]] = src[PARAM_KEYS[i]];
  })();

  var ctx = null;
  var cw = 0, ch = 0, dpr = 1, cols = 0, rows = 0, count = 0;
  var baseX = null, baseZ = null, anchorX = null, anchorZ = null, heights = null;
  var projX = null, projY = null, projOk = null;
  var buckets = [null, null, null, null, null, null];
  var bucketCounts = new Int32Array(6);
  var bucketCap = 0;
  var halved = false;
  var ink = "#0d0d0d";
  var fieldTime = 0;
  var frameSum = 0, frameSamples = 0;

  var ripples = [
    { x: 0, z: 0, born: -1, amp: 0 },
    { x: 0, z: 0, born: -1, amp: 0 },
    { x: 0, z: 0, born: -1, amp: 0 },
    { x: 0, z: 0, born: -1, amp: 0 }
  ];

  var pointerSeen = false;
  var pointerClientX = -100, pointerClientY = -100;
  var ptrTargetX = 0, ptrTargetY = 0;
  var ptrCurX = 0, ptrCurY = 0;
  var lastRippleX = 0, lastRippleY = 0;
  var haveLastRipple = false;

  var cursorEl = null, cursorLabelEl = null;
  var cursorX = -100, cursorY = -100;
  var lastHoverEl = null;

  function readInk() {
    try {
      var v = window.getComputedStyle(body).getPropertyValue("--ink");
      v = v ? v.trim() : "";
      if (v) ink = v;
    } catch (e) {}
  }
  readInk();

  if (window.MutationObserver) {
    var inkTimer = 0;
    var mo = new MutationObserver(function () {
      clearTimeout(inkTimer);
      inkTimer = setTimeout(readInk, 100);
    });
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  }

  function ensureBuckets(needed) {
    if (buckets[0] && bucketCap >= needed) return;
    bucketCap = Math.max(needed, 64);
    for (var b = 0; b < 6; b++) buckets[b] = new Float32Array(bucketCap * 3);
  }

  function buildGrid() {
    if (!cw || !ch) return;
    var target = 3200;
    var aspect = cw / Math.max(1, ch);
    var r = Math.max(20, Math.round(Math.sqrt(target / Math.max(0.4, aspect))));
    var c = Math.max(24, Math.round(r * Math.max(0.4, aspect)));
    if (halved) c = Math.max(12, Math.floor(c / 2));
    cols = c;
    rows = r;
    count = cols * rows;
    ensureBuckets(count);
    baseX = new Float32Array(count);
    baseZ = new Float32Array(count);
    anchorX = new Float32Array(count);
    anchorZ = new Float32Array(count);
    heights = new Float32Array(count);
    projX = new Float32Array(count);
    projY = new Float32Array(count);
    projOk = new Uint8Array(count);
    var i = 0;
    for (var rz = 0; rz < rows; rz++) {
      var v = rows > 1 ? rz / (rows - 1) : 0;
      var z = NEAR + v * (FAR - NEAR);
      for (var cxI = 0; cxI < cols; cxI++) {
        var u = cols > 1 ? cxI / (cols - 1) : 0.5;
        baseX[i] = u * 2 - 1;
        baseZ[i] = z;
        i++;
      }
    }
  }

  function resizeCanvas() {
    if (!fieldCanvas || !ctx) return;
    var w = window.innerWidth || root.clientWidth || 1024;
    var h = window.innerHeight || root.clientHeight || 700;
    cw = w;
    ch = h;
    var maxPx = 3000000; // backing-store pixel budget (~3M)
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var area = Math.max(1, w * h);
    if (area * ratio * ratio > maxPx) {
      ratio = Math.max(1, Math.sqrt(maxPx / area));
    }
    dpr = ratio;
    fieldCanvas.width = Math.max(1, Math.round(w * dpr));
    fieldCanvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    buildGrid();
  }

  function ensureCanvas() {
    if (!fieldCanvas) return;
    var tierChanged = false;
    if (!isDeck && !halved) {
      halved = true;
      tierChanged = true;
    }
    if (!ctx) {
      if (!fieldCanvas.getContext) return;
      try { ctx = fieldCanvas.getContext("2d"); } catch (e) { ctx = null; }
      if (!ctx) return;
      readInk();
      resizeCanvas();
    } else if (tierChanged || !cols || cw !== (window.innerWidth || cw) || ch !== (window.innerHeight || ch)) {
      resizeCanvas();
    }
  }

  function seedFlowIndex() {
    var fromHash = sceneIndexFromHash();
    if (fromHash >= 0) {
      flowIndex = fromHash;
      return;
    }
    flowIndex = 0;
    var mid = (window.innerHeight || root.clientHeight || 0) * 0.5;
    for (var i = 0; i < scenes.length; i++) {
      var rect = scenes[i].getBoundingClientRect();
      if (rect.top <= mid && rect.bottom >= mid) {
        flowIndex = i;
        return;
      }
    }
  }

  function ensureFlowObserver() {
    if (flowObserver || !window.IntersectionObserver || !scenes.length) return;
    seedFlowIndex();
    flowObserver = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        if (!entry.isIntersecting) continue;
        var idx = scenes.indexOf(entry.target);
        if (idx >= 0) flowIndex = idx;
      }
    }, { rootMargin: "-50% 0px -50% 0px", threshold: 0 });
    for (var j = 0; j < scenes.length; j++) flowObserver.observe(scenes[j]);
  }

  function clearCanvas() {
    if (!ctx || !cw || !ch) return;
    try { ctx.clearRect(0, 0, cw, ch); } catch (e) {}
  }

  function mountCursor() {
    if (cursorEl || !isDeck || !fineMq.matches || !!(reduceMq && reduceMq.matches)) return;
    cursorEl = document.createElement("div");
    cursorEl.className = "home-cursor";
    cursorEl.setAttribute("aria-hidden", "true");
    cursorLabelEl = document.createElement("span");
    cursorLabelEl.className = "home-cursor-label";
    cursorEl.appendChild(cursorLabelEl);
    cursorEl.style.transform = "translate3d(-100px, -100px, 0) translate(-50%, -50%)";
    body.appendChild(cursorEl);
    root.classList.add("hide-cursor");
    cursorX = pointerClientX;
    cursorY = pointerClientY;
  }

  function unmountCursor() {
    root.classList.remove("hide-cursor");
    if (cursorEl && cursorEl.parentNode) cursorEl.parentNode.removeChild(cursorEl);
    cursorEl = null;
    cursorLabelEl = null;
    lastHoverEl = null;
  }

  function updateCursorHover(target) {
    if (!cursorEl) return;
    var hit = null;
    if (target && target.closest) hit = target.closest("a, button, [data-cursor]");
    if (hit === lastHoverEl) return;
    lastHoverEl = hit;
    if (hit) {
      cursorEl.classList.add("is-hover");
      var label = hit.getAttribute("data-cursor") || "";
      if (label) {
        if (cursorLabelEl) cursorLabelEl.textContent = label;
        cursorEl.classList.add("has-label");
      } else {
        if (cursorLabelEl) cursorLabelEl.textContent = "";
        cursorEl.classList.remove("has-label");
      }
    } else {
      cursorEl.classList.remove("is-hover", "has-label");
      if (cursorLabelEl) cursorLabelEl.textContent = "";
    }
  }

  function spawnRippleAt(clientX, clientY) {
    if (!anchorX || !anchorZ || !projX || !projY || !projOk) return;
    var best = -1;
    var bestD = Infinity;
    for (var i = 0; i < count; i++) {
      if (!projOk[i]) continue;
      var dx = projX[i] - clientX;
      var dy = projY[i] - clientY;
      var d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best < 0) return;
    var slot = -1;
    var oldest = Infinity;
    for (var r = 0; r < ripples.length; r++) {
      var rip = ripples[r];
      var age = fieldTime - rip.born;
      if (rip.born < 0 || age > 2.6) { slot = r; break; }
      if (rip.born < oldest) { oldest = rip.born; slot = r; }
    }
    if (slot < 0) slot = 0;
    ripples[slot].x = anchorX[best];
    ripples[slot].z = anchorZ[best];
    ripples[slot].born = fieldTime;
    ripples[slot].amp = 0.34;
  }

  function onPointerMove(ev) {
    if (!fieldOn()) return;
    if (ev.pointerType === "touch") return;
    var w = window.innerWidth || cw || 1;
    var h = window.innerHeight || ch || 1;
    pointerClientX = ev.clientX;
    pointerClientY = ev.clientY;
    if (!pointerSeen) {
      pointerSeen = true;
      cursorX = pointerClientX;
      cursorY = pointerClientY;
      lastRippleX = pointerClientX;
      lastRippleY = pointerClientY;
      haveLastRipple = true;
    }
    ptrTargetX = clamp((ev.clientX / w) * 2 - 1, -1, 1);
    ptrTargetY = clamp((ev.clientY / h) * 2 - 1, -1, 1);
    updateCursorHover(ev.target);
    if (!haveLastRipple) {
      haveLastRipple = true;
      lastRippleX = ev.clientX;
      lastRippleY = ev.clientY;
    } else {
      var dx = ev.clientX - lastRippleX;
      var dy = ev.clientY - lastRippleY;
      if (dx * dx + dy * dy > 24 * 24) {
        lastRippleX = ev.clientX;
        lastRippleY = ev.clientY;
        spawnRippleAt(ev.clientX, ev.clientY);
      }
    }
  }
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  function drawField(t, dt) {
    if (!ctx) return;
    var aScale = isDeck ? 1 : FLOW_ALPHA_SCALE;
    var cfgIndex = clamp((isDeck ? current : flowIndex) | 0, 0, CONFIGS.length - 1);
    var target = CONFIGS[cfgIndex];
    var k = 1 - Math.pow(0.001, dt);
    for (var pk = 0; pk < PARAM_KEYS.length; pk++) {
      var key = PARAM_KEYS[pk];
      cur[key] += (target[key] - cur[key]) * k;
    }

    var w = cw, h = ch;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    var pitch = Math.min(cur.pitch, 0.26) + ptrCurY * 0.04;
    var cp = Math.cos(pitch);
    var sp = Math.sin(pitch);
    var yaw = -ptrCurX * 0.045;
    var cyw = Math.cos(yaw);
    var syw = Math.sin(yaw);
    var camY = cur.camY;
    var focal = h * 1.15;
    var cx = w * 0.5;
    var cy = h * 0.5;

    var horizonY = cy - focal * Math.tan(pitch);
    if (horizonY > -2 && horizonY < h + 2) {
      ctx.globalAlpha = 0.16 * aScale;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(w, horizonY);
      ctx.stroke();
    }

    ctx.fillStyle = ink;
    var amp = cur.amp, fx = cur.fx, fz = cur.fz, flow = cur.flow;
    var wvx = cur.wvx, wvz = cur.wvz, wvt = cur.wvt, wave = cur.wave;
    var quant = cur.quant, funnel = cur.funnel;
    var hasFunnel = funnel > 0.001;
    var hasQuant = quant > 0.001;
    var fadeFar = 1 / (FAR - NEAR);
    bucketCounts[0] = 0; bucketCounts[1] = 0; bucketCounts[2] = 0;
    bucketCounts[3] = 0; bucketCounts[4] = 0; bucketCounts[5] = 0;

    for (var i = 0; i < count; i++) {
      var nx = baseX[i];
      var z = baseZ[i];
      var x = nx * SPREAD;

      if (hasFunnel) {
        var dzc = z - MID_Z;
        var d2c = x * x + dzc * dzc;
        var dc = Math.sqrt(d2c);
        var pull = funnel * (0.30 + 0.16 * Math.sin(dc * 1.1 - t * 1.8));
        var fac = 1 - pull;
        if (fac < 0.15) fac = 0.15;
        x *= fac;
        z = MID_Z + dzc * fac;
      }

      anchorX[i] = x;
      anchorZ[i] = z;

      var y = (
        Math.sin(x * fx + t * flow * 0.75) * 0.5 +
        Math.sin(z * fz - t * flow * 0.45 + x * 0.85) * 0.3 +
        Math.sin((x + z) * 0.75 + t * flow * 0.35) * 0.2
      ) * amp;
      y += Math.sin(z * wvz + x * wvx - t * wvt) * amp * wave;

      for (var r = 0; r < 4; r++) {
        var rip = ripples[r];
        if (rip.born < 0) continue;
        var age = t - rip.born;
        if (age < 0 || age > 2.6) {
          if (age > 2.6) rip.born = -1;
          continue;
        }
        var rx = x - rip.x;
        var rz = (z - rip.z) * 0.55;
        var rd2 = rx * rx + rz * rz;
        if (rd2 < 9) {
          var rd = Math.sqrt(rd2);
          var decay = Math.exp(-age * 1.7);
          y += Math.exp(-rd2 * 0.9) * Math.cos(rd * 4 - age * 6) * decay * rip.amp;
        }
      }

      if (hasFunnel) {
        var fdz = z - MID_Z;
        y += funnel * 0.5 * Math.exp(-(x * x + fdz * fdz) * 0.08);
      }
      if (hasQuant) y = Math.round(y / quant) * quant;
      heights[i] = y;

      var x1 = x * cyw - z * syw;
      var z1 = x * syw + z * cyw;
      var dy = y - camY;
      var zc = z1 * cp - dy * sp;
      if (zc < 0.15) { projOk[i] = 0; continue; }
      var yc = dy * cp + z1 * sp;
      var scale = focal / zc;
      var sx = cx + x1 * scale;
      var sy = cy - yc * scale;
      projX[i] = sx;
      projY[i] = sy;
      projOk[i] = 1;

      if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;

      var depth = (z1 - NEAR) * fadeFar;
      if (depth < 0) depth = 0;
      else if (depth > 1) depth = 1;
      var aq = (depth - 0.44) / 0.36;
      var alpha = 0.12 + 0.50 * Math.exp(-aq * aq);
      if (alpha > ALPHA_MAX) alpha = ALPHA_MAX;
      if (alpha < 0.02) continue;
      var size = scale * 0.0052;
      if (size < 0.8) size = 0.8;
      else if (size > 2.1) size = 2.1;

      var half = size * 0.5;
      if (sx + half < 0 || sx - half > w || sy + half < 0 || sy - half > h) continue;
      var bi = Math.ceil((alpha / ALPHA_MAX) * 6);
      if (bi < 1) bi = 1;
      else if (bi > 6) bi = 6;
      bi -= 1;
      var arr = buckets[bi];
      var n = bucketCounts[bi];
      var off = n * 3;
      arr[off] = sx - half;
      arr[off + 1] = sy - half;
      arr[off + 2] = size;
      bucketCounts[bi] = n + 1;
    }

    for (var b = 0; b < 6; b++) {
      var bn = bucketCounts[b];
      if (!bn) continue;
      ctx.globalAlpha = BUCKET_LEVELS[b] * aScale;
      ctx.fillStyle = ink;
      ctx.beginPath();
      var barr = buckets[b];
      for (var j = 0; j < bn; j++) {
        var bo = j * 3;
        var bs = barr[bo + 2];
        ctx.rect(barr[bo], barr[bo + 1], bs, bs);
      }
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  function frame(now) {
    if (!running || !fieldOn()) return;
    if (document.hidden) { running = false; rafId = 0; return; }
    rafId = requestAnimationFrame(frame);

    var dtMs = 16;
    if (lastFrameTs) dtMs = now - lastFrameTs;
    lastFrameTs = now;
    var rawMs = dtMs;
    if (rawMs <= 0) rawMs = 16;
    if (rawMs > 200) rawMs = 200;
    if (dtMs <= 0) dtMs = 16;
    if (dtMs > 100) dtMs = 100;
    fieldTime = now / 1000;

    // pointer parallax lerps
    ptrCurX += (ptrTargetX - ptrCurX) * 0.08;
    ptrCurY += (ptrTargetY - ptrCurY) * 0.08;

    if (activeNum) {
      activeNum.style.transform =
        "translate3d(" + (-ptrCurX * 10).toFixed(2) + "px," + (-ptrCurY * 5).toFixed(2) + "px,0)";
    }
    if (activeMeta) {
      activeMeta.style.transform =
        "translate3d(" + (ptrCurX * 5).toFixed(2) + "px," + (ptrCurY * 3).toFixed(2) + "px,0)";
    }

    if (cursorEl && pointerSeen) {
      cursorX += (pointerClientX - cursorX) * 0.18;
      cursorY += (pointerClientY - cursorY) * 0.18;
      cursorEl.style.transform =
        "translate3d(" + cursorX.toFixed(2) + "px," + cursorY.toFixed(2) + "px,0) translate(-50%,-50%)";
    }

    // adaptive draw stride: drop canvas painting to every other rAF when the
    // browser cannot sustain ~60fps; promote back after sustained headroom.
    if (!fieldStartTs) fieldStartTs = now;
    fieldFrames++;
    fieldEma += (rawMs - fieldEma) * 0.08;
    if (now - fieldStartTs >= 800) {
      if (fieldStride === 1) {
        if (fieldEma > 20) {
          fieldSlowRun++;
          if (fieldSlowRun >= 30) {
            fieldStride = 2;
            fieldSlowRun = 0;
            fieldFastRun = 0;
          }
        } else {
          fieldSlowRun = 0;
        }
      } else {
        if (fieldEma < 16.5) {
          fieldFastRun++;
          if (fieldFastRun >= 240) {
            fieldStride = 1;
            fieldFastRun = 0;
            fieldSlowRun = 0;
          }
        } else {
          fieldFastRun = 0;
        }
      }
    }

    if (fieldStride === 1 || (fieldFrames & 1) === 0) {
      var drawDtMs = lastDrawTs ? now - lastDrawTs : dtMs;
      lastDrawTs = now;
      if (drawDtMs <= 0) drawDtMs = 16;
      if (drawDtMs > 200) drawDtMs = 200;
      drawField(fieldTime, drawDtMs / 1000);
    }

    // adaptive density: average frame time over ~45 frames
    if (ctx && dtMs < 80) {
      frameSum += dtMs;
      frameSamples++;
      if (frameSamples >= 45) {
        var avg = frameSum / frameSamples;
        frameSum = 0;
        frameSamples = 0;
        if (avg > 22 && !halved) {
          halved = true;
          buildGrid();
        }
      }
    }
  }

  function startLoop() {
    if (running || !fieldOn()) return;
    if (document.hidden) return;
    running = true;
    lastFrameTs = 0;
    frameSum = 0;
    frameSamples = 0;
    fieldFrames = 0;
    fieldSlowRun = 0;
    fieldFastRun = 0;
    fieldEma = 16;
    fieldStartTs = 0;
    lastDrawTs = 0;
    rafId = requestAnimationFrame(frame);
  }
  function stopLoop() {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      running = false;
    } else if (fieldOn()) {
      startLoop();
    }
  });

  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(function () {
      if (isDeck) positionMenuMark();
    });
  }
  window.addEventListener("load", function () {
    if (isDeck) positionMenuMark();
  });

  // Kick things off (script is deferred; DOM is ready).
  evaluateMode();
  syncField();
})();
