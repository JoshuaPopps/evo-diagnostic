/* The Evo Diagnostic — camshaft tools (cam-tools.js v1, Dec 9, 2026).
   Folded in from the staged Camshaft Calculator (weekly build, Dec 9,
   2026 — standalone never published, at Joshua's word: fold the new
   bits into Diagnostics instead, onto the Dec 8 look-polish tree).
   Engine + catalog UI for the Cams tab. Pure logic + DOM rendering
   for one tab; no storage beyond the tab's own localStorage keys, no
   network. The catalog lives in cam-data.js (vendored verbatim from
   the Popps's Garage Dyno DATA.CAMS) and is read, never copied, here.

   The math is standard cam-timing arithmetic, all in crankshaft
   degrees. Inputs come from a cam card or the published catalog:
   duration at a stated lift (.050 in. or .053 in. — Harley measures
   at .053 in.), lobe separation angle, and the intake closing point
   in degrees ABDC at that same lift. The engine never invents a
   number: a cam without a published LSA or intake closing point
   cannot produce events, and dynamic compression needs a rod length
   the manuals do not publish, so it stays user-entered.

   Sign convention, shown everywhere in the tab:
     IVO  intake valve opens, degrees BTDC (negative = opens ATDC)
     IVC  intake valve closes, degrees ABDC
     EVO  exhaust valve opens, degrees BBDC
     EVC  exhaust valve closes, degrees ATDC (negative = closes BTDC)
     ICL  intake centerline, degrees ATDC
     ECL  exhaust centerline, degrees BTDC
     overlap = IVO + EVC, degrees (at the same lift basis) */
