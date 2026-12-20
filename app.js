/* The Evo Diagnostic — app logic. Plain JavaScript, zero dependencies.
   Stores sessions + baselines on-device (localStorage). Nothing leaves the
   phone unless the user shares it. */
(function () {
  "use strict";
  const D = ED_DATA;
  const $ = (id) => document.getElementById(id);
  /* Escape user-typed / imported text before it goes into innerHTML. */
  const escHtml = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  /* Optional modules, guarded like PartsCore/PG_SWUpdate: if a module
     file ever fails to load, its feature says so instead of throwing. */
  const Wizard = (typeof ED_Wizard !== "undefined") ? ED_Wizard : null;
  const Scoring = (typeof ED_Scoring !== "undefined") ? ED_Scoring : null;
  const Report = (typeof ED_Report !== "undefined") ? ED_Report : null;
  const Handoff = (typeof ED_Handoff !== "undefined") ? ED_Handoff : null;
  const NHTSAmod = (typeof ED_NHTSA !== "undefined") ? ED_NHTSA : null;
  const Tire = (typeof ED_Tire !== "undefined") ? ED_Tire : null;
  const VIN = (typeof ED_VIN !== "undefined") ? ED_VIN : null;
  const Audio = (typeof ED_Audio !== "undefined") ? ED_Audio : null;
  const Shop = (typeof ED_Shop !== "undefined") ? ED_Shop : null;
  /* Shared parts + torque core (pg-parts-core.js): every price and every
     FSM torque value comes from here — data.js holds only the keys (atlas
     part keys, torque table ids + slugs). Guarded like PG_SWUpdate: if
     the module failed to load, price lines stay empty and the Torque tab
     says so, never a guessed value. */
  const PartsCore = (typeof PG_PartsCore !== "undefined") ? PG_PartsCore : null;
  const store = {
    load() { try { return JSON.parse(localStorage.getItem("evo-diagnostic") || "{}"); } catch (e) { return {}; } },
    save(s) { try { localStorage.setItem("evo-diagnostic", JSON.stringify(s)); } catch (e) { /* storage full/blocked: state just won't persist */ } }
  };
  let state = store.load();
  state.sessions = state.sessions || [];
  state.baselines = state.baselines || {};
  state.bikes = state.bikes || [];
  state.bike = state.bike || "b1";
  state.scope = state.scope || "all"; /* v35: "bike" scopes fluids/pressures to the picked bike; "all" is the no-profile browse-everything path */
  state.in_progress = state.in_progress || null;
  const allBikes = () => (state.demoRemoved ? [] : D.roster).concat(state.bikes);

  /* Service-worker update button (sw-update.js): hidden until a new
   * version is waiting. Lives in the header; the .pg-sw-update:hover
   * rule in styles.css holds it still (the house button rule shifts).
   * Guarded so the diagnostic keeps working if the module ever fails
   * to load. */
  const swUpdate = (typeof PG_SWUpdate !== "undefined")
    ? PG_SWUpdate.init({ container: document.querySelector("header") }) : null;

  /* ---------- tabs ---------- */
  document.querySelectorAll(".ed-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".ed-tab").forEach((b) => b.setAttribute("aria-selected", "false"));
      btn.setAttribute("aria-selected", "true");
      document.querySelectorAll(".ed-panel").forEach((p) => p.classList.remove("active"));
      $("panel-" + btn.dataset.tab).classList.add("active");
    });
  });

  /* ---------- bike roster (built-ins + user-added) ---------- */
  const bikeSel = $("bike");
  function renderBikeSel() {
    bikeSel.innerHTML = "";
    allBikes().forEach((b) => {
      const o = document.createElement("option");
      o.value = b.id; o.textContent = b.name + " — " + b.base;
      bikeSel.appendChild(o);
    });
    bikeSel.value = state.bike;
  }
  renderBikeSel();
  bikeSel.addEventListener("change", () => { state.bike = bikeSel.value; store.save(state); renderCarbs(); });

  /* ---------- year-gating (round 3): the picked bike's year narrows the
     year splits in the speedometer and turn-signal trees (gating.js).
     No bike picked, a bike with no year in its name, or a year the tree
     does not cover (1990, 1947) shows everything, as before. Guarded
     like PartsCore: if the module failed to load, nothing is gated. */
  const Gating = (typeof ED_Gating !== "undefined") ? ED_Gating : null;
  function currentBike() { return allBikes().find((b) => b.id === state.bike) || null; }
  function currentBikeYear() { const b = currentBike(); return (Gating && b) ? Gating.bikeYear(b) : null; }
  function gateNoteHtml(hidden) {
    const b = currentBike(); const y = currentBikeYear();
    return (hidden && b && y)
      ? "<p class='ed-note'>Showing only the " + y + " checks for your " + escHtml(b.name) + " — other model years hidden.</p>"
      : "";
  }

  /* ---------- add a bike (any rider) ---------- */
  const addModelSel = $("add-bike-model");
  const blank = document.createElement("option");
  blank.value = ""; blank.textContent = "— pick a model —";
  addModelSel.appendChild(blank);
  D.common_bikes.forEach((b) => {
    const g = document.createElement("optgroup");
    g.label = b.brand;
    b.families.forEach((f) => f.models.forEach((m) => {
      const o = document.createElement("option");
      o.value = b.brand + " " + f.family + " " + m;
      o.textContent = f.family + " " + m;
      g.appendChild(o);
    }));
    addModelSel.appendChild(g);
  });
  $("add-bike-btn").addEventListener("click", () => {
    const custom = $("add-bike-name").value.trim();
    const picked = addModelSel.value;
    const name = custom || picked;
    if (!name) { $("add-bike-status").textContent = "Pick a model or type a name first."; return; }
    const bike = { id: "u" + ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2)), name, base: picked || name, carb: null, timing: name };
    state.bikes.push(bike);
    state.bike = bike.id; state.scope = "bike"; state.profileDone = true;
    if (profile) { try { profile.addBike({ name: name, year: (name.match(/\b(19|20)\d\d\b/) || [null])[0] ? parseInt(name.match(/\b(19|20)\d\d\b/)[0], 10) : null, model: picked || name }); } catch (e) {} }
    store.save(state);
    renderBikeSel();
    renderBaselines();
    renderHistory();
    applyScope();
    $("add-bike-status").textContent = name + " added. Specs stay labeled Evo 1340 — add your own bike's numbers in the Atlas carb list when you know them.";
    $("add-bike-name").value = "";
    addModelSel.value = "";
  });


  /* ---------- v35 simplify: bike-profile-first, calm home, grouped Shop ----------
     Profile uses the shared bike-profile.js keys (pocket-garage-bikes/-next)
     but Diagnostics works standalone: cross-app sharing is not claimed
     until the phone localStorage-isolation probe verifies it. */
  const BikeProfile = (typeof PG_BikeProfile !== "undefined") ? PG_BikeProfile : null;
  let profile = null;
  try { if (BikeProfile) { profile = BikeProfile.create(window.localStorage); profile.load(); } } catch (e) { profile = null; }
  const firstRun = !state.profileDone;
  function bikeFamily() { return Shop ? Shop.bikeScope(currentBike()) : "other"; }
  function applyScope() {
    const scoped = state.scope === "bike";
    const fam = bikeFamily();
    document.querySelectorAll("[data-scope]").forEach((el) => {
      el.style.display = (!scoped || fam === "other" || el.dataset.scope === fam) ? "" : "none";
    });
    const b = currentBike();
    const note = $("shop-scope-note");
    if (note) note.textContent = scoped && b
      ? "Showing what fits your " + b.name + ". Fluids and tire pressures are scoped to this bike — search or Show every card for the rest."
      : "Browsing everything (no bike scope). Pick your bike at the top and fluids and tire pressures narrow to what fits it.";
    const flash = $("flash-input");
    if (flash) { const card = flash.closest(".ed-card"); if (card) card.style.display = (scoped && fam !== "sportster" && fam !== "other") ? "none" : ""; }
    renderProfileChoices();
    const pay = $("profile-payoff");
    if (pay) {
      if (scoped && b && fam !== "other") {
        const rows = (D.shop.fluids_capacities.rows || []).filter((r) => r.scope === fam).slice(0, 3);
        pay.innerHTML = "<h4>Your bike at a glance</h4>" + rows.map((r) =>
          "<p><b>" + r.system + ":</b> " + r.capacity + "<br><span class='ed-note'>" + r.grade + " · " + r.source + "</span></p>").join("") +
          "<button class='ed-btn' id='payoff-fluids' type='button'>All fluids &amp; capacities</button>" +
          "<button class='ed-btn ghost' id='payoff-tires' type='button'>Tire pressures</button>" +
          "<button class='ed-btn ghost' id='payoff-diagnose' type='button'>Something's wrong — diagnose</button>";
        $("payoff-fluids").addEventListener("click", () => openShopCard("fluids-capacities"));
        $("payoff-tires").addEventListener("click", () => openShopCard("tire-reader"));
        $("payoff-diagnose").addEventListener("click", () => { $("tree-list").scrollIntoView({ behavior: "smooth" }); });
      } else pay.innerHTML = "";
    }
  }
  function renderProfileChoices() {
    const wrap = $("profile-choices"); if (!wrap) return;
    wrap.innerHTML = "";
    allBikes().forEach((b) => {
      const btn = document.createElement("button");
      btn.className = "ed-big-choice"; btn.type = "button";
      btn.textContent = (state.scope === "bike" && state.bike === b.id ? "✓ " : "") + b.name;
      btn.addEventListener("click", () => pickBike(b.id));
      wrap.appendChild(btn);
      if (b.demo) {
        const rm = document.createElement("button");
        rm.className = "ed-btn ghost"; rm.type = "button"; rm.textContent = "Remove demo bike";
        rm.addEventListener("click", () => {
          state.demoRemoved = true; state.profileDone = true;
          if (profile) { try { profile.removeBike(b.id); } catch (e) {} }
          if (state.bike === b.id) { state.bike = state.bikes.length ? state.bikes[0].id : ""; state.scope = state.bikes.length ? "bike" : "all"; }
          store.save(state); renderBikeSel(); applyScope();
        });
        wrap.appendChild(rm);
      }
    });
    const note = $("profile-note");
    if (note) note.textContent = firstRun && !state.profileDone
      ? "First, your bike: pick it (or add yours) and fluids, tire pressures and checks show only what fits it. The Fat Boy below is a demo — remove it any time. Or browse everything with no bike picked."
      : (state.scope === "bike" && currentBike()
        ? "Scoped to your " + currentBike().name + ". Pick another bike, or browse everything."
        : "Browsing everything. Pick your bike and fluids, tire pressures and checks narrow to what fits it.");
  }
  function pickBike(id) {
    state.bike = id; state.scope = "bike"; state.profileDone = true;
    store.save(state); renderBikeSel(); renderCarbs();
    const b = currentBike();
    const tm = $("torque-model");
    if (tm && b) { const m = (b.name + " " + (b.base || "")).match(/FLSTF|FLSTC|FLSTS|FXSTC|FXSTS|FXSTSB/); if (m) { tm.value = m[0]; tm.dispatchEvent(new Event("change")); } }
    applyScope();
  }
  bikeSel.addEventListener("change", () => { if (bikeSel.value) pickBike(bikeSel.value); });
  $("profile-browse-all").addEventListener("click", () => { state.scope = "all"; state.profileDone = true; store.save(state); applyScope(); });
  $("profile-add").addEventListener("click", () => {
    const mc = $("more-checks"); if (mc) mc.style.display = "";
    const btn = $("more-checks-btn"); if (btn) btn.setAttribute("aria-expanded", "true");
    $("add-bike-model").scrollIntoView({ behavior: "smooth", block: "center" });
  });
  /* More tabs + more checks disclosures: nothing removed, just folded. */
  $("tabs-more").addEventListener("click", () => {
    const hidden = document.querySelectorAll(".ed-tab.more-hidden");
    const show = hidden.length && getComputedStyle(hidden[0]).display === "none";
    hidden.forEach((b) => { b.classList.toggle("more-hidden", !show); });
    $("tabs-more").textContent = show ? "Less…" : "More…";
    $("tabs-more").setAttribute("aria-expanded", show ? "true" : "false");
  });
  $("more-checks-btn").addEventListener("click", () => {
    const mc = $("more-checks");
    const show = mc.style.display === "none";
    mc.style.display = show ? "" : "none";
    $("more-checks-btn").setAttribute("aria-expanded", show ? "true" : "false");
  });
  /* Grouped Shop: category first, cards inside; search across all cards. */
  const shopCardById = {};
  document.querySelectorAll("#panel-shop .ed-card").forEach((card) => {
    const inner = card.querySelector("div[id]");
    if (inner && inner.id !== "shop-categories") shopCardById[inner.id] = card;
  });
  function showShopCards(ids) {
    Object.entries(shopCardById).forEach(([id, card]) => { card.style.display = ids.includes(id) ? "" : "none"; });
  }
  function openShopCard(id) {
    document.querySelector('[data-tab="shop"]').click();
    showShopCards([id]);
    if (shopCardById[id]) shopCardById[id].scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const catWrap = $("shop-categories");
  (D.shop.categories || []).forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "ed-shop-cat-btn"; btn.type = "button"; btn.dataset.cat = cat.id;
    btn.innerHTML = "<b>" + cat.label + "</b><span>" + cat.blurb + " · " + cat.cards.length + " cards</span>";
    btn.addEventListener("click", () => {
      document.querySelectorAll(".ed-shop-cat-btn").forEach((b) => b.classList.toggle("on", b === btn));
      $("shop-search").value = "";
      showShopCards(cat.cards);
    });
    catWrap.appendChild(btn);
  });
  showShopCards([]);
  $("shop-show-all").addEventListener("click", () => {
    document.querySelectorAll(".ed-shop-cat-btn").forEach((b) => b.classList.remove("on"));
    showShopCards(Object.keys(shopCardById));
  });
  function shopSearch(q) {
    q = q.trim().toLowerCase();
    if (!q) { showShopCards([]); return; }
    const hits = Object.entries(shopCardById)
      .filter(([, card]) => card.textContent.toLowerCase().includes(q)).map(([id]) => id);
    showShopCards(hits);
  }
  $("shop-search").addEventListener("input", (e) => shopSearch(e.target.value));
  /* Home search: shop cards + diagnostic trees, one tap to the thing. */
  $("home-search").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    const wrap = $("home-search-results"); wrap.innerHTML = "";
    if (!q) return;
    Object.entries(shopCardById).forEach(([id, card]) => {
      const title = (card.querySelector("h3") || {}).textContent || id;
      if ((title + " " + card.textContent).toLowerCase().includes(q)) {
        const btn = document.createElement("button");
        btn.className = "ed-big-choice"; btn.type = "button"; btn.textContent = title;
        btn.addEventListener("click", () => openShopCard(id));
        wrap.appendChild(btn);
      }
    });
    D.trees.filter((t) => (t.title + " " + t.system).toLowerCase().includes(q)).forEach((t) => {
      const btn = document.createElement("button");
      btn.className = "ed-big-choice"; btn.type = "button"; btn.textContent = "Diagnose: " + t.title;
      btn.addEventListener("click", () => { document.querySelector('[data-tab="diagnose"]').click(); startTree(t); });
      wrap.appendChild(btn);
    });
    if (!wrap.children.length) wrap.innerHTML = "<p class='ed-note'>Nothing matches — try fluids, tire, belt, converter, or a symptom like no-start.</p>";
  });

  /* ---------- diagnose: tree list + walker ---------- */
  const treeList = $("tree-list");
  D.trees.forEach((t) => {
    const b = document.createElement("button");
    b.className = "ed-tree-btn";
    b.innerHTML = "<span class='tree-main'><b>" + t.title + "</b><span class='tree-sys'>" + t.system + "</span></span><span class='tree-chev' aria-hidden='true'>›</span>";
    b.addEventListener("click", () => startTree(t));
    treeList.appendChild(b);
  });

  /* ---------- wizard front step (batch 2): three questions narrow the
     tree choice. The wizard only suggests — every tree stays directly
     accessible below, and the current flow is unchanged. When it happens
     and how urgent it is are shown back and saved with the diagnosis;
     they do not filter trees (no library data supports that). */
  $("wiz-go").addEventListener("click", () => {
    if (!Wizard) { $("wiz-results").innerHTML = "<p class='ed-note'>The wizard module did not load — every tree is still below.</p>"; return; }
    const wizard = { area: $("wiz-area").value, when: $("wiz-when").value, urgency: $("wiz-urgency").value };
    const suggested = Wizard.suggest(wizard.area, wizard.urgency, D.trees);
    const desc = Wizard.describe(wizard.area, wizard.when, wizard.urgency);
    const note = wizard.urgency === "roadside"
      ? "<p class='ed-note'>Roadside: if it is not safe to ride, do not ride — run the tree parked. Trees with a critical-urgency cause are listed first.</p>"
      : "";
    $("wiz-results").innerHTML = "<p><b>Suggested for " + desc + ":</b></p>" + note +
      suggested.map((t) => "<button class='ed-tree-btn' data-wiz='" + t.id + "'><span class='tree-main'><b>" + t.title + "</b><span class='tree-sys'>" + t.system + "</span></span><span class='tree-chev' aria-hidden='true'>›</span></button>").join("") +
      "<p class='ed-note'>Every tree is still below — the wizard only suggests.</p>";
    $("wiz-results").querySelectorAll("[data-wiz]").forEach((btn) => btn.addEventListener("click", () => {
      const t = D.trees.find((x) => x.id === btn.dataset.wiz);
      if (t) startTree(t, wizard);
    }));
    $("wiz-results").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  /* ---------- roadside mode (v24): same trees, big buttons, roadside
     symptoms first. A refinement of the wizard, not a new capability —
     the symptom buttons open the existing no-start tree, the other
     buttons open existing trees, and nothing new is diagnosed here. */
  const roadsideWizard = { area: "electrical", when: "always", urgency: "roadside" };
  function enterRoadside() {
    if (!Wizard) { $("roadside-symptoms").innerHTML = "<p class='ed-note'>Roadside mode is not available — the wizard module did not load. The trees below still work.</p>"; $("roadside-view").style.display = "block"; return; }
    $("wizard-card").style.display = "none";
    $("resume-banner").style.display = "none";
    $("tree-list").style.display = "none";
    $("tree-kicker").style.display = "none";
    $("roadside-symptoms").innerHTML = Wizard.ROADSIDE_SYMPTOMS.map((s) =>
      "<button class='ed-roadside-btn' data-roadside='" + s.id + "'><b>" + s.label + "</b><span class='ed-note'>" + s.sub + "</span></button>").join("");
    $("roadside-others").innerHTML = Wizard.roadside(D.trees).others.map((t) =>
      "<button class='ed-tree-btn' data-roadside-tree='" + t.id + "'><span class='tree-main'><b>" + t.title + "</b><span class='tree-sys'>" + t.system + "</span></span><span class='tree-chev' aria-hidden='true'>›</span></button>").join("");
    $("roadside-symptoms").querySelectorAll("[data-roadside]").forEach((btn) => btn.addEventListener("click", () => {
      const s = Wizard.ROADSIDE_SYMPTOMS.find((x) => x.id === btn.dataset.roadside);
      const t = s && D.trees.find((x) => x.id === s.tree);
      if (t) startTree(t, roadsideWizard);
    }));
    $("roadside-others").querySelectorAll("[data-roadside-tree]").forEach((btn) => btn.addEventListener("click", () => {
      const t = D.trees.find((x) => x.id === btn.dataset.roadsideTree);
      if (t) startTree(t, roadsideWizard);
    }));
    $("roadside-view").style.display = "block";
    $("roadside-view").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function exitRoadside() {
    $("roadside-view").style.display = "none";
    $("wizard-card").style.display = "block";
    $("tree-list").style.display = "block";
    $("tree-kicker").style.display = "block";
    renderResume();
  }
  $("roadside-enter").addEventListener("click", enterRoadside);
  $("roadside-exit").addEventListener("click", exitRoadside);
  $("roadside-all").addEventListener("click", exitRoadside);

  let current = null; // {tree, step, weights, answers, wizard}
  function startTree(t, wizard) {
    current = { tree: t, step: 0, weights: {}, answers: [], wizard: wizard || null };
    t.causes.forEach((c) => { current.weights[c.cause] = c.weight; });
    saveProgress();
    $("session").style.display = "block";
    $("results").style.display = "none";
    $("session-title").textContent = t.title + " — " + t.system;
    $("session-testcase").textContent = t.test_case || "";
    $("photo-preview").innerHTML = "";
    renderStep();
    $("session").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  /* ---------- resumable trees (batch 2): progress is saved to localStorage
     on every answer (and on start). Reopening the app offers Resume on an
     in-progress tree; finishing or abandoning it clears the saved progress.
     Starting a different tree abandons the old one — the new tree replaces
     the saved progress. */
  function saveProgress() {
    if (!current) { state.in_progress = null; }
    else {
      state.in_progress = {
        tree: current.tree.id, step: current.step, weights: current.weights,
        answers: current.answers, bike: state.bike, wizard: current.wizard || null,
        started: (state.in_progress && state.in_progress.tree === current.tree.id && state.in_progress.started)
          ? state.in_progress.started : new Date().toISOString()
      };
    }
    store.save(state);
  }
  function clearProgress() { state.in_progress = null; store.save(state); renderResume(); }
  function renderResume() {
    const banner = $("resume-banner");
    const p = state.in_progress;
    if (!p) { banner.style.display = "none"; return; }
    const t = D.trees.find((x) => x.id === p.tree);
    if (!t) { state.in_progress = null; store.save(state); banner.style.display = "none"; return; }
    $("resume-text").textContent = t.title + " — step " + (Math.min(p.step, t.steps.length - 1) + 1) + " of " + t.steps.length +
      (p.wizard && Wizard ? " (" + Wizard.describe(p.wizard.area, p.wizard.when, p.wizard.urgency) + ")" : "") +
      ", started " + new Date(p.started || Date.now()).toLocaleString() + ".";
    banner.style.display = "block";
  }
  $("resume-btn").addEventListener("click", () => {
    const p = state.in_progress;
    if (!p) return;
    const t = D.trees.find((x) => x.id === p.tree);
    if (!t) return;
    current = { tree: t, step: Math.min(p.step, t.steps.length), weights: p.weights || {}, answers: p.answers || [], wizard: p.wizard || null };
    t.causes.forEach((c) => { if (!(c.cause in current.weights)) current.weights[c.cause] = c.weight; });
    state.bike = p.bike || state.bike;
    store.save(state);
    renderBikeSel();
    $("session").style.display = "block";
    $("results").style.display = "none";
    $("session-title").textContent = t.title + " — " + t.system;
    $("session-testcase").textContent = t.test_case || "";
    $("photo-preview").innerHTML = "";
    $("resume-banner").style.display = "none";
    renderStep();
    $("session").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  $("resume-discard").addEventListener("click", () => { clearProgress(); });
  $("abandon-tree").addEventListener("click", () => {
    current = null;
    clearProgress();
    $("session").style.display = "none";
    $("results").style.display = "none";
  });
  renderResume();
  function renderStep() {
    const t = current.tree, el = $("tree-step");
    if (current.step >= t.steps.length) return finishTree();
    const s = t.steps[current.step];
    const year = currentBikeYear();
    const gq = Gating ? Gating.gateTreeText(t.id, t, s.q, year) : { text: s.q, hidden: false };
    const gn = Gating ? Gating.gateTreeText(t.id, t, s.note, year) : { text: s.note, hidden: false };
    el.innerHTML = "<p><b>Step " + (current.step + 1) + " of " + t.steps.length + ":</b> " + gq.text + "</p>" +
      gateNoteHtml(gq.hidden || gn.hidden) +
      "<p class='ed-note'>" + gn.text + " <i>Source: " + s.cite + "</i></p>" +
      "<button class='ed-btn' id='ans-yes'>Yes</button>" +
      "<button class='ed-btn ghost' id='ans-no'>No</button>";
    $("ans-yes").addEventListener("click", () => answer(true));
    $("ans-no").addEventListener("click", () => answer(false));
  }
  function answer(yes) {
    if (!current) return; // stale click after the tree finished
    const t = current.tree;
    if (current.step >= t.steps.length) return; // stale click after the tree finished
    const s = t.steps[current.step];
    current.answers.push({ q: s.q, a: yes ? "yes" : "no" });
    if (Scoring) current.weights = Scoring.applyAnswer(current.weights, t.causes, s.yes, yes);
    current.step++;
    saveProgress();
    renderStep();
  }
  /* ---------- parts & prices (checked Nov 24, 2026; link out to verify) ----------
     Prices come from the shared parts core, never from data.js. A `see`
     pointer is shown as-is (its note + the kit it ships in), never
     silently followed. No core, no price line — never a guessed value. */
  function formatCheckDate(iso) {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const parts = String(iso || "").split("-");
    if (parts.length !== 3) return String(iso || "");
    const m = parseInt(parts[1], 10);
    return (months[m - 1] || "") + " " + parseInt(parts[2], 10) + ", " + parts[0];
  }
  function priceHtml(keys) {
    if (!PartsCore) return "";
    const entries = (Array.isArray(keys) ? keys : [keys]).flatMap((k) => {
      const e = PartsCore.getPrice(k);
      return e ? [e] : [];
    });
    if (!entries.length) return "";
    const lines = [];
    const priced = [];
    entries.forEach((r) => {
      if (r.see) {
        const rec = PartsCore.getPrice(r.see);
        if (rec) {
          lines.push(r.note + " <a href='" + rec.url + "' target='_blank' rel='noopener'>" + rec.name + " — $" + rec.price.toFixed(2) + "</a> (" + rec.source + ", checked " + formatCheckDate(rec.date) + ")");
          priced.push(rec);
        }
        return;
      }
      lines.push("<a href='" + r.url + "' target='_blank' rel='noopener'>" + r.name + " — $" + r.price.toFixed(2) + "</a> (" + r.source + ", checked " + formatCheckDate(r.date) + ")" +
        (r.note ? "<br><span class='ed-note'>" + r.note + "</span>" : ""));
      priced.push(r);
    });
    const multi = Array.isArray(keys) && keys.length > 1;
    const label = multi ? "Parts that fix this (the test says which one):" : "Part:";
    const diy = priced.length === 0 ? ""
      : priced.length === 1
      ? "DIY about $" + priced[0].price.toFixed(2) + " in parts"
      : "DIY $" + Math.min(...priced.map((r) => r.price)).toFixed(2) + "–$" + Math.max(...priced.map((r) => r.price)).toFixed(2) + " in parts, depending which one the test points to";
    return "<br>" + label + " " + lines.join("<br>") + "<br>" + diy + " · Shop: parts + ask your shop for labor — no shop publishes a labor rate for this.";
  }
  function finishTree() {
    $("tree-step").innerHTML = ""; // no stale Yes/No buttons left to click
    clearProgress(); // a finished tree has no progress left to resume
    const t = current.tree;
    const ranked = t.causes.map((c) => ({ ...c, score: current.weights[c.cause] || 0 }))
      .sort((a, b) => b.score - a.score);
    const top = ranked[0];
    const verdict = top.urgency === "critical"
      ? { cls: "no", text: "DO NOT RIDE — " + top.cause + ". " + top.ride }
      : top.urgency === "high"
        ? { cls: "soon", text: "Fix before a real ride — " + top.cause + ". " + top.ride }
        : { cls: "ok", text: "Likely rideable — " + top.cause + ". " + top.ride };
    const total = ranked.reduce((s, c) => s + c.score, 0) || 1;
    /* Year-gating (round 3): the picked bike's year narrows the year
       splits in the cause tests of the two gated trees. The shared
       report and the saved session keep the full ungated text — the
       report is the record; the screen is the walk. */
    const year = currentBikeYear();
    const gated = ranked.map((c) => Gating ? Gating.gateTreeText(t.id, t, c.test, year) : { text: c.test, hidden: false });
    const anyGated = gated.some((g) => g.hidden);
    let html = "<h3>Ranked likely causes</h3>" +
      "<p class='ed-note'>Ranked by the checks you just ran. Every cause names its confirming test — run it before buying parts. Confidence is a share of the weight from your answers, not a measurement. NHTSA counts, where shown, are owner complaints filed for the cause's whole component family — not for that exact fault.</p>" +
      "<div class='ed-verdict " + verdict.cls + "'>Safe to ride? " + verdict.text + "</div>" +
      gateNoteHtml(anyGated);
    ranked.forEach((c, i) => {
      const pct = Math.round((c.score / total) * 100);
      const nhtsa = (bundle && NHTSAmod) ? NHTSAmod.complaintForCause(bundle.complaint_counts_by_component, t.system, c.cause) : null;
      html += "<div class='ed-cause " + c.urgency + "'><b>" + c.cause + "</b> — " + pct + "%" +
        "<br>Confirming test: " + gated[i].text +
        "<br>Fix: " + c.fix +
        (c.source ? "<br><span class='ed-note'>Source: " + c.source + "</span>" : "") +
        (nhtsa ? "<br><span class='ed-note'>NHTSA: " + NHTSAmod.complaintLabel(nhtsa) + " — of " + bundle.complaint_total + " owner complaints in the bundle.</span>" : "") +
        (c.part ? priceHtml(c.part) : "") +
        "<br>Urgency: " + c.urgency + "</div>";
    });
    html += "<p class='ed-note'>DIY vs shop: the checks above are driveway work with basic tools. " +
      "A bottom-end knock or a brake leak is shop work. Prices were read from live product pages Nov 24, 2026, with a link out per part — verify before you buy, prices move.</p>" +
      "<button class='ed-btn' id='share-diag'>Share this diagnosis</button> " +
      "<button class='ed-btn ghost' id='copy-diag'>Copy report</button> " +
      "<button class='ed-btn ghost' id='save-diag'>Save session</button> " +
      "<button class='ed-btn' id='send-carb'>Send to Carb Journal</button> " +
      "<button class='ed-btn' id='send-log'>Send to Bike Log</button>";
    const res = $("results");
    res.innerHTML = html;
    res.style.display = "block";
    $("share-diag").addEventListener("click", () => shareDiagnosis(t, ranked, verdict.text));
    $("copy-diag").addEventListener("click", () => copyDiagnosis(t, ranked, verdict.text));
    $("send-carb").addEventListener("click", () => sendDiagnosis(t, ranked, verdict.text, "diagnosis-to-carb"));
    $("send-log").addEventListener("click", () => sendDiagnosis(t, ranked, verdict.text, "diagnosis-to-task"));
    const savedAnswers = current.answers, savedWizard = current.wizard || null;
    let diagSaved = false;
    $("save-diag").addEventListener("click", () => {
      if (diagSaved) return; // double-tap must not write duplicate history
      diagSaved = true;
      state.sessions.push({ when: new Date().toISOString(), bike: state.bike, tree: t.id, answers: savedAnswers, ranked: ranked.map((c) => c.cause), verdict: verdict.text, result: top.cause, wizard: savedWizard });
      store.save(state);
      renderHistory();
      $("save-diag").textContent = "Saved";
      $("save-diag").disabled = true;
    });
    current = null; // finished: no in-progress tree left to answer or re-save
    res.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  /* ---------- shareable report (batch 2): plain text, built by ED_Report —
     bike, date, symptom, severity, safe-to-ride verdict, ranked causes
     with their sources, next step. Web Share where available, clipboard
     fallback. No PDF, no network. */
  function buildReportText(t, ranked, verdict) {
    const bike = allBikes().find((b) => b.id === state.bike);
    if (!Report) return "Evo Diagnostic — " + (bike ? bike.name : state.bike) + "\n" + t.title + "\n" + verdict + "\n" + ranked.map((c, i) => (i + 1) + ". " + c.cause).join("\n");
    return Report.build({
      bike: bike ? bike.name : state.bike,
      date: new Date().toLocaleString(),
      tree: t, ranked, verdict
    });
  }
  function shareDiagnosis(t, ranked, verdict) {
    const text = buildReportText(t, ranked, verdict);
    if (navigator.share) navigator.share({ title: "Evo Diagnostic", text }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => alert("Diagnosis copied — paste it to your mechanic or forum."));
    else alert("Sharing is not available in this browser — the report is on screen; copy it by hand.");
  }
  function copyDiagnosis(t, ranked, verdict) {
    const text = buildReportText(t, ranked, verdict);
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => alert("Report copied — paste it to your mechanic or forum."));
    else alert("Clipboard is not available in this browser — the report is on screen; copy it by hand.");
  }
  /* ---------- handoff send (HANDOFF-FORMAT.md v1) ---------- */
  function sendDiagnosis(t, ranked, verdict, kind) {
    const top = ranked[0];
    const bike = allBikes().find((b) => b.id === state.bike);
    if (!Handoff) { alert("Handoff is not available — the handoff module did not load. Copy the report instead."); return; }
    const url = Handoff.buildUrl(kind, { rosterKey: state.bike, name: bike ? bike.name : state.bike }, t, top, ranked, verdict);
    window.location.href = url;
  }

  /* Schematics are 420-unit viewBoxes with 10-13px text — illegible at
     phone width. Render them wider than the card and scroll sideways. */
  document.querySelectorAll('svg[viewBox^="0 0 420"]').forEach((svg) => {
    const wrap = document.createElement("div");
    wrap.className = "ed-schematic-scroll";
    svg.parentNode.insertBefore(wrap, svg);
    wrap.appendChild(svg);
    const hint = document.createElement("p");
    hint.className = "ed-note";
    hint.textContent = "Diagram is enlarged — scroll sideways to read it. Tap a labeled box for the part.";
    wrap.parentNode.insertBefore(hint, wrap.nextSibling);
  });

  /* ---------- atlas: tap-to-identify ---------- */
  document.querySelectorAll(".ed-part").forEach((el) => {
    el.addEventListener("click", () => {
      const p = D.parts[el.dataset.part];
      const box = $("part-detail");
      if (!p) { box.innerHTML = "<p class='ed-note'>No record for that part yet.</p>"; return; }
      box.innerHTML = "<h3>" + p.name + "</h3>" +
        "<p>" + p.fn + "</p>" +
        "<p><b>Spec:</b> " + p.spec + "</p>" +
        "<p><b>How it usually fails:</b> " + p.failures + "</p>" +
        (PartsCore && PartsCore.getPrice(el.dataset.part) ? "<p>" + priceHtml(el.dataset.part).replace(/^<br>/, "") + "</p>" : "") +
        "<p class='ed-note'>Source: " + p.source + "</p>";
      box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });
  $("photo").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      const scale = Math.min(1, 800 / img.width);
      c.width = img.width * scale; c.height = img.height * scale;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 400) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
      r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
      const hex = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
      const bright = (r + g + b) / 3;
      const plug = bright > 200 ? "White / very light — reads LEAN. Cross-check with the roll-off test, never judge from one photo."
        : bright > 140 ? "Light tan — about right for a plug reading."
        : bright > 80 ? "Dark tan to brown — slightly rich or normal depending on the bike."
        : "Black / sooty — reads RICH.";
      $("photo-preview").innerHTML =
        "<img class='ed-photo' src='" + c.toDataURL("image/jpeg", 0.8) + "' alt='Uploaded photo'>" +
        "<p class='ed-note'>Sampled average color: <span class='ed-mono'>" + hex + "</span>. " +
        "This is a rough average of the whole photo, not a lab reading — lighting changes everything. " +
        "As a plug read: " + plug + "</p>";
    };
    img.onloadend = () => { if (img.src.indexOf("blob:") === 0) URL.revokeObjectURL(img.src); };
    img.src = URL.createObjectURL(f);
  });

  /* ---------- atlas ---------- */
  /* Round 3 (Nov 25, 2026): the Softail still used to appear twice — a
     thumbnail in this grid and the large tappable map below. The map
     stays (it is the interactive surface); photos flagged in_photo_map
     are skipped here, so each own photo appears once. */
  const grid = $("cc-grid");
  (D.own_photos || []).filter((p) => !p.in_photo_map).forEach((p) => {
    const d = document.createElement("div");
    d.innerHTML = "<img class='ed-thumb' src='" + p.file + "' alt='" + p.subject + "' loading='lazy'>" +
      "<p><b>" + p.subject + "</b><br><span class='ed-credit'>" + p.credit + "</span></p>";
    grid.appendChild(d);
  });
  D.cc_photos.forEach((p) => {
    const d = document.createElement("div");
    d.innerHTML = "<a href='" + p.page + "'><img class='ed-thumb' src='" + p.file + "' alt='" + p.subject + "' loading='lazy'></a>" +
      "<p><b>" + p.subject + "</b><br><span class='ed-credit'>" + p.credit + "</span></p>";
    grid.appendChild(d);
  });
  function renderCarbs() {
    const el = $("carb-list");
    el.innerHTML = Object.values(D.carbs).map((c) => {
      const lines = [c.name + " — " + c.bike];
      if (c.main) lines.push("Main " + c.main + (c.pilot ? " / pilot " + c.pilot : "") + (c.intermediate ? " / intermediate " + c.intermediate : ""));
      if (c.mixture) lines.push("Mixture " + c.mixture);
      if (c.float) lines.push("Float " + c.float);
      if (c.jetting === null) lines.push("Jetting: not published — left blank, never guessed");
      lines.push("Source: " + c.source);
      return "<p>" + lines.join("<br>") + "</p>";
    }).join("");
  }
  renderCarbs();
  $("supplier-list").innerHTML = D.parts_suppliers.map((s) =>
    "<p><a href='" + s.url + "'>" + s.name + "</a> — " + s.note + "</p>").join("");
  $("local-list").innerHTML = D.local_shops.map((s) =>
    "<div class='ed-cause'><b>" + s.name + "</b> — " + s.kind +
    "<br>" + s.address +
    (s.phone ? "<br><a href='tel:" + String(s.phone).replace(/[^0-9]/g, "") + "'>" + s.phone + "</a>" : "") +
    (s.url ? " · <a href='" + s.url + "'>Website</a>" : "") +
    "<br><span class='ed-note'>" + s.note + "</span></div>").join("");

  /* ---------- "Before you start" safety block (batch 2): one consistent
     block at the top of every guided hands-on card. Generic shop safety
     (D.safety_block) — the battery items are FSM §8 warnings. */
  function safetyHtml() {
    const b = D.safety_block;
    return "<div class='ed-safety'><b>" + b.title + "</b><ul>" +
      b.items.map((i) => "<li>" + i + "</li>").join("") + "</ul>" +
      "<p class='ed-note'>" + b.note + "</p></div>";
  }

  /* ---------- battery & charging guided tests (FSM #99482-98 section 8) ---------- */
  $("charging-tests").innerHTML =
    safetyHtml() +
    "<p class='ed-note'>" + D.charging_tests.intro + " <i>Source: " + D.charging_tests.ref + "</i></p>" +
    D.charging_tests.steps.map((s, i) =>
      "<div class='ed-cause'><b>" + (i + 1) + ". " + s.title + "</b>" +
      "<br>How: " + s.how +
      "<br>Pass: " + s.pass +
      "<br>Fail: " + s.fail + "</div>").join("") +
    D.charging_tests.notes.map((n) => "<p class='ed-note'>" + n + "</p>").join("");

  /* ---------- compression test guided card (FSM #99482-98 §3, pp. 3-11–3-12) ---------- */
  $("compression-tests").innerHTML =
    safetyHtml() +
    "<p class='ed-note'>" + D.compression_tests.intro + " Tool: " + D.compression_tests.tool + " <i>Source: " + D.compression_tests.ref + "</i></p>" +
    D.compression_tests.steps.map((s, i) =>
      "<div class='ed-cause'><b>" + (i + 1) + ". " + s.title + "</b>" +
      "<br>How: " + s.how +
      "<br>Pass: " + s.pass +
      "<br>Fail: " + s.fail + "</div>").join("") +
    "<h4>Diagnostic chart — what the readings mean</h4>" +
    D.compression_tests.chart.map((c) =>
      "<div class='ed-cause'><b>" + c.label + "</b> — " + c.text + "</div>").join("") +
    "<p class='ed-note'>Leakdown test: " + D.compression_tests.leakdown + "</p>" +
    D.compression_tests.notes.map((n) => "<p class='ed-note'>" + n + "</p>").join("");

  /* ---------- listen: RPM meter + quick-listen + baselines ---------- */
  let listening = false;
  $("rpm-start").addEventListener("click", () => {
    if (listening) return;
    if (!Audio) { $("rpm-verdict").textContent = "The audio module did not load — the RPM meter is not available."; return; }
    listening = true;
    const ok = Audio.start((rpm) => {
      $("rpm").textContent = rpm == null ? "—" : rpm;
      if (rpm != null) {
        $("rpm-bar").style.width = Math.min(100, (rpm / 2000) * 100) + "%";
        const v = Audio.inIdleSpec(rpm, D.specs.idle_rpm);
        $("rpm-verdict").textContent = v === "in-spec" ? "In spec: 1000-1050 rpm. That is a healthy Evo idle."
          : v === "low" ? "Below the 1000-1050 rpm factory idle. Check the idle speed screw and the lean-idle tree."
          : "Above the 1000-1050 rpm factory idle. Check for an intake leak or a stuck enrichener.";
      } else {
        $("rpm-verdict").textContent = "No clear pulse — hold the phone closer to the exhaust, away from wind.";
      }
    }, (err) => { $("rpm-verdict").textContent = err; listening = false; });
    if (!ok) listening = false;
  });
  $("rpm-stop").addEventListener("click", () => { if (Audio) Audio.stop(); listening = false; $("rpm").textContent = "—"; });

  $("quick-start").addEventListener("click", () => {
    if (listening) { $("quick-status").textContent = "Already listening — stop the current listen first."; return; }
    if (!Audio) { $("quick-status").textContent = "The audio module did not load — quick-listen is not available."; return; }
    listening = true;
    $("quick-status").textContent = "Listening for 10 seconds — hold still near the exhaust…";
    $("quick-results").innerHTML = "";
    const samples = [];
    const specFrames = [];
    let specSr = 0, specFft = 0;
    let quickTimer = null;
    const quickOk = Audio.start((rpm) => { if (rpm != null) samples.push(rpm); },
      (err) => { $("quick-status").textContent = err; listening = false; if (quickTimer) clearTimeout(quickTimer); },
      (frame, sr, fft) => { specFrames.push(frame); specSr = sr; specFft = fft; });
    if (!quickOk) { listening = false; return; }
    quickTimer = setTimeout(() => {
      Audio.stop();
      listening = false;
      if (!samples.length) { $("quick-status").textContent = "No clear pulse in 10 seconds. Try again closer to the exhaust."; return; }
      const avg = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
      const sd = Math.round(Math.sqrt(samples.reduce((a, b) => a + (b - avg) * (b - avg), 0) / samples.length));
      const v = Audio.inIdleSpec(avg, D.specs.idle_rpm);
      const stable = sd < 40;
      const hints = [];
      if (!stable) hints.push({ s: "Misfire pops / uneven firing", test: "Plug + coil checks (see Ignition tree)" });
      if (v === "low") hints.push({ s: "Lean idle", test: "Run the Lean idle tree — intake seals, then intermediate jet" });
      if (v === "high") hints.push({ s: "Intake leak or stuck enrichener", test: "Carb-cleaner spray test at the seals" });
      hints.push({ s: "Lifter tick (half engine speed)", test: "Check lifter bleed-down and oil" });
      $("quick-status").textContent = "RPM " + avg + " (stability ±" + sd + " rpm) — " + (stable ? "steady idle" : "uneven idle") + ".";
      const nowBands = Audio.spectrumToBands(Audio.averageSpectrum(specFrames), specSr, specFft);
      const base = state.baselines[state.bike];
      const cmp = base ? Audio.compareBaseline({ rpm: avg, sd, spectrum: nowBands }, base) : null;
      $("quick-results").innerHTML = "<h3>Top likely sounds</h3><p class='ed-note'>Hints from 10 seconds of sound, never a verdict. Each names its confirming test.</p>" +
        (cmp ? "<div class='ed-verdict " + (cmp.verdict === "close" ? "ok" : "soon") + "'>vs your baseline: " + (cmp.rpmDelta >= 0 ? "+" : "") + cmp.rpmDelta + " rpm" + (cmp.sdDelta != null ? ", stability " + (cmp.sdDelta >= 0 ? "+" : "") + cmp.sdDelta : "") + " — " + cmp.text + "</div>" : "<p class='ed-note'>No baseline for this bike yet — save one in Healthy baselines and future listens compare against it.</p>") +
        spectrumHtml(cmp, base, nowBands) +
        hints.slice(0, 3).map((h, i) => "<div class='ed-cause'><b>" + (i + 1) + ". " + h.s + "</b><br>Confirming test: " + h.test + "</div>").join("");
      wireSpectrumTreeButtons($("quick-results"));
    }, 10000);
  });

  /* ---------- spectrum comparison display ----------
     Which diagnostic tree a changed band genuinely points at. A band
     with no entry has no tree in this app — the UI says so rather than
     stretching one. Sound never asserts a cause; the tree does the
     confirming, with its own tests. */
  const SPECTRUM_TREE_LINKS = {
    rumble: "engine-noise",
    lowmid: "engine-noise",
    mid: "primary-drive",
    uppermid: "engine-noise",
    tick: "engine-noise",
    hiss: "engine-noise"
  };
  function fmtFreq(hz) { return hz >= 1000 ? (hz / 1000) + "k" : String(hz); }
  function spectrumChartSvg(bands) {
    const BOT = 150, TOP = 8, MIN = -90, MAX = -30;
    const h = (db) => Math.max(0, Math.min(1, (db - MIN) / (MAX - MIN))) * (BOT - TOP);
    let s = "<svg viewBox='0 0 560 190' style='width:100%;height:auto;display:block;background:#0d0d10;border:1px solid #333;border-radius:8px' role='img' aria-label='Spectrum chart: baseline vs now, per frequency band'>";
    [-90, -60, -30].forEach((db) => {
      const y = BOT - h(db);
      s += "<line x1='0' y1='" + y + "' x2='560' y2='" + y + "' stroke='#333' stroke-width='1'/><text x='4' y='" + (y - 3) + "' fill='#999' font-size='10'>" + db + " dB</text>";
    });
    bands.forEach((b, i) => {
      const x = 8 + i * 69;
      const hb = h(b.base), hn = h(b.now);
      s += "<rect x='" + x + "' y='" + (BOT - hb) + "' width='26' height='" + hb + "' fill='#9d6bff'/>";
      s += "<rect x='" + (x + 30) + "' y='" + (BOT - hn) + "' width='26' height='" + hn + "' fill='#d9d9e0'/>";
      s += "<text x='" + (x + 28) + "' y='164' fill='#bbb' font-size='10' text-anchor='middle'>" + b.label + "</text>";
      s += "<text x='" + (x + 28) + "' y='177' fill='#888' font-size='9' text-anchor='middle'>" + fmtFreq(b.lo) + "–" + fmtFreq(b.hi) + " Hz</text>";
    });
    return s + "</svg>";
  }
  function spectrumHtml(cmp, base, nowBands) {
    if (!base) return "";
    if (!base.spectrum) return "<h3>Sound spectrum vs baseline</h3><p class='ed-note'>This baseline has no spectrum stored yet — it was saved before spectrum capture, or the capture had no frequency data. Re-save it in Healthy baselines and future listens compare the sound itself, not just RPM.</p>";
    if (!cmp || !cmp.spectrum) return "<h3>Sound spectrum vs baseline</h3><p class='ed-note'>The stored spectrum uses an older band layout — re-save the baseline in Healthy baselines to compare spectra again.</p>";
    if (!nowBands) return "<h3>Sound spectrum vs baseline</h3><p class='ed-note'>No spectrum captured this listen — the frequency data came back empty. The RPM comparison above still stands.</p>";
    const spec = cmp.spectrum;
    const unchanged = spec.bands.filter((b) => !b.changed).map((b) => b.label).join(", ");
    let html = "<h3>Sound spectrum vs baseline</h3>" +
      "<p class='ed-note'>Spectrum comparison is not yet validated against real recordings — it is proven on synthetic test tones only. It shows WHERE the sound changed, never what caused it.</p>" +
      spectrumChartSvg(spec.bands) +
      "<p class='ed-note'><span style='color:#9d6bff'>&#9632;</span> baseline &nbsp; <span style='color:#d9d9e0'>&#9632;</span> now &nbsp;·&nbsp; a band counts as changed at ±6 dB or more</p>";
    spec.bands.filter((b) => b.changed).forEach((b) => {
      const treeId = SPECTRUM_TREE_LINKS[b.id];
      const tree = treeId ? D.trees.find((t) => t.id === treeId) : null;
      let note;
      if (b.id === "air") note = "Air is the wind / mic-noise control band — if only this band moved, suspect wind, not the engine. No tree maps to it.";
      else if (!tree) note = "No tree in this app maps to this band alone — the RPM comparison above is the read that matters here.";
      else note = "A change " + (b.delta > 0 ? "up here" : "down here") + " is the kind of thing the " + tree.title + " covers — run it.";
      html += "<div class='ed-safety'><b>" + b.label + " (" + fmtFreq(b.lo) + "–" + fmtFreq(b.hi) + " Hz): " + (b.delta >= 0 ? "+" : "") + b.delta + " dB</b> — " + b.base + " dB baseline, " + b.now + " dB now. " + b.lives + ".<br>" + note +
        (tree ? "<br><button class='ed-btn ghost' data-spectrum-tree='" + tree.id + "'>Run the " + tree.title + "</button>" : "") + "</div>";
    });
    if (!spec.changed.length) html += "<p class='ed-note'>No band moved more than ±6 dB — the sound itself matches your baseline.</p>";
    else if (unchanged) html += "<p class='ed-note'>No change (±6 dB or less) in: " + unchanged + ".</p>";
    return html;
  }
  function wireSpectrumTreeButtons(el) {
    el.querySelectorAll("[data-spectrum-tree]").forEach((btn) => btn.addEventListener("click", () => {
      const t = D.trees.find((x) => x.id === btn.dataset.spectrumTree);
      if (t) startTree(t);
    }));
  }

  /* ---------- video: 10-second clips ---------- */
  $("clip-record").addEventListener("click", () => {
    const status = $("clip-status"), preview = $("clip-preview"), dl = $("clip-download");
    status.textContent = "Asking for the camera…";
    preview.style.display = "none"; dl.innerHTML = "";
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      status.textContent = "This browser cannot record video. The photo upload and the RPM meter still work.";
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then((stream) => {
      const type = $("clip-type").value;
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || "video/webm" });
        const url = URL.createObjectURL(blob);
        if (preview.src && preview.src.indexOf("blob:") === 0) URL.revokeObjectURL(preview.src);
        preview.src = url; preview.style.display = "block";
        const bike = allBikes().find((b) => b.id === state.bike);
        dl.innerHTML = "<a href='" + url + "' download='evo-clip-" + escHtml(type) + ".webm'>Download this clip</a> <span class='ed-note'>(" + escHtml(type) + ", " + escHtml(bike ? bike.name : "") + ", " + new Date().toLocaleString() + " — clips live in this visit only)</span>";
        status.textContent = "Recorded. Play it back, download it, and attach the file when you share a diagnosis.";
      };
      rec.start();
      let left = 10;
      status.textContent = "Recording… " + left + " s";
      const tick = setInterval(() => {
        left--;
        if (left <= 0) { clearInterval(tick); if (rec.state !== "inactive") rec.stop(); }
        else status.textContent = "Recording… " + left + " s";
      }, 1000);
    }).catch((e) => { status.textContent = "Camera unavailable: " + (e && e.message ? e.message : e) + ". Check the browser permission and try again."; });
  });

  $("baseline-save").addEventListener("click", () => {
    if (listening) { $("baseline-list").innerHTML = "<p class='ed-note'>Already listening — stop the current listen first.</p>"; return; }
    if (!Audio) { $("baseline-list").innerHTML = "<p class='ed-note'>The audio module did not load — baselines are not available.</p>"; return; }
    listening = true;
    $("baseline-list").innerHTML = "<p class='ed-note'>Recording 10 seconds of idle…</p>";
    const samples = [];
    const specFrames = [];
    let specSr = 0, specFft = 0;
    let baseTimer = null;
    const baseOk = Audio.start((rpm) => { if (rpm != null) samples.push(rpm); },
      (err) => { $("baseline-list").textContent = err; listening = false; if (baseTimer) clearTimeout(baseTimer); },
      (frame, sr, fft) => { specFrames.push(frame); specSr = sr; specFft = fft; });
    if (!baseOk) { listening = false; return; }
    baseTimer = setTimeout(() => {
      Audio.stop();
      listening = false;
      if (!samples.length) { $("baseline-list").innerHTML = "<p class='ed-note'>No clear pulse. Try again closer to the exhaust.</p>"; return; }
      const avg = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
      const sd = Math.round(Math.sqrt(samples.reduce((a, b) => a + (b - avg) * (b - avg), 0) / samples.length));
      const spectrum = Audio.spectrumToBands(Audio.averageSpectrum(specFrames), specSr, specFft);
      state.baselines[state.bike] = { rpm: avg, sd, when: new Date().toISOString() };
      if (spectrum) { state.baselines[state.bike].spectrum = spectrum; state.baselines[state.bike].spectrumVersion = Audio.SPECTRUM_VERSION; }
      store.save(state);
      renderBaselines();
    }, 10000);
  });
  function renderBaselines() {
    const el = $("baseline-list");
    const rows = Object.entries(state.baselines).map(([bid, b]) => {
      const bike = allBikes().find((x) => x.id === bid);
      return "<p>" + escHtml(bike ? bike.name : bid) + ": " + b.rpm + " rpm" + (b.sd != null ? " (±" + b.sd + ")" : "") + ", recorded " + new Date(b.when).toLocaleDateString() +
        (b.spectrum ? " · spectrum stored" : " · no spectrum yet — re-save to add one") + "</p>";
    });
    el.innerHTML = rows.length ? rows.join("") : "<p class='ed-note'>No baselines yet.</p>";
  }
  renderBaselines();
  $("sound-list").innerHTML = D.sound_hints.map((s) =>
    "<p><b>" + s.sound + "</b> — " + s.rate + "<br><span class='ed-note'>Confirming test: " + s.test + " · Urgency: " + s.urgency + "</span></p>").join("");
  /* ---------- listen and compare (YouTube links only) ---------- */
  $("compare-list").innerHTML = D.listen_compare.map((c) =>
    "<div class='ed-cause'><b>" + c.sound + "</b> — " + c.bike +
    "<br>" + c.claim +
    "<br><a href='" + c.url + "' target='_blank' rel='noopener'>Watch on YouTube</a>" +
    "<br><span class='ed-note'>Caveat: " + c.caveat + "</span></div>").join("");
  /* ---------- torque & specs (FSM #99482-98 §2) ----------
     Rows come from the shared parts core via the data.js index (table id
     + ordered slug list) — never a bare fastener name, so the Sportster
     and Softail values for the same fastener stay separate. The Clymer
     chapter is local (not in the core v1) and renders after the module
     chapters, same heading + row shape. No core, no torque tables.
     v26 (torque-tools.js, folded in from the staged Torque & Spec
     Lookup): supplemental rows, per-row notes, model filter, starring,
     the job list, the converter, shop specs and the gaps list. The 71
     core rows are NOT duplicated anywhere here — they still come from
     the core, and the job list resolves rows through the same index. */
  const TorqueTools = (typeof ED_TorqueTools !== "undefined") ? ED_TorqueTools : null;
  const LS_TQ_JOB = "evo-diagnostic-torque-job-v1";
  const LS_TQ_FAVS = "evo-diagnostic-torque-favs-v1";
  function tqLoadJSON(key, fallback) { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; } }
  function tqSaveJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full/blocked: state just won't persist */ } }
  let tqJob = tqLoadJSON(LS_TQ_JOB, { version: 1, items: [] });
  if (!tqJob || !Array.isArray(tqJob.items)) tqJob = { version: 1, items: [] };
  let tqFavs = tqLoadJSON(LS_TQ_FAVS, []);
  if (!Array.isArray(tqFavs)) tqFavs = [];
  const tqState = { query: "", model: "ALL", starredOnly: false };
  function torqueRowsFor(t) {
    if (!PartsCore) return [];
    return t.slugs.map((s) => PartsCore.getTorque(t.id, s)).filter(Boolean);
  }
  /* Flat row list for search / job list: every core row (table id +
     title + ref attached) plus the supplemental rows, each carrying
     its note. Clymer rows are local specs, not torque rows — they
     stay out of the job list and out of the count. */
  function torqueAllRows() {
    if (!PartsCore) return [];
    const rows = [];
    const pushTable = (id, title, ref, list) => list.forEach((r) => rows.push({
      tableId: id, tableTitle: title, ref, fastener: r.fastener, slug: r.slug,
      value: r.value, models: r.models || null,
      note: TorqueTools ? TorqueTools.noteFor(id, r.slug) : null
    }));
    pushTable(D.torque.sec2.id, "Specifications", "FSM §2, pp. 2-1–2-3", torqueRowsFor(D.torque.sec2));
    D.torque.chapters.forEach((c) => pushTable(c.id, c.title, c.ref, torqueRowsFor(c)));
    if (TorqueTools) TorqueTools.extraTables().forEach((t) => pushTable(t.id, t.title, t.ref, t.rows.map((r) => ({ fastener: r.fastener, slug: r.slug, value: r.value, models: r.models || null }))));
    return rows;
  }
  function torqueRowHtml(r) {
    const key = r.tableId + ":" + r.slug;
    const starred = tqFavs.indexOf(key) >= 0;
    const note = r.note ? "<p class='ed-tq-note'>" + r.note + "</p>" : "";
    return "<div class='ed-cause'><b>" + r.fastener + "</b>" +
      "<button type='button' class='ed-star tq-star' data-table='" + r.tableId + "' data-slug='" + r.slug + "' title='Star this fastener' aria-label='Star " + r.fastener + "'>" + (starred ? "★" : "☆") + "</button>" +
      "<br>" + r.value + note +
      "<p class='ed-note'>" + r.tableTitle + " — " + r.ref + (r.tableId === "fsm-99482-98-supplemental" ? " · verified Dec 2026" : "") + "</p>" +
      "<div class='ed-tq-actions'><button type='button' class='ed-btn tq-add' data-table='" + r.tableId + "' data-slug='" + r.slug + "'>+ Job list</button></div></div>";
  }
  function renderTorqueRows() {
    const q = tqState.query, model = tqState.model, starredOnly = tqState.starredOnly;
    if (!PartsCore) {
      $("torque-table").innerHTML = "<p class='ed-note'>Torque tables are not available — the shared parts core did not load. Capacities, pressures and dimensions below are unaffected.</p>";
      $("torque-chapters").innerHTML = "";
      $("torque-count").textContent = "";
      return;
    }
    const all = torqueAllRows();
    const found = TorqueTools ? TorqueTools.searchRows(all, q, model) : all.filter((r) => !q || r.fastener.toLowerCase().includes(q.toLowerCase()));
    const shown = starredOnly ? found.filter((r) => tqFavs.indexOf(r.tableId + ":" + r.slug) >= 0) : found;
    $("torque-count").textContent = shown.length + " of " + all.length + " torque values" +
      (model !== "ALL" ? " for " + model : "") + (q ? " matching \"" + q + "\"" : "") + ".";
    const byTable = {};
    shown.forEach((r) => { (byTable[r.tableId] = byTable[r.tableId] || []).push(r); });
    const sortFavs = (list) => list.slice().sort((a, b) =>
      (tqFavs.indexOf(b.tableId + ":" + b.slug) >= 0 ? 1 : 0) - (tqFavs.indexOf(a.tableId + ":" + a.slug) >= 0 ? 1 : 0));
    const sec2 = byTable[D.torque.sec2.id] || [];
    $("torque-table").innerHTML = sec2.length
      ? sortFavs(sec2).map(torqueRowHtml).join("")
      : "<p class='ed-note'>No fastener matches that search.</p>";
    const chapters = D.torque.chapters.map((c) => {
      const cr = byTable[c.id] || [];
      return cr.length
        ? "<h4>" + c.title + " <span class='ed-note'>(" + c.ref + ")</span></h4>" + sortFavs(cr).map(torqueRowHtml).join("")
        : "";
    }).join("");
    /* Supplemental table (torque-tools.js) renders after the module
       chapters, same heading + row shape. */
    let extraHtml = "";
    if (TorqueTools) {
      const extra = byTable["fsm-99482-98-supplemental"] || [];
      const t = TorqueTools.extraTables()[0];
      if (extra.length) extraHtml = "<h4>" + t.title + " <span class='ed-note'>(" + t.ref + ")</span></h4>" + sortFavs(extra).map(torqueRowHtml).join("");
    }
    /* Clymer chapter: local rows, no star / job-list buttons (they are
       specs and clearances, not torque values). Hidden when a Softail
       model is picked — the chapter is Sportster-only. */
    let clymerHtml = "";
    if (model === "ALL") {
      const cy = D.torque.clymer;
      const cyr = cy.rows.filter((r) => !q || r.fastener.toLowerCase().includes(q.toLowerCase()));
      clymerHtml = cyr.length
        ? "<h4>" + cy.title + " <span class='ed-note'>(" + cy.ref + ")</span></h4>" +
          cyr.map((r) => "<div class='ed-cause'><b>" + r.fastener + "</b><br>" + r.value + "</div>").join("")
        : "";
    }
    $("torque-chapters").innerHTML = (chapters + extraHtml + clymerHtml) || (q ? "<p class='ed-note'>No chapter fastener matches that search.</p>" : "");
    document.querySelectorAll(".tq-star").forEach((btn) => btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-table") + ":" + btn.getAttribute("data-slug");
      const i = tqFavs.indexOf(key);
      if (i >= 0) tqFavs.splice(i, 1); else tqFavs.push(key);
      tqSaveJSON(LS_TQ_FAVS, tqFavs);
      renderTorqueRows();
    }));
    document.querySelectorAll(".tq-add").forEach((btn) => btn.addEventListener("click", () => {
      if (!TorqueTools) return;
      tqJob.items = TorqueTools.jobAdd(tqJob.items, { tableId: btn.getAttribute("data-table"), slug: btn.getAttribute("data-slug") });
      tqSaveJSON(LS_TQ_JOB, tqJob);
      renderTorqueJob();
      btn.textContent = "Added ✓";
      btn.disabled = true;
      setTimeout(() => { btn.textContent = "+ Job list"; btn.disabled = false; }, 1200);
    }));
  }
  renderTorqueRows();
  $("torque-search").addEventListener("input", (e) => { tqState.query = e.target.value; renderTorqueRows(); });
  $("torque-model").addEventListener("change", (e) => { tqState.model = e.target.value; renderTorqueRows(); });
  $("torque-starred-only").addEventListener("change", (e) => { tqState.starredOnly = e.target.checked; renderTorqueRows(); });

  /* ---------- torque job list (v26) ---------- */
  function renderTorqueJob() {
    const box = $("torque-job-list");
    if (!TorqueTools) {
      box.innerHTML = "<p class='ed-note'>Job list is not available — the torque tools module did not load.</p>";
      $("torque-job-count").textContent = "";
      return;
    }
    const s = TorqueTools.jobSummary(tqJob.items);
    $("torque-job-count").textContent = s.total
      ? s.done + " of " + s.total + " torqued — " + s.remaining + " to go."
      : "Nothing on the list yet. Add fasteners from the tables above, or start from a template.";
    const rows = torqueAllRows();
    const seqs = D.torque.sequences.map((id) => PartsCore.getTorqueSequence(id)).filter(Boolean);
    box.innerHTML = tqJob.items.map((item, i) => {
      const resolved = TorqueTools.resolveJobItem(rows, seqs, item);
      if (!resolved) return "<div class='ed-cause'><p class='ed-note'>Unknown item (data changed?) — " + (item.seq ? "sequence " + item.seq : item.tableId + ":" + item.slug) + "</p><div class='ed-tq-actions'><button type='button' class='ed-btn ghost tq-job-remove' data-index='" + i + "'>Remove</button></div></div>";
      let title, value, ref;
      if (resolved.kind === "seq") {
        title = "Sequence: " + resolved.seq.title;
        value = resolved.seq.passes.map((p) => p.value).join(" → ");
        ref = resolved.seq.ref;
      } else {
        title = resolved.row.fastener;
        value = resolved.row.value;
        ref = resolved.row.tableTitle + " — " + resolved.row.ref;
      }
      return "<div class='ed-cause" + (item.done ? " ed-job-done" : "") + "'><label class='ed-job-check'><input type='checkbox' class='tq-job-toggle' data-index='" + i + "'" + (item.done ? " checked" : "") + "><span><b>" + title + "</b><br>" + value + "<br><span class='ed-note'>" + ref + "</span></span></label>" +
        "<div class='ed-tq-actions'>" + (resolved.kind === "seq" ? "<button type='button' class='ed-btn ghost tq-job-goto-seq'>Open sequence</button>" : "") +
        "<button type='button' class='ed-btn ghost tq-job-remove' data-index='" + i + "'>Remove</button></div></div>";
    }).join("");
    box.querySelectorAll(".tq-job-toggle").forEach((cb) => cb.addEventListener("change", () => {
      tqJob.items = TorqueTools.jobToggle(tqJob.items, Number(cb.getAttribute("data-index")));
      tqSaveJSON(LS_TQ_JOB, tqJob);
      renderTorqueJob();
    }));
    box.querySelectorAll(".tq-job-remove").forEach((btn) => btn.addEventListener("click", () => {
      tqJob.items = TorqueTools.jobRemove(tqJob.items, Number(btn.getAttribute("data-index")));
      tqSaveJSON(LS_TQ_JOB, tqJob);
      renderTorqueJob();
    }));
    box.querySelectorAll(".tq-job-goto-seq").forEach((btn) => btn.addEventListener("click", () => {
      $("torque-sequences").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));
  }
  function renderTorqueTemplates() {
    const box = $("torque-job-templates");
    if (!TorqueTools) { box.innerHTML = ""; return; }
    box.innerHTML = "<p class='ed-note'>Start from a template — a whole job's worth of fasteners in one tap. Templates add to the list; they never replace what is already on it.</p>" +
      TorqueTools.jobTemplates().map((t) =>
        "<button type='button' class='ed-btn ghost tq-job-template' data-template='" + t.id + "'>" + t.name + " (" + t.items.length + ")</button>").join("");
    box.querySelectorAll(".tq-job-template").forEach((btn) => btn.addEventListener("click", () => {
      const t = TorqueTools.jobTemplates().filter((x) => x.id === btn.getAttribute("data-template"))[0];
      if (!t) return;
      t.items.forEach((item) => {
        if (item.indexOf("seq:") === 0) tqJob.items = TorqueTools.jobAdd(tqJob.items, { seq: item.slice(4) });
        else { const parts = item.split(":"); tqJob.items = TorqueTools.jobAdd(tqJob.items, { tableId: parts[0], slug: parts[1] }); }
      });
      tqSaveJSON(LS_TQ_JOB, tqJob);
      renderTorqueJob();
      $("torque-job-msg").textContent = "Added the " + t.name + " template (" + t.items.length + " items).";
    }));
  }
  function tqDownloadJSON(filename, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  $("torque-job-export").addEventListener("click", () => tqDownloadJSON("evo-torque-job-list.json", tqJob));
  $("torque-job-copy").addEventListener("click", () => {
    const text = JSON.stringify(tqJob, null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => { $("torque-job-msg").textContent = "Copied."; }, () => { $("torque-job-msg").textContent = "Copy failed — select the text and copy it by hand."; });
    } else {
      $("torque-job-msg").textContent = "Clipboard is not available in this browser.";
    }
  });
  function tqImportJobText(text) {
    try {
      const data = JSON.parse(text);
      if (!data || !Array.isArray(data.items)) throw new Error("not a job list");
      if (!TorqueTools) throw new Error("torque tools unavailable");
      const rows = torqueAllRows();
      const seqs = PartsCore ? D.torque.sequences.map((id) => PartsCore.getTorqueSequence(id)).filter(Boolean) : [];
      let items = [], skipped = 0;
      data.items.forEach((it) => {
        const item = (it && typeof it.seq === "string" && it.seq) ? { seq: it.seq }
          : (it && typeof it.tableId === "string" && typeof it.slug === "string" && it.tableId && it.slug)
            ? { tableId: it.tableId, slug: it.slug } : null;
        if (!item || !TorqueTools.resolveJobItem(rows, seqs, item)) { skipped++; return; }
        const before = items.length;
        items = TorqueTools.jobAdd(items, item); // dedupes like manual add
        if (items.length === before) skipped++;
        else if (it.done) items[items.length - 1].done = true;
      });
      tqJob = { version: 1, items };
      tqSaveJSON(LS_TQ_JOB, tqJob);
      renderTorqueJob();
      $("torque-job-msg").textContent = "Imported " + items.length + " items." +
        (skipped ? " Skipped " + skipped + " duplicate or unknown item" + (skipped === 1 ? "" : "s") + "." : "");
    } catch (e) {
      $("torque-job-msg").textContent = "Import failed: that is not a torque job list JSON file.";
    }
  }
  $("torque-job-import-file").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => { tqImportJobText(String(rd.result)); };
    rd.readAsText(file);
    e.target.value = "";
  });
  $("torque-job-import-text-btn").addEventListener("click", () => tqImportJobText($("torque-job-import-text").value));
  $("torque-job-clear").addEventListener("click", () => {
    if (!tqJob.items.length) return;
    if (!window.confirm("Clear the whole job list?")) return;
    tqJob = { version: 1, items: [] };
    tqSaveJSON(LS_TQ_JOB, tqJob);
    renderTorqueJob();
    $("torque-job-msg").textContent = "Job list cleared.";
  });
  renderTorqueTemplates();
  renderTorqueJob();

  /* ---------- torque converter (v26) ---------- */
  const TQ_COMMON = [
    { label: "60 ft-lb — rear axle nut", value: 60, unit: "ft-lb" },
    { label: "18 ft-lb — spark plug", value: 18, unit: "ft-lb" },
    { label: "100 in-lb — brake bleeder", value: 100, unit: "in-lb" },
    { label: "150 ft-lb — compensator nut", value: 150, unit: "ft-lb" },
    { label: "120 in-lb — primary cover", value: 120, unit: "in-lb" },
    { label: "10 ft-lb — crankcase pass 1", value: 10, unit: "ft-lb" }
  ];
  function runTorqueConverter() {
    const raw = $("tc-value").value.trim();
    const value = Number(raw);
    const unit = $("tc-unit").value;
    const out = $("tc-out");
    if (!TorqueTools) { out.innerHTML = "<p class='ed-note'>Converter is not available — the torque tools module did not load.</p>"; return; }
    if (!/^\d+(\.\d+)?$/.test(raw) || !isFinite(value) || value < 0) {
      out.innerHTML = "<p class='ed-note'>Type a torque value first (a plain decimal number, zero or more).</p>";
      return;
    }
    if (TorqueTools.convertTorque(value, unit, "ft-lb") > 1000) {
      out.innerHTML = "<p class='ed-note'>That is over 1000 ft-lbs — bigger than any fastener here. Check the value and unit.</p>";
      return;
    }
    const all = TorqueTools.convertAll(value, unit);
    const ftLb = TorqueTools.convertTorque(value, unit, "ft-lb");
    const advice = TorqueTools.wrenchAdvice(ftLb);
    out.innerHTML = "<div class='ed-cause'><b>" + value + " " + TorqueTools.UNIT_LABELS[unit] + " is</b><br>" +
      TorqueTools.UNITS.map((u) => TorqueTools.UNIT_LABELS[u] + ": <b>" + all[u] + "</b>").join(" · ") +
      "<br><b>Wrench:</b> " + advice.wrench + " — " + advice.note + "</div>";
  }
  $("tc-run").addEventListener("click", runTorqueConverter);
  $("tc-value").addEventListener("keydown", (e) => { if (e.key === "Enter") runTorqueConverter(); });
  $("tc-common").innerHTML = TQ_COMMON.map((c, i) =>
    "<button type='button' class='ed-btn ghost' data-common='" + i + "'>" + c.label + "</button>").join("");
  $("tc-common").querySelectorAll("[data-common]").forEach((btn) => btn.addEventListener("click", () => {
    const c = TQ_COMMON[Number(btn.getAttribute("data-common"))];
    $("tc-value").value = c.value;
    $("tc-unit").value = c.unit;
    runTorqueConverter();
  }));

  /* ---------- torque shop specs + gaps (v26) ---------- */
  function renderTorqueSpecs() {
    if (!TorqueTools) {
      $("torque-specs").innerHTML = "<p class='ed-note'>Shop specs are not available — the torque tools module did not load.</p>";
      return;
    }
    const s = TorqueTools.specs();
    $("torque-specs").innerHTML = "<p class='ed-note'>" + s.source + "</p>" +
      s.groups.map((g) =>
        "<h4>" + g.title + "</h4>" +
        g.rows.map((r) => "<div class='ed-cause'><b>" + r.item + "</b><br>" + r.value + "</div>").join("")).join("");
  }
  function renderTorqueGaps() {
    if (!TorqueTools) {
      $("torque-gaps").innerHTML = "<p class='ed-note'>Not in the book is not available — the torque tools module did not load.</p>";
      return;
    }
    $("torque-gaps").innerHTML = TorqueTools.gaps().map((g) =>
      "<div class='ed-cause'><b>" + g.item + "</b><br>" + g.reason + "</div>").join("") +
      "<p class='ed-note'>Found a published value for one of these? Check it against the manual, then it belongs in the data — the tool only ships numbers it can cite.</p>";
  }
  renderTorqueSpecs();
  renderTorqueGaps();
  $("torque-capacities").innerHTML = "<p>" + D.torque.capacities.all + "</p><p>" + D.torque.capacities.flstc + "</p><p>" + D.torque.capacities.fxstc + "</p><p>" + D.torque.capacities.sportster + "</p>";
  /* ---------- torque sequences (FSM #99482-98 §3, verified from rendered pages) ---------- */
  const SEQ_SVG_HEAD = "<svg viewBox='0 0 300 230' width='100%' role='img' aria-label='Cylinder head bolt numbering, front and rear heads'><text x='150' y='12' text-anchor='middle' fill='#c8c8c8' font-size='12' letter-spacing='2'>FRONT CYLINDER</text><rect x='10' y='18' width='280' height='80' rx='6' fill='#111111' stroke='#c8c8c8' stroke-width='2'/><g font-size='15' font-weight='bold' text-anchor='middle'><circle cx='50' cy='45' r='14' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='50' y='50' fill='#ffffff'>1</text><circle cx='250' cy='45' r='14' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='250' y='50' fill='#ffffff'>3</text><circle cx='50' cy='80' r='14' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='50' y='85' fill='#ffffff'>2</text><circle cx='250' cy='80' r='14' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='250' y='85' fill='#ffffff'>4</text></g><text x='150' y='122' text-anchor='middle' fill='#c8c8c8' font-size='12' letter-spacing='2'>REAR CYLINDER — MIRRORED</text><rect x='10' y='128' width='280' height='80' rx='6' fill='#111111' stroke='#c8c8c8' stroke-width='2'/><g font-size='15' font-weight='bold' text-anchor='middle'><circle cx='50' cy='155' r='14' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='50' y='160' fill='#ffffff'>2</text><circle cx='250' cy='155' r='14' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='250' y='160' fill='#ffffff'>4</text><circle cx='50' cy='190' r='14' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='50' y='195' fill='#ffffff'>1</text><circle cx='250' cy='190' r='14' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='250' y='195' fill='#ffffff'>3</text></g><text x='150' y='226' text-anchor='middle' fill='#c8c8c8' font-size='11'>Simplified schematic — numbering per FSM Fig. 3-16</text></svg>";
  const SEQ_SVG_CASE = "<svg viewBox='0 0 300 260' width='100%' role='img' aria-label='Crankcase fastener numbering, eight positions'><rect x='105' y='8' width='34' height='55' rx='4' fill='#1a1a1a' stroke='#c8c8c8' stroke-width='2' transform='rotate(-20 122 35)'/><rect x='161' y='8' width='34' height='55' rx='4' fill='#1a1a1a' stroke='#c8c8c8' stroke-width='2' transform='rotate(20 178 35)'/><rect x='30' y='45' width='240' height='195' rx='45' fill='#111111' stroke='#c8c8c8' stroke-width='2'/><circle cx='150' cy='150' r='52' fill='#070709' stroke='#c8c8c8' stroke-width='2'/><g font-size='13' font-weight='bold' text-anchor='middle'><circle cx='188' cy='182' r='12' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='188' y='187' fill='#ffffff'>1</text><circle cx='150' cy='62' r='12' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='150' y='67' fill='#ffffff'>2</text><circle cx='112' cy='182' r='12' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='112' y='187' fill='#ffffff'>3</text><circle cx='228' cy='88' r='12' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='228' y='93' fill='#ffffff'>4</text><circle cx='52' cy='150' r='12' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='52' y='155' fill='#ffffff'>5</text><circle cx='248' cy='150' r='12' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='248' y='155' fill='#ffffff'>6</text><circle cx='78' cy='82' r='12' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='78' y='87' fill='#ffffff'>7</text><circle cx='212' cy='202' r='12' fill='#1a1a1a' stroke='#9d6bff' stroke-width='2'/><text x='212' y='207' fill='#ffffff'>8</text></g><text x='150' y='256' text-anchor='middle' fill='#c8c8c8' font-size='11'>Simplified schematic — numbering per FSM Fig. 3-88</text></svg>";
  $("torque-sequences").innerHTML = PartsCore
    ? D.torque.sequences.map((id) => PartsCore.getTorqueSequence(id)).filter(Boolean).map((s) =>
    "<div class='ed-cause'><h4>" + s.title + " <span class='ed-note'>(" + s.ref + ")</span></h4>" +
    "<p class='ed-note'>Numbering: " + s.figure + "</p>" +
    (s.id === "head-bolts" ? SEQ_SVG_HEAD : SEQ_SVG_CASE) +
    "<p><b>Caution:</b> " + s.caution + "</p>" +
    (s.prep ? "<p>Before you start:</p><ul>" + s.prep.map((p) => "<li>" + p + "</li>").join("") + "</ul>" : "") +
    "<ol>" + s.passes.map((p) => "<li><b>" + p.value + "</b> — order " + p.order + (p.note ? " (" + p.note + ")" : "") + "</li>").join("") + "</ol>" +
    (s.repeat ? "<p>" + s.repeat + "</p>" : "") +
    (s.note ? "<p class='ed-note'>" + s.note + "</p>" : "") +
    "<div class='ed-tq-actions'><button type='button' class='ed-btn tq-seq-add' data-seq='" + s.id + "'>+ Job list</button></div></div>").join("")
    : "<p class='ed-note'>Torque sequences are not available — the shared parts core did not load.</p>";
  document.querySelectorAll(".tq-seq-add").forEach((btn) => btn.addEventListener("click", () => {
    if (!TorqueTools) return;
    tqJob.items = TorqueTools.jobAdd(tqJob.items, { seq: btn.getAttribute("data-seq") });
    tqSaveJSON(LS_TQ_JOB, tqJob);
    renderTorqueJob();
    btn.textContent = "Added ✓";
    btn.disabled = true;
    setTimeout(() => { btn.textContent = "+ Job list"; btn.disabled = false; }, 1200);
  }));
  $("torque-pressures").innerHTML = "<p>" + D.torque.tire_pressures.flstc + "</p><p>" + D.torque.tire_pressures.fxstc + "</p><p class='ed-note'>" + D.torque.tire_pressures.note + "</p>";
  $("torque-dims").innerHTML = D.torque.dimensions.map((d) =>
    "<div class='ed-cause'><b>" + d.model + "</b> — " + d.length + " long · " + d.wheelbase + " wheelbase · " + d.saddle + " saddle · " + d.height + " high · " + d.dry + " dry · " + d.gvwr + " GVWR</div>").join("") +
    "<p class='ed-note'>Source: " + D.torque.source + "</p>";

  /* ---------- Sportster numbers (batch 2): Clymer, aftermarket, Sportster
     only — never factory, never a correction to the Softail numbers. --- */
  $("sportster-jetting").innerHTML =
    "<p>" + D.sportster_cv_jetting.note + " <i>Source: " + D.sportster_cv_jetting.source + "</i></p>" +
    ["usExceptCalifornia", "california", "hdi", "swiss"].map((k) => {
      const m = D.sportster_cv_jetting[k];
      return "<h4>" + m.label + "</h4>" +
        "<p><b>Main jets</b><br>" + m.main.map((r) => "<b>" + r.years + ":</b> 883 main " + r.m883 + " · 1200 main " + r.m1200 + (r.m1200S ? " · 1200S main " + r.m1200S : "") + (r.note ? " (" + r.note + ")" : "")).join("<br>") + "</p>" +
        "<p><b>Pilot jets</b><br>" + m.pilot.map((r) => "<b>" + r.years + ":</b> 883 pilot " + r.m883 + " · 1200 pilot " + r.m1200).join("<br>") + "</p>";
    }).join("") +
    "<h4>Float height</h4><p>" + D.sportster_cv_jetting.floatHeight.map((f) => "<b>" + f.years + ":</b> " + f.value).join("<br>") + "</p>" +
    "<p class='ed-note'>Source: " + D.sportster_cv_jetting.source + " — Clymer (aftermarket). Sportster only; never a correction to the Softail CV40 numbers (main 185 / pilot 45).</p>";
  $("sportster-tires").innerHTML =
    "<p>" + D.sportster_tire_pressures.note + " <i>Source: " + D.sportster_tire_pressures.source + "</i></p>" +
    [["upTo300lb", "Up to 300 lb load"], ["upToGVWR", "Up to GVWR"]].map(([k, title]) => {
      const g = D.sportster_tire_pressures[k];
      const rows = (list) => list.map((r) => "<b>" + r.models + ":</b> " + r.psi + " psi (" + r.kpa + " kPa)").join("<br>");
      return "<h4>" + title + "</h4><p><b>Front</b><br>" + rows(g.front) + "</p><p><b>Rear</b><br>" + rows(g.rear) + "</p>";
    }).join("") +
    "<p class='ed-note'>Source: " + D.sportster_tire_pressures.source + " — Clymer (aftermarket). Sportster only.</p>";
  $("sportster-fork-oil").innerHTML =
    "<p>" + D.sportster_fork_oil.note + " <i>Source: " + D.sportster_fork_oil.source + "</i></p>" +
    D.sportster_fork_oil.rows.map((r) => "<div class='ed-cause'><b>" + r.years + "</b><br>Wet: " + r.wetOz + " oz (" + r.wetMl + " ml) · Dry: " + r.dryOz + " oz (" + r.dryMl + " ml)</div>").join("") +
    "<p class='ed-note'>Source: " + D.sportster_fork_oil.source + " — Clymer (aftermarket). Sportster only.</p>";
  $("knucklehead-tires").innerHTML =
    "<p>" + D.knucklehead_tire_pressures.note + " <i>Source: " + D.knucklehead_tire_pressures.source + "</i></p>" +
    D.knucklehead_tire_pressures.rows.map((r) =>
      "<div class='ed-cause'><b>" + r.load + "</b><br>" + r.tire + ": front <b>" + r.front + " lbs.</b> · rear <b>" + r.rear + " lbs.</b>" +
      (r.sidecar !== null ? " · sidecar <b>" + r.sidecar + " lbs.</b>" : "") +
      (r.packageTruck !== null ? " · package truck <b>" + r.packageTruck + " lbs.</b>" : "") + "</div>").join("") +
    "<p class='ed-note'>Source: " + D.knucklehead_tire_pressures.source + " — Knucklehead only; never a correction to the Softail or Sportster pressures.</p>";

  /* ---------- shop tab: plug reader, wire/fuse, gear ratio, tap & drill,
     bolt ID, oil, compression ratio, carb CFM, sag, interchange, pre-ride,
     tire reader, unit converter, belt, clutch, primary chain, storage,
     brake pads, fork oil, first 500-mile service.
     All reference numbers live in ED_DATA.shop; all math in Shop. --- */
  const SH = D.shop;
  /* 1. Plug reader */
  $("plug-reader").innerHTML =
    "<p>Stock plug: <b>" + SH.plug_reader.plug + "</b>, gap <b>" + SH.plug_reader.gap + "</b> in. <span class='ed-note'>(" + SH.plug_reader.ref + ")</span></p>" +
    SH.plug_reader.conditions.map((c) =>
      "<div class='ed-cause'><b>" + c.name + "</b> — " + c.look +
      "<br>Cause: " + c.cause +
      "<br>Action: " + c.action +
      (c.see ? "<br><span class='ed-note'>Next: " + c.see + "</span>" : "") + "</div>").join("") +
    SH.plug_reader.notes.map((n) => "<p class='ed-note'>" + n + "</p>").join("");
  /* 2. Wire & breaker */
  $("wire-fuse").innerHTML =
    "<h4>Circuit breakers <span class='ed-note'>(FSM §8 p. 8-1)</span></h4>" +
    SH.wire_fuse.breakers.map((b) => "<div class='ed-cause'><b>" + b.circuit + "</b> — " + b.amps + " A</div>").join("") +
    "<h4>Wire gauge by circuit <span class='ed-note'>(1997 Main Harness, App. A Table 2)</span></h4>" +
    SH.wire_fuse.wires.map((w) => "<div class='ed-cause'><b>" + w.circuit + "</b> — " + w.gauge + " GA</div>").join("") +
    SH.wire_fuse.notes.map((n) => "<p class='ed-note'>" + n + "</p>").join("") +
    "<p class='ed-note'>Source: " + SH.wire_fuse.ref + "</p>";
  /* 3. Gear ratio calculator */
  $("gear-ratio").innerHTML =
    "<label for='gr-comp'>Engine (compensating) sprocket teeth</label><input type='text' id='gr-comp' inputmode='numeric' value='25'>" +
    "<label for='gr-clutch'>Clutch sprocket teeth</label><input type='text' id='gr-clutch' inputmode='numeric' value='36'>" +
    "<label for='gr-trans'>Transmission sprocket teeth</label><input type='text' id='gr-trans' inputmode='numeric' value='32'>" +
    "<label for='gr-rear'>Rear wheel sprocket teeth</label><input type='text' id='gr-rear' inputmode='numeric' value='65'>" +
    "<label for='gr-years'>Internal gear ratios (Clymer Table 1)</label><select id='gr-years'>" +
    SH.gear_ratio.internal.map((y, i) => "<option value='" + i + "'>" + y.years + "</option>").join("") + "</select>" +
    "<label for='gr-gear'>Gear</label><select id='gr-gear'><option>1</option><option>2</option><option>3</option><option>4</option><option selected>5</option></select>" +
    "<label for='gr-tire'>Rear tire diameter, inches</label><input type='text' id='gr-tire' inputmode='decimal' value='25.21'>" +
    "<p class='ed-note'>Presets (computed from the published sizes): " + SH.gear_ratio.tire_presets.map((t) => t.label + " = " + t.dia_in + " in").join("; ") + ". " + SH.gear_ratio.tire_note + "</p>" +
    "<label for='gr-speed'>Speed, mph</label><input type='text' id='gr-speed' inputmode='numeric' value='60'>" +
    "<label for='gr-rpm'>Engine rpm</label><input type='text' id='gr-rpm' inputmode='numeric' value='3000'>" +
    "<div id='gr-result'></div>" +
    "<h4>Stock overall gear ratios <span class='ed-note'>(engine revs per one rear-wheel rev)</span></h4>" +
    SH.gear_ratio.overall.map((o) => "<p><b>" + o.years + ":</b> " + o.gears.map((g, i) => (i + 1) + ": " + g.toFixed(2)).join(" · ") + "</p>").join("") +
    "<p class='ed-note'>Source: " + SH.gear_ratio.ref + "</p>" +
    "<p class='ed-note'><b>Book contradiction — read this:</b> " + SH.gear_ratio.flag + "</p>";
  function renderGear() {
    if (!Shop) return;
    const comp = parseFloat($("gr-comp").value), clutch = parseFloat($("gr-clutch").value);
    const trans = parseFloat($("gr-trans").value), rear = parseFloat($("gr-rear").value);
    const gearIdx = parseInt($("gr-gear").value, 10) - 1;
    const yearSet = SH.gear_ratio.internal[parseInt($("gr-years").value, 10)];
    const tire = parseFloat($("gr-tire").value);
    const mph = parseFloat($("gr-speed").value), rpm = parseFloat($("gr-rpm").value);
    const primary = Shop.primaryRatio(comp, clutch);
    const fin = Shop.finalRatio(trans, rear);
    const internal = yearSet ? yearSet.gears[gearIdx] : null;
    const overall = Shop.overallRatio(primary, internal, fin);
    const rpmAt = Shop.rpmAtSpeed(mph, overall, tire);
    const mphAt = Shop.speedAtRpm(rpm, overall, tire);
    $("gr-result").innerHTML = (primary === null || fin === null || internal === null || overall === null)
      ? "<p>Enter all four sprocket counts to see the ratios.</p>"
      : "<div class='ed-cause'><b>Primary</b> " + clutch + "/" + comp + " = " + primary.toFixed(2) + " : 1" +
        "<br><b>Final drive</b> " + rear + "/" + trans + " = " + fin.toFixed(3) + " : 1" +
        "<br><b>" + yearSet.years + " gear " + (gearIdx + 1) + "</b> = " + internal.toFixed(2) + " : 1" +
        "<br><b>Overall</b> = " + overall.toFixed(3) + " : 1 (engine revs per wheel rev)" +
        (rpmAt !== null ? "<br><b>" + mph + " mph in gear " + (gearIdx + 1) + " = " + rpmAt + " rpm</b>" : "") +
        (mphAt !== null ? "<br><b>" + rpm + " rpm in gear " + (gearIdx + 1) + " = " + mphAt + " mph</b>" : "") + "</div>";
  }
  ["gr-comp", "gr-clutch", "gr-trans", "gr-rear", "gr-years", "gr-gear", "gr-tire", "gr-speed", "gr-rpm"].forEach((id) =>
    $(id).addEventListener("input", renderGear));
  renderGear();
  /* 4. Tap & drill */
  $("tap-drill").innerHTML =
    "<label for='td-inch'>Inch thread</label><select id='td-inch'>" +
    SH.tap_drill.inch.map((r) => "<option>" + r.thread + "</option>").join("") + "</select>" +
    "<p id='td-inch-out'></p>" +
    "<label for='td-metric'>Metric thread</label><select id='td-metric'>" +
    SH.tap_drill.metric.map((r) => "<option>" + r.thread + "</option>").join("") + "</select>" +
    "<p id='td-metric-out'></p>" +
    "<h4>Inch — full table</h4>" +
    SH.tap_drill.inch.map((r) => "<div class='ed-cause'><b>" + r.thread + "</b> — drill " + r.drill + "</div>").join("") +
    "<h4>Metric — full table</h4>" +
    SH.tap_drill.metric.map((r) => "<div class='ed-cause'><b>M" + r.thread + "</b> — drill " + r.drill + " (" + r.decimal + " in, nearest " + r.fraction + ")</div>").join("") +
    SH.tap_drill.notes.map((n) => "<p class='ed-note'>" + n + "</p>").join("") +
    "<p class='ed-note'>Source: " + SH.tap_drill.ref + "</p>";
  function renderTap() {
    if (!Shop) return;
    $("td-inch-out").innerHTML = "<b>" + $("td-inch").value + "</b> — tap drill <b>" + Shop.tapDrillInch($("td-inch").value, SH.tap_drill.inch) + "</b>";
    const m = SH.tap_drill.metric.find((r) => r.thread === $("td-metric").value);
    $("td-metric-out").innerHTML = m ? "<b>M" + m.thread + "</b> — tap drill <b>" + m.drill + "</b> (" + m.decimal + " in)" : "";
  }
  $("td-inch").addEventListener("change", renderTap);
  $("td-metric").addEventListener("change", renderTap);
  renderTap();
  /* 5. Bolt ID */
  $("bolt-id").innerHTML =
    "<p class='ed-note'>" + SH.bolt_id.how + "</p>" +
    "<h4>SAE</h4>" +
    "<label for='bi-sae-dia'>Measured diameter, inches</label><input type='text' id='bi-sae-dia' inputmode='decimal' placeholder='e.g. 0.375'>" +
    "<label for='bi-sae-tpi'>Threads per inch</label><input type='text' id='bi-sae-tpi' inputmode='numeric' placeholder='e.g. 16'>" +
    "<p id='bi-sae-out'></p>" +
    "<h4>Metric</h4>" +
    "<label for='bi-m-dia'>Measured diameter, mm</label><input type='text' id='bi-m-dia' inputmode='decimal' placeholder='e.g. 8'>" +
    "<label for='bi-m-pitch'>Pitch, mm between threads</label><input type='text' id='bi-m-pitch' inputmode='decimal' placeholder='e.g. 1.25'>" +
    "<p id='bi-m-out'></p>" +
    "<p class='ed-note'>SAE series (" + SH.bolt_id.sae.length + " threads) and metric series (" + SH.bolt_id.metric.length + " threads) come from the tap-drill tables. Source: " + SH.bolt_id.ref + "</p>";
  function renderBolt() {
    if (!Shop) return;
    const sd = parseFloat($("bi-sae-dia").value), st = parseFloat($("bi-sae-tpi").value);
    const hit = Shop.boltIdSae(sd, st, SH.bolt_id.sae);
    $("bi-sae-out").innerHTML = !$("bi-sae-dia").value || !$("bi-sae-tpi").value ? "" :
      hit ? "That measures as <b>" + hit + "</b>." : "No match in the library tables for " + sd + " in / " + st + " TPI — re-measure, or it is a thread outside these tables.";
    const md = parseFloat($("bi-m-dia").value), mp = parseFloat($("bi-m-pitch").value);
    const mhit = Shop.boltIdMetric(md, mp, SH.bolt_id.metric);
    $("bi-m-out").innerHTML = !$("bi-m-dia").value || !$("bi-m-pitch").value ? "" :
      mhit ? "That measures as <b>M" + mhit + "</b>." : "No match in the library tables for M" + md + " x " + mp + " — re-measure, or it is a thread outside these tables.";
  }
  ["bi-sae-dia", "bi-sae-tpi", "bi-m-dia", "bi-m-pitch"].forEach((id) =>
    $(id).addEventListener("input", renderBolt));
  /* 6. Oil viscosity */
  $("oil-viscosity").innerHTML =
    "<p><b>Rule:</b> " + SH.oil.rule + "</p>" +
    SH.oil.grades.map((g) => "<div class='ed-cause'><b>" + g.type + " " + g.viscosity + "</b> (" + g.hd_rating + ")" +
      "<br>Lowest ambient temperature: " + g.lowest_temp +
      "<br>Cold-weather starts below 50°F (10°C): " + g.cold_start + "</div>").join("") +
    "<p class='ed-note'>" + SH.oil.diesel + "</p>" +
    "<p class='ed-note'>" + SH.oil.service + "</p>" +
    "<p class='ed-note'>Source: " + SH.oil.ref + "</p>";
  /* 7. Compression ratio */
  $("compression-ratio").innerHTML =
    "<label for='cr-bore'>Bore, inches</label><input type='text' id='cr-bore' inputmode='decimal' value='3.498'>" +
    "<label for='cr-stroke'>Stroke, inches</label><input type='text' id='cr-stroke' inputmode='decimal' value='4.25'>" +
    "<label for='cr-chamber'>Chamber volume, cc (measured with a burette)</label><input type='text' id='cr-chamber' inputmode='decimal' value='78.7'>" +
    "<div id='cr-result'></div>" +
    "<h4>Stock numbers</h4>" +
    SH.compression_ratio.stock.map((s) => "<div class='ed-cause'><b>" + s.model + "</b> — bore " + s.bore_in + " in x stroke " + s.stroke_in + " in, " + s.disp_cid + " cu. in. (" + s.disp_cc + " cc), ratio <b>" + s.cr.toFixed(1) + ":1</b>" +
      "<br><span class='ed-note'>Chamber volume implied by the published ratio (derived, not published): " + s.chamber_cc_derived + " cc.</span></div>").join("") +
    "<p class='ed-note'>" + SH.compression_ratio.note + "</p>" +
    "<p class='ed-note'>Source: " + SH.compression_ratio.ref + "</p>";
  function renderCr() {
    if (!Shop) return;
    const bore = parseFloat($("cr-bore").value), stroke = parseFloat($("cr-stroke").value), chamber = parseFloat($("cr-chamber").value);
    const swept = Shop.sweptCcPerCyl(bore, stroke);
    const ratio = Shop.compressionRatio(bore, stroke, chamber);
    $("cr-result").innerHTML = ratio === null ? "<p>Enter bore, stroke and a measured chamber volume.</p>"
      : "<div class='ed-cause'>Swept volume per cylinder: <b>" + swept.toFixed(1) + " cc</b> (" + (swept / 16.387).toFixed(2) + " cu. in.)" +
        "<br>Compression ratio: <b>" + ratio.toFixed(2) + " : 1</b></div>";
  }
  ["cr-bore", "cr-stroke", "cr-chamber"].forEach((id) => $(id).addEventListener("input", renderCr));
  renderCr();
  /* 8. Carb CFM */
  $("carb-cfm").innerHTML =
    "<p>Stock motor: <b>" + SH.carb_cfm.stock_disp_cid + " cu. in.</b> (" + SH.carb_cfm.carb + ").</p>" +
    "<label for='cfm-cid'>Displacement, cubic inches</label><input type='text' id='cfm-cid' inputmode='decimal' value='81.6'>" +
    "<label for='cfm-rpm'>RPM</label><input type='text' id='cfm-rpm' inputmode='numeric' value='5500'>" +
    "<label for='cfm-ve'>Volumetric efficiency, % (your assumption)</label><input type='text' id='cfm-ve' inputmode='numeric' value='85'>" +
    "<div id='cfm-result'></div>" +
    "<p class='ed-note'>" + SH.carb_cfm.note + "</p>" +
    "<p class='ed-note'>Source: " + SH.carb_cfm.ref + "</p>";
  function renderCfm() {
    if (!Shop) return;
    const cfm = Shop.carbCfm(parseFloat($("cfm-cid").value), parseFloat($("cfm-rpm").value), parseFloat($("cfm-ve").value));
    $("cfm-result").innerHTML = cfm === null ? "<p>Enter displacement, rpm and VE (0-100%).</p>"
      : "<div class='ed-cause'>Airflow the engine needs: <b>" + cfm + " CFM</b></div>";
  }
  ["cfm-cid", "cfm-rpm", "cfm-ve"].forEach((id) => $(id).addEventListener("input", renderCfm));
  renderCfm();
  /* 9. Sag setter */
  $("sag-setter").innerHTML =
    safetyHtml() +
    "<h4>Preload adjustment (FSM §2 p. 2-73)</h4>" +
    "<ol>" + SH.sag.procedure.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>" + SH.sag.magazine + "</p>" +
    "<h4>Measure the sag</h4>" +
    "<p class='ed-note'>" + SH.sag.measure + "</p>" +
    "<label for='sag-fu'>Front unloaded, inches</label><input type='text' id='sag-fu' inputmode='decimal' placeholder='axle to fender, wheel off ground'>" +
    "<label for='sag-fl'>Front loaded (you on it), inches</label><input type='text' id='sag-fl' inputmode='decimal' placeholder='same two points, you sitting on it'>" +
    "<label for='sag-ru'>Rear unloaded, inches</label><input type='text' id='sag-ru' inputmode='decimal' placeholder='axle to fender, wheel off ground'>" +
    "<label for='sag-rl'>Rear loaded (you on it), inches</label><input type='text' id='sag-rl' inputmode='decimal' placeholder='same two points, you sitting on it'>" +
    "<div id='sag-result'></div>" +
    "<p class='ed-note'><b>No target here on purpose:</b> " + SH.sag.no_target + "</p>" +
    "<p class='ed-note'>Source: " + SH.sag.ref + "</p>";
  function renderSag() {
    if (!Shop) return;
    const f = Shop.sagDrop(parseFloat($("sag-fu").value), parseFloat($("sag-fl").value));
    const r = Shop.sagDrop(parseFloat($("sag-ru").value), parseFloat($("sag-rl").value));
    $("sag-result").innerHTML =
      (f === null && r === null) ? "" :
      "<div class='ed-cause'>" +
      (f !== null ? "Front sag: <b>" + f + " in</b><br>" : "") +
      (r !== null ? "Rear sag: <b>" + r + " in</b>" : "") + "</div>";
  }
  ["sag-fu", "sag-fl", "sag-ru", "sag-rl"].forEach((id) => $(id).addEventListener("input", renderSag));
  /* 10. Parts interchange */
  $("parts-interchange").innerHTML =
    SH.interchange.rows.map((r) => "<div class='ed-cause'><b>" + r.part + "</b> — " + r.fits +
      "<br>" + r.note +
      "<br><span class='ed-note'>Source: " + r.source + "</span></div>").join("") +
    "<p class='ed-note'>Source: " + SH.interchange.ref + "</p>";
  /* 10b. Aftermarket equivalents — separate table, never mixed into OEM fitment */
  $("parts-equivalents").innerHTML =
    SH.equivalents.rows.map((r) => "<div class='ed-cause'><b>" + r.part + "</b> — " + r.fits +
      "<br>" + r.note +
      "<br><span class='ed-note'>Source: " + r.source + "</span></div>").join("") +
    "<p class='ed-note'>Source: " + SH.equivalents.ref + "</p>";
  /* 11. Pre-ride check */
  $("pre-ride").innerHTML =
    "<p class='ed-note'>" + SH.preride.structure_note + "</p>" +
    SH.preride.groups.map((g) =>
      "<div class='ed-cause'><h4>" + g.letter + " — " + g.title + "</h4>" +
      (g.items.length ? g.items.map((it, i) => "<p><label style='font-weight:400'><input type='checkbox' style='width:auto;margin-right:8px'> " + it + "</label></p>").join("") : "<p class='ed-note'>" + g.note + "</p>") +
      (g.sub_items ? "<p><b>" + g.sub_title + "</b></p>" + g.sub_items.map((it) => "<p><label style='font-weight:400'><input type='checkbox' style='width:auto;margin-right:8px'> " + it + "</label></p>").join("") + "<p class='ed-note'>Source: " + g.sub_source + "</p>" : "") +
      "<p class='ed-note'>Source: " + g.source + "</p></div>").join("") +
    "<p class='ed-note'>Source: " + SH.preride.ref + "</p>";
  /* 12. Tire reader — decode the sidewall, then the DOT date */
  $("tire-reader").innerHTML =
    "<label for='tr-sidewall'>Sidewall marking (size + service description)</label><input type='text' id='tr-sidewall' inputmode='text' placeholder='e.g. 130/90-16 M/C 67H or MT90-16 74H' value='130/90-16 M/C 67H'>" +
    "<label for='tr-dot'>DOT date code (last 3 or 4 digits of the TIN)</label><input type='text' id='tr-dot' inputmode='numeric' placeholder='e.g. 5107'>" +
    "<div id='tr-result'></div>" +
    "<h4>Alpha to metric (approximate)</h4>" +
    SH.tire_reader.alpha.map((r) => "<div class='ed-cause'><b>" + r.alpha + "</b> — about " + r.metric + " (" + r.inch + " in)" + (r.note ? "<br><span class='ed-note'>" + r.note + "</span>" : "") + "</div>").join("") +
    SH.tire_reader.notes.map((n) => "<p class='ed-note'>" + n + "</p>").join("") +
    "<h4>Tire pressures by bike — cold, psi</h4>" +
    "<div data-scope='softail'><div class='ed-cause'><b>Evo Softail 1997–1998, Dunlop only</b><br>" +
    Object.entries(D.tire_pressure_psi_cold_dunlop_only).map(([models, p]) =>
      models + ": solo " + p.solo.front + " front / " + p.solo.rear + " rear · two-up " + p.two_up.front + " / " + p.two_up.rear).join("<br>") +
    "<br><span class='ed-note'>Source: " + D.tire_pressure_source + ". Non-Dunlop fitments: NOT IN LIBRARY — use the tire maker's chart.</span></div></div>" +
    "<div data-scope='sportster'><div class='ed-cause'><b>Sportster 1986–2003 (Clymer, aftermarket)</b><br>" +
    "Up to 300 lb load — front: " + D.sportster_tire_pressures.upTo300lb.front.map((r) => r.models + " " + r.psi).join(" · ") +
    "<br>Rear: " + D.sportster_tire_pressures.upTo300lb.rear.map((r) => r.models + " " + r.psi).join(" · ") +
    "<br>Up to GVWR — rear: " + D.sportster_tire_pressures.upToGVWR.rear.map((r) => r.models + " " + r.psi).join(" · ") +
    "<br><span class='ed-note'>Source: " + D.sportster_tire_pressures.source + ". " + D.sportster_tire_pressures.note + "</span></div></div>" +
    "<div data-scope='knucklehead'><div class='ed-cause'><b>Knucklehead 1940–1947</b><br>" +
    D.knucklehead_tire_pressures.rows.filter((r) => !r.sidecar && !r.packageTruck).map((r) =>
      r.load + ", " + r.tire + ": " + r.front + " front / " + r.rear + " rear").join("<br>") +
    "<br><span class='ed-note'>Source: " + D.knucklehead_tire_pressures.source + ". " + D.knucklehead_tire_pressures.note + "</span></div></div>" +
    "<p class='ed-note'>Source: " + SH.tire_reader.ref + "</p>";
  function renderTireReader() {
    if (!Shop || !Tire) return;
    const size = Shop.tireSizeDecode($("tr-sidewall").value, SH.tire_reader.alpha);
    const svc = Shop.tireServiceDecode($("tr-sidewall").value, SH.tire_reader.load_index, SH.tire_reader.speed_rating);
    let html = "";
    if (size.error) {
      html = "<p>" + size.error + "</p>";
    } else {
      html = "<div class='ed-cause'>";
      if (size.system === "metric") {
        html += "<b>" + size.size_text + "</b> — metric: " + size.width_mm + " mm wide, sidewall " + size.aspect + "% of the width (" + Math.round(size.width_mm * size.aspect / 100) + " mm), " + size.construction + ", " + size.rim_in + " in rim.";
      } else if (size.system === "alpha") {
        html += "<b>" + size.size_text + "</b> — alpha-numeric: width code " + size.alpha + (size.metric_equiv ? ", about " + size.metric_equiv + " metric" : " (no conversion row in the table)") + ", aspect " + size.aspect + "%, " + size.construction + ", " + size.rim_in + " in rim.";
        if (size.metric_note) html += "<br><span class='ed-note'>" + size.metric_note + "</span>";
      } else {
        html += "<b>" + size.size_text + "</b> — inch size: " + size.width_in.toFixed(2) + " in (" + size.width_mm + " mm) wide, " + size.construction + ", " + size.rim_in + " in rim. No aspect ratio is printed on inch sizes.";
      }
      if (size.speed_prefix === "Z") html += "<br>Z in the size means rated over 149 mph — the service description after the size gives the actual limit.";
      if (svc.load) html += "<br>Load index <b>" + svc.load_index + "</b> = <b>" + svc.load.kg + " kg (" + svc.load.lb + " lb)</b> per tire, at the maker's specified pressure.";
      else if (svc.load_index !== null) html += "<br>Load index " + svc.load_index + " is outside the LI 40-91 table in the library — check the tire maker's chart.";
      if (svc.speed) html += "<br>Speed rating <b>" + svc.speed.symbol + "</b> = max sustained <b>" + svc.speed.kmh + " km/h (" + svc.speed.mph + " mph)</b> at rated load and correct inflation.";
      html += "</div>";
    }
    const dot = $("tr-dot").value.trim();
    if (dot) {
      const d = Tire.decode(dot, new Date());
      if (d.error) html += "<p>" + d.error + "</p>";
      else {
        const cls = d.verdict === "green" ? "ok" : d.verdict === "amber" ? "soon" : "no";
        html += "<div class='ed-verdict " + cls + "'>" + d.text + "</div><p>" + d.note + " Age about " + d.age + " years.</p>";
      }
    }
    $("tr-result").innerHTML = html;
  }
  ["tr-sidewall", "tr-dot"].forEach((id) => $(id).addEventListener("input", renderTireReader));
  renderTireReader();
  /* 13. Unit converter — standard definitions, not manual specs */
  const UC = SH.unit_converter;
  $("unit-converter").innerHTML =
    "<label for='uc-cat'>What are you converting?</label><select id='uc-cat'>" +
    UC.categories.map((c) => "<option value='" + c.id + "'>" + c.label + "</option>").join("") + "</select>" +
    "<label for='uc-value'>Value</label><input type='text' id='uc-value' inputmode='decimal' value='1'>" +
    "<label for='uc-from'>From</label><select id='uc-from'></select>" +
    "<label for='uc-to'>To</label><select id='uc-to'></select>" +
    "<div id='uc-result'></div>" +
    UC.notes.map((n) => "<p class='ed-note'>" + n + "</p>").join("") +
    "<p class='ed-note'>Source: " + UC.ref + "</p>";
  function renderUcUnits() {
    if (!Shop) return;
    const cat = UC.categories.find((c) => c.id === $("uc-cat").value) || UC.categories[0];
    $("uc-from").innerHTML = cat.units.map((u) => "<option value='" + u.code + "'>" + u.label + " (" + u.code + ")</option>").join("");
    $("uc-to").innerHTML = cat.units.map((u) => "<option value='" + u.code + "'>" + u.label + " (" + u.code + ")</option>").join("");
    /* Sensible defaults: torque starts ft-lb -> N·m, the shop's commonest ask. */
    if (cat.id === "torque") { $("uc-from").value = "ftlb"; $("uc-to").value = "Nm"; }
    if (cat.id === "length") { $("uc-from").value = "in"; $("uc-to").value = "mm"; }
    if (cat.id === "pressure") { $("uc-from").value = "psi"; $("uc-to").value = "kPa"; }
    if (cat.id === "volume") { $("uc-from").value = "qt"; $("uc-to").value = "mL"; }
    if (cat.id === "speed") { $("uc-from").value = "mph"; $("uc-to").value = "kmh"; }
    if (cat.id === "temperature") { $("uc-from").value = "F"; $("uc-to").value = "C"; }
    renderUc();
  }
  function renderUc() {
    if (!Shop) return;
    const cat = UC.categories.find((c) => c.id === $("uc-cat").value) || UC.categories[0];
    const v = parseFloat($("uc-value").value);
    const out = cat.id === "temperature"
      ? Shop.tempConvert(v, $("uc-from").value, $("uc-to").value)
      : Shop.unitConvert(v, $("uc-from").value, $("uc-to").value, cat.units);
    $("uc-result").innerHTML = out === null ? "<p>Enter a value and pick two units.</p>"
      : "<div class='ed-cause'><b>" + v + " " + $("uc-from").value + " = " + (Math.round(out * 10000) / 10000) + " " + $("uc-to").value + "</b></div>";
  }
  ["uc-cat"].forEach((id) => $(id).addEventListener("change", renderUcUnits));
  ["uc-value"].forEach((id) => $(id).addEventListener("input", renderUc));
  ["uc-from", "uc-to"].forEach((id) => $(id).addEventListener("change", renderUc));
  renderUcUnits();
  /* Fluids & capacities — cited rows, scoped to the picked bike. */
  const FL = SH.fluids_capacities;
  $("fluids-capacities").innerHTML =
    FL.rows.map((r) =>
      "<div data-scope='" + r.scope + "'><div class='ed-cause'><b>" + r.bike + " — " + r.system + "</b><br>" +
      "<b>" + r.capacity + "</b><br>Grade: " + r.grade +
      (r.conflict ? "<br><span class='ed-note'>" + r.conflict + "</span>" : "") +
      "<br><span class='ed-note'>Source: " + r.source + "</span></div></div>").join("") +
    FL.not_in_library.map((n) => "<p class='ed-note'>" + n + "</p>").join("") +
    "<p class='ed-note'>Source: " + FL.ref + "</p>";
  applyScope();
  /* 14. Drive belt — FSM §1 pp. 1-43–1-44, guided procedure */
  $("belt-adjust").innerHTML =
    safetyHtml() +
    "<p><b>When:</b> " + SH.belt.interval + "</p>" +
    "<p><b>Spec:</b> " + SH.belt.spec + "</p>" +
    SH.belt.conditions.map((c) => "<p class='ed-note'>• " + c + "</p>").join("") +
    "<ol>" + SH.belt.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'><b>Caution:</b> " + SH.belt.caution + "</p>" +
    "<p class='ed-note'>Source: " + SH.belt.ref + "</p>";
  /* 15. Clutch adjustment — FSM §1 p. 1-40, guided procedure */
  $("clutch-adjust").innerHTML =
    safetyHtml() +
    "<p><b>When:</b> " + SH.clutch.interval + "</p>" +
    "<p class='ed-note'><b>Caution:</b> " + SH.clutch.caution + "</p>" +
    "<ol>" + SH.clutch.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>" + SH.clutch.note + "</p>" +
    "<p class='ed-note'>Source: " + SH.clutch.ref + "</p>";
  /* 16. Primary chain — FSM §1 pp. 1-38–1-39, guided procedure */
  $("primary-chain").innerHTML =
    safetyHtml() +
    "<p><b>When:</b> " + SH.primary_chain.interval + "</p>" +
    "<p class='ed-note'><b>Warning:</b> " + SH.primary_chain.warning + "</p>" +
    "<p><b>Spec:</b> " + SH.primary_chain.spec + "</p>" +
    "<p class='ed-note'><b>Caution:</b> " + SH.primary_chain.caution + "</p>" +
    "<ol>" + SH.primary_chain.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>" + SH.primary_chain.figure_note + "</p>" +
    "<p class='ed-note'>Source: " + SH.primary_chain.ref + "</p>";
  /* 17. Storage — FSM §1 p. 1-8, both directions */
  $("storage").innerHTML =
    safetyHtml() +
    "<p>" + SH.storage.intro + "</p>" +
    "<p class='ed-note'>" + SH.storage.dealer_note + "</p>" +
    SH.storage.warnings.map((w) => "<p class='ed-note'><b>Warning:</b> " + w + "</p>").join("") +
    "<h4>Putting it away</h4>" +
    "<ol>" + SH.storage.put_away.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Removal from storage</h4>" +
    "<p class='ed-note'><b>Warning:</b> " + SH.storage.removal_warning + "</p>" +
    "<ol>" + SH.storage.removal.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>Source: " + SH.storage.ref + "</p>";
  /* 18. Brake pad replacement — FSM §2 pp. 2-40–2-43 (front), 2-47–2-48 (rear) */
  $("brake-pads").innerHTML =
    safetyHtml() +
    "<p><b>Wear limit:</b> " + SH.brake_pads.wear_limit + "</p>" +
    "<p class='ed-note'><b>Warning:</b> " + SH.brake_pads.sets_rule + "</p>" +
    "<p class='ed-note'><b>Caution:</b> " + SH.brake_pads.pump_caution + "</p>" +
    "<h4>Front caliper</h4>" +
    "<ol>" + SH.brake_pads.front.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>" + SH.brake_pads.front.piston_note + "</p>" +
    "<h4>Rear caliper</h4>" +
    "<ol>" + SH.brake_pads.rear.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>" + SH.brake_pads.rear.piston_note + "</p>" +
    "<p class='ed-note'><b>Burnish — the manual prints two distances:</b> " + SH.brake_pads.burnish_note + "</p>" +
    "<p class='ed-note'>Source: " + SH.brake_pads.ref + "</p>";
  /* 19. Fork oil change — FSM §1 p. 1-42 */
  $("fork-oil").innerHTML =
    safetyHtml() +
    "<p><b>When:</b> " + SH.fork_oil.interval + "</p>" +
    "<p><b>Fluid:</b> " + SH.fork_oil.fluid + "</p>" +
    "<ol>" + SH.fork_oil.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p><b>Capacities (wet):</b></p>" +
    SH.fork_oil.capacities.map((c) => "<p>" + c.models + " — " + c.wet + "</p>").join("") +
    "<p class='ed-note'>" + SH.fork_oil.note + "</p>" +
    "<p class='ed-note'>Source: " + SH.fork_oil.ref + "</p>";
  /* 20. First 500-mile service — FSM §1 p. 1-1 + Scheduled Service Table pp. 1-34–1-37 */
  $("first-500").innerHTML =
    safetyHtml() +
    "<p class='ed-note'>" + SH.first_500.dealer_note + "</p>" +
    "<p class='ed-note'>" + SH.first_500.deferral_note + "</p>" +
    "<h4>Check at first 500 miles — p. 1-1</h4>" +
    "<ol>" + SH.first_500.check_at_first_500.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Replace (R)</h4><ul>" + SH.first_500.replace.map((s) => "<li>" + s + "</li>").join("") + "</ul>" +
    "<h4>Perform (X)</h4><ul>" + SH.first_500.perform.map((s) => "<li>" + s + "</li>").join("") + "</ul>" +
    "<h4>Inspect (I)</h4><ul>" + SH.first_500.inspect.map((s) => "<li>" + s + "</li>").join("") + "</ul>" +
    "<h4>Lubricate (L)</h4><ul>" + SH.first_500.lubricate.map((s) => "<li>" + s + "</li>").join("") + "</ul>" +
    "<h4>Inspect + lubricate (IL)</h4><ul>" + SH.first_500.inspect_lubricate.map((s) => "<li>" + s + "</li>").join("") + "</ul>" +
    "<h4>Tighten (T)</h4><ul>" + SH.first_500.tighten.map((s) => "<li>" + s + "</li>").join("") + "</ul>" +
    "<p class='ed-note'><b>Not at 500 miles:</b> " + SH.first_500.not_at_500 + "</p>" +
    "<p class='ed-note'>Source: " + SH.first_500.ref + "</p>";
  /* 21. Engine oil change — FSM §1 p. 1-38 */
  $("engine-oil").innerHTML =
    safetyHtml() +
    "<p><b>When:</b> " + SH.engine_oil.interval + "</p>" +
    "<p><b>Spec:</b> " + SH.engine_oil.spec + "</p>" +
    "<ol>" + SH.engine_oil.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p><b>Oil grades (FSM §1 p. 1-38):</b></p>" +
    SH.engine_oil.oil_grades.map((g) => "<p>" + g.type + " " + g.viscosity + " (" + g.rating + ") — lowest ambient " + g.lowest_ambient + ", cold starts below 50°F: " + g.cold_starts_below_50F + "</p>").join("") +
    "<p class='ed-note'>" + SH.engine_oil.note + "</p>" +
    "<p class='ed-note'>Source: " + SH.engine_oil.ref + "</p>";
  /* 22. Transmission oil change — FSM §1 p. 1-41 */
  $("transmission-oil").innerHTML =
    safetyHtml() +
    "<p><b>When:</b> " + SH.transmission_oil.interval + "</p>" +
    "<p><b>Spec:</b> " + SH.transmission_oil.spec + "</p>" +
    "<ol>" + SH.transmission_oil.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'><b>Part-number conflict in the manual itself:</b> " + SH.transmission_oil.part_number_flag + "</p>" +
    "<p class='ed-note'>Source: " + SH.transmission_oil.ref + "</p>";
  /* 23. Primary chaincase oil change — FSM §1 pp. 1-39–1-40 */
  $("primary-oil").innerHTML =
    safetyHtml() +
    "<p><b>When:</b> " + SH.primary_oil.interval + "</p>" +
    "<p><b>Spec:</b> " + SH.primary_oil.spec + "</p>" +
    "<ol>" + SH.primary_oil.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'><b>Caution:</b> " + SH.primary_oil.caution + "</p>" +
    "<p class='ed-note'>" + SH.primary_oil.note + "</p>" +
    "<p class='ed-note'>Source: " + SH.primary_oil.ref + "</p>";
  /* 24. Brake fluid bleed & flush — FSM §2 p. 2-49; §1 p. 1-42 */
  $("brake-fluid-flush").innerHTML =
    safetyHtml() +
    "<p><b>When:</b> " + SH.brake_fluid_flush.interval + "</p>" +
    "<p><b>Spec:</b> " + SH.brake_fluid_flush.spec + "</p>" +
    "<ol>" + SH.brake_fluid_flush.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>" + SH.brake_fluid_flush.note + "</p>" +
    "<p class='ed-note'><b>Warning:</b> " + SH.brake_fluid_flush.warning + "</p>" +
    "<p class='ed-note'><b>Eye warning:</b> " + SH.brake_fluid_flush.eye_warning + "</p>" +
    "<p class='ed-note'><b>After service:</b> " + SH.brake_fluid_flush.after_service + "</p>" +
    "<p class='ed-note'><b>Reservoir:</b> " + SH.brake_fluid_flush.reservoir + "</p>" +
    "<p class='ed-note'>Source: " + SH.brake_fluid_flush.ref + "</p>";

  /* 25. CV carburetor rebuild — FSM §4 pp. 4-14–4-18 */
  $("carb-rebuild").innerHTML =
    safetyHtml() +
    "<p class='ed-note'><b>Warning:</b> " + SH.carb_rebuild.warning + "</p>" +
    "<p class='ed-note'>" + SH.carb_rebuild.figure_note + "</p>" +
    "<h4>Removal — p. 4-14</h4>" +
    "<ol>" + SH.carb_rebuild.removal.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Installation — p. 4-16</h4>" +
    "<p class='ed-note'><b>Note:</b> " + SH.carb_rebuild.installation_note + "</p>" +
    "<p class='ed-note'><b>Caution:</b> " + SH.carb_rebuild.installation_caution + "</p>" +
    "<ol>" + SH.carb_rebuild.installation.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Disassembly — vacuum piston chamber, p. 4-16</h4>" +
    "<ol>" + SH.carb_rebuild.disassembly_vacuum_piston.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Disassembly — carburetor body, p. 4-16</h4>" +
    "<ol>" + SH.carb_rebuild.disassembly_carb_body.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Disassembly — accelerator pump, p. 4-16</h4>" +
    "<ol>" + SH.carb_rebuild.disassembly_accel_pump.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Cleaning and inspection — vacuum piston, p. 4-16</h4>" +
    "<ol>" + SH.carb_rebuild.cleaning_vacuum_piston.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Cleaning and inspection — carburetor body, p. 4-16</h4>" +
    "<p class='ed-note'><b>Caution:</b> " + SH.carb_rebuild.cleaning_caution + "</p>" +
    "<ol>" + SH.carb_rebuild.cleaning_carb_body.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Float replacement — p. 4-17</h4>" +
    "<p class='ed-note'>" + SH.carb_rebuild.float_note + "</p>" +
    "<p class='ed-note'><b>Caution:</b> " + SH.carb_rebuild.float_caution + "</p>" +
    "<h4>Accelerator pump — inspect, p. 4-17</h4>" +
    "<ol>" + SH.carb_rebuild.accel_pump_inspect.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Assembly — vacuum piston chamber, p. 4-17</h4>" +
    "<ol>" + SH.carb_rebuild.assembly_vacuum_piston.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Assembly — carburetor body, pp. 4-17–4-18</h4>" +
    "<p class='ed-note'><b>Caution:</b> " + SH.carb_rebuild.assembly_carb_body_caution + "</p>" +
    "<ol>" + SH.carb_rebuild.assembly_carb_body.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Assembly — accelerator pump, p. 4-18</h4>" +
    "<ol>" + SH.carb_rebuild.assembly_accel_pump.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>Source: " + SH.carb_rebuild.ref + "</p>";

  /* 26. Front wheel removal — FSM §2 pp. 2-4–2-7 (hydraulic forks) */
  $("front-wheel").innerHTML =
    safetyHtml() +
    "<p class='ed-note'>" + SH.front_wheel.note + "</p>" +
    "<h4>Removal — p. 2-4</h4>" +
    "<ol>" + SH.front_wheel.removal.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'><b>Note:</b> " + SH.front_wheel.lever_note + "</p>" +
    "<h4>Installation — p. 2-7</h4>" +
    "<ol>" + SH.front_wheel.installation.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p><b>Wheel bearing end play:</b> " + SH.front_wheel.end_play + "</p>" +
    "<p class='ed-note'><b>Warning:</b> " + SH.front_wheel.end_play_warning + "</p>" +
    "<p class='ed-note'><b>Torque figure flag:</b> " + SH.front_wheel.torque_flag + "</p>" +
    "<p class='ed-note'>Source: " + SH.front_wheel.ref + "</p>";
  /* 27. Rear wheel removal — FSM §2 pp. 2-15–2-17 */
  $("rear-wheel").innerHTML =
    safetyHtml() +
    "<h4>Removal — p. 2-15</h4>" +
    "<ol>" + SH.rear_wheel.removal.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Installation — p. 2-17</h4>" +
    "<ol>" + SH.rear_wheel.installation.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p><b>Wheel bearing end play:</b> " + SH.rear_wheel.end_play + "</p>" +
    "<p class='ed-note'><b>Warning:</b> " + SH.rear_wheel.end_play_warning + "</p>" +
    "<p class='ed-note'>" + SH.rear_wheel.belt_note + "</p>" +
    "<p class='ed-note'>Source: " + SH.rear_wheel.ref + "</p>";
  /* 28. Brake disc replacement — FSM §2 pp. 2-4–2-6 (front), p. 2-16 (rear) */
  $("brake-disc").innerHTML =
    safetyHtml() +
    "<p class='ed-note'>" + SH.brake_disc.note + "</p>" +
    "<p><b>Replace when:</b> " + SH.brake_disc.replace_criterion + "</p>" +
    "<h4>Front disc</h4>" +
    "<p>" + SH.brake_disc.front_removal + "</p>" +
    "<p>" + SH.brake_disc.front_assembly + "</p>" +
    "<h4>Rear disc</h4>" +
    "<p>" + SH.brake_disc.rear_removal + "</p>" +
    "<p>" + SH.brake_disc.rear_assembly + "</p>" +
    "<p class='ed-note'>Source: " + SH.brake_disc.ref + "</p>";
  /* 29. Fork seal replacement — FSM §2 pp. 2-51–2-54 (hydraulic forks) */
  $("fork-seal").innerHTML =
    safetyHtml() +
    SH.fork_seal.warnings.map((w) => "<p class='ed-note'><b>Warning:</b> " + w + "</p>").join("") +
    "<h4>Removal — p. 2-51</h4>" +
    "<ol>" + SH.fork_seal.removal.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Disassembly — pp. 2-51–2-52</h4>" +
    "<ol>" + SH.fork_seal.disassembly.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Cleaning and inspection — p. 2-52</h4>" +
    "<ol>" + SH.fork_seal.inspection.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Assembly — p. 2-54</h4>" +
    "<ol>" + SH.fork_seal.assembly.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Installation — p. 2-54</h4>" +
    "<ol>" + SH.fork_seal.installation.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'><b>Torque note:</b> " + SH.fork_seal.torque_note + "</p>" +
    "<p class='ed-note'>Source: " + SH.fork_seal.ref + "</p>";
  /* 30. Steering head bearing adjustment — FSM §2 p. 2-54 (fall-away), pp. 2-67–2-69 */
  $("steering-head").innerHTML =
    safetyHtml() +
    "<p><b>Spec:</b> " + SH.steering_head.fallaway_spec + "</p>" +
    "<h4>Adjustment — the fall-away method, p. 2-54</h4>" +
    "<ol>" + SH.steering_head.fallaway.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Removal / disassembly — pp. 2-67–2-68</h4>" +
    "<ol>" + SH.steering_head.removal.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>" + SH.steering_head.race_note + "</p>" +
    "<p><b>Lower bearings off the fork stem:</b> " + SH.steering_head.lower_bearing + "</p>" +
    "<p><b>Race removal from the frame neck:</b> " + SH.steering_head.race_removal + "</p>" +
    "<h4>Cleaning and inspection — p. 2-68</h4>" +
    "<ol>" + SH.steering_head.inspection.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Assembly — p. 2-69</h4>" +
    "<ol>" + SH.steering_head.assembly.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'><b>Warning:</b> " + SH.steering_head.race_warning + "</p>" +
    "<h4>Installation — FLSTC, FLSTF, p. 2-69</h4>" +
    "<ol>" + SH.steering_head.installation_flstc.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'><b>Warning:</b> " + SH.steering_head.stem_warning + "</p>" +
    "<p class='ed-note'>" + SH.steering_head.interval + "</p>" +
    "<p class='ed-note'>Source: " + SH.steering_head.ref + "</p>";
  /* 31. Clutch cable replacement — FSM §2 p. 2-75 */
  $("clutch-cable").innerHTML =
    safetyHtml() +
    "<p><b>Replace when:</b> " + SH.clutch_cable.replace_when + "</p>" +
    "<h4>Removal — p. 2-75</h4>" +
    "<ol>" + SH.clutch_cable.removal.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Installation — p. 2-75</h4>" +
    "<ol>" + SH.clutch_cable.installation.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>Source: " + SH.clutch_cable.ref + "</p>";
  /* 32. Wheel bearing replacement — FSM §1 p. 1-41; §2 pp. 2-4–2-7, 2-15–2-17 */
  $("wheel-bearing").innerHTML =
    safetyHtml() +
    "<p><b>When:</b> " + SH.wheel_bearing.interval + "</p>" +
    "<ol>" + SH.wheel_bearing.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p><b>Races:</b> " + SH.wheel_bearing.race_tool + "</p>" +
    "<p><b>Grease:</b> " + SH.wheel_bearing.grease + "</p>" +
    "<h4>Oil seal depths</h4>" +
    "<ol>" + SH.wheel_bearing.seal_depths.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'><b>Caution:</b> " + SH.wheel_bearing.spacer_caution + "</p>" +
    "<p class='ed-note'>" + SH.wheel_bearing.sets_note + "</p>" +
    "<p class='ed-note'>" + SH.wheel_bearing.end_play + "</p>" +
    "<p class='ed-note'>Source: " + SH.wheel_bearing.ref + "</p>";

  /* 33. Clutch friction plates — FSM §6 pp. 6-12–6-15 (1998 9-plate clutch) */
  $("clutch-plates").innerHTML =
    safetyHtml() +
    "<p class='ed-note'>" + SH.clutch_plates.note + "</p>" +
    "<h4>Partial disassembly — clutch pack only, p. 6-12</h4>" +
    "<ol>" + SH.clutch_plates.removal.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Cleaning and inspection — p. 6-12</h4>" +
    "<ol>" + SH.clutch_plates.inspection.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<h4>Assembly — clutch pack only, pp. 6-12–6-15</h4>" +
    "<ol>" + SH.clutch_plates.assembly.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
    "<p class='ed-note'><b>1997 models are different:</b> " + SH.clutch_plates.year_split + "</p>" +
    "<p class='ed-note'>Source: " + SH.clutch_plates.ref + "</p>";

  /* 34. Pushrod & lifter guide — FSM §3 pp. 3-1–3-2, 3-10–3-11,
     3-16–3-17, 3-22–3-23, 3-26, 3-41–3-42; §1 p. 1-41 (staged
     Dec 13, 2026 for the Dec 16 weekly build; not yet published) */
  $("pushrod-lifter").innerHTML =
    safetyHtml() +
    "<p class='ed-note'>" + SH.pushrod_lifter.note + "</p>" +
    "<h4>Which pushrod goes where — color codes</h4>" +
    "<ol>" + SH.pushrod_lifter.color_codes.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
    "<h4>How the hydraulic lifter works</h4>" +
    "<ol>" + SH.pushrod_lifter.how_it_works.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
    "<h4>Zero lash &amp; turns past zero — adjustable pushrods</h4>" +
    "<ol>" + SH.pushrod_lifter.zero_lash.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
    "<h4>Adjustable vs solid pushrods (and solid lifters)</h4>" +
    "<ol>" + SH.pushrod_lifter.adjustable_vs_solid.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
    "<h4>Turns-past-zero calculator — thread arithmetic</h4>" +
    "<p class='ed-note'>" + SH.pushrod_lifter.thread_arithmetic + "</p>" +
    "<label for='pl-tpi'>Adjuster thread, threads per inch (from your maker's sheet)</label><input type='text' id='pl-tpi' inputmode='decimal' placeholder='e.g. count threads in one inch of adjuster'>" +
    "<label for='pl-preload'>Target preload past zero lash, inches (from your maker's sheet)</label><input type='text' id='pl-preload' inputmode='decimal' placeholder='maker-specified preload only'>" +
    "<div id='pl-result'></div>" +
    "<p class='ed-note'>Arithmetic examples at a .100 in. preload (ER_270's measurement example, not a spec): " +
      SH.pushrod_lifter.pitch_examples_tpi.map((tpi) => tpi + " TPI = " + (1 / tpi).toFixed(4) + " in./turn, " + (0.1 * tpi).toFixed(1) + " turns").join(" &middot; ") + ".</p>" +
    "<h4>Removal — pushrods, covers, lifters &amp; guides</h4>" +
    "<ol>" + SH.pushrod_lifter.removal.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
    "<h4>Inspection</h4>" +
    "<ol>" + SH.pushrod_lifter.inspection.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
    "<h4>Specs &amp; torque values</h4>" +
    "<ol>" + SH.pushrod_lifter.specs.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
    "<h4>Installation — base circle, bleed, spin freely</h4>" +
    "<ol>" + SH.pushrod_lifter.installation.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
    "<h4>Noisy lifters — the factory diagnosis</h4>" +
    "<ol>" + SH.pushrod_lifter.noise_diagnosis.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
    "<p class='ed-note'><b>Hydraulic lifter oil screen:</b> " + SH.pushrod_lifter.oil_screen + "</p>" +
    "<p class='ed-note'><b>1990 note:</b> " + SH.pushrod_lifter.year_note_1990 + "</p>" +
    "<h4>Not in the book</h4>" +
    "<ol>" + SH.pushrod_lifter.not_in_library.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
    "<p class='ed-note'>Source: " + SH.pushrod_lifter.ref + "</p>";

  function renderPushrodTurns() {
    if (!Shop) return;
    const tpi = parseFloat($("pl-tpi").value), preload = parseFloat($("pl-preload").value);
    const perTurn = Shop.pushrodPerTurnIn(tpi);
    const turns = Shop.pushrodTurnsForPreload(tpi, preload);
    const flats = Shop.pushrodFlatsForPreload(tpi, preload);
    $("pl-result").innerHTML = (perTurn === null || turns === null)
      ? "<p>Enter the adjuster TPI and the maker-specified preload from your sheet.</p>"
      : "<div class='ed-cause'>One turn = <b>" + perTurn.toFixed(4) + " in.</b><br>" +
        "Preload " + preload.toFixed(3) + " in. past zero lash = <b>" + turns.toFixed(2) + " turns</b> (" + flats.toFixed(1) + " flats)" +
        "<br><span class='ed-note'>Arithmetic only. If your sheet gives turns instead of inches, use its turns \u2014 do not convert a turns spec through this calculator.</span></div>";
  }
  ["pl-tpi", "pl-preload"].forEach((id) => $(id).addEventListener("input", renderPushrodTurns));
  renderPushrodTurns();

  /* ---------- VIN (pure decode lives in vin.js, tested in test.js) ---------- */
  $("vin-decode").addEventListener("click", () => {
    if (!VIN) { $("vin-result").innerHTML = "<p>The VIN module did not load.</p>"; return; }
    const r = VIN.decode($("vin-input").value);
    const el = $("vin-result");
    if (r.error) { el.innerHTML = "<p>" + r.error + "</p>"; return; }
    el.innerHTML = "<p>Check digit: " + (r.checkDigitOk ? "valid" : "INVALID — expected " + r.checkDigit + ", found " + r.vin[8] + ". Double-check the VIN.") + "</p>" +
      "<p>Year: " + (r.year ? r.year + " (code " + r.yearCode + ")" + (r.yearAmbiguous ? " — or " + r.yearAmbiguous + ", year codes repeat every 30 years" : "") : "unknown code " + r.yearCode) + "</p>" +
      "<p>Model: " + (r.model || "not in the 1997-98 Softail / 1986-2003 Sportster tables (code " + r.modelCode + ")") + "</p>" +
      "<p>Engine: " + (r.engineName || ("type code " + r.engineType)) + " &middot; Plant: " + (r.plantName || r.plant) + " &middot; Serial: <span class='ed-mono'>" + r.serial + "</span></p>" +
      "<p class='ed-note'>" + r.note + "</p>";
  });

  /* ---------- Knucklehead engine serial (1940-47) — a different system
     from the 17-digit VIN above. Pure decode lives in vin.js, tested in
     test.js. Evo-era year codes never apply here. ---------- */
  $("knuck-decode").addEventListener("click", () => {
    if (!VIN) { $("knuck-result").innerHTML = "<p>The VIN module did not load.</p>"; return; }
    const r = VIN.decodeKnucklehead($("knuck-input").value);
    const el = $("knuck-result");
    if (r.error) { el.innerHTML = "<p>" + r.error + "</p>"; return; }
    el.innerHTML = "<p>Year: <b>" + r.year + "</b> (leading two digits &ldquo;" + r.yearDigits + "&rdquo;)</p>" +
      "<p>Model: " + (r.model ? "<b>" + r.modelCode + "</b> — " + r.model : "<b>" + r.modelCode + " — UNKNOWN model code.</b> Not in the manual's p. 3 table, so it is not guessed.") + "</p>" +
      "<p>Serial number: <span class='ed-mono'>" + r.serialNumber + "</span> &middot; Full serial: <span class='ed-mono'>" + r.serial + "</span></p>" +
      "<p class='ed-note'>" + r.note + "</p>";
  });

  /* ---------- flash codes (1998 XL1200S only) + tire date ---------- */
  $("flash-lookup").addEventListener("click", () => {
    const el = $("flash-result");
    const code = parseInt($("flash-input").value.trim(), 10);
    const hit = D.flash_codes.find((f) => f.code === code);
    if (!hit) {
      el.innerHTML = "<p>Code " + ($("flash-input").value.trim() || "?") + " is not in the 1998 XL1200S table (codes 12, 16, 24, 25, 35, 41, 44, 52, 54, 55). Re-count the flashes — the first digit comes after the intermission and a 2-second pause.</p>";
      return;
    }
    el.innerHTML = "<div class='ed-cause'><b>Code " + hit.code + " — " + hit.desc + "</b><br>Flow chart: Sportster XLH 1998 Service Manual 99484-98, p. " + hit.ref + ".</div>" +
      "<p class='ed-note'>" + D.flash_codes_how + "</p>";
  });
  $("tire-lookup").addEventListener("click", () => {
    const el = $("tire-result");
    if (!Tire) { $("tire-result").innerHTML = "<p>The tire module did not load.</p>"; return; }
    const r = Tire.decode($("tire-input").value.trim());
    if (r.error) { el.innerHTML = "<p>" + r.error + "</p>"; return; }
    const cls = r.verdict === "green" ? "ok" : r.verdict === "amber" ? "soon" : "no";
    el.innerHTML = "<div class='ed-verdict " + cls + "'>" + r.text + "</div>" +
      "<p>" + r.note + " Age about " + r.age + " years.</p>";
  });

  /* ---------- recalls ---------- */
  let bundle = null, bundleFailed = false;
  fetch("data/nhtsa-evo-bundle.json")
    .then((r) => { if (!r.ok) throw new Error("bundle fetch " + r.status); return r.json(); })
    .then((j) => {
      bundle = j;
      const note = $("recall-bundle-date");
      if (note && j.built) note.textContent = "Recall data as of " + formatCheckDate(j.built) + " — bundled snapshot, not live. Newer campaigns will not appear until the bundle is rebuilt.";
    })
    .catch(() => { bundleFailed = true; });
  $("recall-lookup").addEventListener("click", () => {
    const el = $("recall-results");
    if (!bundle) {
      el.innerHTML = bundleFailed
        ? "<p class='ed-note'>The recall bundle failed to load — recalls, bulletins and complaint counts are unavailable. Check per-VIN at nhtsa.gov/recalls.</p>"
        : "<p class='ed-note'>Bundle still loading — tap again in a moment.</p>";
      return;
    }
    if (!NHTSAmod) { el.innerHTML = "<p class='ed-note'>The recalls module did not load.</p>"; return; }
    const model = $("recall-model").value;
    const year = parseInt($("recall-year").value, 10);
    const hits = NHTSAmod.matchRecalls(bundle, model, year);
    const tsbs = NHTSAmod.matchTsbs(bundle.tsbs_harley, year);
    const unyearned = NHTSAmod.unyearnedCount(bundle.tsbs_harley);
    const bars = NHTSAmod.complaintBars(bundle.complaint_counts_by_component);
    const maxBar = bars.length ? bars[0].count : 1;
    let html = "<h3>Recalls — " + escHtml(model) + " " + (year || "?") + "</h3>" +
      (bundle.built ? "<p class='ed-note'>Recall data as of " + formatCheckDate(bundle.built) + " — bundled snapshot, not live.</p>" : "");
    html += hits.length ? hits.map((r) =>
      "<div class='ed-cause'><b>" + r.campaign + "</b> — " + (r.component || "") +
      "<br>" + (r.summary || "") +
      "<br>Remedy: " + (r.remedy || "see dealer") +
      "<br>Models/years: " + (r.models || []).join(", ") + " (" + (r.model_years || []).join(", ") + ")</div>").join("")
      : "<p>No open campaigns in the bundle for this model and year. That covers only still-open recalls — confirm per-VIN at nhtsa.gov/recalls.</p>";
    html += "<h3>Service bulletins — " + (year || "?") + "</h3>";
    html += tsbs.length ? tsbs.slice(0, 10).map((t) =>
      "<div class='ed-cause'><b>" + (t.bulletin || "No number") + "</b> — " + t.component +
      "<br>" + t.summary.slice(0, 280) + (t.summary.length > 280 ? "…" : "") + "</div>").join("") +
      (tsbs.length > 10 ? "<p class='ed-note'>Showing 10 of " + tsbs.length + " bulletins for " + year + ".</p>" : "")
      : "<p class='ed-note'>No bulletin rows carry " + year + " as their model year in the 1995-2014 bundle.</p>";
    html += "<p class='ed-note'>" + unyearned + " bulletin rows in the bundle carry no model year at all, so they are not filtered by year. Summaries only — full bulletin text is a linked NHTSA PDF per row.</p>";
    html += "<h3>Owner complaints by component — 1984-2013 scope (" + bundle.complaint_total + " total; owner complaints, not verified defects)</h3>";
    html += bars.map((b) =>
      "<div class='ed-bar-row'><span class='ed-bar-label'>" + b.component + "</span><span class='ed-bar-track'><div style='width:" + Math.round((b.count / maxBar) * 100) + "%'></div></span><span>" + b.count + "</span></div>").join("");
    el.innerHTML = html;
  });

  /* ---------- data: history, export / import ----------
     Diagnosis history (batch 2): one record per finished diagnosis — date,
     bike, tree, answers, ranked causes, safe-to-ride verdict, top-cause
     result, wizard context when the tree came from the wizard. Records are
     appended, never overwritten; the rider deletes individual entries from
     the detail view. The bike filter shows one bike's record. */
  let viewedHist = null;
  function renderHistory() {
    const el = $("history-list");
    const detail = $("history-detail");
    const filterSel = $("history-bike");
    const cur = filterSel.value || "";
    filterSel.innerHTML = "<option value=''>All bikes</option>" +
      allBikes().map((b) => "<option value='" + escHtml(b.id) + "'" + (b.id === cur ? " selected" : "") + ">" + escHtml(b.name) + "</option>").join("");
    if (!state.sessions.length) {
      el.innerHTML = "<p class='ed-note'>No saved sessions yet — run a tree and tap Save session.</p>";
      detail.innerHTML = "";
      return;
    }
    const rows = state.sessions.map((s, i) => ({ s, i })).filter((r) => !cur || r.s.bike === cur);
    if (!rows.length) {
      el.innerHTML = "<p class='ed-note'>No saved diagnoses for this bike yet.</p>";
      detail.innerHTML = "";
      return;
    }
    el.innerHTML = rows.map((r) => {
      const bike = allBikes().find((b) => b.id === r.s.bike);
      const tree = D.trees.find((t) => t.id === r.s.tree);
      return "<button class='ed-tree-btn' data-hist='" + r.i + "'><span class='tree-main'><b>" + escHtml(tree ? tree.title : r.s.tree) + "</b><span class='ed-note'>" + escHtml(bike ? bike.name : r.s.bike) + " · " + new Date(r.s.when).toLocaleString() + " · top cause: " + escHtml(r.s.ranked && r.s.ranked[0] ? r.s.ranked[0] : "—") + "</span></span><span class='tree-chev' aria-hidden='true'>›</span></button>";
    }).reverse().join("");
    el.querySelectorAll("[data-hist]").forEach((btn) => btn.addEventListener("click", () => {
      viewedHist = parseInt(btn.dataset.hist, 10);
      const s = state.sessions[viewedHist];
      const tree = D.trees.find((t) => t.id === s.tree);
      const bike = allBikes().find((b) => b.id === s.bike);
      detail.innerHTML = "<h3>" + escHtml(tree ? tree.title : s.tree) + " — " + escHtml(bike ? bike.name : s.bike) + "</h3>" +
        "<p class='ed-note'>" + new Date(s.when).toLocaleString() + "</p>" +
        (s.verdict ? "<p><b>Safe to ride?</b> " + escHtml(s.verdict) + "</p>" : "") +
        (s.wizard && Wizard ? "<p class='ed-note'>Wizard: " + escHtml(Wizard.describe(s.wizard.area, s.wizard.when, s.wizard.urgency)) + "</p>" : "") +
        (s.answers || []).map((a) => "<p>" + escHtml(a.q) + "<br><b>" + escHtml(a.a) + "</b></p>").join("") +
        "<p><b>Ranked causes:</b><br>" + (s.ranked || []).map((c, i) => (i + 1) + ". " + escHtml(c)).join("<br>") + "</p>" +
        "<button class='ed-btn ghost' id='hist-delete'>Delete this entry</button>";
      $("hist-delete").addEventListener("click", () => {
        state.sessions.splice(viewedHist, 1);
        store.save(state);
        viewedHist = null;
        detail.innerHTML = "";
        renderHistory();
      });
      detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));
  }
  $("history-bike").addEventListener("change", renderHistory);
  renderHistory();
  $("export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "evo-diagnostic-export.json";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  });
  $("import-btn").addEventListener("click", () => $("import").click());
  $("import").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const j = JSON.parse(rd.result);
        state = { sessions: j.sessions || [], baselines: j.baselines || {}, bike: j.bike || "b1", bikes: j.bikes || [], in_progress: j.in_progress || null };
        store.save(state);
        renderBikeSel();
        renderBaselines(); renderCarbs(); renderHistory(); renderResume();
        alert("Imported.");
      } catch (err) { alert("That file is not a valid export."); }
    };
    rd.readAsText(f);
  });

  /* ---------- camshaft tools (v27) ---------- */
  /* Guarded like the torque tools: if the module failed to load, the
   * Cams tab stays empty and the rest of the app keeps working. */
  if (typeof ED_CamTools !== "undefined") ED_CamTools.init();
})();
