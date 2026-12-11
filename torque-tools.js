/* The Evo Diagnostic — torque tools (torque-tools.js v1, Dec 2, 2026).
   Folded in from the staged Torque & Spec Lookup (weekly build, Dec 2,
   2026 — standalone never published, at Joshua's word: fold the new
   bits into Diagnostics instead). Pure logic + supplemental data, no
   DOM, no storage, no network. The 71 core torque rows are NOT here —
   they live in the vendored shared parts core (pg-parts-core.js) and
   are resolved through the data.js index, exactly as the Torque tab
   already does. This module adds only what the tab did not have:

   - a torque unit converter (exact factors) with wrench guidance,
   - model filtering + starring helpers,
   - job-list ops (add / toggle / remove / summary / resolve),
   - 14 supplemental torque rows, each verified against the text of
     FSM #99482-98 on Dec 2, 2026 (see the per-row notes for the
     procedure each comes from),
   - per-row warnings keyed by slug (core rows and supplemental
     rows alike),
   - the shop-spec groups the Torque tab did not already carry
     (ignition & electrical, drive & gearing, CV40 jets — the
     fluids and tire-pressure groups are NOT duplicated here:
     the Capacities and Tire pressures cards already carry them),
   - the "Not in the book" gaps list,
   - the six job templates.

   Nothing here is estimated or carried from memory. A value that
   is not in the manual does not appear — it sits on the gaps list. */