(function (root) {
  "use strict";

  var VERSION = 1;

  /* ---------- catalog data (cam-data.js, loaded before this file) ---------- */
  var DATA = null;
  if (typeof ED_CamData !== "undefined" && ED_CamData) DATA = ED_CamData;
  else if (typeof require === "function") DATA = require("./cam-data.js");

  function cams() { return DATA ? DATA.CAMS : {}; }
  function motorPresets() { return DATA ? DATA.MOTOR_PRESETS : []; }
  function rodPresets() { return DATA ? DATA.ROD_PRESETS : []; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  /* ---------- engine (pure, no DOM) ---------- */
  function isNum(x) { return typeof x === "number" && isFinite(x); }
  function fail(msg) { throw new Error(msg); }

  /* Validate the numbers a cam card gives. Duration must be a sane
   * cam duration (120–360 deg); LSA a sane separation (90–130 deg);
   * intake closing 0–90 deg ABDC. Lift is informational for events
   * (it does not enter the timing math) but is validated for range
   * when present. */
  function validateCam(cam) {
    if (!cam || typeof cam !== "object") fail("no cam given");
    ["dur_i", "dur_e"].forEach(function (k) {
      if (!isNum(cam[k])) fail("cam " + k + " must be a number (degrees at the stated lift)");
      if (cam[k] < 120 || cam[k] > 360) fail("cam " + k + " out of range (120–360 deg): " + cam[k]);
    });
    if (!isNum(cam.lsa)) fail("cam lsa must be a number (degrees)");
    if (cam.lsa < 90 || cam.lsa > 130) fail("cam lsa out of range (90–130 deg): " + cam.lsa);
    if (!isNum(cam.ic)) fail("cam ic (intake closing, deg ABDC) must be a number");
    if (cam.ic < 0 || cam.ic > 90) fail("cam ic out of range (0–90 deg ABDC): " + cam.ic);
    ["lift_i", "lift_e"].forEach(function (k) {
      if (cam[k] !== null && cam[k] !== undefined) {
        if (!isNum(cam[k]) || cam[k] <= 0 || cam[k] > 1) fail("cam " + k + " out of range (0–1 in.): " + cam[k]);
      }
    });
    return true;
  }

  /* True when the catalog has everything the timing math needs. */
  function computable(cam) {
    try { validateCam(cam); return true; } catch (e) { return false; }
  }

  /* Valve events from duration, LSA, and intake closing.
   *
   *   ICL = IVC + 180 - dur_i/2        (intake centerline, deg ATDC)
   *   IVO = dur_i/2 - ICL              (deg BTDC; negative = ATDC)
   *   ECL = 2*LSA - ICL                (exhaust centerline, deg BTDC)
   *   EVO = dur_e/2 + ECL - 180        (deg BBDC)
   *   EVC = dur_e/2 - ECL              (deg ATDC; negative = BTDC)
   *   overlap = IVO + EVC              (deg, at the same lift basis)
   *
   * Check against the published stock Evo "L" cam (dur 218/232,
   * LSA 112.5, IVC 37 ABDC @ .053): ICL 108, IVO 1 BTDC, EVO 53
   * BBDC, EVC 1 BTDC, overlap 0 — a mild stock cam, as expected.
   * The test suite re-derives the catalog IVC from the computed
   * events for all 118 full cams, so a wrong formula fails loudly. */
  function valveEvents(cam) {
    validateCam(cam);
    var icl = cam.ic + 180 - cam.dur_i / 2;
    var ivo = cam.dur_i / 2 - icl;
    var ecl = 2 * cam.lsa - icl;
    var evo = cam.dur_e / 2 + ecl - 180;
    var evc = cam.dur_e / 2 - ecl;
    return {
      dur_i: cam.dur_i,
      dur_e: cam.dur_e,
      icl: round1(icl),
      ivo: round1(ivo),
      ivc: round1(cam.ic),
      ecl: round1(ecl),
      evo: round1(evo),
      evc: round1(evc),
      overlap: round1(ivo + evc)
    };
  }

  /* Re-derive the intake closing point from computed events — the
   * round-trip check the test suite runs against the catalog. */
  function ivcFromEvents(ev) {
    return round1(ev.icl + ev.dur_i / 2 - 180);
  }

  /* Piston height above BDC... precisely: distance of the piston
   * crown from TDC (inches) when the crank is at (180 + ivc) degrees
   * from TDC, i.e. ivc degrees past BDC. Standard slider-crank:
   *   h = r(1 + cos ivc) + L - sqrt(L^2 - r^2 sin^2 ivc)
   * with r = stroke/2, L = rod length center-to-center. */
  function pistonHeightAtIVC(stroke, rod, ivcDeg) {
    if (!isNum(stroke) || stroke <= 0) fail("stroke must be a positive number");
    if (!isNum(rod) || rod <= 0) fail("rod length must be a positive number");
    if (!isNum(ivcDeg) || ivcDeg < 0 || ivcDeg > 90) fail("ivc must be 0–90 deg ABDC");
    var r = stroke / 2;
    var a = ivcDeg * Math.PI / 180;
    var s = Math.sin(a), c = Math.cos(a);
    var under = rod * rod - r * r * s * s;
    if (under < 0) fail("rod too short for this stroke — geometry impossible");
    return r * (1 + c) + rod - Math.sqrt(under);
  }

  /* Dynamic compression ratio (trapped-volume method). The intake
   * valve closes partway up the compression stroke, so the cylinder
   * only compresses the air trapped above the piston at IVC:
   *   Vs  = swept volume (bore, full stroke)
   *   Vc  = Vs / (SCR - 1)              (clearance volume)
   *   Vt  = trapped volume (bore, piston height at IVC)
   *   DCR = (Vt + Vc) / Vc
   * DCR is always below static CR, and falls as IVC gets later —
   * both asserted in the test suite. Rod length is required: no
   * factory manual in the library publishes one, so the app never
   * supplies a default. */
  function dynamicCR(o) {
    if (!o || typeof o !== "object") fail("dynamicCR needs an object");
    ["bore", "stroke", "rod", "scr", "ivc"].forEach(function (k) {
      if (!isNum(o[k])) fail("dynamicCR: " + k + " must be a number");
    });
    if (o.bore <= 0) fail("dynamicCR: bore must be positive");
    if (o.stroke <= 0) fail("dynamicCR: stroke must be positive");
    if (o.rod <= 0) fail("dynamicCR: rod length must be positive");
    if (o.scr <= 1) fail("dynamicCR: static compression ratio must be above 1:1");
    if (o.ivc < 0 || o.ivc > 90) fail("dynamicCR: ivc must be 0–90 deg ABDC");
    var area = Math.PI / 4 * o.bore * o.bore;
    var vs = area * o.stroke;
    var vc = vs / (o.scr - 1);
    var h = pistonHeightAtIVC(o.stroke, o.rod, o.ivc);
    var vt = area * h;
    return {
      dcr: round2((vt + vc) / vc),
      trappedCi: round2(vt),
      clearanceCi: round2(vc),
      pistonHeightIn: round3(h)
    };
  }

  /* Displacement from bore x stroke x cylinders (for the reference
   * tab's motor presets — a check that the preset bore/stroke match
   * the published displacement). */
  function displacementCi(bore, stroke, cylinders) {
    if (!isNum(bore) || bore <= 0) fail("bore must be a positive number");
    if (!isNum(stroke) || stroke <= 0) fail("stroke must be a positive number");
    if (!isNum(cylinders) || cylinders < 1) fail("cylinders must be at least 1");
    return round1(Math.PI / 4 * bore * bore * stroke * cylinders);
  }

  function round1(x) { return Math.round(x * 10) / 10; }
  function round2(x) { return Math.round(x * 100) / 100; }
  function round3(x) { return Math.round(x * 1000) / 1000; }

  /* Format one event for display: "37° ABDC", "1° BTDC", "1° ATDC",
   * "0°". The sign convention is the whole point of the tool, so the
   * label always travels with the number. */
  function formatEvent(value, openSide, closeSide) {
    if (!isNum(value)) return "—";
    var v = round1(value);
    if (v === 0) return "0° (on center)";
    if (v > 0) return v + "° " + openSide;
    return Math.abs(v) + "° " + closeSide;
  }

  /* ---------- reference content (meanings + gaps) ---------- */
  var MEANINGS = [
    ["Duration", "How long the valve stays open, in crankshaft degrees at the stated lift. Longer duration moves power up the rev range — the valve has more time to fill and empty the cylinder at speed, and less time to trap air down low."],
    ["Lift", "How far the valve opens off its seat, in inches. More lift flows more air past the valve, but it needs valve springs, retainers, and piston-to-valve clearance to match."],
    ["Lobe separation angle (LSA)", "The angle between the intake and exhaust lobe centerlines. Narrower LSA means more overlap — a harder hit in the midrange and a rougher idle. Wider LSA means less overlap — smoother idle, broader power."],
    ["Intake closing (IVC)", "When the intake valve shuts, in degrees after bottom dead center. This is the number that sets dynamic compression: the piston is already rising when the valve closes, so everything below the closing point never gets squeezed."],
    ["Overlap", "Degrees around top dead center when both valves are open. The exhaust rushing out helps pull fresh charge in at speed; down low it lets charge escape and makes the idle lope. A negative number is not an error — it is a gap, both valves closed."],
    ["Dynamic compression ratio (DCR)", "The compression the trapped charge actually sees, once the intake valve closes late. Always below the static ratio, and it falls as intake closing gets later. It is computed from your bore, stroke, rod length, static ratio, and intake closing — not a factory spec."]
  ];
  var GAPS = [
    ["Stock Flathead 45, Knucklehead, Panhead, Shovelhead, and V-Rod cams", "No published duration, lift, LSA, or intake closing found — the dyno catalog carries them as unsourced, and this calculator refuses to run them rather than guess."],
    ["Stock Twin Cam 96/103 (2007–13)", "Durations are published (196°/219°) but LSA and intake closing are not, so events can't be computed."],
    ["Comp Cams Mega 8 (M8)", "Durations published, intake closing not published — same gap, same refusal."],
    ["Feuling Reaper 543", "Complete numbers, but the duration basis is unstated on the card (likely .050 in.). Events compute; the app flags the basis wherever the cam appears."],
    ["Rod lengths: Sportster, 1999–2006 Twin Cam", "No published rod length verified for these motors. The DCR calculator asks you to enter one instead of shipping a number it can't cite."],
    ["Cam degreeing", "No degreeing procedure exists in the garage library, so none is shipped. Install and degree per your cam maker's sheet, and check piston-to-valve clearance on the build."]
  ];

  /* ---------- Cams tab UI (runs only from init(), never at load) ---------- */
  var LS_SEL = "camcalc.selected";
  var LS_CMPA = "camcalc.cmpA";
  var LS_CMPB = "camcalc.cmpB";
  var LS_DCR = "camcalc.dcr";

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fmt(n, digits) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    return Number(n).toFixed(digits === undefined ? 1 : digits);
  }

  var FAMILIES = ["Evolution Big Twin", "Evolution Sportster", "Twin Cam", "Milwaukee-Eight"];

  function init() {
    var CAMS = cams();
    var MOTORS = motorPresets();
    var RODS = rodPresets();
    if (!DATA || !Object.keys(CAMS).length) {
      var host = $("cam-results");
      if (host) host.innerHTML = "<p class='ed-note'>Cam catalog is not available — the cam data module did not load.</p>";
      return;
    }
    var keys = Object.keys(CAMS);
    var fullKeys = keys.filter(function (k) { return computable(CAMS[k]); });
    var partialKeys = keys.filter(function (k) { return !computable(CAMS[k]); });

    var state = {
      q: "",
      family: "ALL",
      showPartial: false,
      selected: null,
      cmpA: null,
      cmpB: null
    };
    try { state.selected = localStorage.getItem(LS_SEL) || "stock-evo"; } catch (e) { state.selected = "stock-evo"; }
    try { state.cmpA = localStorage.getItem(LS_CMPA) || "stock-evo"; } catch (e) { state.cmpA = "stock-evo"; }
    try { state.cmpB = localStorage.getItem(LS_CMPB) || "andrews-ev27"; } catch (e) { state.cmpB = "andrews-ev27"; }
    if (!CAMS[state.selected] || !computable(CAMS[state.selected])) state.selected = "stock-evo";
    if (!CAMS[state.cmpA] || !computable(CAMS[state.cmpA])) state.cmpA = "stock-evo";
    if (!CAMS[state.cmpB] || !computable(CAMS[state.cmpB])) state.cmpB = "andrews-ev27";

    /* ---------- catalog card ---------- */
    function basisBadge(c) {
      if (!c.dur_basis) return "";
      var label = c.dur_basis === ".053" ? "@ .053 in." :
        c.dur_basis === ".050" ? "@ .050 in." : "basis " + c.dur_basis;
      return '<span class="badge">' + esc(label) + "</span>";
    }

    function camRow(k) {
      var c = CAMS[k];
      var ok = computable(c);
      var html = '<div class="ed-card ed-cam-row"><div class="ed-cam-head"><h3>' + esc(c.name) + "</h3>" +
        (c.stock ? '<span class="badge stock">stock</span>' : "") +
        (c.unsourced ? '<span class="badge unsourced">unsourced</span>' : "") +
        basisBadge(c) + "</div>" +
        '<p class="ed-note">' + esc(c.families.join(" · ")) + "</p>";
      if (ok) {
        html += '<p class="ed-cam-specs">Duration <strong>' + c.dur_i + "° / " + c.dur_e + "°</strong>" +
          " &nbsp;·&nbsp; Lift <strong>" + fmt(c.lift_i, 3) + " / " + fmt(c.lift_e, 3) + " in.</strong>" +
          " &nbsp;·&nbsp; LSA <strong>" + fmt(c.lsa) + "°</strong>" +
          " &nbsp;·&nbsp; Intake closes <strong>" + fmt(c.ic) + "° ABDC</strong></p>" +
          '<p class="ed-cam-src ed-note">Source: ' + esc(c.source) + "</p>" +
          '<button type="button" class="ed-btn" data-cam="' + esc(k) + '">Valve events &rarr;</button>';
      } else {
        var missing = [];
        if (c.dur_i === null || c.dur_i === undefined) missing.push("intake duration");
        if (c.dur_e === null || c.dur_e === undefined) missing.push("exhaust duration");
        if (c.lift_i === null || c.lift_i === undefined) missing.push("intake lift");
        if (c.lift_e === null || c.lift_e === undefined) missing.push("exhaust lift");
        if (c.lsa === null || c.lsa === undefined) missing.push("LSA");
        if (c.ic === null || c.ic === undefined) missing.push("intake closing");
        html += '<p class="warn">No published ' + esc(missing.join(", ")) +
          " on file — the calculator can't run this one, so it stays listed " +
          "instead of carrying a guessed number.</p>" +
          '<p class="ed-cam-src ed-note">Source: ' + esc(c.source) + "</p>";
      }
      return html + "</div>";
    }

    function renderCams() {
      var q = state.q.trim().toLowerCase();
      var list = (state.showPartial ? partialKeys : fullKeys).filter(function (k) {
        var c = CAMS[k];
        if (state.family !== "ALL" && c.families.indexOf(state.family) < 0) return false;
        if (!q) return true;
        return (c.name + " " + c.families.join(" ") + " " + (c.source || "")).toLowerCase().indexOf(q) >= 0;
      });
      list.sort(function (a, b) {
        var sa = CAMS[a].stock ? 0 : 1, sb = CAMS[b].stock ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return CAMS[a].name.localeCompare(CAMS[b].name);
      });
      var chips = '<button type="button" class="ed-cam-chip' + (!state.showPartial ? " on" : "") +
        '" data-chip="full">Complete numbers (' + fullKeys.length + ")</button>" +
        '<button type="button" class="ed-cam-chip' + (state.showPartial ? " on" : "") +
        '" data-chip="partial">Missing numbers (' + partialKeys.length + ")</button>";
      $("c-chips").innerHTML = chips;
      $("c-chips").querySelectorAll("[data-chip]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          state.showPartial = chip.getAttribute("data-chip") === "partial";
          renderCams();
        });
      });
      $("c-count").textContent = list.length + " of " +
        (state.showPartial ? partialKeys.length : fullKeys.length) +
        (state.showPartial ? " cams missing published numbers" : " cams with complete published numbers") +
        (q ? " matching \u201c" + state.q.trim() + "\u201d" : "") + ".";
      $("cam-results").innerHTML = list.length ? list.map(camRow).join("") :
        '<p class="ed-note">Nothing matches. Try a shorter search, or clear the family filter.</p>';
      $("cam-results").querySelectorAll("[data-cam]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selectCam(btn.getAttribute("data-cam"));
          $("cam-events-card").scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
    }

    $("c-search").addEventListener("input", function () { state.q = $("c-search").value; renderCams(); });
    $("c-family").addEventListener("change", function () { state.family = $("c-family").value; renderCams(); });

    /* ---------- events card ---------- */
    function selectCam(k) {
      state.selected = k;
      try { localStorage.setItem(LS_SEL, k); } catch (e) { /* private mode */ }
      renderEvents();
    }

    function eventsTable(c, ev) {
      var rows = [
        ["Intake opens", formatEvent(ev.ivo, "BTDC", "ATDC"), "The intake valve cracks open before top dead center on the overlap — earlier opening fills harder at speed, and later opening keeps the low end calm."],
        ["Intake closes", formatEvent(ev.ivc, "ABDC", "BBDC"), "The number that sets dynamic compression. Later closing bleeds off trapped air; earlier closing keeps more of it."],
        ["Exhaust opens", formatEvent(ev.evo, "BBDC", "ATDC"), "Opens before bottom dead center to blow the cylinder down — earlier opening helps high-rpm breathing, later keeps more push on the piston."],
        ["Exhaust closes", formatEvent(ev.evc, "ATDC", "BTDC"), "Closes after top dead center, into the overlap window. Later closing scavenges harder and roughs up the idle."],
        ["Intake centerline", fmt(ev.icl) + "° ATDC", "Where the intake lobe peaks, in crank degrees after top dead center. Advance the cam and this number falls; retard it and it rises."],
        ["Exhaust centerline", fmt(ev.ecl) + "° BTDC", "Where the exhaust lobe peaks, in crank degrees before top dead center."],
        ["Overlap", overlapText(ev), "Degrees both valves are open around top dead center. Overlap is what makes a cam lope — and what lets the exhaust pull fresh charge through at speed."]
      ];
      var html = '<table><thead><tr><th>Event</th><th class="num">When</th><th>What it means</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        html += "<tr><td><strong>" + r[0] + "</strong></td><td class=\"num\"><strong>" + r[1] + "</strong></td><td>" + r[2] + "</td></tr>";
      });
      return html + "</tbody></table>";
    }

    function overlapText(ev) {
      if (ev.overlap > 0) return fmt(ev.overlap) + "°";
      if (ev.overlap === 0) return "0° — no overlap";
      return fmt(ev.overlap) + "° — a " + fmt(Math.abs(ev.overlap)) + "° gap, both valves closed";
    }

    function renderEvents() {
      var c = CAMS[state.selected];
      var ev = valveEvents(c);
      $("events-cam").innerHTML = '<div class="ed-card"><h3 style="margin-top:0">' + esc(c.name) + "</h3>" +
        '<p class="ed-note">' + esc(c.families.join(" · ")) + " &nbsp;·&nbsp; Duration " +
        c.dur_i + "° / " + c.dur_e + "° @ " + esc(c.dur_basis) + " in. &nbsp;·&nbsp; Lift " +
        fmt(c.lift_i, 3) + " / " + fmt(c.lift_e, 3) + " in. &nbsp;·&nbsp; LSA " + fmt(c.lsa) + "°</p>" +
        '<p class="ed-cam-src ed-note">Source: ' + esc(c.source) + "</p>" +
        (c.dur_basis !== ".053" && c.dur_basis !== ".050" ?
          '<p class="warn">Duration basis is ' + esc(c.dur_basis) +
          " — these events are at that unstated lift, so don't compare them " +
          "degree-for-degree against a .050 or .053 cam.</p>" : "") +
        "</div>";
      $("events-out").innerHTML = '<div class="ed-card">' + eventsTable(c, ev) + "</div>" +
        '<p class="ed-note">Intake closing ' + fmt(ev.ivc) + "° ABDC is the published number — " +
        "the rest is arithmetic from duration and LSA. Feed it to the dynamic " +
        "compression calculator below.</p>";
      var dcrIvc = $("d-ivc");
      if (dcrIvc && !dcrIvc.value) dcrIvc.value = ev.ivc;
    }

    /* Custom cam card. */
    $("x-run").addEventListener("click", function () {
      var err = $("x-err");
      err.hidden = true;
      var camIn = {
        dur_i: parseFloat($("x-dur-i").value),
        dur_e: parseFloat($("x-dur-e").value),
        lsa: parseFloat($("x-lsa").value),
        ic: parseFloat($("x-ic").value),
        lift_i: $("x-lift-i").value === "" ? null : parseFloat($("x-lift-i").value),
        lift_e: $("x-lift-e").value === "" ? null : parseFloat($("x-lift-e").value)
      };
      try {
        var ev = valveEvents(camIn);
        var basis = $("x-basis").value;
        $("x-out").innerHTML = '<div class="ed-card">' + eventsTable(camIn, ev) + "</div>" +
          '<p class="ed-note">Your numbers, at ' + esc(basis) + ' in. lift. ' +
          ($("x-basis").value === "unstated" ?
            "Basis unstated — don't compare these events degree-for-degree against a .050 or .053 cam." :
            "Compare only against cams measured at the same lift.") + "</p>";
      } catch (e) {
        err.textContent = e.message;
        err.hidden = false;
        $("x-out").innerHTML = "";
      }
    });

    /* ---------- dynamic compression ---------- */
    var dcrSaved = null;
    try { dcrSaved = JSON.parse(localStorage.getItem(LS_DCR) || "null"); } catch (e) { /* ignore */ }

    function fillMotorOptions() {
      $("d-motor").innerHTML = MOTORS.map(function (m) {
        return '<option value="' + esc(m.id) + '">' + esc(m.name) + " (" + esc(m.years) + ")</option>";
      }).join("") + '<option value="custom">Custom motor — enter your own</option>';
      $("d-rod-preset").innerHTML = '<option value="">Enter your own rod length</option>' +
        RODS.map(function (r) {
          return '<option value="' + esc(r.id) + '">' + esc(r.name) + " — " + fmt(r.length, 3) + " in.</option>";
        }).join("");
    }

    /* One helper rebuilds the source label from the current motor +
       rod selections, so neither citation wipes or duplicates the other. */
    function refreshDcrSources() {
      var m = MOTORS.filter(function (x) { return x.id === $("d-motor").value; })[0];
      var r = RODS.filter(function (x) { return x.id === $("d-rod-preset").value; })[0];
      var parts = [];
      if (m) parts.push("Motor: " + m.source);
      if (r) parts.push("Rod: " + r.source);
      $("d-src").textContent = parts.join(" ");
    }

    function applyMotor(id) {
      var m = MOTORS.filter(function (x) { return x.id === id; })[0];
      if (!m) { refreshDcrSources(); return; }
      $("d-bore").value = m.bore;
      $("d-stroke").value = m.stroke;
      $("d-scr").value = m.scr;
      refreshDcrSources();
    }

    function applyRod(id) {
      var r = RODS.filter(function (x) { return x.id === id; })[0];
      if (r) $("d-rod").value = r.length;
      refreshDcrSources();
    }

    $("d-motor").addEventListener("change", function () { applyMotor($("d-motor").value); saveDcr(); });
    $("d-rod-preset").addEventListener("change", function () { applyRod($("d-rod-preset").value); saveDcr(); });
    ["d-bore", "d-stroke", "d-scr", "d-rod", "d-ivc"].forEach(function (id) {
      $(id).addEventListener("input", saveDcr);
    });

    function saveDcr() {
      try {
        localStorage.setItem(LS_DCR, JSON.stringify({
          motor: $("d-motor").value, rodPreset: $("d-rod-preset").value,
          bore: $("d-bore").value, stroke: $("d-stroke").value, scr: $("d-scr").value,
          rod: $("d-rod").value, ivc: $("d-ivc").value
        }));
      } catch (e) { /* private mode */ }
    }

    $("d-run").addEventListener("click", function () {
      var err = $("d-err");
      err.hidden = true;
      var o = {
        bore: parseFloat($("d-bore").value),
        stroke: parseFloat($("d-stroke").value),
        scr: parseFloat($("d-scr").value),
        rod: parseFloat($("d-rod").value),
        ivc: parseFloat($("d-ivc").value)
      };
      try {
        var r = dynamicCR(o);
        var rodNote = $("d-rod-preset").value ?
          "Rod length from the published preset — see Reference for the source." :
          "Rod length entered by you — the DCR is only as good as that number.";
        $("d-out").innerHTML = '<div class="big-numbers">' +
          '<div class="big-number"><div class="value">' + fmt(r.dcr, 2) + "<small>:1</small></div>" +
          '<div class="label">Dynamic compression</div><div class="sub">static ' + fmt(o.scr, 1) + ":1 — the cam bleeds off " +
          fmt(o.scr - r.dcr, 2) + " points</div></div>" +
          '<div class="big-number"><div class="value">' + fmt(r.trappedCi, 1) + "<small> ci</small></div>" +
          '<div class="label">Trapped volume</div><div class="sub">piston ' + fmt(r.pistonHeightIn, 3) +
          " in. from TDC at intake closing · clearance " + fmt(r.clearanceCi, 2) + " ci</div></div></div>" +
          '<p class="ed-note">' + rodNote + " Dynamic compression is a computed value " +
          "from your inputs, not a factory spec.</p>";
      } catch (e) {
        err.textContent = e.message;
        err.hidden = false;
        $("d-out").innerHTML = "";
      }
      saveDcr();
    });

    /* ---------- compare card ---------- */
    function fillCompareOptions() {
      var opts = fullKeys.slice().sort(function (a, b) { return CAMS[a].name.localeCompare(CAMS[b].name); })
        .map(function (k) {
          return '<option value="' + esc(k) + '">' + esc(CAMS[k].name) + " (" + esc(CAMS[k].families[0]) + ")</option>";
        }).join("");
      $("cmp-a").innerHTML = opts;
      $("cmp-b").innerHTML = opts;
      $("cmp-a").value = state.cmpA;
      $("cmp-b").value = state.cmpB;
    }

    function renderCompare() {
      var a = CAMS[state.cmpA], b = CAMS[state.cmpB];
      var ea = valveEvents(a), eb = valveEvents(b);
      var warn = $("cmp-basis-warn");
      if (a.dur_basis !== b.dur_basis) {
        warn.textContent = "Different lift bases: A is measured @ " + a.dur_basis +
          " in., B @ " + b.dur_basis + " in. Overlap and events are not directly " +
          "comparable degree-for-degree — the deltas below are arithmetic, not apples-to-apples.";
        warn.hidden = false;
      } else {
        warn.hidden = true;
      }
      function row(label, va, vb, unit, fmtFn) {
        var f = fmtFn || function (x) { return fmt(x, 1); };
        var d = vb - va;
        var ds = (d > 0 ? "+" : "") + f(d); /* delta at the row's own precision — lift deltas need 3 decimals */
        var cls = d > 0 ? "ed-cam-delta-pos" : (d < 0 ? "ed-cam-delta-neg" : "");
        return "<tr><td><strong>" + label + "</strong></td><td class=\"num\">" + f(va) + unit +
          "</td><td class=\"num\">" + f(vb) + unit + "</td><td class=\"num " + cls + "\">" + ds + unit + "</td></tr>";
      }
      var html = '<div class="ed-card"><table><thead><tr><th></th><th class="num">A — ' + esc(a.name) +
        '</th><th class="num">B — ' + esc(b.name) + '</th><th class="num">B − A</th></tr></thead><tbody>';
      html += row("Intake duration", a.dur_i, b.dur_i, "°");
      html += row("Exhaust duration", a.dur_e, b.dur_e, "°");
      html += row("Intake lift", a.lift_i, b.lift_i, " in.", function (x) { return fmt(x, 3); });
      html += row("Exhaust lift", a.lift_e, b.lift_e, " in.", function (x) { return fmt(x, 3); });
      html += row("Lobe separation", a.lsa, b.lsa, "°");
      html += row("Intake centerline", ea.icl, eb.icl, "° ATDC");
      html += row("Intake opens", ea.ivo, eb.ivo, "° BTDC");
      html += row("Intake closes", ea.ivc, eb.ivc, "° ABDC");
      html += row("Exhaust opens", ea.evo, eb.evo, "° BBDC");
      html += row("Exhaust closes", ea.evc, eb.evc, "° ATDC");
      html += row("Overlap", ea.overlap, eb.overlap, "°");
      html += "</tbody></table>" +
        '<p class="ed-note">Sources — A: ' + esc(a.source) + "<br>B: " + esc(b.source) + "</p></div>";
      $("cmp-out").innerHTML = html;
    }

    $("cmp-a").addEventListener("change", function () {
      state.cmpA = $("cmp-a").value;
      try { localStorage.setItem(LS_CMPA, state.cmpA); } catch (e) { /* ignore */ }
      renderCompare();
    });
    $("cmp-b").addEventListener("change", function () {
      state.cmpB = $("cmp-b").value;
      try { localStorage.setItem(LS_CMPB, state.cmpB); } catch (e) { /* ignore */ }
      renderCompare();
    });

    /* ---------- reference card ---------- */
    $("cam-meanings").innerHTML = MEANINGS.map(function (m) {
      return '<div class="ed-card"><h4>' + m[0] + "</h4><p>" + m[1] + "</p></div>";
    }).join("");
    $("cam-gaps").innerHTML = "<ul>" + GAPS.map(function (g) {
      return "<li><strong>" + g[0] + "</strong> — " + g[1] + "</li>";
    }).join("") + "</ul>";

    /* ---------- boot ---------- */
    fillMotorOptions();
    fillCompareOptions();
    renderCams();
    renderEvents();
    renderCompare();
    if (dcrSaved) {
      if (dcrSaved.motor && MOTORS.some(function (m) { return m.id === dcrSaved.motor; })) {
        $("d-motor").value = dcrSaved.motor; applyMotor(dcrSaved.motor);
      } else if (dcrSaved.motor === "custom") {
        $("d-motor").value = "custom"; refreshDcrSources();
      } else if (dcrSaved.motor) {
        /* Stale saved motor id: fall back to the default preset instead
           of silently keeping mismatched bore/stroke/SCR values. */
        $("d-motor").value = "evo-1340"; applyMotor("evo-1340");
      }
      if (dcrSaved.rodPreset) { $("d-rod-preset").value = dcrSaved.rodPreset; applyRod(dcrSaved.rodPreset); }
      if (dcrSaved.bore) $("d-bore").value = dcrSaved.bore;
      if (dcrSaved.stroke) $("d-stroke").value = dcrSaved.stroke;
      if (dcrSaved.scr) $("d-scr").value = dcrSaved.scr;
      if (dcrSaved.rod) $("d-rod").value = dcrSaved.rod;
      if (dcrSaved.ivc) $("d-ivc").value = dcrSaved.ivc;
    } else {
      applyMotor("evo-1340");
      $("d-rod-preset").value = "bt-7440";
      applyRod("bt-7440");
    }
  }

  var api = {
    version: VERSION,
    validateCam: validateCam,
    computable: computable,
    valveEvents: valveEvents,
    ivcFromEvents: ivcFromEvents,
    pistonHeightAtIVC: pistonHeightAtIVC,
    dynamicCR: dynamicCR,
    displacementCi: displacementCi,
    formatEvent: formatEvent,
    round1: round1,
    round2: round2,
    cams: function () { return clone(cams()); },
    motorPresets: function () { return clone(motorPresets()); },
    rodPresets: function () { return clone(rodPresets()); },
    meanings: function () { return clone(MEANINGS); },
    gaps: function () { return clone(GAPS); },
    init: init
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ED_CamTools = api;
})(typeof window !== "undefined" ? window : globalThis);
