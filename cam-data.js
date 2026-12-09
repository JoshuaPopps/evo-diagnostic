/* Cam catalog — vendored verbatim from the Popps's Garage Dyno
 * (popps-garage-dyno/dyno.js DATA.CAMS), Dec 9, 2026. Every record
 * keeps its published source; nothing here is estimated. Folded into
 * the Evo Diagnostic as the Cams tab (v27), Dec 9, 2026 — this file
 * is the catalog the cam tools read; edit here and the tab follows.
 * Cams with missing numbers (stock Flathead/Knucklehead/Panhead/
 * Shovelhead grinds — no published specs found) ship flagged
 * UNSOURCED and the calculator refuses to compute events for them.
 * dur_basis is the lift at which the durations were measured
 * (.050 in. or .053 in. — Harley measures at .053 in.); ic is the
 * intake closing point in degrees ABDC at that same basis. */
var CAMS = {
 "stock-flathead-45": {
  "name": "Stock Flathead 45",
  "families": [
   "Flathead"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": null,
  "dur_e": null,
  "dur_basis": null,
  "lift_i": null,
  "lift_e": null,
  "lsa": null,
  "ic": null,
  "source": "No published stock cam specs found — modeled with the stock cam only.",
  "stock": true,
  "unsourced": true
 },
 "stock-knuckle": {
  "name": "Stock Knucklehead",
  "families": [
   "Knucklehead"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": null,
  "dur_e": null,
  "dur_basis": null,
  "lift_i": null,
  "lift_e": null,
  "lsa": null,
  "ic": null,
  "source": "No published stock cam specs found — modeled with the stock cam only.",
  "stock": true,
  "unsourced": true
 },
 "stock-panhead": {
  "name": "Stock Panhead",
  "families": [
   "Panhead"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": null,
  "dur_e": null,
  "dur_basis": null,
  "lift_i": null,
  "lift_e": null,
  "lsa": null,
  "ic": null,
  "source": "No published stock cam specs found — modeled with the stock cam only.",
  "stock": true,
  "unsourced": true
 },
 "stock-shovel": {
  "name": "Stock Shovelhead",
  "families": [
   "Shovelhead"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": null,
  "dur_e": null,
  "dur_basis": null,
  "lift_i": null,
  "lift_e": null,
  "lsa": null,
  "ic": null,
  "source": "No published stock cam specs found — modeled with the stock cam only.",
  "stock": true,
  "unsourced": true
 },
 "stock-evo": {
  "name": "Stock Evo Big Twin (\"L\" cam)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 218,
  "dur_e": 232,
  "dur_basis": ".053",
  "lift_i": 0.495,
  "lift_e": 0.495,
  "lsa": 112.5,
  "ic": 37,
  "source": "V-Twin catalog BT p.20; Nightrider master cam table (SP Mullen, 1997–2006). Year variants exist — see README.",
  "stock": true,
  "unsourced": false
 },
 "stock-sport": {
  "name": "Stock Evo Sportster (883 & 1200)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": 270,
  "adv_e": 270,
  "dur_i": 223,
  "dur_e": 223,
  "dur_basis": ".053",
  "lift_i": 0.458,
  "lift_e": 0.458,
  "lsa": 109.5,
  "ic": 41,
  "source": "V-Twin XL catalog p.19; Nightrider XLE 'D'. 883 & 1200 share this cam.",
  "stock": true,
  "unsourced": false
 },
 "stock-tc88": {
  "name": "Stock Twin Cam 88 (carb)",
  "families": [
   "Twin Cam"
  ],
  "adv_i": 257,
  "adv_e": 260,
  "dur_i": 216,
  "dur_e": 220,
  "dur_basis": ".053",
  "lift_i": 0.473,
  "lift_e": 0.473,
  "lsa": 108.0,
  "ic": 38,
  "source": "Preston/Yumpu Andrews TC catalog; Nightrider. Carb (A) version.",
  "stock": true,
  "unsourced": false
 },
 "stock-tc96": {
  "name": "Stock Twin Cam 96/103 (2007–13)",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 196,
  "dur_e": 219,
  "dur_basis": "unstated",
  "lift_i": 0.473,
  "lift_e": 0.474,
  "lsa": null,
  "ic": null,
  "source": "HarleyTechTalk / Big Boyz. Duration basis unstated; LSA and intake closing not published.",
  "stock": true,
  "unsourced": false
 },
 "stock-tc103": {
  "name": "Stock Twin Cam 96/103 (2007–13)",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 196,
  "dur_e": 219,
  "dur_basis": "unstated",
  "lift_i": 0.473,
  "lift_e": 0.474,
  "lsa": null,
  "ic": null,
  "source": "HarleyTechTalk / Big Boyz. Duration basis unstated; LSA and intake closing not published.",
  "stock": true,
  "unsourced": false
 },
 "stock-tc110": {
  "name": "Stock Twin Cam 103HO (2014–16 Rushmore)",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 212,
  "dur_e": 233,
  "dur_basis": ".053",
  "lift_i": 0.511,
  "lift_e": 0.511,
  "lsa": null,
  "ic": null,
  "source": "HarleyTechTalk (103HO). Used as the stock reference for the 110 CVO — the 110's own stock cam specs were not found.",
  "stock": true,
  "unsourced": false
 },
 "stock-m8": {
  "name": "Stock Milwaukee-Eight 107/114",
  "families": [
   "Milwaukee-Eight"
  ],
  "adv_i": 212,
  "adv_e": 252,
  "dur_i": 174,
  "dur_e": 199,
  "dur_basis": ".050",
  "lift_i": 0.35,
  "lift_e": 0.37,
  "lsa": 103.75,
  "ic": 1,
  "source": "V-Twin catalog p.20. Exhaust lift .370 in (one source says .374). 2017 107/114 stock cam; the 117 may differ — not separately sourced.",
  "stock": true,
  "unsourced": false
 },
 "stock-rev": {
  "name": "Stock Revolution (V-Rod)",
  "families": [
   "Revolution (V-Rod)"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": null,
  "dur_e": null,
  "dur_basis": null,
  "lift_i": null,
  "lift_e": null,
  "lsa": null,
  "ic": null,
  "source": "No published stock cam specs found — modeled with the stock cam only.",
  "stock": true,
  "unsourced": true
 },
 "andrews-ev13": {
  "name": "Andrews EV13",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 226,
  "dur_e": 238,
  "dur_basis": ".053",
  "lift_i": 0.485,
  "lift_e": 0.495,
  "lsa": 102.0,
  "ic": 31,
  "source": "CCE catalog + Nightrider.",
  "stock": false,
  "unsourced": false
 },
 "andrews-ev27": {
  "name": "Andrews EV27",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 236,
  "dur_e": 240,
  "dur_basis": ".053",
  "lift_i": 0.495,
  "lift_e": 0.495,
  "lsa": 101.0,
  "ic": 36,
  "source": "V-Twin catalog p.20 + Nightrider.",
  "stock": false,
  "unsourced": false
 },
 "andrews-ev46": {
  "name": "Andrews EV46",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 246,
  "dur_e": 246,
  "dur_basis": ".053",
  "lift_i": 0.495,
  "lift_e": 0.495,
  "lsa": 102.0,
  "ic": 41,
  "source": "CCE catalog + Nightrider.",
  "stock": false,
  "unsourced": false
 },
 "andrews-ev59": {
  "name": "Andrews EV59",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 256,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.56,
  "lift_e": 0.56,
  "lsa": 103.0,
  "ic": 48,
  "source": "CCE catalog + Nightrider.",
  "stock": false,
  "unsourced": false
 },
 "andrews-ev3": {
  "name": "Andrews EV3",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 238,
  "dur_e": 238,
  "dur_basis": ".053",
  "lift_i": 0.495,
  "lift_e": 0.495,
  "lsa": 101.0,
  "ic": 37,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-ev5": {
  "name": "Andrews EV5",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 252,
  "dur_e": 252,
  "dur_basis": ".053",
  "lift_i": 0.53,
  "lift_e": 0.53,
  "lsa": 102.0,
  "ic": 44,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-ev23": {
  "name": "Andrews EV23",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 220,
  "dur_e": 228,
  "dur_basis": ".053",
  "lift_i": 0.498,
  "lift_e": 0.498,
  "lsa": 103.0,
  "ic": 30,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-ev38": {
  "name": "Andrews EV38",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 238,
  "dur_e": 252,
  "dur_basis": ".053",
  "lift_i": 0.495,
  "lift_e": 0.5,
  "lsa": 102.0,
  "ic": 37,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-ev7": {
  "name": "Andrews EV7",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 267,
  "dur_e": 266,
  "dur_basis": ".053",
  "lift_i": 0.56,
  "lift_e": 0.56,
  "lsa": 104.3,
  "ic": 56,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-ev81": {
  "name": "Andrews EV81",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 272,
  "dur_e": 276,
  "dur_basis": ".053",
  "lift_i": 0.61,
  "lift_e": 0.61,
  "lsa": 106.0,
  "ic": 60,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-502": {
  "name": "S&S 502 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 248,
  "dur_e": 254,
  "dur_basis": ".053",
  "lift_i": 0.5,
  "lift_e": 0.5,
  "lsa": 99.5,
  "ic": 40,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-520": {
  "name": "S&S 520 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 220,
  "dur_e": 231,
  "dur_basis": ".053",
  "lift_i": 0.52,
  "lift_e": 0.52,
  "lsa": 112.3,
  "ic": 40,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-561": {
  "name": "S&S 561 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 252,
  "dur_e": 256,
  "dur_basis": ".053",
  "lift_i": 0.56,
  "lift_e": 0.56,
  "lsa": 98.0,
  "ic": 40,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-600-evo": {
  "name": "S&S 600 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 255,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.585,
  "lift_e": 0.585,
  "lsa": 108.8,
  "ic": 55,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-631": {
  "name": "S&S 631 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 275,
  "dur_e": 275,
  "dur_basis": ".053",
  "lift_i": 0.63,
  "lift_e": 0.63,
  "lsa": 106.0,
  "ic": 61,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-585-evo": {
  "name": "S&S 585 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 245,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.56,
  "lift_e": 0.56,
  "lsa": 106.3,
  "ic": 45,
  "source": "Nightrider master cam table. Evo 585 lift is .560, NOT .585 (the .585 figure is the Twin Cam version).",
  "stock": false,
  "unsourced": false
 },
 "ss-640-evo": {
  "name": "S&S 640 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 266,
  "dur_e": 265,
  "dur_basis": ".053",
  "lift_i": 0.64,
  "lift_e": 0.64,
  "lsa": 109.8,
  "ic": 60,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-1": {
  "name": "Screamin' Eagle SE-1 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 244,
  "dur_e": 250,
  "dur_basis": ".053",
  "lift_i": 0.495,
  "lift_e": 0.495,
  "lsa": 106.0,
  "ic": 46.5,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-3": {
  "name": "Screamin' Eagle SE-3 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 236,
  "dur_e": 240,
  "dur_basis": ".053",
  "lift_i": 0.503,
  "lift_e": 0.503,
  "lsa": 101.0,
  "ic": 36,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-4": {
  "name": "Screamin' Eagle SE-4 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 236,
  "dur_e": 240,
  "dur_basis": ".053",
  "lift_i": 0.505,
  "lift_e": 0.505,
  "lsa": 102.0,
  "ic": 36,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-11": {
  "name": "Screamin' Eagle SE-11 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 245,
  "dur_e": 250,
  "dur_basis": ".053",
  "lift_i": 0.508,
  "lift_e": 0.508,
  "lsa": 107.8,
  "ic": 47,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-54": {
  "name": "Screamin' Eagle SE-54 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 250,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.546,
  "lift_e": 0.546,
  "lsa": 104.0,
  "ic": 48,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-57": {
  "name": "Screamin' Eagle SE-57 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 252,
  "dur_e": 256,
  "dur_basis": ".053",
  "lift_i": 0.576,
  "lift_e": 0.576,
  "lsa": 106.0,
  "ic": 50,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-60": {
  "name": "Screamin' Eagle SE-60 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 262,
  "dur_e": 265,
  "dur_basis": ".053",
  "lift_i": 0.6,
  "lift_e": 0.6,
  "lsa": 106.8,
  "ic": 56,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-400": {
  "name": "Screamin' Eagle SE-400 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 257,
  "dur_e": 267,
  "dur_basis": ".053",
  "lift_i": 0.5,
  "lift_e": 0.5,
  "lsa": 102.0,
  "ic": 50.5,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-406": {
  "name": "Screamin' Eagle SE-406 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 244,
  "dur_e": 250,
  "dur_basis": ".053",
  "lift_i": 0.48,
  "lift_e": 0.48,
  "lsa": 106.0,
  "ic": 48,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-433": {
  "name": "Screamin' Eagle SE-433 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 250,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.53,
  "lift_e": 0.53,
  "lsa": 104.0,
  "ic": 47,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "jims-1361": {
  "name": "JIMS 1361 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 234,
  "dur_e": 244,
  "dur_basis": ".053",
  "lift_i": 0.5,
  "lift_e": 0.5,
  "lsa": 104.5,
  "ic": 38,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "jims-1362": {
  "name": "JIMS 1362 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 254,
  "dur_e": 258,
  "dur_basis": ".053",
  "lift_i": 0.565,
  "lift_e": 0.565,
  "lsa": 105.0,
  "ic": 50,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "jims-1363": {
  "name": "JIMS 1363 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 264,
  "dur_e": 272,
  "dur_basis": ".053",
  "lift_i": 0.6,
  "lift_e": 0.6,
  "lsa": 108.0,
  "ic": 56,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "jims-1364": {
  "name": "JIMS 1364 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 270,
  "dur_e": 276,
  "dur_basis": ".053",
  "lift_i": 0.66,
  "lift_e": 0.66,
  "lsa": 109.0,
  "ic": 59,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "cyclerama-e617": {
  "name": "Cycle-Rama E617 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 252,
  "dur_e": 252,
  "dur_basis": ".053",
  "lift_i": 0.617,
  "lift_e": 0.617,
  "lsa": 104.0,
  "ic": 50,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "cyclerama-e630": {
  "name": "Cycle-Rama E630 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 258,
  "dur_e": 256,
  "dur_basis": ".053",
  "lift_i": 0.63,
  "lift_e": 0.63,
  "lsa": 113.0,
  "ic": 60,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "cyclerama-e660": {
  "name": "Cycle-Rama E660 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 266,
  "dur_e": 274,
  "dur_basis": ".053",
  "lift_i": 0.66,
  "lift_e": 0.66,
  "lsa": 110.0,
  "ic": 59,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "vthunder-evl2000": {
  "name": "V-Thunder EVL-2000 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 220,
  "dur_e": 216,
  "dur_basis": ".053",
  "lift_i": 0.48,
  "lift_e": 0.456,
  "lsa": 107.5,
  "ic": 38,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "vthunder-evl3000": {
  "name": "V-Thunder EVL-3000 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 224,
  "dur_e": 224,
  "dur_basis": ".053",
  "lift_i": 0.5,
  "lift_e": 0.5,
  "lsa": 102.0,
  "ic": 34,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "vthunder-evl3020": {
  "name": "V-Thunder EVL-3020 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 240,
  "dur_e": 240,
  "dur_basis": ".053",
  "lift_i": 0.5,
  "lift_e": 0.5,
  "lsa": 102.0,
  "ic": 42,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "vthunder-evl3060": {
  "name": "V-Thunder EVL-3060 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 260,
  "dur_e": 270,
  "dur_basis": ".053",
  "lift_i": 0.585,
  "lift_e": 0.585,
  "lsa": 106.0,
  "ic": 56,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "leinweber-e3s": {
  "name": "Leinweber E3S (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": 288,
  "adv_e": 286,
  "dur_i": 250,
  "dur_e": 250,
  "dur_basis": ".050",
  "lift_i": 0.51,
  "lift_e": 0.51,
  "lsa": 106.0,
  "ic": 62,
  "source": "Leinweber Cams PDF (manufacturer).",
  "stock": false,
  "unsourced": false
 },
 "redshift-575": {
  "name": "Red Shift 575 (Evo)",
  "families": [
   "Evolution Big Twin"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 259,
  "dur_e": 261,
  "dur_basis": ".053",
  "lift_i": 0.575,
  "lift_e": 0.575,
  "lsa": 108.5,
  "ic": 54,
  "source": "Nightrider + rbracing.",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw26a": {
  "name": "Andrews TW26A (late chain/gear)",
  "families": [
   "Twin Cam"
  ],
  "adv_i": 262,
  "adv_e": 266,
  "dur_i": 226,
  "dur_e": 230,
  "dur_basis": ".053",
  "lift_i": 0.49,
  "lift_e": 0.49,
  "lsa": 104.0,
  "ic": 35,
  "source": "V-Twin catalog p.21 / Yumpu + Nightrider ('A' variant).",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw37b": {
  "name": "Andrews TW37B (late chain/gear)",
  "families": [
   "Twin Cam"
  ],
  "adv_i": 272,
  "adv_e": 276,
  "dur_i": 236,
  "dur_e": 240,
  "dur_basis": ".053",
  "lift_i": 0.51,
  "lift_e": 0.51,
  "lsa": 106.0,
  "ic": 42,
  "source": "CCE catalog + Nightrider ('B' variant).",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw55": {
  "name": "Andrews TW55",
  "families": [
   "Twin Cam"
  ],
  "adv_i": 283,
  "adv_e": 292,
  "dur_i": 248,
  "dur_e": 252,
  "dur_basis": ".053",
  "lift_i": 0.55,
  "lift_e": 0.55,
  "lsa": 104.0,
  "ic": 46,
  "source": "V-Twin/Yumpu + Nightrider.",
  "stock": false,
  "unsourced": false
 },
 "andrews-57h": {
  "name": "Andrews 57H",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 236,
  "dur_e": 240,
  "dur_basis": ".053",
  "lift_i": 0.56,
  "lift_e": 0.56,
  "lsa": 103.0,
  "ic": 38,
  "source": "Royal Distributing. LSA computed from timing.",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw21": {
  "name": "Andrews TW21",
  "families": [
   "Twin Cam"
  ],
  "adv_i": 255,
  "adv_e": 264,
  "dur_i": 220,
  "dur_e": 228,
  "dur_basis": ".053",
  "lift_i": 0.498,
  "lift_e": 0.498,
  "lsa": 103.0,
  "ic": 30,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw31s": {
  "name": "Andrews TW31S",
  "families": [
   "Twin Cam"
  ],
  "adv_i": 272,
  "adv_e": 276,
  "dur_i": 236,
  "dur_e": 240,
  "dur_basis": ".053",
  "lift_i": 0.51,
  "lift_e": 0.51,
  "lsa": 110.0,
  "ic": 46,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw44": {
  "name": "Andrews TW44",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 242,
  "dur_e": 246,
  "dur_basis": ".053",
  "lift_i": 0.495,
  "lift_e": 0.495,
  "lsa": 103.0,
  "ic": 41,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw50": {
  "name": "Andrews TW50",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 248,
  "dur_e": 252,
  "dur_basis": ".053",
  "lift_i": 0.51,
  "lift_e": 0.51,
  "lsa": 106.0,
  "ic": 48,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw59g": {
  "name": "Andrews TW59G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 266,
  "dur_e": 270,
  "dur_basis": ".053",
  "lift_i": 0.59,
  "lift_e": 0.59,
  "lsa": 106.0,
  "ic": 57,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw60": {
  "name": "Andrews TW60",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 260,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.56,
  "lift_e": 0.56,
  "lsa": 107.0,
  "ic": 56,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw64g": {
  "name": "Andrews TW64G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 272,
  "dur_e": 280,
  "dur_basis": ".053",
  "lift_i": 0.64,
  "lift_e": 0.64,
  "lsa": 107.0,
  "ic": 62,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-tw67g": {
  "name": "Andrews TW67G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 252,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.57,
  "lift_e": 0.57,
  "lsa": 105.0,
  "ic": 48,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-510": {
  "name": "S&S 510",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 238,
  "dur_e": 252,
  "dur_basis": ".053",
  "lift_i": 0.51,
  "lift_e": 0.51,
  "lsa": 102.5,
  "ic": 38,
  "source": "sscycle.com + Nightrider 510C/G.",
  "stock": false,
  "unsourced": false
 },
 "ss-570": {
  "name": "S&S 570",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 240,
  "dur_e": 255,
  "dur_basis": ".053",
  "lift_i": 0.57,
  "lift_e": 0.57,
  "lsa": 103.75,
  "ic": 40,
  "source": "sscycle.com + Nightrider 570G.",
  "stock": false,
  "unsourced": false
 },
 "ss-585": {
  "name": "S&S 585",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 245,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.585,
  "lift_e": 0.585,
  "lsa": 106.25,
  "ic": 45,
  "source": "sscycle.com + Nightrider 585G.",
  "stock": false,
  "unsourced": false
 },
 "ss-640": {
  "name": "S&S 640",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 265,
  "dur_e": 270,
  "dur_basis": ".053",
  "lift_i": 0.64,
  "lift_e": 0.64,
  "lsa": 108.75,
  "ic": 60,
  "source": "sscycle.com + Nightrider 640G.",
  "stock": false,
  "unsourced": false
 },
 "ss-546g": {
  "name": "S&S 546G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 240,
  "dur_e": 237,
  "dur_basis": ".053",
  "lift_i": 0.546,
  "lift_e": 0.546,
  "lsa": 114.3,
  "ic": 55,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-625g": {
  "name": "S&S 625G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 255,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.625,
  "lift_e": 0.625,
  "lsa": 108.8,
  "ic": 55,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-675g": {
  "name": "S&S 675G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 269,
  "dur_e": 275,
  "dur_basis": ".053",
  "lift_i": 0.675,
  "lift_e": 0.675,
  "lsa": 111.0,
  "ic": 64,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "wood-tw6": {
  "name": "Wood TW-6",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 240,
  "dur_e": 240,
  "dur_basis": ".053",
  "lift_i": 0.51,
  "lift_e": 0.51,
  "lsa": 101.0,
  "ic": 40,
  "source": "Wood catalog + Nightrider TW-6G.",
  "stock": false,
  "unsourced": false
 },
 "wood-tw777": {
  "name": "Wood TW-777",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 244,
  "dur_e": 244,
  "dur_basis": ".053",
  "lift_i": 0.575,
  "lift_e": 0.575,
  "lsa": 101.0,
  "ic": 42,
  "source": "Wood catalog. A secondary source claims 255/260, .625 — catalog trusted.",
  "stock": false,
  "unsourced": false
 },
 "wood-tw5g": {
  "name": "Wood TW-5G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 234,
  "dur_e": 234,
  "dur_basis": ".053",
  "lift_i": 0.575,
  "lift_e": 0.575,
  "lsa": 101.0,
  "ic": 37,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "wood-tw62g": {
  "name": "Wood TW-62G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 262,
  "dur_e": 262,
  "dur_basis": ".053",
  "lift_i": 0.652,
  "lift_e": 0.652,
  "lsa": 101.0,
  "ic": 51,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "wood-tw68g": {
  "name": "Wood TW-68G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 268,
  "dur_e": 268,
  "dur_basis": ".053",
  "lift_i": 0.678,
  "lift_e": 0.678,
  "lsa": 106.0,
  "ic": 58,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "wood-tw72g": {
  "name": "Wood TW-72G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 268,
  "dur_e": 268,
  "dur_basis": ".053",
  "lift_i": 0.72,
  "lift_e": 0.72,
  "lsa": 101.0,
  "ic": 54,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "wood-tw8g": {
  "name": "Wood TW-8G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 246,
  "dur_e": 246,
  "dur_basis": ".053",
  "lift_i": 0.59,
  "lift_e": 0.59,
  "lsa": 105.0,
  "ic": 47,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "wood-tw9g": {
  "name": "Wood TW-9G",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 252,
  "dur_e": 252,
  "dur_basis": ".053",
  "lift_i": 0.58,
  "lift_e": 0.58,
  "lsa": 105.0,
  "ic": 50,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "wood-tw9bg": {
  "name": "Wood TW-9BG",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 252,
  "dur_e": 252,
  "dur_basis": ".053",
  "lift_i": 0.63,
  "lift_e": 0.63,
  "lsa": 105.0,
  "ic": 50,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "wood-tw9fg": {
  "name": "Wood TW-9FG",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 256,
  "dur_e": 256,
  "dur_basis": ".053",
  "lift_i": 0.65,
  "lift_e": 0.65,
  "lsa": 105.0,
  "ic": 52,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "feuling-543": {
  "name": "Feuling Reaper 543",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 238,
  "dur_e": 248,
  "dur_basis": "unstated (likely .050)",
  "lift_i": 0.543,
  "lift_e": 0.553,
  "lsa": 108.0,
  "ic": 43,
  "source": "HarleyTechTalk (rigidthumper) + HTT comparator. LSA computed.",
  "stock": false,
  "unsourced": false
 },
 "redshift-577": {
  "name": "Zippers Red Shift 577",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 251,
  "dur_e": 255,
  "dur_basis": ".053",
  "lift_i": 0.577,
  "lift_e": 0.577,
  "lsa": 103.0,
  "ic": 46,
  "source": "Nightrider 577TC + rbracing. Zippers' own 2019 matrix lists 252/252, LSA 102 — possible later revision.",
  "stock": false,
  "unsourced": false
 },
 "redshift-557tc": {
  "name": "Zippers Red Shift 557TC",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 242,
  "dur_e": 242,
  "dur_basis": ".053",
  "lift_i": 0.557,
  "lift_e": 0.557,
  "lsa": 106.0,
  "ic": 46,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-627tc": {
  "name": "Zippers Red Shift 627TC",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 263,
  "dur_e": 266,
  "dur_basis": ".053",
  "lift_i": 0.627,
  "lift_e": 0.627,
  "lsa": 103.8,
  "ic": 54,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-647tc": {
  "name": "Zippers Red Shift 647TC",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 264,
  "dur_e": 264,
  "dur_basis": ".053",
  "lift_i": 0.647,
  "lift_e": 0.647,
  "lsa": 106.0,
  "ic": 58,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-657tc": {
  "name": "Zippers Red Shift 657TC",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 253,
  "dur_e": 254,
  "dur_basis": ".053",
  "lift_i": 0.657,
  "lift_e": 0.657,
  "lsa": 108.3,
  "ic": 52,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-727tc": {
  "name": "Zippers Red Shift 727TC",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 281,
  "dur_e": 282,
  "dur_basis": ".053",
  "lift_i": 0.729,
  "lift_e": 0.729,
  "lsa": 106.3,
  "ic": 65,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-211": {
  "name": "Screamin' Eagle SE-211",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 248,
  "dur_e": 256,
  "dur_basis": ".053",
  "lift_i": 0.508,
  "lift_e": 0.508,
  "lsa": 106.0,
  "ic": 45,
  "source": "Nightrider master cam table (compilation, not an H-D factory sheet) — the only published SE-211 numbers found.",
  "stock": false,
  "unsourced": false
 },
 "se-255": {
  "name": "Screamin' Eagle SE-255",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 211,
  "dur_e": 235,
  "dur_basis": ".053",
  "lift_i": 0.55,
  "lift_e": 0.55,
  "lsa": 105.0,
  "ic": 24,
  "source": "HTT TTS100 measured + forum summary (measured, not factory-published). Lift .550–.556 measured; intake closes ~24–25 deg.",
  "stock": false,
  "unsourced": false
 },
 "se-259e": {
  "name": "Screamin' Eagle SE-259E",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 246,
  "dur_e": 250,
  "dur_basis": ".053",
  "lift_i": 0.579,
  "lift_e": 0.579,
  "lsa": 108.5,
  "ic": 47,
  "source": "JustAnswer quoting H-D + HDForums. Duration computed from timing.",
  "stock": false,
  "unsourced": false
 },
 "se-585": {
  "name": "Screamin' Eagle SE-585",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 234,
  "dur_e": 240,
  "dur_basis": ".053",
  "lift_i": 0.584,
  "lift_e": 0.584,
  "lsa": 103.0,
  "ic": 36,
  "source": "H-D TSB PA-1040 via oemdtc.com.",
  "stock": false,
  "unsourced": false
 },
 "se-251": {
  "name": "Screamin' Eagle SE-251",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 244,
  "dur_e": 250,
  "dur_basis": ".053",
  "lift_i": 0.579,
  "lift_e": 0.579,
  "lsa": 107.5,
  "ic": 46,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-201": {
  "name": "Screamin' Eagle SE-201",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 246,
  "dur_e": 252,
  "dur_basis": ".053",
  "lift_i": 0.511,
  "lift_e": 0.511,
  "lsa": 111.5,
  "ic": 54,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-203": {
  "name": "Screamin' Eagle SE-203",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 234,
  "dur_e": 239,
  "dur_basis": ".053",
  "lift_i": 0.51,
  "lift_e": 0.51,
  "lsa": 100.8,
  "ic": 36,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-204": {
  "name": "Screamin' Eagle SE-204",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 236,
  "dur_e": 240,
  "dur_basis": ".053",
  "lift_i": 0.508,
  "lift_e": 0.508,
  "lsa": 104.0,
  "ic": 34,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-253": {
  "name": "Screamin' Eagle SE-253",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 240,
  "dur_e": 256,
  "dur_basis": ".053",
  "lift_i": 0.538,
  "lift_e": 0.538,
  "lsa": 112.0,
  "ic": 53,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-257": {
  "name": "Screamin' Eagle SE-257",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 252,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.569,
  "lift_e": 0.569,
  "lsa": 105.5,
  "ic": 48,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-258": {
  "name": "Screamin' Eagle SE-258",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 258,
  "dur_e": 268,
  "dur_basis": ".053",
  "lift_i": 0.569,
  "lift_e": 0.569,
  "lsa": 107.0,
  "ic": 52,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-260": {
  "name": "Screamin' Eagle SE-260",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 263,
  "dur_e": 269,
  "dur_basis": ".053",
  "lift_i": 0.609,
  "lift_e": 0.609,
  "lsa": 107.0,
  "ic": 55,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-264": {
  "name": "Screamin' Eagle SE-264",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 264,
  "dur_e": 262,
  "dur_basis": ".053",
  "lift_i": 0.635,
  "lift_e": 0.635,
  "lsa": 108.5,
  "ic": 60,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "crane-htc290": {
  "name": "Crane HTC-290-2",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 240,
  "dur_e": 248,
  "dur_basis": ".053",
  "lift_i": 0.57,
  "lift_e": 0.57,
  "lsa": 102.0,
  "ic": 42,
  "source": "Nightrider + rbracing.",
  "stock": false,
  "unsourced": false
 },
 "crane-htc296": {
  "name": "Crane HTC-296-2",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 246,
  "dur_e": 254,
  "dur_basis": ".053",
  "lift_i": 0.6,
  "lift_e": 0.6,
  "lsa": 104.0,
  "ic": 46,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "crane-htc300": {
  "name": "Crane HTC-300-2",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 226,
  "dur_e": 236,
  "dur_basis": ".053",
  "lift_i": 0.505,
  "lift_e": 0.505,
  "lsa": 102.0,
  "ic": 33,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "crane-htc304": {
  "name": "Crane HTC-304-2",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 254,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.6,
  "lift_e": 0.6,
  "lsa": 104.0,
  "ic": 49,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "crane-htc310": {
  "name": "Crane HTC-310-2",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 236,
  "dur_e": 242,
  "dur_basis": ".053",
  "lift_i": 0.505,
  "lift_e": 0.505,
  "lsa": 102.0,
  "ic": 36,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "crane-htc316": {
  "name": "Crane HTC-316-2",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 242,
  "dur_e": 252,
  "dur_basis": ".053",
  "lift_i": 0.505,
  "lift_e": 0.505,
  "lsa": 102.0,
  "ic": 43,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "leinweber-ret3s": {
  "name": "Leinweber RE-T3S (Twin Cam)",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 238,
  "dur_e": 242,
  "dur_basis": ".053",
  "lift_i": 0.51,
  "lift_e": 0.51,
  "lsa": 106.0,
  "ic": 41,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "leinweber-ret5s": {
  "name": "Leinweber RE-T5S (Twin Cam)",
  "families": [
   "Twin Cam"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 244,
  "dur_e": 248,
  "dur_basis": ".053",
  "lift_i": 0.56,
  "lift_e": 0.56,
  "lsa": 105.0,
  "ic": 40,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "comp-mega8": {
  "name": "Comp Cams Mega 8 246/252 (M8)",
  "families": [
   "Milwaukee-Eight"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 246,
  "dur_e": 252,
  "dur_basis": "unstated",
  "lift_i": 0.472,
  "lift_e": 0.472,
  "lsa": 110.0,
  "ic": null,
  "source": "wulfmoto.com (secondary source — flag). Duration basis unstated; intake closing not published.",
  "stock": false,
  "unsourced": false
 },
 "andrews-v2": {
  "name": "Andrews V2 / N2 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 240,
  "dur_e": 244,
  "dur_basis": ".053",
  "lift_i": 0.465,
  "lift_e": 0.44,
  "lsa": 101.0,
  "ic": 38,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-v4": {
  "name": "Andrews V4 / N4 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 256,
  "dur_e": 256,
  "dur_basis": ".053",
  "lift_i": 0.49,
  "lift_e": 0.49,
  "lsa": 101.0,
  "ic": 46,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-v6": {
  "name": "Andrews V6 / N6 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 264,
  "dur_e": 264,
  "dur_basis": ".053",
  "lift_i": 0.49,
  "lift_e": 0.49,
  "lsa": 101.0,
  "ic": 50,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-v9": {
  "name": "Andrews V9 / N9 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 266,
  "dur_e": 266,
  "dur_basis": ".053",
  "lift_i": 0.555,
  "lift_e": 0.555,
  "lsa": 100.0,
  "ic": 53,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "andrews-bv": {
  "name": "Andrews BV / NV (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 274,
  "dur_e": 274,
  "dur_basis": ".053",
  "lift_i": 0.59,
  "lift_e": 0.59,
  "lsa": 102.0,
  "ic": 59,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-531v2": {
  "name": "Red Shift 531V2 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 259,
  "dur_e": 259,
  "dur_basis": ".053",
  "lift_i": 0.525,
  "lift_e": 0.525,
  "lsa": 106.0,
  "ic": 51,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-567v2": {
  "name": "Red Shift 567V2 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 251,
  "dur_e": 251,
  "dur_basis": ".053",
  "lift_i": 0.575,
  "lift_e": 0.575,
  "lsa": 105.0,
  "ic": 48,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-573v2": {
  "name": "Red Shift 573V2 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 259,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.58,
  "lift_e": 0.58,
  "lsa": 109.8,
  "ic": 56,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-585v2": {
  "name": "Red Shift 585V2 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 259,
  "dur_e": 259,
  "dur_basis": ".053",
  "lift_i": 0.58,
  "lift_e": 0.58,
  "lsa": 112.5,
  "ic": 58,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-623v2": {
  "name": "Red Shift 623V2 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 273,
  "dur_e": 273,
  "dur_basis": ".053",
  "lift_i": 0.623,
  "lift_e": 0.623,
  "lsa": 108.0,
  "ic": 62,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-625v2": {
  "name": "Red Shift 625V2 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 270,
  "dur_e": 271,
  "dur_basis": ".053",
  "lift_i": 0.625,
  "lift_e": 0.625,
  "lsa": 104.8,
  "ic": 58,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "redshift-643v2": {
  "name": "Red Shift 643V2 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 268,
  "dur_e": 268,
  "dur_basis": ".053",
  "lift_i": 0.645,
  "lift_e": 0.645,
  "lsa": 111.5,
  "ic": 61,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-500-xl": {
  "name": "S&S 500 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 264,
  "dur_e": 264,
  "dur_basis": ".053",
  "lift_i": 0.5,
  "lift_e": 0.5,
  "lsa": 101.0,
  "ic": 50,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-555-xl": {
  "name": "S&S 555 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 266,
  "dur_e": 266,
  "dur_basis": ".053",
  "lift_i": 0.555,
  "lift_e": 0.555,
  "lsa": 100.0,
  "ic": 53,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "ss-600-xl": {
  "name": "S&S 600 (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 255,
  "dur_e": 260,
  "dur_basis": ".053",
  "lift_i": 0.6,
  "lift_e": 0.6,
  "lsa": 108.8,
  "ic": 55,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-boltin-xl": {
  "name": "Screamin' Eagle Bolt-In (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 256,
  "dur_e": 256,
  "dur_basis": ".053",
  "lift_i": 0.497,
  "lift_e": 0.497,
  "lsa": 102.0,
  "ic": 48,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 },
 "se-hiperf-xl": {
  "name": "Screamin' Eagle Hi-Performance (Sportster)",
  "families": [
   "Evolution Sportster"
  ],
  "adv_i": null,
  "adv_e": null,
  "dur_i": 256,
  "dur_e": 265,
  "dur_basis": ".053",
  "lift_i": 0.536,
  "lift_e": 0.536,
  "lsa": 102.3,
  "ic": 50,
  "source": "Nightrider master cam table.",
  "stock": false,
  "unsourced": false
 }
};

/* Stock-motor presets for the dynamic-compression calculator. Bore,
 * stroke and static compression ratio are all from the factory /
 * Clymer manuals in the garage library — see the source on each row.
 * Rod length is NOT in any manual in the library, so no motor preset
 * fills it: pick a rod preset below, or enter your own. */
var MOTOR_PRESETS = [
 {
  "id": "evo-1340",
  "name": "Evolution Big Twin 1340 (80 ci)",
  "years": "1984–1999",
  "bore": 3.498,
  "stroke": 4.25,
  "scr": 8.5,
  "source": "FSM #99482-98 §1 spec table — bore 3.498 in., stroke 4.250 in., 8.5:1."
 },
 {
  "id": "xl-883",
  "name": "Sportster 883",
  "years": "1986–2003",
  "bore": 3.0,
  "stroke": 3.812,
  "scr": 9.0,
  "source": "Clymer Sportster 1986–2003, Table 1 (p. 193) — bore 3.000 in., stroke 3.812 in., 9.0:1."
 },
 {
  "id": "xl-1100",
  "name": "Sportster 1100",
  "years": "1986–1990",
  "bore": 3.35,
  "stroke": 3.812,
  "scr": 9.0,
  "source": "Clymer Sportster 1986–2003, Table 1 (p. 193) — bore 3.350 in., stroke 3.812 in., 9.0:1."
 },
 {
  "id": "xl-1200",
  "name": "Sportster 1200",
  "years": "1986–2003",
  "bore": 3.498,
  "stroke": 3.812,
  "scr": 9.0,
  "source": "Clymer Sportster 1986–2003, Table 1 (p. 193) — bore 3.498 in., stroke 3.812 in., 9.0:1."
 },
 {
  "id": "xl-1200s",
  "name": "Sportster 1200S",
  "years": "1998–2003",
  "bore": 3.498,
  "stroke": 3.812,
  "scr": 10.0,
  "source": "Clymer Sportster 1986–2003, Table 1 (p. 193) — 1200S models 10.0:1."
 },
 {
  "id": "tc-88",
  "name": "Twin Cam 88 / 88B",
  "years": "1999–2006",
  "bore": 3.75,
  "stroke": 4.0,
  "scr": 9.0,
  "source": "Clymer Softail 2000–2005, Table 1 (p. 199) / Touring 1999–2005, Table 6 (p. 583) — bore 3.75 in., stroke 4.00 in., 9.0:1."
 },
 {
  "id": "tc-103",
  "name": "Twin Cam 103",
  "years": "2003–2005",
  "bore": 3.875,
  "stroke": 4.375,
  "scr": 9.0,
  "source": "Clymer Touring 1999–2005, Table 6 (p. 583) — bore 3.875 in., stroke 4.375 in., 9.0:1."
 }
];

/* Rod-length presets. The factory manuals do not publish rod length,
 * so these come from S&S Cycle publications and are labeled as such.
 * Anything else: measure your rods or check your build sheet. */
var ROD_PRESETS = [
 {
  "id": "bt-7440",
  "name": "Big Twin stock (1974–1999)",
  "length": 7.44,
  "source": "S&S Cycle Sidewinder big-bore manual — S&S rods measure 7.440 in. c-c, “equals stock Big Twin rods from 1974–’99”. Covers Evo Big Twins."
 },
 {
  "id": "tc-07up",
  "name": "Twin Cam stock (2007-up)",
  "length": 7.659,
  "source": "S&S / Biker’s Choice catalog — “07-up stock rod length is 7.659 in.” Applies to 2007-up Twin Cams only, not 1999–2006."
 }
];

if (typeof module !== "undefined") { module.exports = { CAMS: CAMS, MOTOR_PRESETS: MOTOR_PRESETS, ROD_PRESETS: ROD_PRESETS }; }
/* Browser global for the diagnostics tab (cam-tools.js reads it). */
if (typeof window !== "undefined") { window.ED_CamData = { CAMS: CAMS, MOTOR_PRESETS: MOTOR_PRESETS, ROD_PRESETS: ROD_PRESETS }; }