(function (root) {
  "use strict";

  var VERSION = 1;

  /* ---------- unit conversion (exact definitions, not guesses) ----------
     1 ft-lb = 12 in-lb; 1 ft-lb = 1.3558179483314004 Nm (exact, from
     the international foot and pound definitions); 1 kgf·m = 9.80665 Nm. */
  var UNITS = ["ft-lb", "in-lb", "Nm", "kgf-m"];
  var UNIT_LABELS = { "ft-lb": "ft-lbs", "in-lb": "in-lbs", "Nm": "Nm", "kgf-m": "kgf·m" };
  var TO_NM = {
    "ft-lb": 1.3558179483314004,
    "in-lb": 1.3558179483314004 / 12,
    "Nm": 1,
    "kgf-m": 9.80665
  };

  function convertTorque(value, fromUnit, toUnit) {
    if (typeof value !== "number" || !isFinite(value))
      throw new Error("convertTorque needs a finite number, got " + value);
    if (!TO_NM.hasOwnProperty(fromUnit) || !TO_NM.hasOwnProperty(toUnit))
      throw new Error("Unknown torque unit: " + fromUnit + " or " + toUnit);
    if (value < 0) throw new Error("Torque cannot be negative: " + value);
    return value * TO_NM[fromUnit] / TO_NM[toUnit];
  }

  /* Round a converted value the way a torque wrench reads: whole
     numbers stay whole, small values get one decimal, and anything
     under 1 gets two. */
  function roundForDisplay(value) {
    if (value >= 100) return Math.round(value);
    if (value >= 10) return Math.round(value * 10) / 10;
    return Math.round(value * 100) / 100;
  }

  function convertAll(value, fromUnit) {
    var out = {};
    UNITS.forEach(function (u) {
      out[u] = roundForDisplay(convertTorque(value, fromUnit, u));
    });
    return out;
  }

  /* Wrench guidance for a torque given in ft-lbs. Shop practice,
     not a spec: in-lb wrenches read accurately where ft-lb
     wrenches barely move, and a click wrench lies below ~20% of
     its range. */
  function wrenchAdvice(ftLb) {
    if (typeof ftLb !== "number" || !isFinite(ftLb) || ftLb < 0)
      throw new Error("wrenchAdvice needs a finite non-negative ft-lb value");
    if (ftLb < 1) {
      return { wrench: "in-lb wrench", note: "Under 1 ft-lb — this is an in-lb wrench job. A ft-lb wrench cannot read this low." };
    }
    if (ftLb < 20) {
      return { wrench: "in-lb wrench", note: "Under 20 ft-lbs — use an in-lb wrench (" + Math.round(ftLb * 12) + " in-lbs). A ft-lb wrench is unreliable this low." };
    }
    if (ftLb > 150) {
      return { wrench: "ft-lb wrench (high range)", note: "Over 150 ft-lbs — make sure your wrench actually reaches this high. A 1/2 in. drive torque wrench or a torque multiplier is the usual tool; the crank pin nut at 180–210 ft-lbs is the big one here." };
    }
    return { wrench: "ft-lb wrench", note: "A standard ft-lb click wrench covers this. Stay inside the middle of its range — never trust the bottom 20%." };
  }

  /* ---------- model filtering ---------- */
  var MODELS = ["FXSTC", "FXSTS", "FXSTSB", "FLSTC", "FLSTF", "FLSTS"];

  /* Does this row apply to the given model code? An explicit
     row.models list wins (supplemental rows carry one where the
     fastener only exists on some models). Otherwise the model
     lists live in parentheticals in the fastener name, e.g.
     "(FXSTC, FLSTC, FLSTF)" or "(all except FLSTS)". A row with
     neither applies to every model. Year splits like "(1997
     models)" are not model lists and do not filter. */
  function modelApplies(row, model) {
    if (!model || model === "ALL") return true;
    if (MODELS.indexOf(model) < 0)
      throw new Error("Unknown model code: " + model);
    /* Sportster-table rows never apply to a Softail model filter —
       their values differ (spark plug 11-18 vs 18-22 ft-lbs) and a
       filtered list must never show a cross-family number. */
    if (row.tableId === "sportster-86-03") return false;
    if (Array.isArray(row.models)) return row.models.indexOf(model) >= 0;
    if (Array.isArray(row.exceptModels)) return row.exceptModels.indexOf(model) < 0;
    var name = row.fastener || "";
    /* Word-boundary match: FXSTS must not match inside FXSTSB. */
    function codesIn(text) {
      return MODELS.filter(function (m) { return new RegExp("\\b" + m + "\\b").test(text); });
    }
    var groups = name.match(/\([^)]*\)/g) || [];
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      var codes = codesIn(g);
      if (!codes.length) continue; /* not a model list */
      if (/all except/i.test(g)) {
        return codes.indexOf(model) < 0;
      }
      return codes.indexOf(model) >= 0;
    }
    /* Model lists written outside parentheses (e.g. "Front brake
       caliper mounting bolts, FXSTS/FXSTSB/FLSTS (upper)") count too. */
    var outside = codesIn(name.replace(/\([^)]*\)/g, " "));
    if (outside.length) {
      if (/all except/i.test(name)) return outside.indexOf(model) < 0;
      return outside.indexOf(model) >= 0;
    }
    return true;
  }

  /* Search + filter. query matches fastener name, value, table
     title, or note (case-insensitive, substring, every word).
     model filters by modelApplies. Returns the matching rows in
     table order. */
  function searchRows(rows, query, model) {
    if (!Array.isArray(rows)) throw new Error("searchRows needs a row array.");
    var q = (query || "").trim().toLowerCase();
    return rows.filter(function (r) {
      if (!modelApplies(r, model)) return false;
      if (!q) return true;
      var hay = (r.fastener + " " + r.value + " " + r.tableTitle + " " + (r.note || "")).toLowerCase();
      return q.split(/\s+/).every(function (word) { return hay.indexOf(word) >= 0; });
    });
  }

  function findRow(rows, tableId, slug) {
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].tableId === tableId && rows[i].slug === slug) return rows[i];
    }
    return null;
  }

  /* ---------- job list (pure list ops; the app persists the array) ----------
     A job item is { tableId, slug } for a torque row, or
     { seq: "head-bolts" } for a torque sequence. done is a
     boolean on the item. */
  function jobAdd(list, item) {
    if (!Array.isArray(list)) throw new Error("jobAdd needs a list array.");
    var key = item.seq ? "seq:" + item.seq : item.tableId + ":" + item.slug;
    var exists = list.some(function (it) {
      return (it.seq ? "seq:" + it.seq : it.tableId + ":" + it.slug) === key;
    });
    if (exists) return list.slice();
    return list.concat([{ tableId: item.tableId || null, slug: item.slug || null, seq: item.seq || null, done: false }]);
  }

  function jobRemove(list, index) {
    if (!Array.isArray(list)) throw new Error("jobRemove needs a list array.");
    if (index < 0 || index >= list.length) throw new Error("jobRemove index out of range: " + index);
    return list.slice(0, index).concat(list.slice(index + 1));
  }

  function jobToggle(list, index) {
    if (!Array.isArray(list)) throw new Error("jobToggle needs a list array.");
    if (index < 0 || index >= list.length) throw new Error("jobToggle index out of range: " + index);
    return list.map(function (it, i) {
      if (i !== index) return it;
      return { tableId: it.tableId, slug: it.slug, seq: it.seq, done: !it.done };
    });
  }

  function jobSummary(list) {
    var done = list.filter(function (it) { return it.done; }).length;
    return { total: list.length, done: done, remaining: list.length - done };
  }

  /* Resolve a job item to its display row or sequence. Returns
     { kind: "row", row } or { kind: "seq", seq } or null. */
  function resolveJobItem(rows, sequences, item) {
    if (item.seq) {
      var s = null;
      (sequences || []).forEach(function (q) { if (q.id === item.seq) s = q; });
      return s ? { kind: "seq", seq: s } : null;
    }
    var row = findRow(rows, item.tableId, item.slug);
    return row ? { kind: "row", row: row } : null;
  }

  /* ---------- supplemental torque table ----------
     Rows the shared parts core does not carry, each verified
     against the text of FSM #99482-98 (Dec 2, 2026 — re-checked
     against the manual text for this fold-in; line refs in the
     build report). Same row shape as the core, plus an optional
     models list where the fastener only exists on some models
     (telescopic vs Springer front ends). */
  var EXTRA_TABLES = [
    {
      id: "fsm-99482-98-supplemental",
      title: "Supplemental — verified Dec 2, 2026",
      ref: "FSM #99482-98 — rows verified against the manual text (see per-row notes for the procedure each comes from)",
      appliesTo: "FXSTC, FXSTS, FXSTSB, FLSTC, FLSTF, FLSTS (1997–1998 Softail)",
      rows: [
        { "fastener": "Rear fork pivot bolts", "slug": "rear-fork-pivot-bolts", "value": "120-150 ft-lbs (163-203 Nm)" },
        { "fastener": "Fork tube caps", "slug": "fork-tube-caps", "value": "40-60 ft-lbs (54-81 Nm)", "models": ["FXSTC", "FLSTC", "FLSTF"] },
        { "fastener": "Fork stem bracket pinch bolt(s)", "slug": "fork-stem-bracket-pinch-bolts", "value": "23-28 ft-lbs (31-38 Nm)", "models": ["FXSTC", "FLSTC", "FLSTF"] },
        { "fastener": "Lower triple clamp pinch bolts", "slug": "lower-triple-clamp-pinch-bolts", "value": "30-35 ft-lbs (41-47 Nm)", "models": ["FXSTC", "FLSTC", "FLSTF"] },
        { "fastener": "Springer: rigid fork leg studs", "slug": "springer-rigid-fork-leg-studs", "value": "60-65 ft-lbs (81-88 Nm)", "models": ["FXSTS", "FXSTSB", "FLSTS"] },
        { "fastener": "Springer: upper triple clamp pinch bolt", "slug": "springer-upper-triple-clamp-pinch-bolt", "value": "25-30 ft-lbs (book prints 23-30 Nm — see note)", "models": ["FXSTS", "FXSTSB", "FLSTS"] },
        { "fastener": "Springer: fork stem acorn nut", "slug": "springer-fork-stem-acorn-nut", "value": "30-35 in-lbs (3.4-4.0 Nm)", "models": ["FXSTS", "FXSTSB", "FLSTS"] },
        { "fastener": "Brake reservoir cover screws", "slug": "brake-reservoir-cover-screws", "value": "6-8 in-lbs (0.7-0.9 Nm)" },
        { "fastener": "Exhaust: cylinder stud nuts", "slug": "exhaust-cylinder-stud-nuts", "value": "60-80 in-lbs (6.8-9.0 Nm)" },
        { "fastener": "Exhaust: muffler clamp nuts", "slug": "exhaust-muffler-clamp-nuts", "value": "45-60 ft-lbs (61-81 Nm)" },
        { "fastener": "Exhaust: muffler support bracket bolts", "slug": "exhaust-muffler-support-bracket-bolts", "value": "19 ft-lbs (26 Nm)" },
        { "fastener": "Engine-to-frame mounting bolts", "slug": "engine-to-frame-mounting-bolts", "value": "33-38 ft-lbs (45-52 Nm)" },
        { "fastener": "Fuel tank filter hex fitting", "slug": "fuel-tank-filter-hex-fitting", "value": "15-20 ft-lbs (20-27 Nm)" },
        { "fastener": "Throttle cable housing screws", "slug": "throttle-cable-housing-screws", "value": "18-24 in-lbs (2.0-2.7 Nm)" }
      ]
    }
  ];

  /* Notes keyed by row slug (core rows and supplemental rows
     alike). Warnings, conflicts, and misprints the manual itself
     carries. */
  var NOTES = {
    "clutch-hub-nut-left-hand-threads": "Left-hand threads — it tightens the other way. Do not force it clockwise.",
    "transmission-sprocket-nut": "Torque-then-turn: 50 ft-lbs, then a further 30–45°. A torque wrench alone does not finish this one.",
    "cylinder-head-bolts": "Multi-pass sequence, not a single value — see the Torque sequences card below. Three passes per head, in 1-2-3-4 order.",
    "crankcase-stud-nut": "Two-pass sequence, not a single value — see the Torque sequences card below. 10 ft-lbs empty, 15–17 ft-lbs after heads are on.",
    "crankcase-bolt": "Two-pass sequence, not a single value — see the Torque sequences card below. 10 ft-lbs empty, 15–17 ft-lbs after heads are on.",
    "upper-engine-mounting-bracket-to-frame": "Conflict in the book: §3 says 28–32 ft-lbs, but the §1 service table lists 45–50 ft-lbs — possibly different bolts. Check the diagram for your job before torquing.",
    "rocker-cover-screws-part-no-4718a": "Check which screws you have — three different values by part number. 4718A takes 90–120 in-lbs.",
    "rocker-cover-screws-part-nos-3997-882": "Check which screws you have — three different values by part number. 3997/882 take 10–14 ft-lbs.",
    "rocker-cover-screws-part-nos-3501-3500": "Check which screws you have — three different values by part number. 3501/3500 take 15–19 ft-lbs.",
    "front-axle-nut-fxstc-flstc-flstf": "Telescopic-fork models only. Springers take 60–65 ft-lbs — do not mix them up.",
    "front-axle-nut-fxsts-fxstsb-flsts": "Springer models only. Telescopic-fork models take 45–50 ft-lbs — do not mix them up.",
    "front-brake-caliper-mounting-bolts-fxsts-fxstsb-flsts-upper-1997-models-12-pt-bolt": "1997 only, 12-point bolt. The 1998 socket-head bolt takes 28–30 ft-lbs.",
    "front-brake-caliper-mounting-bolts-fxsts-fxstsb-flsts-upper-1998-models-socket-head-bolt": "1998 only, socket-head bolt. The 1997 12-point bolt takes 42–46 ft-lbs.",
    "neutral-switch-1997-models": "1997 only. The 1998 switch takes 10–15 ft-lbs.",
    "neutral-switch-1998-models": "1998 only. The 1997 switch takes 3–5 ft-lbs.",
    "slider-cap-nuts-flstc-flstf-fxstc": "Telescopic-fork models only — Springers have no slider caps.",
    "brake-bleeder-valve": "An in-lb wrench job. A ft-lb wrench will overshoot 80–100 in-lbs before it even registers.",
    "battery-terminal-bolts": "40 in-lbs — snug, not gorilla-tight. Over-torquing cracks the terminal post.",
    "spark-plug": "18–22 ft-lbs on Softails. Sportsters differ (11–18 ft-lbs) — see the Sportster table.",
    "throttle-cable-housing-screws": "Conflict: some summaries print 12–16 in-lbs, but the FSM throttle-control procedure text says 18–24 in-lbs. This tool ships the procedure value.",
    "springer-upper-triple-clamp-pinch-bolt": "Misprint in the book: it prints “(23–30 Nm)” next to 25–30 ft-lbs, but 25–30 ft-lbs converts to 34–41 Nm. Never use 23 Nm.",
    "rear-fork-pivot-bolts": "Also listed in the §1 service interval as an inspect-every-5,000-miles item at this torque.",
    "exhaust-cylinder-stud-nuts": "Tighten working from the cylinder-head exhaust ports backwards, per the exhaust installation procedure."
  };

  /* noteFor(tableId, slug) — the note for a row, or null. The
     spark-plug note is Softail-specific (it points at the
     Sportster table as the other value), so it is withheld from
     the Sportster chapter's spark-plug row, which carries its
     own 11–18 ft-lbs value. */
  function noteFor(tableId, slug) {
    if (tableId === "sportster-86-03" && slug === "spark-plug") return null;
    return NOTES[slug] || null;
  }

  /* Non-torque specs the Torque tab did not already carry. The
     fluids & capacities and tire-pressure groups from the lookup
     build are deliberately NOT here: the Capacities and Tire
     pressures cards on this tab already carry those values, and
     this tab does not print the same number twice. Each group
     carries its own source line so a wrong number can be traced. */
  var SPECS = {
    source: "Harley-Davidson Softail 1997–1998 Service Manual #99482-98 — ignition & electrical from §1–§2 (Specifications); sprockets and overall gear ratios from the FSM specification tables; CV40 jets from §4 p. 4-1. Covers FXSTC, FXSTS, FXSTSB, FLSTC, FLSTF, FLSTS.",
    groups: [
      {
        title: "Ignition & electrical",
        rows: [
          { "item": "Spark plugs", "value": "HD No. 5R6A (no substitute), gap 0.038–0.043 in (0.97–1.09 mm)" },
          { "item": "Idle speed", "value": "1000–1050 rpm" },
          { "item": "Ignition timing", "value": "20° BTDC at 1050–1500 rpm (fully retarded = TDC)" },
          { "item": "Ignition coil", "value": "Primary 2.5–3.1 Ω; secondary 10,000–12,500 Ω" },
          { "item": "Battery", "value": "12V, 18 amp-hr, maintenance-free" },
          { "item": "Alternator", "value": "16–20 VAC per 1000 rpm; stator coil 0.1–0.2 Ω" },
          { "item": "Regulator", "value": "14.3–14.7V @ 3600 rpm; 32 amps" }
        ]
      },
      {
        title: "Drive & gearing",
        rows: [
          { "item": "Sprocket teeth", "value": "Compensating 25 / clutch 36 / transmission 32 / rear wheel 65" },
          { "item": "Gear ratios", "value": "1st 10.11, 2nd 6.96, 3rd 4.95, 4th 3.86, 5th 3.15" }
        ]
      },
      {
        title: "Carburetor jets (CV40) — 1997–1998 Softail",
        rows: [
          { "item": "49-state", "value": "Main 170 / slow 42" },
          { "item": "California", "value": "Main 175 / slow 42" },
          { "item": "HDI", "value": "Main 180 / slow 42" },
          { "item": "Float level", "value": "0.413–0.453 in — see the carb journal for the full CV40 reference" }
        ]
      }
    ]
  };

  /* What the library does NOT cover. These are gaps, not guesses —
     each entry says why the value is missing. */
  var GAPS = [
    { "item": "Handlebar riser bolts", "reason": "Not located in the extracted manual text. Check the manual before torquing — do not guess a value for a fastener that holds your bars on." },
    { "item": "Cylinder studs", "reason": "A shop summary lists 10 ft-lbs, but that value could not be verified in the manual text checked for this build. Verify against the manual before torquing." },
    { "item": "Knucklehead (1940–1947) torque values", "reason": "The 1940–1947 Knucklehead manual text contains no torque table in the extracted text — the era's manual gives procedures, not torque figures. No Knucklehead values are shipped." },
    { "item": "Upper engine bracket-to-frame torque", "reason": "The book disagrees with itself: §3 says 28–32 ft-lbs, the §1 service table says 45–50 ft-lbs — possibly different bolts. Check the diagram for your job." },
    { "item": "Steering-head fall-away check", "reason": "Two different windows appear in the text (1–2 in for telescopic forks, 4–6 in for the Springer procedure). Confirm against the §2 procedure for your fork before adjusting." },
    { "item": "Generic fastener torque tables (§1)", "reason": "The §1 generic tables were too OCR-garbled to transcribe reliably. Only component-specific values from clean tables are shipped." },
    { "item": "Anything outside 1997–1998 Evo Softail (plus the 1986–2003 Sportster table)", "reason": "Twin Cam, Shovelhead, Panhead, and other families have their own numbers. This tool covers what the library covers — it does not extrapolate across families." }
  ];

  /* Job templates: a job name plus the slugs (tableId:slug) to
     preload into the Job List. Sequences are referenced by
     sequence id, not slug. */
  var JOB_TEMPLATES = [
    {
      id: "rear-wheel",
      name: "Rear wheel & drive",
      items: [
        "fsm-99482-98-sec2:rear-axle-nut",
        "fsm-99482-98-sec2:rear-wheel-sprocket-mounting-bolts",
        "fsm-99482-98-sec2:brake-disc-screws-rear",
        "fsm-99482-98-sec2:rear-brake-caliper-mounting-pin-bolts",
        "fsm-99482-98-sec2:rear-shock-absorber-mounting-bolts",
        "fsm-99482-98-supplemental:rear-fork-pivot-bolts",
        "fsm-99482-98-sec2:rear-fender-supports"
      ]
    },
    {
      id: "primary-service",
      name: "Primary service",
      items: [
        "fsm-99482-98-ch6:primary-cover-screws",
        "fsm-99482-98-ch6:primary-chain-inspection-cover-screws",
        "fsm-99482-98-ch6:clutch-inspection-cover-screws",
        "fsm-99482-98-ch6:compensating-sprocket-nut",
        "fsm-99482-98-ch6:clutch-hub-nut-left-hand-threads",
        "fsm-99482-98-ch6:clutch-adjusting-screw-jamnut",
        "fsm-99482-98-ch6:transmission-sprocket-nut",
        "fsm-99482-98-ch6:transmission-sprocket-locking-screw",
        "fsm-99482-98-ch8:alternator-sprocket-nut"
      ]
    },
    {
      id: "front-brake",
      name: "Front brake service",
      items: [
        "fsm-99482-98-sec2:front-axle-nut-fxstc-flstc-flstf",
        "fsm-99482-98-sec2:front-axle-nut-fxsts-fxstsb-flsts",
        "fsm-99482-98-sec2:brake-disc-screws-front",
        "fsm-99482-98-sec2:front-brake-caliper-mounting-bolts-fxstc-flstc-flstf-upper",
        "fsm-99482-98-sec2:brake-banjo-bolts",
        "fsm-99482-98-sec2:brake-bleeder-valve",
        "fsm-99482-98-sec2:brake-pad-retainer-screw",
        "fsm-99482-98-ch8:handlebar-clamp-master-cylinder-torx-screws",
        "fsm-99482-98-supplemental:brake-reservoir-cover-screws"
      ]
    },
    {
      id: "fork-service",
      name: "Fork service (telescopic)",
      items: [
        "fsm-99482-98-supplemental:fork-tube-caps",
        "fsm-99482-98-sec2:slider-cap-nuts-flstc-flstf-fxstc",
        "fsm-99482-98-supplemental:fork-stem-bracket-pinch-bolts",
        "fsm-99482-98-supplemental:lower-triple-clamp-pinch-bolts"
      ]
    },
    {
      id: "top-end",
      name: "Top end (heads off)",
      items: [
        "seq:head-bolts",
        "fsm-99482-98-ch3:spark-plug",
        "fsm-99482-98-ch3:rocker-cover-screws-part-no-4718a",
        "fsm-99482-98-ch3:rocker-cover-screws-part-nos-3997-882",
        "fsm-99482-98-ch3:rocker-cover-screws-part-nos-3501-3500",
        "fsm-99482-98-ch3:upper-engine-mounting-bracket-to-cylinder-heads",
        "fsm-99482-98-ch3:upper-engine-mounting-bracket-to-frame",
        "fsm-99482-98-ch4:manifold-mounting-capscrews",
        "fsm-99482-98-ch4:backplate-to-cylinder-head-screws"
      ]
    },
    {
      id: "exhaust",
      name: "Exhaust swap",
      items: [
        "fsm-99482-98-supplemental:exhaust-cylinder-stud-nuts",
        "fsm-99482-98-supplemental:exhaust-muffler-clamp-nuts",
        "fsm-99482-98-supplemental:exhaust-muffler-support-bracket-bolts"
      ]
    }
  ];

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  /* validate(coreSlugs, seqIds) — throws on the first bad entry;
     returns true when the supplemental data is clean. Checks that
     no supplemental slug collides with a core slug, that every
     note points at a slug that exists (core + supplemental), and
     that every job-template item resolves to a real row or
     sequence. coreSlugs is the flat slug list from the
     diagnostic's own torque index (data.js); seqIds is the list
     of torque-sequence ids the core carries. */
  function validate(coreSlugs, seqIds) {
    var keyRe = /^[a-z0-9]+(-[a-z0-9]+)*$/;
    var seen = {};
    (coreSlugs || []).forEach(function (s) { seen[s] = "core"; });
    EXTRA_TABLES.forEach(function (t) {
      if (!t.id || !t.title || !t.ref || !t.appliesTo)
        throw new Error("Extra table " + (t.id || "?") + " is missing id, title, ref, or scope.");
      t.rows.forEach(function (r) {
        if (!r.fastener || !r.slug || !r.value)
          throw new Error("Extra row in " + t.id + " is missing fastener, slug, or value.");
        if (!keyRe.test(r.slug))
          throw new Error("Extra slug is not kebab-case in " + t.id + ": " + r.slug);
        if (seen[r.slug])
          throw new Error("Extra slug collides with " + seen[r.slug] + ": " + r.slug);
        seen[r.slug] = t.id;
      });
    });
    Object.keys(NOTES).forEach(function (slug) {
      if (!seen[slug])
        throw new Error("Note points at a slug that does not exist: " + slug);
    });
    JOB_TEMPLATES.forEach(function (job) {
      if (!job.id || !job.name || !Array.isArray(job.items) || !job.items.length)
        throw new Error("Job template " + (job.id || "?") + " is incomplete.");
      job.items.forEach(function (item) {
        if (item.indexOf("seq:") === 0) {
          if ((seqIds || []).indexOf(item.slice(4)) < 0)
            throw new Error("Job " + job.id + " references a missing sequence: " + item);
          return;
        }
        var parts = item.split(":");
        if (parts.length !== 2 || !seen[parts[1]])
          throw new Error("Job " + job.id + " references a missing row: " + item);
      });
    });
    return true;
  }

  var api = {
    version: VERSION,
    UNITS: UNITS,
    UNIT_LABELS: UNIT_LABELS,
    MODELS: MODELS,
    convertTorque: convertTorque,
    convertAll: convertAll,
    roundForDisplay: roundForDisplay,
    wrenchAdvice: wrenchAdvice,
    modelApplies: modelApplies,
    searchRows: searchRows,
    findRow: findRow,
    jobAdd: jobAdd,
    jobRemove: jobRemove,
    jobToggle: jobToggle,
    jobSummary: jobSummary,
    resolveJobItem: resolveJobItem,
    extraTables: function () { return clone(EXTRA_TABLES); },
    notes: function () { return clone(NOTES); },
    noteFor: noteFor,
    specs: function () { return clone(SPECS); },
    gaps: function () { return clone(GAPS); },
    jobTemplates: function () { return clone(JOB_TEMPLATES); },
    validate: validate
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ED_TorqueTools = api;
})(typeof window !== "undefined" ? window : globalThis);
