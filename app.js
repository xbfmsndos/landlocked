(function() {
  'use strict';

  // --- DATA ---
  const COUNTRIES = window.LANDLOCKED_MAPS.COUNTRIES;
  const BG_PATH = window.LANDLOCKED_MAPS.BG_PATH;
  const QUIZ_ITEMS = window.LANDLOCKED_QUIZ_ITEMS;

  const GLOBE_TOPO = window.LANDLOCKED_MAPS.GLOBE_TOPO;
  const CONTEXT_MAP = window.LANDLOCKED_MAPS.CONTEXT_MAP;
  const MAP_TOTAL = COUNTRIES.length;
  const CONTINENTS = ['Africa', 'Asia', 'Europe', 'North America', 'Oceania', 'South America'];
  const REGION_VIEWS = {
    'world': [0, 0, 1],
    'Europe': [-1105.0, -99.0, 3.0],
    'Africa': [-572.0, -289.3, 1.97],
    'Asia': [-1038.3, -187.4, 2.12],
    'North America': [44.4, -31.1, 1.98],
    'South America': [-200.9, -473.5, 2.13],
    'Oceania': [-1760.0, -685.0, 2.65]
  };

  // Normalizer for Map Game (kept identical)
  function normalizeText(str) {
    return str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  // Strict full-name normalizer for Flag / Capital / Outline games:
  // ignores capitalization, diacritics, apostrophes, periods, hyphens, and extra spaces
  function normalizeFull(str) {
    return str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/['’`.]/g, '')
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  // Build lookup tables for Map Game
  const byId = Object.create(null);
  const aliasMap = Object.create(null);
  const continentTotals = Object.create(null);
  CONTINENTS.forEach(c => continentTotals[c] = 0);
  COUNTRIES.forEach(c => {
    byId[c.id] = c;
    continentTotals[c.c] = (continentTotals[c.c] || 0) + 1;
    aliasMap[normalizeText(c.n)] = c.id;
    (c.a || []).forEach(al => { aliasMap[normalizeText(al)] = c.id; });
  });

  // Precompute valid full-name answer sets for the 245 items
  const quizByKey = Object.create(null);
  QUIZ_ITEMS.forEach(it => {
    quizByKey[it.k] = it;
    const nameSet = new Set();
    [it.n].concat(it.an || []).forEach(v => {
      nameSet.add(normalizeFull(v));
      nameSet.add(normalizeText(v));
    });
    const capSet = new Set();
    [it.p].concat(it.ap || []).forEach(v => {
      capSet.add(normalizeFull(v));
      capSet.add(normalizeText(v));
    });
    it._nameSet = nameSet;
    it._capSet = capSet;
  });

  // Extra smart aliases (common abbreviations, alternate spellings & dual capitals)
  const EXTRA_COUNTRY_ALIASES = {
    '180': ['drc', 'dr congo', 'congo kinshasa', 'democratic republic of congo', 'zaire'],
    '178': ['roc', 'congo brazzaville', 'republic of congo', 'congo republic'],
    '384': ['ivory coast', 'cote divoire', 'cote d ivoire'],
    '203': ['czechia', 'czech republic'],
    '792': ['turkey', 'turkiye'],
    '748': ['eswatini', 'swaziland'],
    '784': ['uae', 'emirates', 'united arab emirates'],
    '826': ['uk', 'britain', 'great britain', 'united kingdom'],
    '840': ['usa', 'us', 'america', 'united states', 'united states of america'],
    '140': ['car', 'central african republic'],
    '807': ['north macedonia', 'macedonia', 'fyrom'],
    '132': ['cabo verde', 'cape verde'],
    '626': ['timor leste', 'east timor'],
    '104': ['myanmar', 'burma'],
    '336': ['vatican', 'vatican city', 'holy see'],
    '070': ['bosnia', 'bosnia herzegovina', 'bih'],
    '780': ['trinidad', 'trinidad tobago', 'trinidad and tobago'],
    '598': ['png', 'papua new guinea'],
    '410': ['south korea', 'rok', 'republic of korea'],
    '408': ['north korea', 'dprk'],
    '583': ['fsm', 'micronesia', 'federated states of micronesia'],
    '659': ['st kitts', 'saint kitts', 'st kitts and nevis', 'saint kitts and nevis'],
    '662': ['st lucia', 'saint lucia'],
    '670': ['st vincent', 'saint vincent', 'st vincent and the grenadines'],
    '028': ['antigua', 'antigua barbuda', 'antigua and barbuda'],
    '678': ['sao tome', 'sao tome and principe'],
    '214': ['dominican rep', 'dr', 'dominican republic'],
    '226': ['eq guinea', 'equatorial guinea'],
    '275': ['palestine', 'state of palestine'],
    '158': ['taiwan', 'republic of china'],
    '344': ['hong kong', 'hk'],
    '446': ['macau', 'macao'],
    '630': ['puerto rico', 'pr'],
    '092': ['bvi', 'british virgin islands'],
    '850': ['usvi', 'us virgin islands']
  };
  const EXTRA_CAPITAL_ALIASES = {
    '840': ['washington', 'washington dc', 'dc'],
    '710': ['pretoria', 'cape town', 'bloemfontein'],
    '748': ['mbabane', 'lobamba'],
    '204': ['porto novo', 'cotonou'],
    '384': ['yamoussoukro', 'abidjan'],
    '834': ['dodoma', 'dar es salaam'],
    '108': ['gitega', 'bujumbura'],
    '068': ['sucre', 'la paz'],
    '528': ['amsterdam', 'the hague'],
    '152': ['santiago', 'valparaiso'],
    '499': ['podgorica', 'cetinje'],
    '144': ['sri jayawardenepura kotte', 'kotte', 'colombo'],
    '804': ['kyiv', 'kiev'],
    '398': ['astana', 'nur sultan', 'nursultan'],
    '104': ['naypyidaw', 'naypyitaw'],
    '356': ['new delhi', 'delhi'],
    '096': ['bandar seri begawan', 'bsb'],
    '275': ['ramallah', 'jerusalem', 'east jerusalem'],
    '376': ['jerusalem', 'tel aviv']
  };
  Object.keys(EXTRA_COUNTRY_ALIASES).forEach(k => {
    EXTRA_COUNTRY_ALIASES[k].forEach(al => {
      if (byId[k]) aliasMap[normalizeText(al)] = k;
      if (quizByKey[k]) {
        quizByKey[k]._nameSet.add(normalizeFull(al));
        quizByKey[k]._nameSet.add(normalizeText(al));
      }
    });
  });
  Object.keys(EXTRA_CAPITAL_ALIASES).forEach(k => {
    if (!quizByKey[k]) return;
    EXTRA_CAPITAL_ALIASES[k].forEach(al => {
      quizByKey[k]._capSet.add(normalizeFull(al));
      quizByKey[k]._capSet.add(normalizeText(al));
    });
  });

  // Levenshtein distance for 1-letter typo nudge
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    if (Math.abs(a.length - b.length) > 2) return 3;
    let prev = new Array(b.length + 1);
    let curr = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      curr[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev; prev = curr; curr = tmp;
    }
    return prev[b.length];
  }
  function isCloseTypo(inputNorm, validSet) {
    if (!inputNorm || inputNorm.length < 4) return false;
    for (const ans of validSet) {
      if (ans.length >= 4 && levenshtein(inputNorm, ans) === 1) return true;
    }
    return false;
  }

  // Deterministic PRNG & Seeded Shuffle (for Daily Challenge & Friend Challenges)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function() {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seededShuffle(arr, seed) {
    const rng = mulberry32(seed);
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  // App-wide state
  const app = {
    view: 'home', // 'home' | 'map' | 'flag' | 'capital' | 'outline'
    pool: 'countries', // 'countries' (195) | 'all' (245)
    soundOn: true,
    bests: {}
  };

  // Map game state
  const mapState = {
    guessed: new Set(),
    guessOrder: [],
    status: 'idle',
    elapsedMs: 0,
    lastTick: 0,
    rafId: null,
    activeTab: 'recent',
    activeRegion: 'world',
    scopeMode: 'world', // 'world' | 'region'
    customIds: null, // Set of IDs when practicing missed
    streak: 0,
    bestStreak: 0,
    view: { x: 0, y: 0, k: 1 }
  };

  // Card game state (Flag / Capital / Outline)
  const cardState = {
    mode: 'flag', // 'flag' | 'capital' | 'outline'
    continent: 'All',
    suddenDeath: false,
    customKeys: null,
    challenge: null, // { seed, count, targetText }
    roundSeed: 0,
    queue: [],
    answered: [], // { key, elapsedMs, revealed }
    total: 195,
    status: 'idle',
    elapsedMs: 0,
    lastTick: 0,
    rafId: null,
    untimed: false,
    revealedCurrent: false,
    revealView: 'context',
    streak: 0,
    bestStreak: 0,
    lastMissedKeys: []
  };

  // Safe localStorage for personal bests
  const BESTS_KEY = 'world_geo_suite_bests_v1';
  const LEGACY_MAP_BEST_KEY = 'world_countries_quiz_best_v1';
  function loadBests() {
    try {
      const raw = localStorage.getItem(BESTS_KEY);
      if (raw) app.bests = JSON.parse(raw) || {};
      if (!app.bests.map) {
        const leg = localStorage.getItem(LEGACY_MAP_BEST_KEY);
        if (leg) app.bests.map = JSON.parse(leg);
      }
    } catch (e) {}
  }
  function bestKeyFor(mode, pool) {
    return mode === 'map' ? 'map' : (mode + '_' + pool);
  }
  function saveBest(mode, pool, score, total, timeMs) {
    const k = bestKeyFor(mode, pool);
    const prev = app.bests[k];
    let better = false;
    if (!prev) better = true;
    else if (score > prev.score) better = true;
    else if (score === prev.score && timeMs < prev.timeMs) better = true;
    if (better) {
      app.bests[k] = { score, total, timeMs };
      try { localStorage.setItem(BESTS_KEY, JSON.stringify(app.bests)); } catch (e) {}
      if (mode === 'map') {
        try { localStorage.setItem(LEGACY_MAP_BEST_KEY, JSON.stringify({ score, timeMs })); } catch (e) {}
      }
      if (window.LANDLOCKED_CLOUD) {
        window.LANDLOCKED_CLOUD.scheduleSync();
        window.LANDLOCKED_CLOUD.onModeBestSaved(k, score, total, timeMs);
      }
    }
    renderActiveBest();
    renderHomeBests();
  }
  function formatBest(rec, fallbackTotal) {
    if (!rec) return '—';
    const tot = rec.total || fallbackTotal;
    return rec.score === tot ? formatTime(rec.timeMs) : (rec.score + '/' + tot);
  }

  // DOM refs
  const backHomeBtn = document.getElementById('backHomeBtn');
  const brandIcon = document.getElementById('brandIcon');
  const headerTitle = document.getElementById('headerTitle');
  const headerSub = document.getElementById('headerSub');
  const headerStats = document.getElementById('headerStats');
  const scoreDisplay = document.getElementById('scoreDisplay');
  const timerDisplay = document.getElementById('timerDisplay');
  const bestPill = document.getElementById('bestPill');
  const bestDisplay = document.getElementById('bestDisplay');
  const pauseBtn = document.getElementById('pauseBtn');
  const soundBtn = document.getElementById('soundBtn');
  const soundOnIcon = document.getElementById('soundOnIcon');
  const soundOffIcon = document.getElementById('soundOffIcon');
  const giveUpBtn = document.getElementById('giveUpBtn');
  const resetBtn = document.getElementById('resetBtn');

  const homeView = document.getElementById('homeView');
  const mapGameView = document.getElementById('mapGameView');
  const cardGameView = document.getElementById('cardGameView');
  const directoryView = document.getElementById('directoryView');
  const flashcardsView = document.getElementById('flashcardsView');
  const globeView = document.getElementById('globeView');

  // Map DOM refs
  const countryInput = document.getElementById('countryInput');
  const feedbackChip = document.getElementById('feedbackChip');
  const progressFill = document.getElementById('progressFill');
  const worldSvg = document.getElementById('worldSvg');
  const viewportGroup = document.getElementById('viewportGroup');
  const bgLandPath = document.getElementById('bgLandPath');
  const countriesLayer = document.getElementById('countriesLayer');
  const microLayer = document.getElementById('microLayer');
  const pulseLayer = document.getElementById('pulseLayer');
  const mapCard = document.getElementById('mapCard');
  const mapTooltip = document.getElementById('mapTooltip');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const resumeOverlayBtn = document.getElementById('resumeOverlayBtn');
  const missedLegend = document.getElementById('missedLegend');
  const listTitle = document.getElementById('listTitle');
  const continentSummary = document.getElementById('continentSummary');
  const listBody = document.getElementById('listBody');

  // Card game DOM refs
  const promptStage = document.getElementById('promptStage');
  const promptKicker = document.getElementById('promptKicker');
  const flagStage = document.getElementById('flagStage');
  const outlineStage = document.getElementById('outlineStage');
  const outlinePath = document.getElementById('outlinePath');
  const contextStage = document.getElementById('contextStage');
  const contextSvg = document.getElementById('contextSvg');
  const ctxBgPath = document.getElementById('ctxBgPath');
  const ctxCountriesLayer = document.getElementById('ctxCountriesLayer');
  const ctxTargetPath = document.getElementById('ctxTargetPath');
  const ctxPinLayer = document.getElementById('ctxPinLayer');
  const ctxLabelsLayer = document.getElementById('ctxLabelsLayer');
  const revealViewToggle = document.getElementById('revealViewToggle');
  const revealBtn = document.getElementById('revealBtn');
  const nextAfterRevealBtn = document.getElementById('nextAfterRevealBtn');
  const revealBanner = document.getElementById('revealBanner');
  const skipBtn = document.getElementById('skipBtn');
  const cardPauseOverlay = document.getElementById('cardPauseOverlay');
  const cardResumeBtn = document.getElementById('cardResumeBtn');
  const cardInput = document.getElementById('cardInput');
  const cardFeedback = document.getElementById('cardFeedback');
  const cardProgressFill = document.getElementById('cardProgressFill');
  const cardQueueInfo = document.getElementById('cardQueueInfo');
  const cardListTitle = document.getElementById('cardListTitle');
  const cardListBody = document.getElementById('cardListBody');

  // Modals
  const endModal = document.getElementById('endModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalScore = document.getElementById('modalScore');
  const modalTime = document.getElementById('modalTime');
  const modalReviewBtn = document.getElementById('modalReviewBtn');
  const modalPlayAgainBtn = document.getElementById('modalPlayAgainBtn');
  const giveUpModal = document.getElementById('giveUpModal');
  const giveUpDesc = document.getElementById('giveUpDesc');
  const cancelGiveUpBtn = document.getElementById('cancelGiveUpBtn');
  const confirmGiveUpBtn = document.getElementById('confirmGiveUpBtn');

  // Synthesized Web Audio
  let audioCtx = null;
  function playTone(freq, duration, type, gainVal, delay) {
    if (!app.soundOn) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime + (delay || 0);
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal || 0.08, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {}
  }
  function playCorrectSound() {
    playTone(587.33, 0.12, 'triangle', 0.07, 0);
    playTone(880.0, 0.18, 'sine', 0.06, 0.055);
  }
  function playWinSound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(f, 0.32, 'triangle', 0.08, i * 0.09);
    });
  }
  function playStreakSound() {
    [659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(f, 0.16, 'triangle', 0.075, i * 0.06);
    });
  }
  function playWrongSound() {
    playTone(210, 0.16, 'sawtooth', 0.045, 0);
    playTone(165, 0.2, 'triangle', 0.05, 0.07);
  }
  function playCloseSound() {
    playTone(440, 0.07, 'sine', 0.04, 0);
    playTone(415, 0.09, 'sine', 0.04, 0.075);
  }
  function playFlipSound() {
    playTone(520, 0.05, 'sine', 0.03, 0);
  }

  // Toast & Safe Clipboard
  const toastBanner = document.getElementById('toastBanner');
  let toastTimer = null;
  function showToast(msg) {
    toastBanner.textContent = msg;
    toastBanner.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastBanner.classList.remove('visible'), 2800);
  }
  function copyTextSafe(text, okMsg) {
    const done = () => showToast(okMsg || 'Copied to clipboard!');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  // Streak UI helper
  const streakPill = document.getElementById('streakPill');
  const streakDisplay = document.getElementById('streakDisplay');
  const FLAME_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="#f59e0b" aria-hidden="true"><path d="M12 2c.7 3.2-1.2 5.3-2.5 7-.9 1.2-1.5 2.4-1.5 4a4 4 0 0 0 8 0c0-2.5-1.4-4.7-2.8-6.4-.3 1.4-1 2.2-1.9 2.6C12.2 6.8 12.6 4.4 12 2z"/></svg>';
  function updateStreakUI(val) {
    if (!val || val <= 0) {
      streakPill.classList.add('hidden');
      streakDisplay.textContent = '0';
      return;
    }
    streakPill.classList.remove('hidden');
    streakDisplay.innerHTML = FLAME_SVG + val;
    streakPill.classList.remove('streak-pop');
    void streakPill.offsetWidth;
    streakPill.classList.add('streak-pop');
    if (val === 5 || val === 10 || val === 25 || val === 50 || val === 100) {
      playStreakSound();
    }
  }

  // Personal Mastery Tracker (localStorage)
  const MASTERY_KEY = 'world_geo_mastery_v1';
  let masteryData = Object.create(null);
  function loadMastery() {
    try {
      const raw = localStorage.getItem(MASTERY_KEY);
      if (raw) masteryData = JSON.parse(raw) || Object.create(null);
    } catch (e) {}
  }
  function saveMastery() {
    try { localStorage.setItem(MASTERY_KEY, JSON.stringify(masteryData)); } catch (e) {}
    if (window.LANDLOCKED_CLOUD) window.LANDLOCKED_CLOUD.scheduleSync();
  }
  function recordMastery(key, isOk) {
    if (!key) return;
    if (!masteryData[key]) masteryData[key] = { ok: 0, miss: 0, last: 0 };
    if (isOk) masteryData[key].ok += 1;
    else masteryData[key].miss += 1;
    masteryData[key].last = Date.now();
    saveMastery();
  }
  function getMasteryTier(key) {
    const r = masteryData[key];
    if (!r || (r.ok === 0 && r.miss === 0)) return 'unseen';
    const tot = r.ok + r.miss;
    if (r.ok >= 3 && (r.ok / tot) >= 0.75) return 'mastered';
    if (r.ok >= 1 && r.ok >= r.miss) return 'learning';
    return 'weak';
  }
  function countMasteredCountries() {
    let m = 0;
    COUNTRIES.forEach(c => { if (getMasteryTier(c.id) === 'mastered') m++; });
    return m;
  }

  function formatTime(ms) {
    const totalTenths = Math.floor(ms / 100);
    const tenths = totalTenths % 10;
    const totalSec = Math.floor(totalTenths / 10);
    const sec = totalSec % 60;
    const min = Math.floor(totalSec / 60);
    return String(min).padStart(2, '0') + ':' + String(sec).padStart(2, '0') + '.' + tenths;
  }

  function renderFlagHtml(flagUri, small) {
    const isNonRect = (quizByKey['524'] && flagUri === quizByKey['524'].f);
    if (small) {
      return '<img class="ci-flag-img' + (isNonRect ? ' flag-nonrect' : '') + '" src="' + flagUri + '" alt="" decoding="async">';
    }
    return '<div class="flag-img-frame"><img' + (isNonRect ? ' class="flag-nonrect"' : '') + ' src="' + flagUri + '" alt="Flag" decoding="async"></div>';
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  // --- THEME (Dark Mode Only) ---
  function initTheme() {
    document.documentElement.setAttribute('data-theme', 'dark');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', '#0a1428');
  }
  soundBtn.addEventListener('click', () => {
    app.soundOn = !app.soundOn;
    soundOnIcon.style.display = app.soundOn ? '' : 'none';
    soundOffIcon.style.display = app.soundOn ? 'none' : '';
  });

  // --- POOL SYNC ---
  function setPool(newPool) {
    app.pool = newPool;
    document.querySelectorAll('.pool-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.pool === newPool);
    });
    renderHomeBests();
    if (app.view === 'flag' || app.view === 'capital' || app.view === 'outline') {
      resetCardGame();
    } else if (app.view === 'directory') {
      renderDirectory();
    } else if (app.view === 'flashcards' || app.view === 'outlineFlashcards') {
      buildFlashDeck(false);
    }
  }
  document.getElementById('cardPoolToggle').addEventListener('click', (e) => {
    const btn = e.target.closest('.pool-btn');
    if (btn && btn.dataset.pool !== app.pool) setPool(btn.dataset.pool);
  });

  function renderHomeBests() {
    const n = app.pool === 'all' ? QUIZ_ITEMS.length : 195;
    document.getElementById('homeBestMap').innerHTML = 'Best: <strong>' + formatBest(app.bests.map, MAP_TOTAL) + '</strong>';
    document.getElementById('homeBestFlag').innerHTML = 'Best: <strong>' + formatBest(app.bests[bestKeyFor('flag', app.pool)], n) + '</strong>';
    document.getElementById('homeBestCapital').innerHTML = 'Best: <strong>' + formatBest(app.bests[bestKeyFor('capital', app.pool)], n) + '</strong>';
    document.getElementById('homeBestOutline').innerHTML = 'Best: <strong>' + formatBest(app.bests[bestKeyFor('outline', app.pool)], n) + '</strong>';
    const pinEl = document.getElementById('homeBestPinIt');
    if (pinEl) pinEl.innerHTML = 'Best: <strong>' + formatBest(app.bests['pinit_countries'], MAP_TOTAL) + '</strong>';
    const mEl = document.getElementById('homeBestMastery');
    if (mEl) mEl.innerHTML = '<strong>' + countMasteredCountries() + ' / ' + MAP_TOTAL + '</strong> mastered';
    const dEl = document.getElementById('homeBestDaily');
    if (dEl && typeof getDailyHomeLabel === 'function') dEl.innerHTML = getDailyHomeLabel();
    if (typeof renderHomeCarousel === 'function') renderHomeCarousel();
  }

  function renderActiveBest() {
    if (app.view === 'home') return;
    const rec = app.bests[bestKeyFor(app.view, app.pool)];
    const fallbackTotal = app.view === 'map' ? MAP_TOTAL : cardState.total;
    if (!rec) {
      bestPill.style.display = 'none';
      return;
    }
    bestPill.style.display = 'flex';
    bestDisplay.textContent = formatBest(rec, fallbackTotal);
  }

  // --- NAVIGATION ---
  function stopAllTimers() {
    if (mapState.rafId) { cancelAnimationFrame(mapState.rafId); mapState.rafId = null; }
    if (cardState.rafId) { cancelAnimationFrame(cardState.rafId); cardState.rafId = null; }
    if (typeof pinState !== 'undefined' && pinState.rafId) { cancelAnimationFrame(pinState.rafId); pinState.rafId = null; }
    if (typeof dailyState !== 'undefined' && dailyState.rafId) { cancelAnimationFrame(dailyState.rafId); dailyState.rafId = null; }
    if (typeof dailyState !== 'undefined' && dailyState.autoNextTimer) { clearTimeout(dailyState.autoNextTimer); dailyState.autoNextTimer = null; }
    if (mapState.status === 'running') mapState.status = 'paused';
    if (cardState.status === 'running') cardState.status = 'paused';
    if (typeof pinState !== 'undefined' && pinState.status === 'running') pinState.status = 'paused';
  }

  const appHeader = document.getElementById('appHeader');
  const pinItView = document.getElementById('pinItView');
  const dailyView = document.getElementById('dailyView');
  const masteryView = document.getElementById('masteryView');

  function hideAllViews() {
    homeView.classList.add('hidden');
    mapGameView.classList.add('hidden');
    cardGameView.classList.add('hidden');
    directoryView.classList.add('hidden');
    flashcardsView.classList.add('hidden');
    if (typeof stopPronunciation === 'function') stopPronunciation();
    globeView.classList.add('hidden');
    pinItView.classList.add('hidden');
    dailyView.classList.add('hidden');
    masteryView.classList.add('hidden');
  }

  function showHome() {
    stopAllTimers();
    app.view = 'home';
    appHeader.classList.add('home-mode');
    if (headerInfoBtn) headerInfoBtn.title = 'About Landlocked';
    hideAllViews();
    homeView.classList.remove('hidden');
    stopGlobeLoop();
    if (typeof stopMasteryGlobeLoop === 'function') stopMasteryGlobeLoop();
    backHomeBtn.classList.add('hidden');
    brandIcon.classList.remove('hidden');
    headerStats.classList.add('hidden');
    streakPill.classList.add('hidden');
    document.getElementById('headerActions').classList.add('hidden');
    pauseBtn.classList.add('hidden');
    giveUpBtn.classList.add('hidden');
    resetBtn.classList.add('hidden');
    endModal.classList.remove('visible');
    giveUpModal.classList.remove('visible');
    document.getElementById('resetMasteryModal').classList.remove('visible');
    headerTitle.textContent = 'Landlocked';
    headerSub.innerHTML = '<span class="offline-dot"></span> 100% Offline &bull; 6 Games &amp; 4 Learning Tools';
    renderHomeBests();
  }

  function openGame(mode, opts) {
    stopAllTimers();
    stopGlobeLoop();
    if (typeof stopMasteryGlobeLoop === 'function') stopMasteryGlobeLoop();
    app.view = mode;
    appHeader.classList.remove('home-mode');
    if (headerInfoBtn && MODE_GUIDES[mode]) headerInfoBtn.title = 'How to play ' + MODE_GUIDES[mode].title;
    hideAllViews();
    backHomeBtn.classList.remove('hidden');
    brandIcon.classList.add('hidden');
    endModal.classList.remove('visible');
    giveUpModal.classList.remove('visible');
    streakPill.classList.add('hidden');

    const isLearn = (mode === 'directory' || mode === 'flashcards' || mode === 'outlineFlashcards' || mode === 'globe' || mode === 'mastery');
    const isDaily = (mode === 'daily');
    headerStats.classList.toggle('hidden', isLearn);
    document.getElementById('headerActions').classList.toggle('hidden', isLearn || isDaily);
    pauseBtn.classList.toggle('hidden', isLearn || isDaily);
    giveUpBtn.classList.toggle('hidden', isLearn || isDaily);
    resetBtn.classList.toggle('hidden', isLearn || isDaily);

    if (mode === 'mastery') {
      masteryView.classList.remove('hidden');
      openMasteryMap();
      return;
    }
    if (mode === 'daily') {
      dailyView.classList.remove('hidden');
      openDailyChallenge();
      return;
    }
    if (mode === 'pinit') {
      pinItView.classList.remove('hidden');
      openPinItGame(opts || null);
      return;
    }

    if (mode === 'directory') {
      directoryView.classList.remove('hidden');
      headerTitle.textContent = 'Countries & Capitals';
      headerSub.innerHTML = '<span class="offline-dot"></span> Reference List &bull; Filter by Continent';
      renderDirectory();
      return;
    }
    if (mode === 'flashcards' || mode === 'outlineFlashcards') {
      flashMode = (mode === 'outlineFlashcards') ? 'outlines' : 'flags';
      flashcardsView.classList.toggle('is-outline-flash', flashMode === 'outlines');
      flashcardsView.classList.remove('hidden');
      if (flashMode === 'outlines') {
        headerTitle.textContent = 'Outline Flashcards';
        headerSub.innerHTML = '<span class="offline-dot"></span> Tap Outline to Flip &bull; Shapes &amp; Flags';
      } else {
        headerTitle.textContent = 'Flag Flashcards';
        headerSub.innerHTML = '<span class="offline-dot"></span> Tap Flag to Flip &bull; Audio Study Deck';
      }
      buildFlashDeck(false);
      return;
    }
    if (mode === 'globe') {
      globeView.classList.remove('hidden');
      headerTitle.textContent = 'Interactive 3D Globe';
      headerSub.innerHTML = '<span class="offline-dot"></span> Spin, Zoom &amp; Click Any Country';
      startGlobeView();
      return;
    }

    if (mode === 'map') {
      mapGameView.classList.remove('hidden');
      cardGameView.classList.add('hidden');
      headerTitle.textContent = 'Country Blitz';
      headerSub.innerHTML = '<span class="offline-dot"></span> 100% Offline &bull; 195 UN Countries';
      if (mapState.status === 'paused') {
        pauseOverlay.classList.add('visible');
        pauseBtn.textContent = 'Resume';
        pauseBtn.disabled = false;
        countryInput.disabled = true;
      } else {
        pauseBtn.textContent = 'Pause';
        pauseBtn.disabled = (mapState.status !== 'running');
      }
      giveUpBtn.disabled = (mapState.status === 'won' || mapState.status === 'gaveup');
      timerDisplay.classList.remove('untimed');
      timerDisplay.textContent = formatTime(mapState.elapsedMs);
      updateMapScoreAndLists();
      renderActiveBest();
      if (mapState.status === 'idle') countryInput.focus();
    } else {
      mapGameView.classList.add('hidden');
      cardGameView.classList.remove('hidden');
      cardState.mode = mode;
      cardState.customKeys = (opts && opts.customKeys) ? opts.customKeys.slice() : null;
      cardState.challenge = (opts && opts.challenge) ? opts.challenge : null;
      if (opts && opts.continent) {
        cardState.continent = opts.continent;
        document.querySelectorAll('#cardContPills .cont-pill').forEach(b => b.classList.toggle('active', b.dataset.cont === opts.continent));
      }
      if (opts && typeof opts.suddenDeath === 'boolean') {
        cardState.suddenDeath = opts.suddenDeath;
        document.querySelectorAll('#cardModeToggle .sd-btn').forEach(b => b.classList.toggle('active', (b.dataset.sd === '1') === cardState.suddenDeath));
      }
      const titles = {
        flag: ['Flag Quiz', 'Type the full country or territory name'],
        capital: ['Capital Quiz', 'Flag shown &bull; Type the full capital name'],
        outline: ['Outline Quiz', 'Silhouette shown &bull; Type the full name']
      };
      headerTitle.textContent = titles[mode][0];
      headerSub.innerHTML = '<span class="offline-dot"></span> ' + titles[mode][1];
      resetCardGame();
    }
  }

  document.querySelectorAll('[data-launch]').forEach(card => {
    card.addEventListener('click', () => openGame(card.dataset.launch));
  });
  backHomeBtn.addEventListener('click', showHome);

  // =========================================================================
  // GAME 1: WORLD MAP NAMING (KEPT AS IS)
  // =========================================================================
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const pathEls = Object.create(null);
  const dotEls = Object.create(null);

  function initMap() {
    bgLandPath.setAttribute('d', BG_PATH);
    const pathFrag = document.createDocumentFragment();
    const dotFrag = document.createDocumentFragment();
    COUNTRIES.forEach(c => {
      if (c.d) {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', c.d);
        p.setAttribute('class', 'country-path');
        p.setAttribute('data-id', c.id);
        pathEls[c.id] = p;
        pathFrag.appendChild(p);
      }
      if (c.t) {
        const dot = document.createElementNS(SVG_NS, 'circle');
        dot.setAttribute('cx', c.x);
        dot.setAttribute('cy', c.y);
        dot.setAttribute('r', '3.3');
        dot.setAttribute('class', 'micro-dot');
        dot.setAttribute('data-id', c.id);
        dotEls[c.id] = dot;
        dotFrag.appendChild(dot);
      }
    });
    countriesLayer.appendChild(pathFrag);
    microLayer.appendChild(dotFrag);

    // Build reusable regional context base map once (zero runtime overhead)
    ctxBgPath.setAttribute('d', BG_PATH);
    const ctxFrag = document.createDocumentFragment();
    COUNTRIES.forEach(c => {
      if (!c.d) return;
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', c.d);
      p.setAttribute('class', 'ctx-land');
      ctxFrag.appendChild(p);
    });
    ctxCountriesLayer.appendChild(ctxFrag);

    // Populate subtle Home background scrolling world map once (0 extra data)
    const homeBgD = BG_PATH + COUNTRIES.map(c => c.d || '').join('');
    const homeBgA = document.getElementById('homeBgPathA');
    const homeBgB = document.getElementById('homeBgPathB');
    if (homeBgA) homeBgA.setAttribute('d', homeBgD);
    if (homeBgB) homeBgB.setAttribute('d', homeBgD);
  }

  function renderContextMap(key) {
    const info = CONTEXT_MAP[key];
    if (!info) return;
    const [vx, vy, vw, vh] = info.vb;
    contextSvg.setAttribute('viewBox', vx + ' ' + vy + ' ' + vw + ' ' + vh);

    // Highlight target polygon (from COUNTRIES if UN country, else from info.wd for territories)
    const targetD = (byId[key] && byId[key].d) ? byId[key].d : (info.wd || '');
    ctxTargetPath.setAttribute('d', targetD);

    // Add pulsing locator pin/ring for small countries & islands so they stand out clearly
    ctxPinLayer.innerHTML = '';
    if (info.sm || !targetD) {
      const rOuter = Math.max(3.5, vw * 0.042);
      const rInner = Math.max(1.8, vw * 0.017);
      const ring = document.createElementNS(SVG_NS, 'circle');
      ring.setAttribute('cx', info.wx);
      ring.setAttribute('cy', info.wy);
      ring.setAttribute('r', rOuter.toFixed(2));
      ring.setAttribute('class', 'ctx-pin-ring');
      const dot = document.createElementNS(SVG_NS, 'circle');
      dot.setAttribute('cx', info.wx);
      dot.setAttribute('cy', info.wy);
      dot.setAttribute('r', rInner.toFixed(2));
      dot.setAttribute('class', 'ctx-pin-dot');
      ctxPinLayer.appendChild(ring);
      ctxPinLayer.appendChild(dot);
    }

    // Add non-overlapping labels for nearby countries inside the viewBox
    ctxLabelsLayer.innerHTML = '';
    const padX = vw * 0.08;
    const padY = vh * 0.09;
    const fontSize = Math.max(2.6, Math.min(11, vw * 0.029));
    const minDist = vw * 0.14;
    const placed = [{ x: info.wx, y: info.wy }];

    const candidates = COUNTRIES
      .filter(c => c.id !== key && !c.t && c.x > vx + padX && c.x < vx + vw - padX && c.y > vy + padY && c.y < vy + vh - padY)
      .map(c => ({ c, dist: Math.hypot(c.x - info.wx, c.y - info.wy) }))
      .sort((a, b) => a.dist - b.dist);

    let count = 0;
    for (let i = 0; i < candidates.length && count < 7; i++) {
      const c = candidates[i].c;
      const tooClose = placed.some(pt => Math.hypot(pt.x - c.x, pt.y - c.y) < minDist);
      if (tooClose) continue;
      placed.push({ x: c.x, y: c.y });
      const txt = document.createElementNS(SVG_NS, 'text');
      txt.setAttribute('x', c.x);
      txt.setAttribute('y', c.y);
      txt.setAttribute('class', 'ctx-label');
      txt.setAttribute('font-size', fontSize.toFixed(2));
      txt.textContent = c.n;
      ctxLabelsLayer.appendChild(txt);
      count++;
    }
  }

  function spawnPulse(c) {
    const ring = document.createElementNS(SVG_NS, 'circle');
    ring.setAttribute('cx', c.x);
    ring.setAttribute('cy', c.y);
    ring.setAttribute('r', '3');
    ring.setAttribute('class', 'pulse-ring');
    pulseLayer.appendChild(ring);
    setTimeout(() => { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 900);
  }

  function focusIfDesktop(el) {
    if (!el) return;
    if (window.innerWidth > 760 && (!window.matchMedia || !window.matchMedia('(pointer: coarse)').matches)) {
      el.focus();
    }
  }

  const _landSizeCache = Object.create(null);
  function getCountryLandSize(id) {
    if (_landSizeCache[id] !== undefined) return _landSizeCache[id];
    const c = byId[id];
    if (!c || !c.d) { _landSizeCache[id] = 0; return 0; }
    let maxArea = 0;
    const parts = c.d.split(/[Mm]/);
    for (let p = 0; p < parts.length; p++) {
      const nums = parts[p].match(/-?\d+(?:\.\d+)?/g);
      if (!nums || nums.length < 6) continue;
      let area = 0;
      const len = nums.length - (nums.length % 2);
      for (let i = 0; i < len; i += 2) {
        const x1 = parseFloat(nums[i]);
        const y1 = parseFloat(nums[i + 1]);
        const ni = (i + 2) % len;
        const x2 = parseFloat(nums[ni]);
        const y2 = parseFloat(nums[ni + 1]);
        area += x1 * y2 - x2 * y1;
      }
      const a = Math.abs(area) * 0.5;
      if (a > maxArea) maxArea = a;
    }
    const sz = Math.sqrt(maxArea);
    _landSizeCache[id] = sz;
    return sz;
  }

  function updateMicroDotsForZoom(dotMap, pathMap, k) {
    if (!dotMap) return;
    // Gently shrink screen-space dot radius as zoom increases (3.25 -> ~2.0),
    // and set inline strokeWidth = 14% of rSvg so CSS never overrides it into a dark hole.
    const targetScreenR = Math.max(2.0, 3.25 / Math.pow(k, 0.19));
    const rSvg = targetScreenR / k;
    const swSvg = rSvg * 0.14;
    const rStr = rSvg.toFixed(4);
    const swStr = swSvg.toFixed(4);
    for (const id in dotMap) {
      const dot = dotMap[id];
      dot.setAttribute('r', rStr);
      dot.setAttribute('stroke-width', swStr);
      dot.style.strokeWidth = swStr;
      let opacity = 1;
      const landSize = getCountryLandSize(id);
      // Small islands & microstates (Oceania, Caribbean, Malta, Bahrain, Singapore, etc.) NEVER lose their dot.
      // Only larger single-landmass countries fade out once genuinely huge on screen (visLand 26..36).
      if (landSize >= 3.2) {
        const visLand = landSize * k;
        if (visLand >= 36) {
          opacity = 0;
        } else if (visLand > 26) {
          opacity = (36 - visLand) / 10;
        }
      }
      dot.style.opacity = opacity.toFixed(2);
      dot.style.pointerEvents = opacity < 0.15 ? 'none' : '';
    }
  }

  function applyTransform() {
    const { x, y, k } = mapState.view;
    viewportGroup.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') scale(' + k.toFixed(3) + ')');
    updateMicroDotsForZoom(dotEls, pathEls, k);
  }

  function setRegionView(regionKey) {
    mapState.activeRegion = regionKey;
    const preset = REGION_VIEWS[regionKey] || REGION_VIEWS.world;
    mapState.view.x = preset[0];
    mapState.view.y = preset[1];
    mapState.view.k = preset[2];
    applyTransform();
    document.querySelectorAll('.region-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.region === regionKey);
    });
  }

  function focusCountry(id) {
    const c = byId[id];
    if (!c) return;
    const targetK = Math.max(mapState.view.k, c.t ? 3.2 : 2.2);
    mapState.view.k = Math.min(8, targetK);
    mapState.view.x = 500 - c.x * mapState.view.k;
    mapState.view.y = 255 - c.y * mapState.view.k;
    clampView();
    applyTransform();
    spawnPulse(c);
  }

  function clampView() {
    const k = mapState.view.k;
    mapState.view.x = Math.min(120, Math.max(1000 - 1000 * k - 120, mapState.view.x));
    mapState.view.y = Math.min(80, Math.max(510 - 510 * k - 80, mapState.view.y));
  }

  function zoomAt(factor, clientX, clientY) {
    const rect = worldSvg.getBoundingClientRect();
    const scaleFit = Math.min(rect.width / 1000, rect.height / 510);
    const offsetX = (rect.width - 1000 * scaleFit) / 2;
    const offsetY = (rect.height - 510 * scaleFit) / 2;
    const svgX = (clientX - rect.left - offsetX) / scaleFit;
    const svgY = (clientY - rect.top - offsetY) / scaleFit;
    const oldK = mapState.view.k;
    const newK = Math.max(1, Math.min(12, oldK * factor));
    const ratio = newK / oldK;
    mapState.view.x = svgX - (svgX - mapState.view.x) * ratio;
    mapState.view.y = svgY - (svgY - mapState.view.y) * ratio;
    mapState.view.k = newK;
    if (newK === 1) { mapState.view.x = 0; mapState.view.y = 0; } else { clampView(); }
    applyTransform();
  }

  function startMapTimer() {
    if (mapState.status === 'running') return;
    mapState.status = 'running';
    mapState.lastTick = performance.now();
    pauseBtn.textContent = 'Pause';
    pauseBtn.disabled = false;
    pauseOverlay.classList.remove('visible');
    countryInput.disabled = false;
    if (mapState.rafId) cancelAnimationFrame(mapState.rafId);
    function tick(now) {
      if (mapState.status !== 'running' || app.view !== 'map') return;
      mapState.elapsedMs += (now - mapState.lastTick);
      mapState.lastTick = now;
      timerDisplay.textContent = formatTime(mapState.elapsedMs);
      mapState.rafId = requestAnimationFrame(tick);
    }
    mapState.rafId = requestAnimationFrame(tick);
  }

  function setMapFeedback(text, kind) {
    feedbackChip.textContent = text;
    feedbackChip.className = 'feedback-chip' + (kind ? ' ' + kind : '');
  }

  function getActiveMapCountries() {
    if (mapState.customIds) return COUNTRIES.filter(c => mapState.customIds.has(c.id));
    if (mapState.scopeMode === 'region' && mapState.activeRegion !== 'world') {
      return COUNTRIES.filter(c => c.c === mapState.activeRegion);
    }
    return COUNTRIES;
  }
  function syncMapDimming() {
    const active = new Set(getActiveMapCountries().map(c => c.id));
    const isFiltered = active.size < MAP_TOTAL;
    COUNTRIES.forEach(c => {
      const dim = isFiltered && !active.has(c.id);
      if (pathEls[c.id]) pathEls[c.id].classList.toggle('dimmed', dim);
      if (dotEls[c.id]) dotEls[c.id].classList.toggle('dimmed', dim);
    });
    const pBan = document.getElementById('mapPracticeBanner');
    if (mapState.customIds) {
      pBan.classList.remove('hidden');
      document.getElementById('mapPracticeText').textContent = 'Practicing ' + mapState.customIds.size + ' missed countries';
    } else {
      pBan.classList.add('hidden');
    }
  }

  function registerMapGuess(id) {
    const activeList = getActiveMapCountries();
    const activeSet = new Set(activeList.map(x => x.id));
    if (!activeSet.has(id)) {
      setMapFeedback(byId[id].n + ' is outside this region', 'dup');
      return;
    }
    const c = byId[id];
    mapState.guessed.add(id);
    mapState.guessOrder.unshift({ id, elapsedMs: mapState.elapsedMs });
    mapState.streak += 1;
    if (mapState.streak > mapState.bestStreak) mapState.bestStreak = mapState.streak;
    updateStreakUI(mapState.streak);
    recordMastery(id, true);
    if (pathEls[id]) pathEls[id].classList.add('guessed');
    if (dotEls[id]) dotEls[id].classList.add('guessed');
    spawnPulse(c);
    countryInput.value = '';
    countryInput.classList.add('flash-ok');
    setTimeout(() => countryInput.classList.remove('flash-ok'), 180);
    setMapFeedback('✓ ' + c.n + ' (' + c.c + ')', 'ok');
    playCorrectSound();
    updateMapScoreAndLists();
    if (mapState.guessed.size === activeList.length) finishMapGame(true);
  }

  function showEndModalWithMissed(opts) {
    modalTitle.textContent = opts.title;
    modalDesc.textContent = opts.desc;
    modalReviewBtn.textContent = opts.reviewLabel || 'Review Results';
    modalScore.textContent = opts.scoreText;
    modalTime.textContent = opts.timeText;
    document.getElementById('modalStreak').textContent = String(opts.bestStreak || 0);

    const missedBox = document.getElementById('modalMissedBox');
    const missedList = document.getElementById('modalMissedList');
    const missedCount = document.getElementById('modalMissedCount');
    const practiceBtn = document.getElementById('modalPracticeMissedBtn');
    const chalBtn = document.getElementById('modalChallengeBtn');

    const missedKeys = opts.missedKeys || [];
    if (missedKeys.length > 0) {
      missedBox.classList.remove('hidden');
      missedCount.textContent = missedKeys.length + ' missed';
      missedList.innerHTML = missedKeys.slice(0, 60).map(k => {
        const it = quizByKey[k];
        if (!it) return '';
        const primary = opts.isCapital ? it.p : it.n;
        const sub = opts.isCapital ? it.n : it.g;
        return '<div class="modal-missed-item"><div class="modal-missed-left">' + renderFlagHtml(it.f, true) + '<span>' + primary + '</span></div><span class="modal-missed-sub">' + sub + '</span></div>';
      }).join('');
      practiceBtn.classList.remove('hidden');
      practiceBtn.textContent = 'Practice Missed (' + missedKeys.length + ')';
      practiceBtn.onclick = opts.onPracticeMissed;
    } else {
      missedBox.classList.add('hidden');
      practiceBtn.classList.add('hidden');
    }

    if (opts.onChallenge) {
      chalBtn.classList.remove('hidden');
      chalBtn.onclick = opts.onChallenge;
    } else {
      chalBtn.classList.add('hidden');
    }
    endModal.classList.add('visible');
  }

  function finishMapGame(won) {
    if (mapState.rafId) { cancelAnimationFrame(mapState.rafId); mapState.rafId = null; }
    mapState.status = won ? 'won' : 'gaveup';
    countryInput.disabled = true;
    pauseBtn.disabled = true;
    giveUpBtn.disabled = true;
    const activeList = getActiveMapCountries();
    const activeTotal = activeList.length;
    if (!mapState.customIds && mapState.scopeMode === 'world') {
      saveBest('map', 'countries', mapState.guessed.size, MAP_TOTAL, mapState.elapsedMs);
    }

    const missedIds = activeList.filter(c => !mapState.guessed.has(c.id)).map(c => c.id);
    if (won) {
      playWinSound();
    } else {
      missedLegend.style.display = 'inline-flex';
      missedIds.forEach(id => {
        recordMastery(id, false);
        if (pathEls[id]) pathEls[id].classList.add('missed');
        if (dotEls[id]) dotEls[id].classList.add('missed');
      });
    }
    showEndModalWithMissed({
      title: won ? (activeTotal === MAP_TOTAL ? 'World Conquered!' : 'Region Cleared!') : 'Round Complete',
      desc: won
        ? ('You named all ' + activeTotal + ' countries without missing a single one.')
        : 'Missed countries are highlighted in red on the map and listed below.',
      reviewLabel: 'Inspect Map',
      scoreText: mapState.guessed.size + ' / ' + activeTotal,
      timeText: formatTime(mapState.elapsedMs),
      bestStreak: mapState.bestStreak,
      missedKeys: missedIds,
      isCapital: false,
      onPracticeMissed: () => {
        endModal.classList.remove('visible');
        mapState.customIds = new Set(missedIds);
        resetMapGame(true);
      }
    });
    updateMapScoreAndLists();
  }

  function resetMapGame(keepScope) {
    if (mapState.rafId) { cancelAnimationFrame(mapState.rafId); mapState.rafId = null; }
    if (!keepScope) mapState.customIds = null;
    mapState.guessed.clear();
    mapState.guessOrder = [];
    mapState.status = 'idle';
    mapState.elapsedMs = 0;
    mapState.streak = 0;
    mapState.bestStreak = 0;
    updateStreakUI(0);
    timerDisplay.textContent = '00:00.0';
    countryInput.value = '';
    countryInput.disabled = false;
    pauseBtn.textContent = 'Pause';
    pauseBtn.disabled = true;
    giveUpBtn.disabled = false;
    pauseOverlay.classList.remove('visible');
    endModal.classList.remove('visible');
    giveUpModal.classList.remove('visible');
    missedLegend.style.display = 'none';
    for (const id in pathEls) pathEls[id].classList.remove('guessed', 'missed');
    for (const id in dotEls) dotEls[id].classList.remove('guessed', 'missed');
    setMapFeedback('Timer starts on first keystroke', '');
    if (!keepScope && mapState.scopeMode === 'world') setRegionView('world');
    syncMapDimming();
    updateMapScoreAndLists();
    countryInput.focus();
  }

  function updateMapScoreAndLists() {
    const activeList = getActiveMapCountries();
    const activeTotal = activeList.length;
    const count = mapState.guessed.size;
    if (app.view === 'map') scoreDisplay.textContent = count + ' / ' + activeTotal;
    progressFill.style.width = (activeTotal ? ((count / activeTotal) * 100).toFixed(2) : '0') + '%';
    listTitle.textContent = mapState.status === 'gaveup'
      ? 'Countries (' + count + ' / ' + activeTotal + ')'
      : 'Guessed Countries (' + count + ')';

    const contCounts = Object.create(null);
    CONTINENTS.forEach(c => contCounts[c] = 0);
    mapState.guessed.forEach(id => { contCounts[byId[id].c]++; });

    continentSummary.innerHTML = CONTINENTS.map(cont => {
      const got = contCounts[cont];
      const tot = continentTotals[cont];
      const shortName = cont === 'North America' ? 'N. America' : (cont === 'South America' ? 'S. America' : cont);
      return '<button class="cont-chip' + (got === tot ? ' done' : '') + '" data-focus-region="' + cont + '">' +
        '<span class="cname">' + shortName + '</span>' +
        '<span class="ccount">' + got + ' / ' + tot + '</span>' +
      '</button>';
    }).join('');

    if (mapState.activeTab === 'recent') {
      if (mapState.guessOrder.length === 0 && mapState.status !== 'gaveup') {
        listBody.innerHTML = '<div class="empty-state"><strong>Ready to play</strong>Type any country name above. It registers instantly as soon as it matches.</div>';
      } else {
        let html = mapState.guessOrder.map((entry, idx) => {
          const c = byId[entry.id];
          const num = mapState.guessOrder.length - idx;
          return '<div class="country-item" data-country-id="' + c.id + '">' +
            '<span class="ci-left"><span class="ci-dot"></span><span class="ci-name">' + c.n + '</span></span>' +
            '<span class="ci-meta">' + (entry.revealed ? 'Revealed' : (entry.untimed ? ('#' + num) : ('#' + num + ' &bull; ' + formatTime(entry.elapsedMs)))) + '</span>' +
          '</div>';
        }).join('');
        if (mapState.status === 'gaveup') {
          const missed = COUNTRIES.filter(c => !mapState.guessed.has(c.id)).sort((a, b) => a.n.localeCompare(b.n));
          if (missed.length) {
            html += '<div class="cont-group-title"><span>Missed Countries</span><span>' + missed.length + '</span></div>';
            html += missed.map(c =>
              '<div class="country-item" data-country-id="' + c.id + '">' +
                '<span class="ci-left"><span class="ci-dot missed"></span><span class="ci-name missed">' + c.n + '</span></span>' +
                '<span class="ci-meta">' + c.c + '</span>' +
              '</div>'
            ).join('');
          }
        }
        listBody.innerHTML = html;
      }
    } else {
      let html = '';
      CONTINENTS.forEach(cont => {
        const gotList = COUNTRIES.filter(c => c.c === cont && mapState.guessed.has(c.id)).sort((a, b) => a.n.localeCompare(b.n));
        const missedList = mapState.status === 'gaveup'
          ? COUNTRIES.filter(c => c.c === cont && !mapState.guessed.has(c.id)).sort((a, b) => a.n.localeCompare(b.n))
          : [];
        if (!gotList.length && !missedList.length) return;
        html += '<div class="cont-group-title"><span>' + cont + '</span><span>' + gotList.length + ' / ' + continentTotals[cont] + '</span></div>';
        gotList.forEach(c => {
          html += '<div class="country-item" data-country-id="' + c.id + '"><span class="ci-left"><span class="ci-dot"></span><span class="ci-name">' + c.n + '</span></span><span class="ci-meta">✓</span></div>';
        });
        missedList.forEach(c => {
          html += '<div class="country-item" data-country-id="' + c.id + '"><span class="ci-left"><span class="ci-dot missed"></span><span class="ci-name missed">' + c.n + '</span></span><span class="ci-meta">Missed</span></div>';
        });
      });
      listBody.innerHTML = html || '<div class="empty-state"><strong>No countries guessed yet</strong>Guessed countries will group here by continent as you type.</div>';
    }
  }

  countryInput.addEventListener('input', () => {
    if (mapState.status === 'won' || mapState.status === 'gaveup' || mapState.status === 'paused') return;
    const raw = countryInput.value;
    if (mapState.status === 'idle' && raw.trim().length > 0) startMapTimer();
    const norm = normalizeText(raw);
    if (!norm) return;
    const matchedId = aliasMap[norm];
    if (matchedId) {
      if (!mapState.guessed.has(matchedId)) registerMapGuess(matchedId);
      else setMapFeedback('Already guessed: ' + byId[matchedId].n, 'dup');
    }
  });
  countryInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const norm = normalizeText(countryInput.value);
      const matchedId = aliasMap[norm];
      if (matchedId && mapState.guessed.has(matchedId)) {
        countryInput.value = '';
        return;
      }
      if (norm.length >= 4) {
        const unguessed = getActiveMapCountries().filter(c => !mapState.guessed.has(c.id));
        const near = unguessed.some(c => {
          const al = [c.n].concat(c.a || []);
          return al.some(v => levenshtein(norm, normalizeText(v)) === 1);
        });
        if (near) {
          setMapFeedback('Close! Check your spelling', 'dup');
          playCloseSound();
          countryInput.classList.remove('shake-close');
          void countryInput.offsetWidth;
          countryInput.classList.add('shake-close');
        }
      }
    }
  });

  document.getElementById('regionBar').addEventListener('click', (e) => {
    const btn = e.target.closest('.region-btn');
    if (!btn) return;
    setRegionView(btn.dataset.region);
    if (mapState.scopeMode === 'region') {
      resetMapGame(true);
    }
  });
  document.getElementById('mapScopeToggle').addEventListener('click', (e) => {
    const btn = e.target.closest('.sd-btn');
    if (!btn || btn.dataset.scope === mapState.scopeMode) return;
    mapState.scopeMode = btn.dataset.scope;
    document.querySelectorAll('#mapScopeToggle .sd-btn').forEach(b => b.classList.toggle('active', b === btn));
    if (mapState.scopeMode === 'region' && mapState.activeRegion === 'world') {
      setRegionView('Europe');
    } else if (mapState.scopeMode === 'world') {
      setRegionView('world');
    }
    resetMapGame(true);
  });
  document.getElementById('mapExitPracticeBtn').addEventListener('click', () => {
    mapState.customIds = null;
    resetMapGame(false);
  });
  continentSummary.addEventListener('click', (e) => {
    const chip = e.target.closest('.cont-chip');
    if (chip) setRegionView(chip.dataset.focusRegion);
  });
  listBody.addEventListener('click', (e) => {
    const item = e.target.closest('.country-item');
    if (item) focusCountry(item.dataset.countryId);
  });
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      mapState.activeTab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      updateMapScoreAndLists();
    });
  });
  document.getElementById('zoomInBtn').addEventListener('click', () => {
    const r = worldSvg.getBoundingClientRect();
    zoomAt(1.35, r.left + r.width / 2, r.top + r.height / 2);
  });
  document.getElementById('zoomOutBtn').addEventListener('click', () => {
    const r = worldSvg.getBoundingClientRect();
    zoomAt(1 / 1.35, r.left + r.width / 2, r.top + r.height / 2);
  });
  document.getElementById('zoomResetBtn').addEventListener('click', () => setRegionView('world'));
  worldSvg.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(e.deltaY < 0 ? 1.18 : (1 / 1.18), e.clientX, e.clientY);
  }, { passive: false });

  let isDragging = false;
  let dragStart = { x: 0, y: 0, vx: 0, vy: 0 };
  const mapPointers = new Map();
  let mapPinch = null;

  function clientToMapSvg(clientX, clientY) {
    const rect = worldSvg.getBoundingClientRect();
    const scaleFit = Math.min(rect.width / 1000, rect.height / 510);
    const offsetX = (rect.width - 1000 * scaleFit) / 2;
    const offsetY = (rect.height - 510 * scaleFit) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scaleFit,
      y: (clientY - rect.top - offsetY) / scaleFit,
      scaleFit
    };
  }

  worldSvg.addEventListener('pointerdown', (e) => {
    mapPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { worldSvg.setPointerCapture(e.pointerId); } catch (err) {}
    if (mapPointers.size === 2) {
      const pts = Array.from(mapPointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      const mid = clientToMapSvg((pts[0].x + pts[1].x) * 0.5, (pts[0].y + pts[1].y) * 0.5);
      mapPinch = {
        dist,
        startK: mapState.view.k,
        startX: mapState.view.x,
        startY: mapState.view.y,
        midSvgX: mid.x,
        midSvgY: mid.y
      };
      isDragging = false;
      mapTooltip.classList.remove('visible');
      return;
    }
    if (mapPointers.size === 1) {
      isDragging = true;
      mapPinch = null;
      worldSvg.classList.add('dragging');
      dragStart = { x: e.clientX, y: e.clientY, vx: mapState.view.x, vy: mapState.view.y };
    }
  });
  worldSvg.addEventListener('pointermove', (e) => {
    if (mapPointers.has(e.pointerId)) {
      mapPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (mapPointers.size === 2 && mapPinch) {
      const pts = Array.from(mapPointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      const curMid = clientToMapSvg((pts[0].x + pts[1].x) * 0.5, (pts[0].y + pts[1].y) * 0.5);
      const newK = Math.max(1, Math.min(12, mapPinch.startK * (dist / mapPinch.dist)));
      const ratio = newK / mapPinch.startK;
      mapState.view.x = curMid.x - (mapPinch.midSvgX - mapPinch.startX) * ratio;
      mapState.view.y = curMid.y - (mapPinch.midSvgY - mapPinch.startY) * ratio;
      mapState.view.k = newK;
      if (newK === 1) { mapState.view.x = 0; mapState.view.y = 0; } else { clampView(); }
      applyTransform();
      mapTooltip.classList.remove('visible');
      return;
    }
    if (isDragging && mapPointers.size === 1) {
      const rect = worldSvg.getBoundingClientRect();
      const scaleFit = Math.min(rect.width / 1000, rect.height / 510);
      mapState.view.x = dragStart.vx + (e.clientX - dragStart.x) / scaleFit;
      mapState.view.y = dragStart.vy + (e.clientY - dragStart.y) / scaleFit;
      clampView();
      applyTransform();
      mapTooltip.classList.remove('visible');
      return;
    }
    const target = e.target.closest('[data-id]');
    if (target) {
      const id = target.getAttribute('data-id');
      const c = byId[id];
      const rect = mapCard.getBoundingClientRect();
      const showName = mapState.guessed.has(id) || mapState.status === 'gaveup' || mapState.status === 'won';
      mapTooltip.textContent = showName ? (c.n + ' (' + c.c + ')') : ('Unguessed • ' + c.c);
      mapTooltip.style.left = (e.clientX - rect.left) + 'px';
      mapTooltip.style.top = (e.clientY - rect.top) + 'px';
      mapTooltip.classList.add('visible');
    } else {
      mapTooltip.classList.remove('visible');
    }
  });
  function endMapPointer(e) {
    mapPointers.delete(e.pointerId);
    try { worldSvg.releasePointerCapture(e.pointerId); } catch (err) {}
    if (mapPointers.size === 1) {
      const rem = Array.from(mapPointers.values())[0];
      mapPinch = null;
      isDragging = true;
      dragStart = { x: rem.x, y: rem.y, vx: mapState.view.x, vy: mapState.view.y };
      return;
    }
    if (mapPointers.size === 0) {
      isDragging = false;
      mapPinch = null;
      worldSvg.classList.remove('dragging');
    }
  }
  worldSvg.addEventListener('pointerup', endMapPointer);
  worldSvg.addEventListener('pointercancel', endMapPointer);
  worldSvg.addEventListener('pointerleave', (e) => {
    if (mapPointers.size === 0) {
      isDragging = false;
      worldSvg.classList.remove('dragging');
      mapTooltip.classList.remove('visible');
    }
  });

  // =========================================================================
  // GAMES 2, 3, 4: FLAG / CAPITAL / OUTLINE QUIZZES
  // =========================================================================
  function getPoolItems() {
    if (cardState.customKeys && cardState.customKeys.length) {
      return cardState.customKeys.map(k => quizByKey[k]).filter(Boolean);
    }
    let items = app.pool === 'all' ? QUIZ_ITEMS : QUIZ_ITEMS.filter(x => x.c === 1);
    if (cardState.continent && cardState.continent !== 'All') {
      items = items.filter(x => x.g === cardState.continent);
    }
    return items;
  }
  function buildChallengeUrl(mode, continent, pool, count, seed, targetText) {
    const base = window.location.href.split('?')[0].split('#')[0];
    const code = [mode, encodeURIComponent(continent), pool, count, seed].join(':');
    const q = '?challenge=' + code + (targetText ? ('&target=' + encodeURIComponent(targetText)) : '');
    return base + q;
  }

  function startCardTimer() {
    if (cardState.untimed) {
      cardState.status = 'running';
      pauseBtn.disabled = true;
      cardPauseOverlay.classList.remove('visible');
      cardInput.disabled = false;
      return;
    }
    if (cardState.status === 'running') return;
    cardState.status = 'running';
    cardState.lastTick = performance.now();
    pauseBtn.textContent = 'Pause';
    pauseBtn.disabled = false;
    cardPauseOverlay.classList.remove('visible');
    cardInput.disabled = false;
    skipBtn.disabled = false;
    if (cardState.rafId) cancelAnimationFrame(cardState.rafId);
    function tick(now) {
      if (cardState.status !== 'running' || cardState.untimed || app.view !== cardState.mode) return;
      cardState.elapsedMs += (now - cardState.lastTick);
      cardState.lastTick = now;
      timerDisplay.textContent = formatTime(cardState.elapsedMs);
      cardState.rafId = requestAnimationFrame(tick);
    }
    cardState.rafId = requestAnimationFrame(tick);
  }

  function setCardFeedback(text, kind) {
    cardFeedback.textContent = text;
    cardFeedback.className = 'feedback-chip' + (kind ? ' ' + kind : '');
  }

  function renderCurrentCard() {
    const mode = cardState.mode;
    const isOutline = (mode === 'outline');
    const showContext = isOutline && cardState.revealedCurrent && cardState.revealView === 'context';
    promptStage.classList.toggle('outline-bg', isOutline && !showContext);
    flagStage.classList.toggle('hidden', isOutline);
    outlineStage.classList.toggle('hidden', !isOutline || showContext);
    contextStage.classList.toggle('hidden', !showContext);
    revealViewToggle.classList.toggle('hidden', !isOutline || !cardState.revealedCurrent);

    const remaining = cardState.queue.length;
    cardQueueInfo.textContent = 'Remaining: ' + remaining;
    scoreDisplay.textContent = cardState.answered.length + ' / ' + cardState.total;
    cardProgressFill.style.width = ((cardState.answered.length / cardState.total) * 100).toFixed(2) + '%';

    if (remaining === 0) {
      flagStage.innerHTML = '';
      outlinePath.setAttribute('d', '');
      skipBtn.disabled = true;
      return;
    }

    const item = quizByKey[cardState.queue[0]];
    const scopeLabel = app.pool === 'all' ? 'country or territory' : 'country';
    if (mode === 'flag') {
      promptKicker.textContent = 'Name this ' + scopeLabel;
      cardInput.placeholder = 'Type full ' + scopeLabel + ' name (no Enter needed)...';
      flagStage.innerHTML = renderFlagHtml(item.f, false);
    } else if (mode === 'capital') {
      promptKicker.textContent = 'Name the capital city';
      cardInput.placeholder = 'Type full capital name (no Enter needed)...';
      flagStage.innerHTML = renderFlagHtml(item.f, false);
    } else {
      promptKicker.textContent = 'Identify this ' + scopeLabel + ' outline';
      cardInput.placeholder = 'Type full ' + scopeLabel + ' name (no Enter needed)...';
      outlinePath.setAttribute('d', item.o);
    }
    const finished = (cardState.status === 'won' || cardState.status === 'gaveup' || cardState.status === 'paused');
    revealBtn.classList.toggle('hidden', !isOutline || cardState.revealedCurrent);
    revealBtn.disabled = finished || remaining === 0;
    nextAfterRevealBtn.classList.toggle('hidden', !isOutline || !cardState.revealedCurrent);
    nextAfterRevealBtn.disabled = finished || remaining === 0;
    revealBanner.classList.toggle('hidden', !isOutline || !cardState.revealedCurrent);
    outlinePath.classList.toggle('revealed', isOutline && cardState.revealedCurrent);
    skipBtn.classList.toggle('hidden', cardState.suddenDeath || (isOutline && cardState.revealedCurrent));
    skipBtn.disabled = cardState.suddenDeath || (remaining <= 1) || finished;
    revealBtn.classList.toggle('hidden', cardState.suddenDeath || !isOutline || cardState.revealedCurrent);
  }

  function renderCardList() {
    const count = cardState.answered.length;
    const isCap = (cardState.mode === 'capital');
    cardListTitle.textContent = cardState.status === 'gaveup'
      ? 'Results (' + count + ' / ' + cardState.total + ')'
      : 'Answered (' + count + ')';

    if (count === 0 && cardState.status !== 'gaveup') {
      cardListBody.innerHTML = '<div class="empty-state"><strong>Ready to play</strong>Type the full ' + (isCap ? 'capital' : 'name') + ' below. It registers automatically with no Enter key.</div>';
      return;
    }

    let html = cardState.answered.map((entry, idx) => {
      const it = quizByKey[entry.key];
      const num = count - idx;
      const primary = isCap ? it.p : it.n;
      const sub = isCap ? ('(' + it.n + ')') : '';
      return '<div class="country-item">' +
        '<span class="ci-left"><span class="ci-flag">' + renderFlagHtml(it.f, true) + '</span><span class="ci-name">' + primary + (sub ? ' <span class="ci-sub">' + sub + '</span>' : '') + '</span></span>' +
        '<span class="ci-meta">#' + num + ' &bull; ' + formatTime(entry.elapsedMs) + '</span>' +
      '</div>';
    }).join('');

    if (cardState.status === 'gaveup' && cardState.queue.length > 0) {
      const missed = cardState.queue.map(k => quizByKey[k]).sort((a, b) => a.n.localeCompare(b.n));
      html += '<div class="cont-group-title"><span>Missed (' + missed.length + ')</span></div>';
      html += missed.map(it => {
        const primary = isCap ? it.p : it.n;
        const sub = isCap ? ('(' + it.n + ')') : (it.c ? '' : '(Territory)');
        return '<div class="country-item">' +
          '<span class="ci-left"><span class="ci-flag">' + renderFlagHtml(it.f, true) + '</span><span class="ci-name missed">' + primary + (sub ? ' <span class="ci-sub">' + sub + '</span>' : '') + '</span></span>' +
          '<span class="ci-meta">Missed</span>' +
        '</div>';
      }).join('');
    }

    cardListBody.innerHTML = html;
  }

  function finishCardGame(won, sdFailedKey) {
    if (cardState.rafId) { cancelAnimationFrame(cardState.rafId); cardState.rafId = null; }
    cardState.status = won ? 'won' : 'gaveup';
    cardInput.disabled = true;
    skipBtn.disabled = true;
    pauseBtn.disabled = true;
    giveUpBtn.disabled = true;
    const sdOutBtn = document.getElementById('sdGiveUpCardBtn');
    if (sdOutBtn) sdOutBtn.disabled = true;

    const correctCount = cardState.answered.filter(a => !a.revealed).length;
    const isStandardFull = !cardState.untimed && !cardState.customKeys && !cardState.challenge && cardState.continent === 'All' && !cardState.suddenDeath;
    if (isStandardFull) {
      saveBest(cardState.mode, app.pool, correctCount, cardState.total, cardState.elapsedMs);
    }

    const missedKeys = sdFailedKey
      ? [sdFailedKey]
      : cardState.queue.concat(cardState.answered.filter(a => a.revealed).map(a => a.key));
    cardState.lastMissedKeys = missedKeys;
    if (!won) {
      missedKeys.forEach(k => recordMastery(k, false));
    }

    let title, desc;
    if (sdFailedKey) {
      const it = quizByKey[sdFailedKey];
      const ans = cardState.mode === 'capital' ? (it.p + ' (' + it.n + ')') : it.n;
      playWrongSound();
      title = 'Sudden Death Over!';
      desc = 'You reached a streak of ' + cardState.bestStreak + '. Missed answer: ' + ans + '.';
    } else if (won) {
      playWinSound();
      title = cardState.untimed ? 'Untimed Run Complete' : (cardState.challenge ? 'Challenge Complete!' : 'Perfect Score!');
      desc = cardState.untimed
        ? 'Reveal was used during this run, so it was untimed.'
        : ('You got all ' + cardState.total + ' answers right!');
    } else {
      title = 'Round Complete';
      desc = 'Review what you missed below or tap Practice Missed to drill them.';
    }

    const shareCount = cardState.challenge ? cardState.challenge.count : Math.min(20, cardState.total);
    const scoreTxt = correctCount + ' / ' + cardState.total;
    const timeTxt = cardState.untimed ? 'Untimed' : formatTime(cardState.elapsedMs);
    showEndModalWithMissed({
      title,
      desc,
      reviewLabel: 'Review List',
      scoreText: scoreTxt,
      timeText: timeTxt,
      bestStreak: cardState.bestStreak,
      missedKeys,
      isCapital: cardState.mode === 'capital',
      onPracticeMissed: () => {
        endModal.classList.remove('visible');
        cardState.customKeys = missedKeys.slice();
        cardState.challenge = null;
        cardState.suddenDeath = false;
        document.querySelectorAll('#cardModeToggle .sd-btn').forEach(b => b.classList.toggle('active', b.dataset.sd === '0'));
        resetCardGame();
      },
      onChallenge: () => {
        const url = buildChallengeUrl(cardState.mode, cardState.continent, app.pool, shareCount, cardState.roundSeed || Math.floor(Math.random()*90000+10000), scoreTxt + ' in ' + timeTxt);
        copyTextSafe(url, 'Challenge link copied! Send it to a friend.');
      }
    });
    renderCardList();
  }

  function resetCardGame() {
    if (cardState.rafId) { cancelAnimationFrame(cardState.rafId); cardState.rafId = null; }
    const items = getPoolItems();
    const keys = items.map(x => x.k);
    if (cardState.challenge) {
      cardState.roundSeed = cardState.challenge.seed;
      cardState.queue = seededShuffle(keys, cardState.challenge.seed).slice(0, cardState.challenge.count);
    } else {
      cardState.roundSeed = Math.floor(Math.random() * 89999) + 10000;
      cardState.queue = seededShuffle(keys, cardState.roundSeed);
    }
    cardState.answered = [];
    cardState.total = cardState.queue.length;
    cardState.status = 'idle';
    cardState.elapsedMs = 0;
    cardState.untimed = false;
    cardState.revealedCurrent = false;
    cardState.streak = 0;
    cardState.bestStreak = 0;
    updateStreakUI(0);

    const cBan = document.getElementById('cardChallengeBanner');
    if (cardState.challenge) {
      cBan.classList.remove('hidden');
      const modeName = cardState.mode === 'flag' ? 'Flags' : (cardState.mode === 'capital' ? 'Capitals' : 'Outlines');
      document.getElementById('cardChallengeText').innerHTML = '<strong>Friend Challenge:</strong> ' + cardState.total + ' ' + modeName + (cardState.challenge.targetText ? (' &bull; Beat ' + cardState.challenge.targetText) : '');
    } else {
      cBan.classList.add('hidden');
    }
    const pBan = document.getElementById('cardPracticeBanner');
    if (cardState.customKeys) {
      pBan.classList.remove('hidden');
      document.getElementById('cardPracticeText').textContent = 'Practicing ' + cardState.total + ' targeted items';
    } else {
      pBan.classList.add('hidden');
    }

    document.getElementById('cardSdBadge').classList.toggle('hidden', !cardState.suddenDeath);
    const sdOutBtn = document.getElementById('sdGiveUpCardBtn');
    sdOutBtn.classList.toggle('hidden', !cardState.suddenDeath);
    sdOutBtn.disabled = false;

    timerDisplay.classList.remove('untimed');
    timerDisplay.textContent = '00:00.0';
    cardInput.value = '';
    cardInput.disabled = false;
    pauseBtn.textContent = 'Pause';
    pauseBtn.disabled = true;
    giveUpBtn.disabled = false;
    cardPauseOverlay.classList.remove('visible');
    endModal.classList.remove('visible');
    giveUpModal.classList.remove('visible');
    setCardFeedback(cardState.suddenDeath ? 'Sudden Death: Press Enter to submit or auto-match' : 'Timer starts on first keystroke', '');
    renderActiveBest();
    renderCurrentCard();
    renderCardList();
    focusIfDesktop(cardInput);
  }

  cardInput.addEventListener('input', () => {
    if (cardState.status === 'won' || cardState.status === 'gaveup' || cardState.status === 'paused') return;
    if (cardState.queue.length === 0) return;
    const raw = cardInput.value;
    if (cardState.status === 'idle' && raw.trim().length > 0) startCardTimer();

    const normF = normalizeFull(raw);
    const normT = normalizeText(raw);
    if (!normF && !normT) return;

    const current = quizByKey[cardState.queue[0]];
    const validSet = (cardState.mode === 'capital') ? current._capSet : current._nameSet;
    if (validSet.has(normF) || validSet.has(normT)) {
      const wasRevealed = cardState.revealedCurrent;
      cardState.revealedCurrent = false;
      cardState.queue.shift();
      cardState.answered.unshift({ key: current.k, elapsedMs: cardState.elapsedMs, revealed: wasRevealed, untimed: cardState.untimed });
      cardInput.value = '';
      cardInput.classList.add('flash-ok');
      setTimeout(() => cardInput.classList.remove('flash-ok'), 180);

      if (cardState.mode === 'outline') {
        outlinePath.classList.add('flash');
        setTimeout(() => outlinePath.classList.remove('flash'), 200);
      }

      if (!wasRevealed) {
        cardState.streak += 1;
        if (cardState.streak > cardState.bestStreak) cardState.bestStreak = cardState.streak;
        updateStreakUI(cardState.streak);
        recordMastery(current.k, true);
      } else {
        cardState.streak = 0;
        updateStreakUI(0);
        recordMastery(current.k, false);
      }
      const msg = (cardState.mode === 'capital')
        ? ('✓ ' + current.p + ' (' + current.n + ')')
        : ('✓ ' + current.n);
      setCardFeedback(msg, 'ok');
      playCorrectSound();

      if (cardState.queue.length === 0) {
        renderCurrentCard();
        finishCardGame(true);
      } else {
        renderCurrentCard();
        renderCardList();
      }
    }
  });

  cardInput.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !cardState.suddenDeath && !cardState.revealedCurrent) {
      e.preventDefault();
      skipBtn.click();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (cardState.revealedCurrent) {
        nextAfterRevealBtn.click();
        return;
      }
      if (cardState.queue.length === 0 || cardState.status === 'won' || cardState.status === 'gaveup') return;
      const raw = cardInput.value.trim();
      if (!raw) return;
      const current = quizByKey[cardState.queue[0]];
      const validSet = (cardState.mode === 'capital') ? current._capSet : current._nameSet;
      const normF = normalizeFull(raw);
      if (isCloseTypo(normF, validSet)) {
        setCardFeedback('Close! Check your spelling', 'dup');
        playCloseSound();
        cardInput.classList.remove('shake-close');
        void cardInput.offsetWidth;
        cardInput.classList.add('shake-close');
        return;
      }
      if (cardState.suddenDeath) {
        finishCardGame(false, current.k);
      }
    }
  });

  // Card quiz continent filter, Sudden Death, Challenge, and Practice exit handlers
  document.getElementById('cardContPills').addEventListener('click', (e) => {
    const btn = e.target.closest('.cont-pill');
    if (!btn) return;
    cardState.continent = btn.dataset.cont;
    cardState.customKeys = null;
    cardState.challenge = null;
    document.querySelectorAll('#cardContPills .cont-pill').forEach(b => b.classList.toggle('active', b === btn));
    resetCardGame();
  });
  document.getElementById('cardModeToggle').addEventListener('click', (e) => {
    const btn = e.target.closest('.sd-btn');
    if (!btn) return;
    const isSd = (btn.dataset.sd === '1');
    if (isSd === cardState.suddenDeath) return;
    cardState.suddenDeath = isSd;
    document.querySelectorAll('#cardModeToggle .sd-btn').forEach(b => b.classList.toggle('active', b === btn));
    resetCardGame();
  });
  document.getElementById('sdGiveUpCardBtn').addEventListener('click', () => {
    if (!cardState.suddenDeath || cardState.queue.length === 0) return;
    finishCardGame(false, cardState.queue[0]);
  });
  document.getElementById('cardChallengeBtn').addEventListener('click', () => {
    const count = Math.min(20, cardState.total || 20);
    const seed = Math.floor(Math.random() * 89999) + 10000;
    const url = buildChallengeUrl(cardState.mode, cardState.continent, app.pool, count, seed, '');
    copyTextSafe(url, 'Challenge link copied! Share it to race the same ' + count + ' questions.');
  });
  document.getElementById('cardExitChallengeBtn').addEventListener('click', () => {
    cardState.challenge = null;
    resetCardGame();
  });
  document.getElementById('cardExitPracticeBtn').addEventListener('click', () => {
    cardState.customKeys = null;
    resetCardGame();
  });

  skipBtn.addEventListener('click', () => {
    if (cardState.queue.length <= 1 || cardState.status === 'paused' || cardState.status === 'won' || cardState.status === 'gaveup') return;
    if (cardState.status === 'idle') startCardTimer();
    const skipped = cardState.queue.shift();
    cardState.queue.push(skipped);
    cardInput.value = '';
    setCardFeedback('Moved to back of queue', '');
    renderCurrentCard();
    focusIfDesktop(cardInput);
  });

  revealBtn.addEventListener('click', () => {
    if (cardState.mode !== 'outline' || cardState.queue.length === 0) return;
    if (cardState.status === 'won' || cardState.status === 'gaveup' || cardState.status === 'paused') return;
    if (!cardState.untimed) {
      cardState.untimed = true;
      if (cardState.rafId) { cancelAnimationFrame(cardState.rafId); cardState.rafId = null; }
      timerDisplay.textContent = 'Untimed';
      timerDisplay.classList.add('untimed');
      pauseBtn.disabled = true;
    }
    cardState.status = 'running';
    cardState.revealedCurrent = true;
    cardState.revealView = 'context';
    document.querySelectorAll('.reveal-view-btn').forEach(b => b.classList.toggle('active', b.dataset.rview === 'context'));
    const current = quizByKey[cardState.queue[0]];
    renderContextMap(current.k);
    revealBanner.innerHTML = '<img src="' + current.f + '" alt=""><span>' + current.n + '</span>';
    setCardFeedback('Revealed in context • Run is now untimed', 'dup');
    renderCurrentCard();
  });

  nextAfterRevealBtn.addEventListener('click', () => {
    if (!cardState.revealedCurrent || cardState.queue.length === 0) return;
    const current = quizByKey[cardState.queue.shift()];
    cardState.revealedCurrent = false;
    cardState.answered.unshift({ key: current.k, elapsedMs: 0, revealed: true, untimed: true });
    cardInput.value = '';
    setCardFeedback('Untimed mode • Next outline', '');
    if (cardState.queue.length === 0) {
      renderCurrentCard();
      finishCardGame(true);
    } else {
      renderCurrentCard();
      renderCardList();
      focusIfDesktop(cardInput);
    }
  });

  revealViewToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('.reveal-view-btn');
    if (!btn) return;
    cardState.revealView = btn.dataset.rview;
    document.querySelectorAll('.reveal-view-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderCurrentCard();
  });

  // =========================================================================
  // SHARED CONTROLS (Pause, Give Up, Reset, Modals)
  // =========================================================================
  function togglePause() {
    if (app.view === 'map') {
      if (mapState.status === 'running') {
        if (mapState.rafId) { cancelAnimationFrame(mapState.rafId); mapState.rafId = null; }
        mapState.status = 'paused';
        pauseBtn.textContent = 'Resume';
        pauseOverlay.classList.add('visible');
        countryInput.disabled = true;
      } else if (mapState.status === 'paused') {
        startMapTimer();
        countryInput.focus();
      }
    } else if (app.view === 'pinit') {
      togglePinPause();
    } else if (app.view === 'flag' || app.view === 'capital' || app.view === 'outline') {
      if (cardState.status === 'running') {
        if (cardState.rafId) { cancelAnimationFrame(cardState.rafId); cardState.rafId = null; }
        cardState.status = 'paused';
        pauseBtn.textContent = 'Resume';
        cardPauseOverlay.classList.add('visible');
        cardInput.disabled = true;
        skipBtn.disabled = true;
      } else if (cardState.status === 'paused') {
        startCardTimer();
        focusIfDesktop(cardInput);
      }
    }
  }

  pauseBtn.addEventListener('click', togglePause);
  resumeOverlayBtn.addEventListener('click', togglePause);
  cardResumeBtn.addEventListener('click', togglePause);
  document.getElementById('pinResumeBtn').addEventListener('click', togglePause);

  giveUpBtn.addEventListener('click', () => {
    if (app.view === 'map') {
      if (mapState.status === 'won' || mapState.status === 'gaveup') return;
      const rem = getActiveMapCountries().length - mapState.guessed.size;
      giveUpDesc.textContent = 'You have ' + rem + ' ' + (rem === 1 ? 'country' : 'countries') + ' left. Stop the timer and reveal all missed countries in red?';
    } else if (app.view === 'pinit') {
      if (pinState.status === 'won' || pinState.status === 'gaveup') return;
      giveUpDesc.textContent = 'You have ' + pinState.queue.length + ' remaining. Stop the timer and see what you missed?';
    } else if (app.view === 'flag' || app.view === 'capital' || app.view === 'outline') {
      if (cardState.status === 'won' || cardState.status === 'gaveup') return;
      const rem = cardState.queue.length;
      giveUpDesc.textContent = 'You have ' + rem + ' remaining. Stop the timer and reveal all missed answers?';
    } else return;
    giveUpModal.classList.add('visible');
  });

  cancelGiveUpBtn.addEventListener('click', () => {
    giveUpModal.classList.remove('visible');
    if (app.view === 'map' && (mapState.status === 'running' || mapState.status === 'idle')) countryInput.focus();
    if ((app.view === 'flag' || app.view === 'capital' || app.view === 'outline') && (cardState.status === 'running' || cardState.status === 'idle')) focusIfDesktop(cardInput);
  });
  confirmGiveUpBtn.addEventListener('click', () => {
    giveUpModal.classList.remove('visible');
    if (app.view === 'map') finishMapGame(false);
    else if (app.view === 'pinit') finishPinGame(false);
    else if (app.view === 'flag' || app.view === 'capital' || app.view === 'outline') finishCardGame(false);
  });

  function resetCurrentGame() {
    if (app.view === 'map') resetMapGame(false);
    else if (app.view === 'pinit') resetPinGame();
    else if (app.view === 'flag' || app.view === 'capital' || app.view === 'outline') resetCardGame();
  }
  resetBtn.addEventListener('click', resetCurrentGame);
  modalPlayAgainBtn.addEventListener('click', resetCurrentGame);
  modalReviewBtn.addEventListener('click', () => endModal.classList.remove('visible'));


  // =========================================================================
  // LEARNING 1: COUNTRIES & CAPITALS DIRECTORY
  // =========================================================================
  let dirContinent = 'All';
  const dirSearchInput = document.getElementById('dirSearchInput');
  const dirCountLabel = document.getElementById('dirCountLabel');
  const dirRows = document.getElementById('dirRows');

  document.getElementById('dirContPills').addEventListener('click', (e) => {
    const btn = e.target.closest('.cont-pill');
    if (!btn) return;
    dirContinent = btn.dataset.cont;
    document.querySelectorAll('#dirContPills .cont-pill').forEach(b => b.classList.toggle('active', b === btn));
    renderDirectory();
  });
  document.getElementById('dirPoolToggle').addEventListener('click', (e) => {
    const btn = e.target.closest('.pool-btn');
    if (btn && btn.dataset.pool !== app.pool) setPool(btn.dataset.pool);
  });
  dirSearchInput.addEventListener('input', renderDirectory);

  function renderDirectory() {
    const q = normalizeFull(dirSearchInput.value || '');
    const list = getPoolItems().filter(it => {
      if (dirContinent !== 'All' && it.g !== dirContinent) return false;
      if (!q) return true;
      return normalizeFull(it.n).includes(q) || normalizeFull(it.p).includes(q);
    }).sort((a, b) => a.n.localeCompare(b.n));

    dirCountLabel.textContent = 'Showing ' + list.length;
    if (list.length === 0) {
      dirRows.innerHTML = '<div class="empty-state"><strong>No matches found</strong>Try clearing your search or choosing All continents.</div>';
      return;
    }
    dirRows.innerHTML = list.map(it =>
      '<div class="dir-row">' +
        '<div class="dir-flag-cell"><img src="' + it.f + '" alt="' + it.n + '" loading="lazy"></div>' +
        '<div class="dir-name">' + it.n + '</div>' +
        '<div class="dir-cap">' + it.p + '</div>' +
        '<span class="dir-tag' + (it.c ? '' : ' terr') + '">' + (it.c ? it.g : (it.g + ' • Territory')) + '</span>' +
      '</div>'
    ).join('');
  }

  // =========================================================================
  // LEARNING 2: 3D FLIP FLASHCARDS
  // =========================================================================
  let flashMode = 'flags'; // 'flags' | 'outlines'
  let flashContinent = 'All';
  let flashDeck = [];
  let flashIdx = 0;
  const flashScene = document.getElementById('flashScene');
  const flashCard = document.getElementById('flashCard');
  const flashFrontFlag = document.getElementById('flashFrontFlag');
  const flashFrontOutline = document.getElementById('flashFrontOutline');
  const flashFrontOutlinePath = document.getElementById('flashFrontOutlinePath');
  const flashFrontHint = document.getElementById('flashFrontHint');
  const flashBackFlag = document.getElementById('flashBackFlag');
  const flashBackName = document.getElementById('flashBackName');
  const flashBackCap = document.getElementById('flashBackCap');
  const flashBackMeta = document.getElementById('flashBackMeta');
  const flashCounter = document.getElementById('flashCounter');
  const flashPronounceBtn = document.getElementById('flashPronounceBtn');
  const flashCapPronounceBtn = document.getElementById('flashCapPronounceBtn');

  // --- BRITISH ENGLISH ORUS PRONUNCIATION ENGINE (Lazy-loaded country & capital sprites) ---
  const pronState = {
    ctx: null,
    activeSource: null,
    activeTimer: null,
    banks: {
      country: { json: 'pronunciations-orus.json', mp3: 'pronunciations-orus.mp3', buffer: null, map: null, loadPromise: null },
      capital: { json: 'capitals-orus.json', mp3: 'capitals-orus.mp3', buffer: null, map: null, loadPromise: null }
    }
  };
  const FALLBACK_PHONETIC = {
    '296': 'Kiribas',
    '426': 'Le-soo-too',
    '212': 'Dom-in-ee-ka',
    '662': 'Saint Loo-sha',
    '562': 'Nee-zhair',
    '384': 'Coat dee-vwahr',
    '531': 'Kyoo-ra-sow',
    '678': 'Sow To-may and Prin-see-pay'
  };

  function stopPronunciation() {
    if (pronState.activeTimer) {
      clearTimeout(pronState.activeTimer);
      pronState.activeTimer = null;
    }
    if (pronState.activeSource) {
      try { pronState.activeSource.stop(); } catch (_) {}
      pronState.activeSource = null;
    }
    if (typeof window.speechSynthesis !== 'undefined') {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    if (flashPronounceBtn) flashPronounceBtn.classList.remove('playing', 'loading');
    if (flashCapPronounceBtn) flashCapPronounceBtn.classList.remove('playing', 'loading');
  }

  async function ensurePronunciationLoaded(kind) {
    const bank = pronState.banks[kind];
    if (!bank) throw new Error('Unknown audio bank');
    if (bank.buffer && bank.map) return bank;
    if (!bank.loadPromise) {
      bank.loadPromise = (async () => {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) throw new Error('No WebAudio');
        if (!pronState.ctx) pronState.ctx = new AudioCtx();
        const [mapRes, audioRes] = await Promise.all([
          fetch(bank.json),
          fetch(bank.mp3)
        ]);
        if (!mapRes.ok || !audioRes.ok) throw new Error('Audio assets unavailable');
        const [mapData, arrBuf] = await Promise.all([mapRes.json(), audioRes.arrayBuffer()]);
        const decoded = await pronState.ctx.decodeAudioData(arrBuf);
        bank.map = mapData;
        bank.buffer = decoded;
        return bank;
      })().catch((err) => {
        bank.loadPromise = null;
        throw err;
      });
    }
    return bank.loadPromise;
  }

  async function playFlashPronunciation(item, kind) {
    if (!item) return;
    stopPronunciation();
    const btn = (kind === 'capital') ? flashCapPronounceBtn : flashPronounceBtn;
    const bank = pronState.banks[kind];
    if (!btn || !bank) return;

    // Create/resume AudioContext synchronously inside click gesture for iOS Safari
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx && !pronState.ctx) {
      try { pronState.ctx = new AudioCtx(); } catch (_) {}
    }
    if (pronState.ctx && pronState.ctx.state === 'suspended') {
      try { pronState.ctx.resume(); } catch (_) {}
    }

    if (!bank.buffer) {
      btn.classList.add('loading');
    }
    try {
      await ensurePronunciationLoaded(kind);
      const range = bank.map && bank.map[item.k];
      if (!range || !bank.buffer || !pronState.ctx) throw new Error('Missing clip');
      if (pronState.ctx.state === 'suspended') await pronState.ctx.resume();
      const [startSec, endSec] = range;
      const dur = Math.max(0.15, endSec - startSec);
      const src = pronState.ctx.createBufferSource();
      src.buffer = bank.buffer;
      src.connect(pronState.ctx.destination);
      pronState.activeSource = src;
      btn.classList.remove('loading');
      btn.classList.add('playing');
      src.onended = () => {
        if (pronState.activeSource === src) {
          pronState.activeSource = null;
          btn.classList.remove('playing');
        }
      };
      src.start(0, startSec, dur);
      pronState.activeTimer = setTimeout(() => {
        if (pronState.activeSource === src) {
          pronState.activeSource = null;
          btn.classList.remove('playing');
        }
      }, Math.ceil(dur * 1000) + 180);
    } catch (_) {
      btn.classList.remove('loading');
      if (typeof window.speechSynthesis !== 'undefined') {
        const spoken = (kind === 'capital') ? item.p : (FALLBACK_PHONETIC[item.k] || item.n);
        const utt = new SpeechSynthesisUtterance(spoken);
        utt.lang = 'en-GB';
        utt.rate = 0.92;
        btn.classList.add('playing');
        utt.onend = () => btn.classList.remove('playing');
        utt.onerror = () => btn.classList.remove('playing');
        window.speechSynthesis.speak(utt);
      }
    }
  }

  function playCountryPronunciation(item) {
    return playFlashPronunciation(item, 'country');
  }
  function playCapitalPronunciation(item) {
    return playFlashPronunciation(item, 'capital');
  }

  if (flashPronounceBtn) {
    flashPronounceBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (flashDeck.length === 0) return;
      playCountryPronunciation(flashDeck[flashIdx]);
    });
  }
  if (flashCapPronounceBtn) {
    flashCapPronounceBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (flashDeck.length === 0) return;
      playCapitalPronunciation(flashDeck[flashIdx]);
    });
  }

  document.getElementById('flashContPills').addEventListener('click', (e) => {
    const btn = e.target.closest('.cont-pill');
    if (!btn) return;
    flashContinent = btn.dataset.cont;
    document.querySelectorAll('#flashContPills .cont-pill').forEach(b => b.classList.toggle('active', b === btn));
    buildFlashDeck(false);
  });
  document.getElementById('flashPoolToggle').addEventListener('click', (e) => {
    const btn = e.target.closest('.pool-btn');
    if (btn && btn.dataset.pool !== app.pool) setPool(btn.dataset.pool);
  });

  function buildFlashDeck(doShuffle) {
    let items = getPoolItems().filter(it => flashContinent === 'All' || it.g === flashContinent);
    items = doShuffle ? shuffle(items) : items.slice().sort((a, b) => a.n.localeCompare(b.n));
    flashDeck = items;
    flashIdx = 0;
    renderFlashcard();
  }

  let flashBackTimer = null;
  let flashPendingBack = null;

  function applyFlashBack(it) {
    if (flashBackTimer) {
      clearTimeout(flashBackTimer);
      flashBackTimer = null;
    }
    flashPendingBack = null;
    if (!it) {
      flashBackFlag.innerHTML = '';
      flashBackName.textContent = 'No cards';
      flashBackCap.textContent = '—';
      flashBackMeta.textContent = '';
      if (flashPronounceBtn) flashPronounceBtn.classList.add('hidden');
      if (flashCapPronounceBtn) flashCapPronounceBtn.classList.add('hidden');
      return;
    }
    if (flashPronounceBtn) flashPronounceBtn.classList.remove('hidden');
    if (flashCapPronounceBtn) flashCapPronounceBtn.classList.remove('hidden');
    flashBackFlag.innerHTML = '<img' + (it.k === '524' ? ' class="flag-nonrect"' : '') + ' src="' + it.f + '" alt="' + it.n + '">';
    flashBackName.textContent = it.n;
    flashBackCap.textContent = it.p;
    flashBackMeta.textContent = it.g + (it.c ? ' • Country' : ' • Territory');
  }

  function renderFlashcard() {
    stopPronunciation();
    if (flashBackTimer) {
      clearTimeout(flashBackTimer);
      flashBackTimer = null;
    }
    const wasFlipped = flashCard.classList.contains('flipped');
    flashCard.classList.remove('flipped');
    const isOutlines = (flashMode === 'outlines');
    flashFrontFlag.classList.toggle('hidden', isOutlines);
    flashFrontOutline.classList.toggle('hidden', !isOutlines);
    if (flashFrontHint) {
      flashFrontHint.textContent = isOutlines
        ? 'Tap outline to flip & reveal flag + name'
        : 'Tap flag to flip & reveal name + capital';
    }
    if (flashDeck.length === 0) {
      flashFrontFlag.innerHTML = '';
      if (flashFrontOutlinePath) flashFrontOutlinePath.setAttribute('d', '');
      flashCounter.textContent = '0 / 0';
      applyFlashBack(null);
      return;
    }
    const it = flashDeck[flashIdx];
    if (isOutlines) {
      flashFrontOutlinePath.setAttribute('d', it.o || '');
    } else {
      flashFrontFlag.innerHTML = '<img src="' + it.f + '" alt="Flag">';
    }
    flashCounter.textContent = (flashIdx + 1) + ' / ' + flashDeck.length;

    if (wasFlipped) {
      // Wait until the 0.52s flip crosses 90deg so the next answer never peeks during the turn
      flashPendingBack = it;
      flashBackTimer = setTimeout(() => {
        applyFlashBack(flashPendingBack);
      }, 270);
    } else {
      applyFlashBack(it);
    }
  }

  function flipFlashcard() {
    if (flashDeck.length === 0) return;
    stopPronunciation();
    if (flashPendingBack) {
      applyFlashBack(flashPendingBack);
    }
    flashCard.classList.toggle('flipped');
  }
  function stepFlashcard(delta) {
    if (flashDeck.length === 0) return;
    flashIdx = (flashIdx + delta + flashDeck.length) % flashDeck.length;
    renderFlashcard();
  }

  flashScene.addEventListener('click', flipFlashcard);
  document.getElementById('flashFlipBtn').addEventListener('click', flipFlashcard);
  document.getElementById('flashPrevBtn').addEventListener('click', () => stepFlashcard(-1));
  document.getElementById('flashNextBtn').addEventListener('click', () => stepFlashcard(1));
  document.getElementById('flashShuffleBtn').addEventListener('click', () => buildFlashDeck(true));

  // =========================================================================
  // LEARNING 3: INTERACTIVE 3D GLOBE (100% OFFLINE 1:10m SHARED-ARC SPHERE)
  // =========================================================================
  const globeCanvas = document.getElementById('globeCanvas');
  const globeStageCard = document.getElementById('globeStageCard');
  const globeInfoCard = document.getElementById('globeInfoCard');
  const globeSearchInput = document.getElementById('globeSearchInput');
  const globeJumpList = document.getElementById('globeJumpList');
  const gCtx = globeCanvas.getContext('2d');

  const DEG = Math.PI / 180;
  const globeState = {
    lon: 20,       // degrees
    lat: 15,       // degrees
    targetLon: null,
    targetLat: null,
    zoom: 1.0,
    autoSpin: false,
    selectedKey: null,
    hoverKey: null,
    rafId: null,
    width: 600,
    height: 460
  };

  // Decode high-resolution 1:10m shared TopoJSON arcs ONCE into unit-sphere (x,y,z) + (lon,lat)
  const GLOBE_ITEMS = [];
  const GLOBE_BG = [];
  const globeByKey = Object.create(null);

  (function decodeGlobeTopo() {
    const rawArcs = GLOBE_TOPO.a;
    const arcLL = new Array(rawArcs.length);
    const arcXYZ = new Array(rawArcs.length);

    for (let i = 0; i < rawArcs.length; i++) {
      const a = rawArcs[i];
      const nPts = a.length >> 1;
      const ll = new Float32Array(nPts * 2);
      const xyz = new Float32Array(nPts * 3);
      let ix = 0, iy = 0;
      for (let j = 0; j < nPts; j++) {
        if (j === 0) { ix = a[0]; iy = a[1]; }
        else { ix += a[j * 2]; iy += a[j * 2 + 1]; }
        const lon = ix * 0.01;
        const lat = iy * 0.01;
        ll[j * 2] = lon;
        ll[j * 2 + 1] = lat;
        const lam = lon * DEG;
        const phi = lat * DEG;
        const cosP = Math.cos(phi);
        xyz[j * 3] = cosP * Math.sin(lam);
        xyz[j * 3 + 1] = Math.sin(phi);
        xyz[j * 3 + 2] = cosP * Math.cos(lam);
      }
      arcLL[i] = ll;
      arcXYZ[i] = xyz;
    }

    function stitchRing(arcIndices) {
      let totalPts = 0;
      for (let k = 0; k < arcIndices.length; k++) {
        const ai = arcIndices[k];
        const idx = ai < 0 ? ~ai : ai;
        const cnt = arcLL[idx].length >> 1;
        totalPts += (k === 0 ? cnt : cnt - 1);
      }
      const ll = new Float32Array(totalPts * 2);
      const xyz = new Float32Array(totalPts * 3);
      let outIdx = 0;
      for (let k = 0; k < arcIndices.length; k++) {
        const ai = arcIndices[k];
        const rev = ai < 0;
        const idx = rev ? ~ai : ai;
        const sLL = arcLL[idx];
        const sXYZ = arcXYZ[idx];
        const cnt = sLL.length >> 1;
        const start = (k === 0 ? 0 : 1);
        for (let j = start; j < cnt; j++) {
          const src = rev ? (cnt - 1 - j) : j;
          ll[outIdx * 2] = sLL[src * 2];
          ll[outIdx * 2 + 1] = sLL[src * 2 + 1];
          xyz[outIdx * 3] = sXYZ[src * 3];
          xyz[outIdx * 3 + 1] = sXYZ[src * 3 + 1];
          xyz[outIdx * 3 + 2] = sXYZ[src * 3 + 2];
          outIdx++;
        }
      }
      return { ll, xyz };
    }

    function buildPolys(polyList) {
      const polys = [];
      let minX = 180, maxX = -180, minY = 90, maxY = -90;
      for (let pi = 0; pi < polyList.length; pi++) {
        const ringList = polyList[pi];
        const rings = [];
        for (let ri = 0; ri < ringList.length; ri++) {
          const st = stitchRing(ringList[ri]);
          if (st.ll.length >= 6) {
            rings.push(st);
            if (ri === 0) {
              for (let j = 0; j < st.ll.length; j += 2) {
                const x = st.ll[j], y = st.ll[j + 1];
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
        }
        if (rings.length) polys.push(rings);
      }
      return { polys, bb: [minX, maxX, minY, maxY] };
    }

    for (let i = 0; i < GLOBE_TOPO.i.length; i++) {
      const raw = GLOBE_TOPO.i[i];
      const built = buildPolys(raw.p);
      const lam = raw.x * DEG, phi = raw.y * DEG;
      const cosP = Math.cos(phi);
      const item = {
        k: raw.k,
        x: raw.x,
        y: raw.y,
        cx: cosP * Math.sin(lam),
        cy: Math.sin(phi),
        cz: cosP * Math.cos(lam),
        a: raw.a,
        t: raw.t,
        polys: built.polys,
        bb: built.bb
      };
      GLOBE_ITEMS.push(item);
      globeByKey[item.k] = item;
    }

    for (let i = 0; i < GLOBE_TOPO.b.length; i++) {
      const built = buildPolys([GLOBE_TOPO.b[i]]);
      if (built.polys.length) GLOBE_BG.push(built.polys[0]);
    }
  })();

  function resizeGlobe() {
    const rect = globeStageCard.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    globeState.width = Math.max(260, Math.floor(rect.width));
    globeState.height = Math.max(260, Math.floor(rect.height));
    globeCanvas.width = Math.floor(globeState.width * dpr);
    globeCanvas.height = Math.floor(globeState.height * dpr);
    gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function globeRadius() {
    return Math.min(globeState.width, globeState.height) * 0.43 * globeState.zoom;
  }

  function projectOrtho(lonDeg, latDeg, rotLonRad, rotLatRad, cx, cy, R) {
    const lam = lonDeg * DEG - rotLonRad;
    const phi = latDeg * DEG;
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);
    const cosRot = Math.cos(rotLatRad);
    const sinRot = Math.sin(rotLatRad);
    const x3 = cosPhi * Math.sin(lam);
    const y3 = cosRot * sinPhi - sinRot * cosPhi * Math.cos(lam);
    const z3 = sinRot * sinPhi + cosRot * cosPhi * Math.cos(lam);
    return [cx + x3 * R, cy - y3 * R, z3];
  }

  function unprojectOrtho(sx, sy) {
    const cx = globeState.width * 0.5;
    const cy = globeState.height * 0.5;
    const R = globeRadius();
    const nx = (sx - cx) / R;
    const ny = (cy - sy) / R;
    const rho = Math.hypot(nx, ny);
    if (rho > 1) return null;
    const rotLon = globeState.lon * DEG;
    const rotLat = globeState.lat * DEG;
    if (rho < 1e-6) return [globeState.lon, globeState.lat];
    const c = Math.asin(rho);
    const sinC = Math.sin(c);
    const cosC = Math.cos(c);
    const lat = Math.asin(cosC * Math.sin(rotLat) + (ny * sinC * Math.cos(rotLat)) / rho);
    const lon = rotLon + Math.atan2(nx * sinC, rho * Math.cos(rotLat) * cosC - ny * Math.sin(rotLat) * sinC);
    let lonDeg = lon / DEG;
    while (lonDeg > 180) lonDeg -= 360;
    while (lonDeg < -180) lonDeg += 360;
    return [lonDeg, lat / DEG];
  }

  function pointInRingLL(lon, lat, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const xi = ring[i], yi = ring[i + 1];
      const xj = ring[j], yj = ring[j + 1];
      if (Math.abs(xi - xj) > 180) continue;
      const intersect = ((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-12) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function pointInPolyRings(lon, lat, rings) {
    if (!pointInRingLL(lon, lat, rings[0].ll)) return false;
    for (let h = 1; h < rings.length; h++) {
      if (pointInRingLL(lon, lat, rings[h].ll)) return false;
    }
    return true;
  }

  function pickGlobeCountry(sx, sy) {
    const geo = unprojectOrtho(sx, sy);
    if (!geo) return null;
    const [lon, lat] = geo;
    const cx = globeState.width * 0.5;
    const cy = globeState.height * 0.5;
    const R = globeRadius();
    const rotLon = globeState.lon * DEG;
    const rotLat = globeState.lat * DEG;

    // 1. Check tiny microstates & island dots first (11px screen-space tap radius)
    let bestTiny = null, bestTinyDist = 11;
    for (let i = GLOBE_ITEMS.length - 1; i >= 0; i--) {
      const g = GLOBE_ITEMS[i];
      if (!g.t) continue;
      const [px, py, z3] = projectOrtho(g.x, g.y, rotLon, rotLat, cx, cy, R);
      if (z3 <= 0.05) continue;
      const d = Math.hypot(px - sx, py - sy);
      if (d < bestTinyDist) { bestTinyDist = d; bestTiny = g.k; }
    }
    if (bestTiny) return bestTiny;

    // 2. Exact point-in-polygon check (smallest area first so enclaves like Lesotho/San Marino win)
    for (let i = GLOBE_ITEMS.length - 1; i >= 0; i--) {
      const g = GLOBE_ITEMS[i];
      if (!g.polys.length) continue;
      const bb = g.bb;
      if (lat < bb[2] - 0.25 || lat > bb[3] + 0.25) continue;
      if ((bb[1] - bb[0] < 180) && (lon < bb[0] - 0.25 || lon > bb[1] + 0.25)) continue;
      for (let p = 0; p < g.polys.length; p++) {
        if (pointInPolyRings(lon, lat, g.polys[p])) return g.k;
      }
    }
    return null;
  }

  function traceRingsPath(rings, cosL, sinL, cosP, sinP, cx, cy, R) {
    let anyVisible = false;
    const limbR = R + 1.5;
    for (let ri = 0; ri < rings.length; ri++) {
      const xyz = rings[ri].xyz;
      const len = xyz.length;
      if (len < 9) continue;

      // Project first vertex
      let x1 = xyz[0] * cosL - xyz[2] * sinL;
      let z1 = xyz[0] * sinL + xyz[2] * cosL;
      let y2 = xyz[1] * cosP - z1 * sinP;
      let z2 = xyz[1] * sinP + z1 * cosP;

      let prevX = x1, prevY = y2, prevZ = z2;
      let sx, sy;
      if (z2 >= 0) {
        anyVisible = true;
        sx = cx + x1 * R;
        sy = cy - y2 * R;
      } else {
        const d = Math.hypot(x1, y2) || 1;
        sx = cx + (x1 / d) * limbR;
        sy = cy - (y2 / d) * limbR;
      }
      gCtx.moveTo(sx, sy);

      for (let j = 3; j < len; j += 3) {
        x1 = xyz[j] * cosL - xyz[j + 2] * sinL;
        z1 = xyz[j] * sinL + xyz[j + 2] * cosL;
        y2 = xyz[j + 1] * cosP - z1 * sinP;
        z2 = xyz[j + 1] * sinP + z1 * cosP;

        // If edge crosses the horizon (z = 0), insert exact horizon intersection on sphere limb
        if ((prevZ >= 0 && z2 < 0) || (prevZ < 0 && z2 >= 0)) {
          const t = prevZ / (prevZ - z2);
          const hx = prevX + (x1 - prevX) * t;
          const hy = prevY + (y2 - prevY) * t;
          const hd = Math.hypot(hx, hy) || 1;
          gCtx.lineTo(cx + (hx / hd) * limbR, cy - (hy / hd) * limbR);
        }

        if (z2 >= 0) {
          anyVisible = true;
          gCtx.lineTo(cx + x1 * R, cy - y2 * R);
        } else {
          const d = Math.hypot(x1, y2) || 1;
          gCtx.lineTo(cx + (x1 / d) * limbR, cy - (y2 / d) * limbR);
        }
        prevX = x1; prevY = y2; prevZ = z2;
      }
      gCtx.closePath();
    }
    return anyVisible;
  }

  function drawGlobe() {
    const w = globeState.width;
    const h = globeState.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const R = globeRadius();
    const rotLon = globeState.lon * DEG;
    const rotLat = globeState.lat * DEG;
    const cosL = Math.cos(rotLon), sinL = Math.sin(rotLon);
    const cosP = Math.cos(rotLat), sinP = Math.sin(rotLat);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    gCtx.clearRect(0, 0, w, h);

    // Subtle atmospheric outer glow
    const glow = gCtx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.12);
    glow.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(14, 165, 233, 0.22)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    gCtx.fillStyle = glow;
    gCtx.beginPath();
    gCtx.arc(cx, cy, R * 1.12, 0, Math.PI * 2);
    gCtx.fill();

    // Clip to sphere
    gCtx.save();
    gCtx.beginPath();
    gCtx.arc(cx, cy, R, 0, Math.PI * 2);
    gCtx.clip();

    // 3D Ocean gradient
    const oceanGrad = gCtx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.08, cx, cy, R);
    if (isDark) {
      oceanGrad.addColorStop(0, '#1e3a5f');
      oceanGrad.addColorStop(0.7, '#0f2340');
      oceanGrad.addColorStop(1, '#081326');
    } else {
      oceanGrad.addColorStop(0, '#bae6fd');
      oceanGrad.addColorStop(0.65, '#7dd3fc');
      oceanGrad.addColorStop(1, '#38bdf8');
    }
    gCtx.fillStyle = oceanGrad;
    gCtx.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Graticule lines (every 30 deg)
    gCtx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.13)' : 'rgba(15, 23, 42, 0.08)';
    gCtx.lineWidth = 0.75;
    for (let lat = -60; lat <= 60; lat += 30) {
      gCtx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 6) {
        const [px, py, z3] = projectOrtho(lon, lat, rotLon, rotLat, cx, cy, R);
        if (z3 >= 0) {
          if (!started) { gCtx.moveTo(px, py); started = true; }
          else gCtx.lineTo(px, py);
        } else { started = false; }
      }
      gCtx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      gCtx.beginPath();
      let started = false;
      for (let lat = -84; lat <= 84; lat += 6) {
        const [px, py, z3] = projectOrtho(lon, lat, rotLon, rotLat, cx, cy, R);
        if (z3 >= 0) {
          if (!started) { gCtx.moveTo(px, py); started = true; }
          else gCtx.lineTo(px, py);
        } else { started = false; }
      }
      gCtx.stroke();
    }

    gCtx.lineJoin = 'round';
    gCtx.lineCap = 'round';
    const baseStrokeW = Math.max(0.45, Math.min(0.95, 0.72 / Math.sqrt(globeState.zoom)));

    // 1. Background landmasses (Antarctica & unmapped territories)
    const bgFill = isDark ? '#324259' : '#dde4ed';
    const landStroke = isDark ? '#101b2d' : '#ffffff';
    gCtx.fillStyle = bgFill;
    gCtx.strokeStyle = landStroke;
    gCtx.lineWidth = baseStrokeW;
    for (let i = 0; i < GLOBE_BG.length; i++) {
      gCtx.beginPath();
      if (traceRingsPath(GLOBE_BG[i], cosL, sinL, cosP, sinP, cx, cy, R)) {
        gCtx.fill('evenodd');
        gCtx.stroke();
      }
    }

    // 2. Clickable country polygons (sorted largest-to-smallest so enclaves draw cleanly on top)
    const landFill = isDark ? '#425573' : '#cbd5e1';
    const landHover = isDark ? '#5a7499' : '#94a3b8';
    const landSel = '#22c55e';
    let selItem = null;

    for (let i = 0; i < GLOBE_ITEMS.length; i++) {
      const g = GLOBE_ITEMS[i];
      if (!g.polys.length) continue;
      if (g.k === globeState.selectedKey) selItem = g;

      // Fast centroid hemisphere cull for compact countries
      const z1 = g.cx * sinL + g.cz * cosL;
      const cz = g.cy * sinP + z1 * cosP;
      if (cz < -0.45 && (g.bb[1] - g.bb[0] < 38) && (g.bb[3] - g.bb[2] < 30)) continue;

      gCtx.beginPath();
      let anyVisible = false;
      for (let p = 0; p < g.polys.length; p++) {
        if (traceRingsPath(g.polys[p], cosL, sinL, cosP, sinP, cx, cy, R)) {
          anyVisible = true;
        }
      }
      if (!anyVisible) continue;

      gCtx.fillStyle = (g.k === globeState.selectedKey) ? landSel : (g.k === globeState.hoverKey ? landHover : landFill);
      gCtx.fill('evenodd');
      gCtx.strokeStyle = landStroke;
      gCtx.lineWidth = baseStrokeW;
      gCtx.stroke();
    }

    // Re-stroke selected country on top for crisp highlight edge
    if (selItem && selItem.polys.length) {
      gCtx.beginPath();
      let vis = false;
      for (let p = 0; p < selItem.polys.length; p++) {
        if (traceRingsPath(selItem.polys[p], cosL, sinL, cosP, sinP, cx, cy, R)) vis = true;
      }
      if (vis) {
        gCtx.strokeStyle = isDark ? '#bbf7d0' : '#14532d';
        gCtx.lineWidth = Math.max(1.1, baseStrokeW * 1.7);
        gCtx.stroke();
      }
    }

    // 3. Clickable dots for tiny islands & microstates
    for (let i = 0; i < GLOBE_ITEMS.length; i++) {
      const g = GLOBE_ITEMS[i];
      if (!g.t) continue;
      const z1 = g.cx * sinL + g.cz * cosL;
      const z2 = g.cy * sinP + z1 * cosP;
      if (z2 <= 0.08) continue;
      const x1 = g.cx * cosL - g.cz * sinL;
      const y2 = g.cy * cosP - z1 * sinP;
      const px = cx + x1 * R;
      const py = cy - y2 * R;
      const sel = (g.k === globeState.selectedKey);
      const hov = (g.k === globeState.hoverKey);
      gCtx.beginPath();
      gCtx.arc(px, py, sel ? 5.2 : (hov ? 4.4 : 3.0), 0, Math.PI * 2);
      gCtx.fillStyle = sel ? '#22c55e' : (hov ? landHover : landFill);
      gCtx.fill();
      gCtx.strokeStyle = isDark ? '#0f172a' : '#ffffff';
      gCtx.lineWidth = 1.0;
      gCtx.stroke();
    }

    // Subtle 3D rim shading
    const rim = gCtx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.65, cx, cy, R);
    rim.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    rim.addColorStop(0.85, 'rgba(0, 0, 0, 0)');
    rim.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
    gCtx.fillStyle = rim;
    gCtx.fillRect(cx - R, cy - R, R * 2, R * 2);
    gCtx.restore();

    // Crisp sphere outline
    gCtx.beginPath();
    gCtx.arc(cx, cy, R, 0, Math.PI * 2);
    gCtx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.16)';
    gCtx.lineWidth = 1.2;
    gCtx.stroke();
  }

  function showGlobeInfo(key) {
    const it = quizByKey[key];
    if (!it) return;
    globeState.selectedKey = key;
    globeInfoCard.innerHTML =
      '<div class="globe-info-flag"><img' + (it.k === '524' ? ' class="flag-nonrect"' : '') + ' src="' + it.f + '" alt="' + it.n + '"></div>' +
      '<div class="globe-info-name">' + it.n + '</div>' +
      '<div class="globe-info-cap">Capital: <strong>' + it.p + '</strong></div>' +
      '<span class="dir-tag' + (it.c ? '' : ' terr') + '">' + it.g + (it.c ? ' • Country' : ' • Territory') + '</span>';
    playCorrectSound();
  }

  function spinGlobeTo(key) {
    const g = globeByKey[key];
    if (!g) return;
    globeState.autoSpin = false;
    globeState.targetLon = g.x;
    globeState.targetLat = Math.max(-75, Math.min(75, g.y));
    showGlobeInfo(key);
  }

  function stopGlobeLoop() {
    if (globeState.rafId) { cancelAnimationFrame(globeState.rafId); globeState.rafId = null; }
  }

  function startGlobeView() {
    resizeGlobe();
    stopGlobeLoop();
    function loop() {
      if (app.view !== 'globe') return;
      if (globeState.targetLon !== null) {
        let dLon = globeState.targetLon - globeState.lon;
        while (dLon > 180) dLon -= 360;
        while (dLon < -180) dLon += 360;
        const dLat = globeState.targetLat - globeState.lat;
        globeState.lon += dLon * 0.14;
        globeState.lat += dLat * 0.14;
        if (Math.abs(dLon) < 0.25 && Math.abs(dLat) < 0.25) {
          globeState.lon = globeState.targetLon;
          globeState.lat = globeState.targetLat;
          globeState.targetLon = null;
          globeState.targetLat = null;
        }
      } else if (globeState.autoSpin && !gDrag.active) {
        globeState.lon = ((globeState.lon + 0.22 + 180) % 360) - 180;
      }
      drawGlobe();
      globeState.rafId = requestAnimationFrame(loop);
    }
    globeState.rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => { if (app.view === 'globe') resizeGlobe(); });

  const gDrag = { active: false, moved: false, sx: 0, sy: 0, startLon: 0, startLat: 0 };
  const gPointers = new Map();
  let gPinchStartDist = 0;
  let gPinchStartZoom = 1.0;

  globeCanvas.addEventListener('pointerdown', (e) => {
    globeState.targetLon = null;
    globeState.targetLat = null;
    gPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    globeCanvas.setPointerCapture(e.pointerId);
    if (gPointers.size === 2) {
      const pts = Array.from(gPointers.values());
      gPinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      gPinchStartZoom = globeState.zoom;
      gDrag.active = false;
      gDrag.moved = true;
      return;
    }
    gDrag.active = true;
    gDrag.moved = false;
    gDrag.sx = e.clientX;
    gDrag.sy = e.clientY;
    gDrag.startLon = globeState.lon;
    gDrag.startLat = globeState.lat;
    globeCanvas.classList.add('dragging');
  });
  globeCanvas.addEventListener('pointermove', (e) => {
    if (gPointers.has(e.pointerId)) {
      gPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (gPointers.size === 2) {
      const pts = Array.from(gPointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      globeState.zoom = Math.max(0.75, Math.min(7.0, gPinchStartZoom * (dist / gPinchStartDist)));
      return;
    }
    const rect = globeCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (gDrag.active) {
      const dx = e.clientX - gDrag.sx;
      const dy = e.clientY - gDrag.sy;
      if (Math.hypot(dx, dy) > 4) gDrag.moved = true;
      const sens = 0.34 / globeState.zoom;
      globeState.lon = ((gDrag.startLon - dx * sens + 180) % 360 + 360) % 360 - 180;
      globeState.lat = Math.max(-80, Math.min(80, gDrag.startLat + dy * sens));
      return;
    }
    globeState.hoverKey = pickGlobeCountry(x, y);
    globeCanvas.style.cursor = globeState.hoverKey ? 'pointer' : 'grab';
  });
  function endGlobePointer(e) {
    const rect = globeCanvas.getBoundingClientRect();
    const wasClick = gDrag.active && !gDrag.moved && gPointers.size <= 1;
    gPointers.delete(e.pointerId);
    gDrag.active = false;
    globeCanvas.classList.remove('dragging');
    try { globeCanvas.releasePointerCapture(e.pointerId); } catch (err) {}
    if (wasClick) {
      const hit = pickGlobeCountry(e.clientX - rect.left, e.clientY - rect.top);
      if (hit) showGlobeInfo(hit);
    }
  }
  globeCanvas.addEventListener('pointerup', endGlobePointer);
  globeCanvas.addEventListener('pointercancel', endGlobePointer);

  globeCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.14 : (1 / 1.14);
    globeState.zoom = Math.max(0.75, Math.min(7.0, globeState.zoom * factor));
  }, { passive: false });

  document.getElementById('globeZoomInBtn').addEventListener('click', () => {
    globeState.zoom = Math.min(7.0, globeState.zoom * 1.28);
  });
  document.getElementById('globeZoomOutBtn').addEventListener('click', () => {
    globeState.zoom = Math.max(0.75, globeState.zoom / 1.28);
  });
  document.getElementById('globeSpinBtn').addEventListener('click', () => {
    globeState.autoSpin = !globeState.autoSpin;
  });
  document.getElementById('globeResetBtn').addEventListener('click', () => {
    globeState.lon = 20; globeState.lat = 15; globeState.zoom = 1.0; globeState.autoSpin = false;
  });

  globeSearchInput.addEventListener('input', () => {
    const q = normalizeFull(globeSearchInput.value || '');
    if (!q) { globeJumpList.classList.add('hidden'); return; }
    const matches = GLOBE_ITEMS
      .map(g => quizByKey[g.k])
      .filter(it => it && (normalizeFull(it.n).includes(q) || normalizeFull(it.p).includes(q)))
      .slice(0, 8);
    if (!matches.length) { globeJumpList.classList.add('hidden'); return; }
    globeJumpList.innerHTML = matches.map(it =>
      '<div class="country-item" data-globe-key="' + it.k + '"><span class="ci-left"><span class="ci-flag">' + renderFlagHtml(it.f, true) + '</span><span class="ci-name">' + it.n + '</span></span><span class="ci-meta">' + it.p + '</span></div>'
    ).join('');
    globeJumpList.classList.remove('hidden');
  });
  globeJumpList.addEventListener('click', (e) => {
    const row = e.target.closest('[data-globe-key]');
    if (!row) return;
    spinGlobeTo(row.dataset.globeKey);
    globeSearchInput.value = '';
    globeJumpList.classList.add('hidden');
  });


  // =========================================================================
  // GEO HELPERS: Haversine Distance & Compass Bearing (from GLOBE_ITEMS centroids)
  // =========================================================================
  const centroidLL = Object.create(null);
  function computeGeoCentroids() {
    if (typeof GLOBE_ITEMS === 'undefined') return;
    GLOBE_ITEMS.forEach(g => {
      if (g.c && g.c.length >= 2) {
        centroidLL[g.k] = { lon: g.c[0], lat: g.c[1] };
      }
    });
  }
  function haversineAndBearing(kFrom, kTo) {
    const a = centroidLL[kFrom];
    const b = centroidLL[kTo];
    if (!a || !b) return null;
    const R = 6371;
    const toRad = d => d * Math.PI / 180;
    const lat1 = toRad(a.lat), lat2 = toRad(b.lat);
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    const km = Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    const brng = ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const dir = dirs[Math.round(brng / 45) % 8];
    return { km, dir };
  }

  // Reusable SVG pan/zoom/pinch controller for Pin It, Daily Map, and Mastery Map
  function attachSvgPanZoom(svgEl, vpGroup, stateView, onTapCountry, onHoverCountry, dotMap, pathMap) {
    const ptrs = new Map();
    let dragging = false;
    let pinch = null;
    let startPt = null;
    let movedDist = 0;

    function applyV() {
      vpGroup.setAttribute('transform', 'translate(' + stateView.x + ',' + stateView.y + ') scale(' + stateView.k + ')');
      updateMicroDotsForZoom(dotMap, pathMap, stateView.k);
    }
    function clampV() {
      const minX = 1000 * (1 - stateView.k);
      const minY = 510 * (1 - stateView.k);
      stateView.x = Math.min(0, Math.max(minX, stateView.x));
      stateView.y = Math.min(0, Math.max(minY, stateView.y));
    }
    function clientToSvg(cx, cy) {
      const r = svgEl.getBoundingClientRect();
      const sf = Math.min(r.width / 1000, r.height / 510) || 1;
      return {
        x: (cx - r.left - (r.width - 1000 * sf) / 2) / sf,
        y: (cy - r.top - (r.height - 510 * sf) / 2) / sf,
        sf
      };
    }
    function zoomAtPt(factor, cx, cy) {
      const pt = clientToSvg(cx, cy);
      const nk = Math.max(1, Math.min(12, stateView.k * factor));
      const ratio = nk / stateView.k;
      stateView.x = pt.x - (pt.x - stateView.x) * ratio;
      stateView.y = pt.y - (pt.y - stateView.y) * ratio;
      stateView.k = nk;
      if (nk === 1) { stateView.x = 0; stateView.y = 0; } else clampV();
      applyV();
    }
    function setReg(regKey) {
      const rv = REGION_VIEWS[regKey] || REGION_VIEWS.world;
      stateView.x = rv[0]; stateView.y = rv[1]; stateView.k = rv[2];
      applyV();
    }

    svgEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoomAtPt(e.deltaY < 0 ? 1.18 : (1 / 1.18), e.clientX, e.clientY);
    }, { passive: false });

    svgEl.addEventListener('pointerdown', (e) => {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { svgEl.setPointerCapture(e.pointerId); } catch (err) {}
      if (ptrs.size === 2) {
        const pts = Array.from(ptrs.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        const mid = clientToSvg((pts[0].x + pts[1].x) * 0.5, (pts[0].y + pts[1].y) * 0.5);
        pinch = { dist, startK: stateView.k, startX: stateView.x, startY: stateView.y, midX: mid.x, midY: mid.y };
        dragging = false;
        movedDist = 999;
        return;
      }
      if (ptrs.size === 1) {
        dragging = true;
        pinch = null;
        movedDist = 0;
        startPt = { x: e.clientX, y: e.clientY, vx: stateView.x, vy: stateView.y };
        svgEl.classList.add('dragging');
      }
    });
    svgEl.addEventListener('pointermove', (e) => {
      if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2 && pinch) {
        const pts = Array.from(ptrs.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        const curMid = clientToSvg((pts[0].x + pts[1].x) * 0.5, (pts[0].y + pts[1].y) * 0.5);
        const nk = Math.max(1, Math.min(12, pinch.startK * (dist / pinch.dist)));
        const ratio = nk / pinch.startK;
        stateView.x = curMid.x - (pinch.midX - pinch.startX) * ratio;
        stateView.y = curMid.y - (pinch.midY - pinch.startY) * ratio;
        stateView.k = nk;
        if (nk === 1) { stateView.x = 0; stateView.y = 0; } else clampV();
        applyV();
        return;
      }
      if (dragging && ptrs.size === 1 && startPt) {
        const dx = e.clientX - startPt.x;
        const dy = e.clientY - startPt.y;
        movedDist = Math.max(movedDist, Math.hypot(dx, dy));
        if (movedDist > 4) {
          const r = svgEl.getBoundingClientRect();
          const sf = Math.min(r.width / 1000, r.height / 510) || 1;
          stateView.x = startPt.vx + dx / sf;
          stateView.y = startPt.vy + dy / sf;
          clampV();
          applyV();
        }
        return;
      }
      if (onHoverCountry) {
        const t = e.target.closest('[data-id]');
        onHoverCountry(t ? t.getAttribute('data-id') : null, e);
      }
    });
    function endPtr(e) {
      const wasTap = dragging && movedDist < 7 && ptrs.size === 1;
      ptrs.delete(e.pointerId);
      try { svgEl.releasePointerCapture(e.pointerId); } catch (err) {}
      if (ptrs.size === 0) {
        dragging = false;
        pinch = null;
        svgEl.classList.remove('dragging');
      }
      if (wasTap && onTapCountry) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const target = el ? el.closest('[data-id]') : null;
        if (target && svgEl.contains(target)) {
          onTapCountry(target.getAttribute('data-id'));
        }
      }
    }
    svgEl.addEventListener('pointerup', endPtr);
    svgEl.addEventListener('pointercancel', endPtr);
    svgEl.addEventListener('pointerleave', () => {
      if (ptrs.size === 0) {
        dragging = false;
        svgEl.classList.remove('dragging');
        if (onHoverCountry) onHoverCountry(null, null);
      }
    });
    return { applyV, zoomAtPt, setReg };
  }

  function populateWorldSvg(bgEl, cLayer, mLayer, pathMap, dotMap) {
    bgEl.setAttribute('d', BG_PATH);
    const pFrag = document.createDocumentFragment();
    const mFrag = document.createDocumentFragment();
    COUNTRIES.forEach(c => {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', c.d);
      p.setAttribute('class', 'country-path');
      p.setAttribute('data-id', c.id);
      pFrag.appendChild(p);
      pathMap[c.id] = p;
      if (c.t) {
        const dot = document.createElementNS(SVG_NS, 'circle');
        dot.setAttribute('cx', c.x);
        dot.setAttribute('cy', c.y);
        dot.setAttribute('r', '2.8');
        dot.setAttribute('class', 'micro-dot');
        dot.setAttribute('data-id', c.id);
        mFrag.appendChild(dot);
        dotMap[c.id] = dot;
      }
    });
    cLayer.appendChild(pFrag);
    mLayer.appendChild(mFrag);
  }

  // =========================================================================
  // GAME 5: PIN IT (CLICK THE MAP)
  // =========================================================================
  const pinPathEls = Object.create(null);
  const pinDotEls = Object.create(null);
  let pinMapInited = false;
  let pinPanZoom = null;

  const pinState = {
    promptType: 'name', // 'name' | 'flag' | 'capital'
    continent: 'All',
    suddenDeath: false,
    customKeys: null,
    challenge: null,
    roundSeed: 0,
    queue: [],
    answered: [],
    total: MAP_TOTAL,
    status: 'idle',
    elapsedMs: 0,
    lastTick: 0,
    rafId: null,
    streak: 0,
    bestStreak: 0,
    view: { x: 0, y: 0, k: 1 }
  };

  function initPinMapOnce() {
    if (pinMapInited) return;
    pinMapInited = true;
    populateWorldSvg(
      document.getElementById('pinBgLandPath'),
      document.getElementById('pinCountriesLayer'),
      document.getElementById('pinMicroLayer'),
      pinPathEls,
      pinDotEls
    );
    const pinSvg = document.getElementById('pinSvg');
    pinPanZoom = attachSvgPanZoom(
      pinSvg,
      document.getElementById('pinViewportGroup'),
      pinState.view,
      handlePinTap,
      null,
      pinDotEls,
      pinPathEls
    );
    document.getElementById('pinRegionBar').addEventListener('click', (e) => {
      const btn = e.target.closest('.region-btn');
      if (!btn) return;
      document.querySelectorAll('#pinRegionBar .region-btn').forEach(b => b.classList.toggle('active', b === btn));
      pinPanZoom.setReg(btn.dataset.region);
    });
    document.getElementById('pinZoomInBtn').addEventListener('click', () => {
      const r = pinSvg.getBoundingClientRect();
      pinPanZoom.zoomAtPt(1.35, r.left + r.width / 2, r.top + r.height / 2);
    });
    document.getElementById('pinZoomOutBtn').addEventListener('click', () => {
      const r = pinSvg.getBoundingClientRect();
      pinPanZoom.zoomAtPt(1 / 1.35, r.left + r.width / 2, r.top + r.height / 2);
    });
    document.getElementById('pinZoomResetBtn').addEventListener('click', () => {
      document.querySelectorAll('#pinRegionBar .region-btn').forEach(b => b.classList.toggle('active', b.dataset.region === 'world'));
      pinPanZoom.setReg('world');
    });
  }

  function startPinTimer() {
    if (pinState.status === 'running') return;
    pinState.status = 'running';
    pinState.lastTick = performance.now();
    pauseBtn.textContent = 'Pause';
    pauseBtn.disabled = false;
    document.getElementById('pinPauseOverlay').classList.remove('visible');
    if (pinState.rafId) cancelAnimationFrame(pinState.rafId);
    function tick(now) {
      if (pinState.status !== 'running' || app.view !== 'pinit') return;
      pinState.elapsedMs += (now - pinState.lastTick);
      pinState.lastTick = now;
      timerDisplay.textContent = formatTime(pinState.elapsedMs);
      pinState.rafId = requestAnimationFrame(tick);
    }
    pinState.rafId = requestAnimationFrame(tick);
  }

  function togglePinPause() {
    if (pinState.status === 'running') {
      if (pinState.rafId) { cancelAnimationFrame(pinState.rafId); pinState.rafId = null; }
      pinState.status = 'paused';
      pauseBtn.textContent = 'Resume';
      document.getElementById('pinPauseOverlay').classList.add('visible');
    } else if (pinState.status === 'paused') {
      startPinTimer();
    }
  }

  function setPinFeedback(text, kind) {
    const el = document.getElementById('pinFeedback');
    el.textContent = text;
    el.className = 'feedback-chip' + (kind ? ' ' + kind : '');
  }

  function renderPinPrompt() {
    const rem = pinState.queue.length;
    const done = pinState.answered.length;
    if (app.view === 'pinit') scoreDisplay.textContent = done + ' / ' + pinState.total;
    document.getElementById('pinProgressFill').style.width = (pinState.total ? ((done / pinState.total) * 100).toFixed(2) : '0') + '%';
    const skipEl = document.getElementById('pinSkipBtn');
    skipEl.classList.toggle('hidden', pinState.suddenDeath);
    skipEl.disabled = rem <= 1 || pinState.status === 'won' || pinState.status === 'gaveup';

    const flagBox = document.getElementById('pinTargetFlag');
    const lbl = document.getElementById('pinTargetLabel');
    const nameEl = document.getElementById('pinTargetName');
    if (rem === 0) {
      flagBox.classList.add('hidden');
      lbl.textContent = 'Complete';
      nameEl.textContent = 'All located!';
      return;
    }
    const id = pinState.queue[0];
    const it = quizByKey[id];
    if (pinState.promptType === 'flag') {
      flagBox.classList.remove('hidden');
      flagBox.innerHTML = '<img src="' + it.f + '" alt="Flag">';
      lbl.textContent = 'Locate this flag on the map';
      nameEl.textContent = pinState.suddenDeath ? 'Sudden Death' : 'Tap the country';
    } else if (pinState.promptType === 'capital') {
      flagBox.classList.add('hidden');
      lbl.textContent = 'Locate the country with capital';
      nameEl.textContent = it.p;
    } else {
      flagBox.classList.add('hidden');
      lbl.textContent = 'Locate on the map';
      nameEl.textContent = it.n;
    }
  }

  function renderPinList() {
    const body = document.getElementById('pinListBody');
    const title = document.getElementById('pinListTitle');
    title.textContent = 'Located (' + pinState.answered.length + ')';
    if (!pinState.answered.length && pinState.status !== 'gaveup') {
      body.innerHTML = '<div class="empty-state"><strong>Ready to pin</strong>Tap the matching country on the map. Zoom or drag anytime.</div>';
      return;
    }
    let html = pinState.answered.map((a, idx) => {
      const it = quizByKey[a.id];
      const num = pinState.answered.length - idx;
      return '<div class="country-item"><span class="ci-left"><span class="ci-flag">' + renderFlagHtml(it.f, true) + '</span><span class="ci-name">' + it.n + '</span></span><span class="ci-meta">#' + num + ' &bull; ' + formatTime(a.elapsedMs) + '</span></div>';
    }).join('');
    if (pinState.status === 'gaveup' && pinState.queue.length) {
      html += '<div class="cont-group-title"><span>Missed (' + pinState.queue.length + ')</span></div>';
      html += pinState.queue.map(id => {
        const it = quizByKey[id];
        return '<div class="country-item"><span class="ci-left"><span class="ci-flag">' + renderFlagHtml(it.f, true) + '</span><span class="ci-name missed">' + it.n + '</span></span><span class="ci-meta">Missed</span></div>';
      }).join('');
    }
    body.innerHTML = html;
  }

  function handlePinTap(tappedId) {
    if (pinState.status === 'won' || pinState.status === 'gaveup' || pinState.status === 'paused') return;
    if (!pinState.queue.length) return;
    if (pinState.status === 'idle') startPinTimer();
    const targetId = pinState.queue[0];
    if (tappedId === targetId) {
      pinState.queue.shift();
      pinState.answered.unshift({ id: targetId, elapsedMs: pinState.elapsedMs });
      pinState.streak += 1;
      if (pinState.streak > pinState.bestStreak) pinState.bestStreak = pinState.streak;
      updateStreakUI(pinState.streak);
      recordMastery(targetId, true);
      if (pinPathEls[targetId]) pinPathEls[targetId].classList.add('guessed');
      if (pinDotEls[targetId]) pinDotEls[targetId].classList.add('guessed');
      setPinFeedback('✓ ' + byId[targetId].n, 'ok');
      playCorrectSound();
      renderPinPrompt();
      renderPinList();
      if (pinState.queue.length === 0) finishPinGame(true);
    } else {
      pinState.streak = 0;
      updateStreakUI(0);
      if (pinPathEls[tappedId]) {
        pinPathEls[tappedId].classList.add('pin-wrong');
        setTimeout(() => pinPathEls[tappedId].classList.remove('pin-wrong'), 450);
      }
      if (pinDotEls[tappedId]) {
        pinDotEls[tappedId].classList.add('pin-wrong');
        setTimeout(() => pinDotEls[tappedId].classList.remove('pin-wrong'), 450);
      }
      const hb = haversineAndBearing(tappedId, targetId);
      const hint = hb ? (' — ' + hb.km.toLocaleString() + ' km ' + hb.dir) : '';
      setPinFeedback('That is ' + byId[tappedId].n + hint, 'dup');
      playWrongSound();
      if (pinState.suddenDeath) {
        if (pinPathEls[targetId]) pinPathEls[targetId].classList.add('pin-reveal');
        if (pinDotEls[targetId]) pinDotEls[targetId].classList.add('pin-reveal');
        finishPinGame(false, targetId);
      }
    }
  }

  function finishPinGame(won, sdFailedId) {
    if (pinState.rafId) { cancelAnimationFrame(pinState.rafId); pinState.rafId = null; }
    pinState.status = won ? 'won' : 'gaveup';
    pauseBtn.disabled = true;
    giveUpBtn.disabled = true;
    const isStandard = !pinState.customKeys && !pinState.challenge && pinState.continent === 'All' && !pinState.suddenDeath;
    if (isStandard) {
      saveBest('pinit', 'countries', pinState.answered.length, MAP_TOTAL, pinState.elapsedMs);
    }
    const missedIds = sdFailedId ? [sdFailedId] : pinState.queue.slice();
    if (!won) {
      missedIds.forEach(id => {
        recordMastery(id, false);
        if (pinPathEls[id]) pinPathEls[id].classList.add('missed');
        if (pinDotEls[id]) pinDotEls[id].classList.add('missed');
      });
    } else {
      playWinSound();
    }
    const scoreTxt = pinState.answered.length + ' / ' + pinState.total;
    const timeTxt = formatTime(pinState.elapsedMs);
    const shareCount = pinState.challenge ? pinState.challenge.count : Math.min(20, pinState.total);
    showEndModalWithMissed({
      title: sdFailedId ? 'Sudden Death Over!' : (won ? 'Pin It Complete!' : 'Round Complete'),
      desc: sdFailedId
        ? ('Streak: ' + pinState.bestStreak + '. Target was ' + byId[sdFailedId].n + ' (highlighted in amber).')
        : (won ? ('You pinned all ' + pinState.total + ' countries!') : 'Missed countries are highlighted in red.'),
      reviewLabel: 'Inspect Map',
      scoreText: scoreTxt,
      timeText: timeTxt,
      bestStreak: pinState.bestStreak,
      missedKeys: missedIds,
      isCapital: false,
      onPracticeMissed: () => {
        endModal.classList.remove('visible');
        pinState.customKeys = missedIds.slice();
        pinState.challenge = null;
        pinState.suddenDeath = false;
        document.querySelectorAll('#pinModeToggle .sd-btn').forEach(b => b.classList.toggle('active', b.dataset.sd === '0'));
        resetPinGame();
      },
      onChallenge: () => {
        const url = buildChallengeUrl('pinit', pinState.continent, 'countries', shareCount, pinState.roundSeed || 12345, scoreTxt + ' in ' + timeTxt);
        copyTextSafe(url, 'Pin It challenge link copied!');
      }
    });
    renderPinList();
  }

  function resetPinGame() {
    initPinMapOnce();
    if (pinState.rafId) { cancelAnimationFrame(pinState.rafId); pinState.rafId = null; }
    let list = pinState.customKeys
      ? pinState.customKeys.filter(id => byId[id])
      : COUNTRIES.filter(c => pinState.continent === 'All' || c.c === pinState.continent).map(c => c.id);
    if (pinState.challenge) {
      pinState.roundSeed = pinState.challenge.seed;
      pinState.queue = seededShuffle(list, pinState.challenge.seed).slice(0, pinState.challenge.count);
    } else {
      pinState.roundSeed = Math.floor(Math.random() * 89999) + 10000;
      pinState.queue = seededShuffle(list, pinState.roundSeed);
    }
    pinState.answered = [];
    pinState.total = pinState.queue.length;
    pinState.status = 'idle';
    pinState.elapsedMs = 0;
    pinState.streak = 0;
    pinState.bestStreak = 0;
    updateStreakUI(0);

    for (const id in pinPathEls) pinPathEls[id].classList.remove('guessed', 'missed', 'pin-wrong', 'pin-reveal');
    for (const id in pinDotEls) pinDotEls[id].classList.remove('guessed', 'missed', 'pin-wrong', 'pin-reveal');

    const reg = (pinState.continent !== 'All' && REGION_VIEWS[pinState.continent]) ? pinState.continent : 'world';
    pinPanZoom.setReg(reg);
    document.querySelectorAll('#pinRegionBar .region-btn').forEach(b => b.classList.toggle('active', b.dataset.region === reg));

    const cBan = document.getElementById('pinChallengeBanner');
    if (pinState.challenge) {
      cBan.classList.remove('hidden');
      document.getElementById('pinChallengeText').innerHTML = '<strong>Friend Challenge:</strong> Pin ' + pinState.total + ' countries' + (pinState.challenge.targetText ? (' &bull; Beat ' + pinState.challenge.targetText) : '');
    } else {
      cBan.classList.add('hidden');
    }
    const pBan = document.getElementById('pinPracticeBanner');
    if (pinState.customKeys) {
      pBan.classList.remove('hidden');
      document.getElementById('pinPracticeText').textContent = 'Practicing ' + pinState.total + ' targeted countries';
    } else {
      pBan.classList.add('hidden');
    }

    timerDisplay.classList.remove('untimed');
    timerDisplay.textContent = '00:00.0';
    pauseBtn.textContent = 'Pause';
    pauseBtn.disabled = true;
    giveUpBtn.disabled = false;
    document.getElementById('pinPauseOverlay').classList.remove('visible');
    setPinFeedback('Tap the country on the map', '');
    renderPinPrompt();
    renderPinList();
  }

  function openPinItGame(opts) {
    pinState.customKeys = (opts && opts.customKeys) ? opts.customKeys.slice() : null;
    pinState.challenge = (opts && opts.challenge) ? opts.challenge : null;
    if (opts && opts.continent) {
      pinState.continent = opts.continent;
      document.querySelectorAll('#pinContPills .cont-pill').forEach(b => b.classList.toggle('active', b.dataset.cont === opts.continent));
    }
    resetPinGame();
  }

  document.getElementById('pinPromptTypeToggle').addEventListener('click', (e) => {
    const btn = e.target.closest('.sd-btn');
    if (!btn) return;
    pinState.promptType = btn.dataset.ptype;
    document.querySelectorAll('#pinPromptTypeToggle .sd-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderPinPrompt();
  });
  document.getElementById('pinModeToggle').addEventListener('click', (e) => {
    const btn = e.target.closest('.sd-btn');
    if (!btn) return;
    const isSd = (btn.dataset.sd === '1');
    if (isSd === pinState.suddenDeath) return;
    pinState.suddenDeath = isSd;
    document.querySelectorAll('#pinModeToggle .sd-btn').forEach(b => b.classList.toggle('active', b === btn));
    resetPinGame();
  });
  document.getElementById('pinContPills').addEventListener('click', (e) => {
    const btn = e.target.closest('.cont-pill');
    if (!btn) return;
    pinState.continent = btn.dataset.cont;
    pinState.customKeys = null;
    pinState.challenge = null;
    document.querySelectorAll('#pinContPills .cont-pill').forEach(b => b.classList.toggle('active', b === btn));
    resetPinGame();
  });
  document.getElementById('pinSkipBtn').addEventListener('click', () => {
    if (pinState.suddenDeath || pinState.queue.length <= 1) return;
    if (pinState.status === 'idle') startPinTimer();
    pinState.queue.push(pinState.queue.shift());
    setPinFeedback('Moved to back of queue', '');
    renderPinPrompt();
  });
  document.getElementById('pinChallengeBtn').addEventListener('click', () => {
    const count = Math.min(20, pinState.total || 20);
    const seed = Math.floor(Math.random() * 89999) + 10000;
    const url = buildChallengeUrl('pinit', pinState.continent, 'countries', count, seed, '');
    copyTextSafe(url, 'Pin It challenge link copied!');
  });
  document.getElementById('pinExitChallengeBtn').addEventListener('click', () => {
    pinState.challenge = null;
    resetPinGame();
  });
  document.getElementById('pinExitPracticeBtn').addEventListener('click', () => {
    pinState.customKeys = null;
    resetPinGame();
  });

  // =========================================================================
  // GAME 6: DAILY CHALLENGE (10-QUESTION DETERMINISTIC ATLAS MIX)
  // =========================================================================
  const DAILY_STORE_KEY = 'world_geo_daily_v1';
  const dailyPathEls = Object.create(null);
  const dailyDotEls = Object.create(null);
  let dailyMapInited = false;
  let dailyPanZoom = null;

  const dailyState = {
    dateStr: '',
    dayNum: 1,
    questions: [], // { type: 'flag'|'capital'|'outline'|'pinit', key }
    results: [],   // { ok: boolean, key, type }
    idx: 0,
    locked: false,
    elapsedMs: 0,
    lastTick: 0,
    rafId: null,
    autoNextTimer: null,
    view: { x: 0, y: 0, k: 1 }
  };

  let dailyNextInterval = null;
  function formatCountdownHms(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function updateDailyNextCountdown() {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    const diff = nextMidnight - now;
    const hms = formatCountdownHms(diff);
    const hdrEl = document.getElementById('dailyNextTimer');
    const resClock = document.getElementById('dailyResultTimer');
    const resWrap = document.getElementById('dailyResultCountdown');
    const curMeta = getTodayMeta();
    const isNewDayReady = dailyState.dateStr && curMeta.dateStr !== dailyState.dateStr;

    if (isNewDayReady) {
      if (hdrEl) hdrEl.textContent = 'New Daily ready!';
      if (resClock) resClock.textContent = 'Play Now →';
      if (resWrap && !resWrap.classList.contains('ready')) {
        resWrap.classList.add('ready');
        const lbl = resWrap.querySelector('.drc-label');
        if (lbl) lbl.textContent = 'New Daily';
        resWrap.onclick = () => openDailyChallenge();
      }
      return;
    }

    if (hdrEl) hdrEl.textContent = 'Next in ' + hms;
    if (resClock) resClock.textContent = hms;
    if (resWrap && resWrap.classList.contains('ready')) {
      resWrap.classList.remove('ready');
      const lbl = resWrap.querySelector('.drc-label');
      if (lbl) lbl.textContent = 'Next Daily in';
      resWrap.onclick = null;
    }
  }
  function startDailyNextCountdown() {
    updateDailyNextCountdown();
    if (!dailyNextInterval) {
      dailyNextInterval = setInterval(updateDailyNextCountdown, 1000);
    }
  }

  function getTodayMeta() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = y + '-' + m + '-' + day;
    const epoch = new Date(2026, 0, 1);
    const dayNum = Math.max(1, Math.floor((new Date(y, d.getMonth(), d.getDate()) - epoch) / 86400000) + 1);
    const seed = y * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    return { dateStr, dayNum, seed };
  }
  function loadDailyStore() {
    try {
      return JSON.parse(localStorage.getItem(DAILY_STORE_KEY) || '{}');
    } catch (e) { return {}; }
  }
  function saveDailyStore(obj) {
    try { localStorage.setItem(DAILY_STORE_KEY, JSON.stringify(obj)); } catch (e) {}
    if (window.LANDLOCKED_CLOUD) window.LANDLOCKED_CLOUD.scheduleSync();
  }
  function getDailyHomeLabel() {
    const meta = getTodayMeta();
    const st = loadDailyStore();
    if (st.lastDate === meta.dateStr && st.lastResult) {
      return 'Done: <strong>' + st.lastResult.score + '/10</strong>';
    }
    return 'Daily <strong>#' + meta.dayNum + '</strong>';
  }

  function initDailyMapOnce() {
    if (dailyMapInited) return;
    dailyMapInited = true;
    populateWorldSvg(
      document.getElementById('dailyBgLandPath'),
      document.getElementById('dailyCountriesLayer'),
      document.getElementById('dailyMicroLayer'),
      dailyPathEls,
      dailyDotEls
    );
    dailyPanZoom = attachSvgPanZoom(
      document.getElementById('dailySvg'),
      document.getElementById('dailyViewportGroup'),
      dailyState.view,
      handleDailyMapTap,
      null,
      dailyDotEls,
      dailyPathEls
    );
    document.getElementById('dailyRegionBar').addEventListener('click', (e) => {
      const btn = e.target.closest('.region-btn');
      if (!btn) return;
      document.querySelectorAll('#dailyRegionBar .region-btn').forEach(b => b.classList.toggle('active', b === btn));
      dailyPanZoom.setReg(btn.dataset.region);
    });
  }

  function startDailyTimer() {
    dailyState.lastTick = performance.now();
    if (dailyState.rafId) cancelAnimationFrame(dailyState.rafId);
    function tick(now) {
      if (app.view !== 'daily' || dailyState.idx >= dailyState.questions.length) return;
      dailyState.elapsedMs += (now - dailyState.lastTick);
      dailyState.lastTick = now;
      timerDisplay.textContent = formatTime(dailyState.elapsedMs);
      dailyState.rafId = requestAnimationFrame(tick);
    }
    dailyState.rafId = requestAnimationFrame(tick);
  }

  function buildDailyQuestions(seed) {
    const unKeys = COUNTRIES.map(c => c.id);
    const picked = seededShuffle(unKeys, seed * 31 + 7).slice(0, 10);
    const types = ['flag', 'flag', 'flag', 'capital', 'capital', 'capital', 'outline', 'outline', 'pinit', 'pinit'];
    return picked.map((k, i) => ({ type: types[i], key: k }));
  }

  function renderDailyDots() {
    const dotsEl = document.getElementById('dailyDots');
    dotsEl.innerHTML = dailyState.questions.map((q, i) => {
      let cls = 'daily-dot';
      if (i < dailyState.results.length) cls += dailyState.results[i].ok ? ' ok' : ' miss';
      else if (i === dailyState.idx) cls += ' current';
      return '<span class="' + cls + '"></span>';
    }).join('');
  }

  function renderDailyQuestion() {
    renderDailyDots();
    const okCount = dailyState.results.filter(r => r.ok).length;
    scoreDisplay.textContent = okCount + ' / 10';
    const q = dailyState.questions[dailyState.idx];
    const it = quizByKey[q.key];
    dailyState.locked = false;

    const flagEl = document.getElementById('dailyFlagStage');
    const outEl = document.getElementById('dailyOutlineStage');
    const mapBox = document.getElementById('dailyMapBox');
    const pinPrompt = document.getElementById('dailyPinPrompt');
    const inpCard = document.getElementById('dailyInputCard');
    const inp = document.getElementById('dailyInput');
    const fb = document.getElementById('dailyFeedback');
    const rev = document.getElementById('dailyAnswerReveal');

    flagEl.classList.add('hidden');
    outEl.classList.add('hidden');
    mapBox.classList.add('hidden');
    pinPrompt.classList.add('hidden');
    if (dailyState.lastBanner) {
      rev.classList.remove('hidden');
      rev.className = 'feedback-chip ' + (dailyState.lastBanner.ok ? 'ok' : 'dup');
      rev.textContent = dailyState.lastBanner.text;
    } else {
      rev.classList.add('hidden');
    }
    document.getElementById('dailyPassBtn').classList.remove('hidden');
    document.getElementById('dailyNextBtn').classList.add('hidden');

    const labels = { flag: 'Flag', capital: 'Capital City', outline: 'Country Outline', pinit: 'Pin on Map' };
    document.getElementById('dailyKicker').textContent = 'Question ' + (dailyState.idx + 1) + ' of 10 • ' + labels[q.type];

    if (q.type === 'flag' || q.type === 'capital') {
      flagEl.classList.remove('hidden');
      flagEl.innerHTML = renderFlagHtml(it.f, false);
      inpCard.classList.remove('hidden');
      inp.disabled = false;
      inp.value = '';
      inp.placeholder = q.type === 'flag' ? 'Type the country name...' : ('Capital of ' + it.n + '...');
      fb.textContent = q.type === 'capital' ? ('Country: ' + it.n) : 'Type full country name';
      fb.className = 'feedback-chip';
      focusIfDesktop(inp);
    } else if (q.type === 'outline') {
      outEl.classList.remove('hidden');
      document.getElementById('dailyOutlinePath').setAttribute('d', it.o);
      inpCard.classList.remove('hidden');
      inp.disabled = false;
      inp.value = '';
      inp.placeholder = 'Identify this country outline...';
      fb.textContent = 'Type full country name';
      fb.className = 'feedback-chip';
      focusIfDesktop(inp);
    } else {
      initDailyMapOnce();
      mapBox.classList.remove('hidden');
      pinPrompt.classList.remove('hidden');
      pinPrompt.textContent = 'Pin ' + it.n;
      inpCard.classList.add('hidden');
      for (const id in dailyPathEls) dailyPathEls[id].classList.remove('guessed', 'missed', 'pin-wrong', 'pin-reveal');
      for (const id in dailyDotEls) dailyDotEls[id].classList.remove('guessed', 'missed', 'pin-wrong', 'pin-reveal');
      dailyPanZoom.setReg('world');
      document.querySelectorAll('#dailyRegionBar .region-btn').forEach(b => b.classList.toggle('active', b.dataset.region === 'world'));
    }
  }

  function resolveDailyQuestion(ok, extraNote) {
    if (dailyState.locked) return;
    dailyState.locked = true;
    const q = dailyState.questions[dailyState.idx];
    const it = quizByKey[q.key];
    dailyState.results.push({ ok, key: q.key, type: q.type });
    recordMastery(q.key, ok);
    if (ok) playCorrectSound();
    else playWrongSound();

    const ans = q.type === 'capital' ? (it.p + ' (' + it.n + ')') : it.n;
    dailyState.lastBanner = {
      ok,
      text: ok ? ('✓ ' + ans) : ('Missed · ' + ans + (extraNote ? (' (' + extraNote + ')') : ''))
    };
    renderDailyDots();
    scoreDisplay.textContent = dailyState.results.filter(r => r.ok).length + ' / 10';
    if (dailyState.autoNextTimer) { clearTimeout(dailyState.autoNextTimer); dailyState.autoNextTimer = null; }
    advanceDailyQuestion();
  }
  function advanceDailyQuestion() {
    if (dailyState.autoNextTimer) { clearTimeout(dailyState.autoNextTimer); dailyState.autoNextTimer = null; }
    dailyState.idx += 1;
    if (dailyState.idx >= dailyState.questions.length) finishDailyChallenge();
    else renderDailyQuestion();
  }

  function handleDailyMapTap(tappedId) {
    if (dailyState.locked || app.view !== 'daily') return;
    const q = dailyState.questions[dailyState.idx];
    if (!q || q.type !== 'pinit') return;
    if (tappedId === q.key) {
      if (dailyPathEls[q.key]) dailyPathEls[q.key].classList.add('guessed');
      if (dailyDotEls[q.key]) dailyDotEls[q.key].classList.add('guessed');
      resolveDailyQuestion(true);
    } else {
      if (dailyPathEls[tappedId]) dailyPathEls[tappedId].classList.add('pin-wrong');
      if (dailyDotEls[tappedId]) dailyDotEls[tappedId].classList.add('pin-wrong');
      if (dailyPathEls[q.key]) dailyPathEls[q.key].classList.add('pin-reveal');
      if (dailyDotEls[q.key]) dailyDotEls[q.key].classList.add('pin-reveal');
      resolveDailyQuestion(false, 'You tapped ' + byId[tappedId].n);
    }
  }

  function buildDailyShareText(resObj) {
    const emojis = resObj.results.map(r => r.ok ? '🟩' : '🟥');
    const line1 = '🌍 Landlocked Daily #' + resObj.dayNum + ' — ' + resObj.score + '/10 (' + formatTime(resObj.elapsedMs) + ')';
    const line2 = '🏁 ' + emojis.slice(0, 3).join('') + '  🏛️ ' + emojis.slice(3, 6).join('') + '  🗺️ ' + emojis.slice(6, 8).join('') + '  📍 ' + emojis.slice(8, 10).join('');
    const line3 = '🔥 Streak: ' + resObj.streak + (resObj.streak === 1 ? ' day' : ' days');
    return line1 + '\n' + line2 + '\n' + line3;
  }

  function showDailyResultCard(resObj) {
    if (dailyState.rafId) { cancelAnimationFrame(dailyState.rafId); dailyState.rafId = null; }
    document.getElementById('dailyPlayArea').classList.add('hidden');
    document.getElementById('dailyResultCard').classList.remove('hidden');
    const emojis = resObj.results.map(r => r.ok ? '🟩' : '🟥');
    document.getElementById('dailyEmojiGrid').innerHTML =
      '🏁 ' + emojis.slice(0, 3).join('') + ' &nbsp; 🏛️ ' + emojis.slice(3, 6).join('') + '<br>🗺️ ' + emojis.slice(6, 8).join('') + ' &nbsp; 📍 ' + emojis.slice(8, 10).join('');
    document.getElementById('dailyResScore').textContent = resObj.score + ' / 10';
    document.getElementById('dailyResTime').textContent = formatTime(resObj.elapsedMs);
    document.getElementById('dailyResStreak').textContent = resObj.streak + (resObj.streak === 1 ? ' day' : ' days');
    scoreDisplay.textContent = resObj.score + ' / 10';
    timerDisplay.textContent = formatTime(resObj.elapsedMs);

    const shareBtn = document.getElementById('dailyShareBtn');
    shareBtn.classList.toggle('hidden', !navigator.share);
    const shareText = buildDailyShareText(resObj);
    document.getElementById('dailyCopyBtn').onclick = () => copyTextSafe(shareText, 'Daily result card copied!');
    shareBtn.onclick = () => {
      if (navigator.share) navigator.share({ title: 'Landlocked Daily #' + resObj.dayNum, text: shareText }).catch(() => {});
    };

    const labels = { flag: 'Flag', capital: 'Capital', outline: 'Outline', pinit: 'Pin It' };
    document.getElementById('dailyReviewList').innerHTML = resObj.results.map((r, i) => {
      const it = quizByKey[r.key];
      const ans = r.type === 'capital' ? (it.p + ' (' + it.n + ')') : it.n;
      return '<div class="modal-missed-item"><div class="modal-missed-left">' + renderFlagHtml(it.f, true) + '<span>' + (i + 1) + '. ' + ans + '</span></div><span class="modal-missed-sub" style="color:' + (r.ok ? '#4ade80' : '#f87171') + ';">' + labels[r.type] + (r.ok ? ' ✓' : ' ✕') + '</span></div>';
    }).join('');
    if (window.LANDLOCKED_CLOUD) window.LANDLOCKED_CLOUD.renderDailyResultBoard(resObj);
  }

  function finishDailyChallenge() {
    const score = dailyState.results.filter(r => r.ok).length;
    const st = loadDailyStore();
    let streak = 1;
    if (st.lastDate && st.lastDate !== dailyState.dateStr) {
      const prevD = new Date(st.lastDate + 'T00:00:00');
      const curD = new Date(dailyState.dateStr + 'T00:00:00');
      const diffDays = Math.round((curD - prevD) / 86400000);
      if (diffDays === 1) streak = (st.streak || 0) + 1;
    } else if (st.lastDate === dailyState.dateStr) {
      streak = st.streak || 1;
    }
    const resObj = {
      dayNum: dailyState.dayNum,
      dateStr: dailyState.dateStr,
      score,
      elapsedMs: dailyState.elapsedMs,
      streak,
      results: dailyState.results
    };
    saveDailyStore({ lastDate: dailyState.dateStr, streak, lastResult: resObj });
    playWinSound();
    showDailyResultCard(resObj);
    if (window.LANDLOCKED_CLOUD) window.LANDLOCKED_CLOUD.onDailyFinished(resObj);
  }

  function openDailyChallenge() {
    const meta = getTodayMeta();
    dailyState.dateStr = meta.dateStr;
    dailyState.dayNum = meta.dayNum;
    document.getElementById('dailyNumBadge').textContent = 'Daily #' + meta.dayNum;
    document.getElementById('dailyDateLabel').textContent = meta.dateStr;
    startDailyNextCountdown();
    const st = loadDailyStore();
    const sBadge = document.getElementById('dailyStreakBadge');
    if (st.streak && st.streak > 0) {
      sBadge.classList.remove('hidden');
      sBadge.textContent = 'Streak: ' + st.streak + (st.streak === 1 ? ' day' : ' days');
    } else {
      sBadge.classList.add('hidden');
    }

    if (st.lastDate === meta.dateStr && st.lastResult) {
      dailyState.questions = buildDailyQuestions(meta.seed);
      dailyState.results = st.lastResult.results;
      dailyState.idx = 10;
      renderDailyDots();
      showDailyResultCard(st.lastResult);
      return;
    }

    dailyState.questions = buildDailyQuestions(meta.seed);
    dailyState.results = [];
    dailyState.idx = 0;
    dailyState.elapsedMs = 0;
    dailyState.started = false;
    dailyState.locked = true;
    document.getElementById('dailyPlayArea').classList.remove('hidden');
    document.getElementById('dailyResultCard').classList.add('hidden');
    document.getElementById('dailyStartBadge').textContent = 'Daily #' + meta.dayNum + ' · ' + meta.dateStr;
    document.getElementById('dailyStartOverlay').classList.remove('hidden');
    timerDisplay.classList.remove('untimed');
    timerDisplay.textContent = '00:00.0';
    renderDailyDots();
    scoreDisplay.textContent = '0 / 10';
    const dInp = document.getElementById('dailyInput');
    if (dInp) { dInp.value = ''; dInp.disabled = true; }
  }

  document.getElementById('dailyInput').addEventListener('input', () => {
    if (dailyState.locked || app.view !== 'daily') return;
    const q = dailyState.questions[dailyState.idx];
    if (!q || q.type === 'pinit') return;
    const it = quizByKey[q.key];
    const validSet = q.type === 'capital' ? it._capSet : it._nameSet;
    const raw = document.getElementById('dailyInput').value;
    if (validSet.has(normalizeFull(raw)) || validSet.has(normalizeText(raw))) {
      resolveDailyQuestion(true);
    }
  });
  document.getElementById('dailyInput').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (dailyState.locked) {
      document.getElementById('dailyNextBtn').click();
      return;
    }
    const q = dailyState.questions[dailyState.idx];
    if (!q || q.type === 'pinit') return;
    const inp = document.getElementById('dailyInput');
    const raw = inp.value.trim();
    if (!raw) return;
    const it = quizByKey[q.key];
    const validSet = q.type === 'capital' ? it._capSet : it._nameSet;
    if (isCloseTypo(normalizeFull(raw), validSet)) {
      const fb = document.getElementById('dailyFeedback');
      fb.textContent = 'Close! Check your spelling';
      fb.className = 'feedback-chip dup';
      playCloseSound();
      inp.classList.remove('shake-close');
      void inp.offsetWidth;
      inp.classList.add('shake-close');
      return;
    }
    resolveDailyQuestion(false);
  });
  document.getElementById('dailyStartBtn').addEventListener('click', () => {
    document.getElementById('dailyStartOverlay').classList.add('hidden');
    dailyState.started = true;
    dailyState.locked = false;
    dailyState.lastBanner = null;
    startDailyTimer();
    renderDailyQuestion();
  });
  document.getElementById('dailyPassBtn').addEventListener('click', () => resolveDailyQuestion(false));
  document.getElementById('dailyNextBtn').addEventListener('click', advanceDailyQuestion);
  document.getElementById('dailyHomeBtn').addEventListener('click', showHome);

  // =========================================================================
  // LEARNING 4: PERSONAL MASTERY 3D GLOBE (1:10m SHARED-ARC SPHERE)
  // =========================================================================
  const mGlobeCanvas = document.getElementById('masteryGlobeCanvas');
  const mGlobeStage = document.getElementById('masteryGlobeStageCard');
  const mGlobeTip = document.getElementById('masteryTooltip');
  const mSearchInput = document.getElementById('masterySearchInput');
  const mJumpList = document.getElementById('masteryJumpList');
  const mCtx = mGlobeCanvas.getContext('2d');
  let masteryGlobeInited = false;

  const mGlobeState = {
    lon: 20,
    lat: 15,
    targetLon: null,
    targetLat: null,
    zoom: 1.0,
    autoSpin: false,
    selectedKey: null,
    hoverKey: null,
    rafId: null,
    width: 600,
    height: 460
  };

  function resizeMasteryGlobe() {
    const rect = mGlobeStage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    mGlobeState.width = Math.max(260, Math.floor(rect.width));
    mGlobeState.height = Math.max(260, Math.floor(rect.height));
    mGlobeCanvas.width = Math.floor(mGlobeState.width * dpr);
    mGlobeCanvas.height = Math.floor(mGlobeState.height * dpr);
    mCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function mGlobeRadius() {
    return Math.min(mGlobeState.width, mGlobeState.height) * 0.43 * mGlobeState.zoom;
  }

  function unprojectMasteryOrtho(sx, sy) {
    const cx = mGlobeState.width * 0.5;
    const cy = mGlobeState.height * 0.5;
    const R = mGlobeRadius();
    const nx = (sx - cx) / R;
    const ny = (cy - sy) / R;
    const rho = Math.hypot(nx, ny);
    if (rho > 1) return null;
    const rotLon = mGlobeState.lon * DEG;
    const rotLat = mGlobeState.lat * DEG;
    if (rho < 1e-6) return [mGlobeState.lon, mGlobeState.lat];
    const c = Math.asin(rho);
    const sinC = Math.sin(c);
    const cosC = Math.cos(c);
    const lat = Math.asin(cosC * Math.sin(rotLat) + (ny * sinC * Math.cos(rotLat)) / rho);
    const lon = rotLon + Math.atan2(nx * sinC, rho * Math.cos(rotLat) * cosC - ny * Math.sin(rotLat) * sinC);
    let lonDeg = lon / DEG;
    while (lonDeg > 180) lonDeg -= 360;
    while (lonDeg < -180) lonDeg += 360;
    return [lonDeg, lat / DEG];
  }

  function pickMasteryGlobeCountry(sx, sy) {
    const geo = unprojectMasteryOrtho(sx, sy);
    if (!geo) return null;
    const [lon, lat] = geo;
    const cx = mGlobeState.width * 0.5;
    const cy = mGlobeState.height * 0.5;
    const R = mGlobeRadius();
    const rotLon = mGlobeState.lon * DEG;
    const rotLat = mGlobeState.lat * DEG;

    let bestTiny = null, bestTinyDist = 11;
    for (let i = GLOBE_ITEMS.length - 1; i >= 0; i--) {
      const g = GLOBE_ITEMS[i];
      if (!g.t) continue;
      const [px, py, z3] = projectOrtho(g.x, g.y, rotLon, rotLat, cx, cy, R);
      if (z3 <= 0.05) continue;
      const d = Math.hypot(px - sx, py - sy);
      if (d < bestTinyDist) { bestTinyDist = d; bestTiny = g.k; }
    }
    if (bestTiny) return bestTiny;

    for (let i = GLOBE_ITEMS.length - 1; i >= 0; i--) {
      const g = GLOBE_ITEMS[i];
      if (!g.polys.length) continue;
      const bb = g.bb;
      if (lat < bb[2] - 0.25 || lat > bb[3] + 0.25) continue;
      if ((bb[1] - bb[0] < 180) && (lon < bb[0] - 0.25 || lon > bb[1] + 0.25)) continue;
      for (let p = 0; p < g.polys.length; p++) {
        if (pointInPolyRings(lon, lat, g.polys[p])) return g.k;
      }
    }
    return null;
  }

  function traceMasteryRingsPath(rings, cosL, sinL, cosP, sinP, cx, cy, R) {
    let anyVisible = false;
    const limbR = R + 1.5;
    for (let ri = 0; ri < rings.length; ri++) {
      const xyz = rings[ri].xyz;
      const len = xyz.length;
      if (len < 9) continue;

      let x1 = xyz[0] * cosL - xyz[2] * sinL;
      let z1 = xyz[0] * sinL + xyz[2] * cosL;
      let y2 = xyz[1] * cosP - z1 * sinP;
      let z2 = xyz[1] * sinP + z1 * cosP;

      let prevX = x1, prevY = y2, prevZ = z2;
      let sx, sy;
      if (z2 >= 0) {
        anyVisible = true;
        sx = cx + x1 * R;
        sy = cy - y2 * R;
      } else {
        const d = Math.hypot(x1, y2) || 1;
        sx = cx + (x1 / d) * limbR;
        sy = cy - (y2 / d) * limbR;
      }
      mCtx.moveTo(sx, sy);

      for (let j = 3; j < len; j += 3) {
        x1 = xyz[j] * cosL - xyz[j + 2] * sinL;
        z1 = xyz[j] * sinL + xyz[j + 2] * cosL;
        y2 = xyz[j + 1] * cosP - z1 * sinP;
        z2 = xyz[j + 1] * sinP + z1 * cosP;

        if ((prevZ >= 0 && z2 < 0) || (prevZ < 0 && z2 >= 0)) {
          const t = prevZ / (prevZ - z2);
          const hx = prevX + (x1 - prevX) * t;
          const hy = prevY + (y2 - prevY) * t;
          const hd = Math.hypot(hx, hy) || 1;
          mCtx.lineTo(cx + (hx / hd) * limbR, cy - (hy / hd) * limbR);
        }

        if (z2 >= 0) {
          anyVisible = true;
          mCtx.lineTo(cx + x1 * R, cy - y2 * R);
        } else {
          const d = Math.hypot(x1, y2) || 1;
          mCtx.lineTo(cx + (x1 / d) * limbR, cy - (y2 / d) * limbR);
        }
        prevX = x1; prevY = y2; prevZ = z2;
      }
      mCtx.closePath();
    }
    return anyVisible;
  }

  function masteryFillFor(key, isHover) {
    const tier = getMasteryTier(key);
    if (tier === 'mastered') return isHover ? '#4ade80' : '#22c55e';
    if (tier === 'learning') return isHover ? '#fbbf24' : '#f59e0b';
    if (tier === 'weak') return isHover ? '#f87171' : '#ef4444';
    return isHover ? '#5a7499' : '#425573';
  }

  function drawMasteryGlobe() {
    const w = mGlobeState.width;
    const h = mGlobeState.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const R = mGlobeRadius();
    const rotLon = mGlobeState.lon * DEG;
    const rotLat = mGlobeState.lat * DEG;
    const cosL = Math.cos(rotLon), sinL = Math.sin(rotLon);
    const cosP = Math.cos(rotLat), sinP = Math.sin(rotLat);

    mCtx.clearRect(0, 0, w, h);

    // Subtle atmospheric outer glow
    const glow = mCtx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.12);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    mCtx.fillStyle = glow;
    mCtx.beginPath();
    mCtx.arc(cx, cy, R * 1.12, 0, Math.PI * 2);
    mCtx.fill();

    // Clip to sphere
    mCtx.save();
    mCtx.beginPath();
    mCtx.arc(cx, cy, R, 0, Math.PI * 2);
    mCtx.clip();

    // 3D Ocean gradient
    const oceanGrad = mCtx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.08, cx, cy, R);
    oceanGrad.addColorStop(0, '#1e3a5f');
    oceanGrad.addColorStop(0.7, '#0f2340');
    oceanGrad.addColorStop(1, '#081326');
    mCtx.fillStyle = oceanGrad;
    mCtx.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Graticule lines
    mCtx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
    mCtx.lineWidth = 0.75;
    for (let lat = -60; lat <= 60; lat += 30) {
      mCtx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 6) {
        const [px, py, z3] = projectOrtho(lon, lat, rotLon, rotLat, cx, cy, R);
        if (z3 >= 0) {
          if (!started) { mCtx.moveTo(px, py); started = true; }
          else mCtx.lineTo(px, py);
        } else { started = false; }
      }
      mCtx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      mCtx.beginPath();
      let started = false;
      for (let lat = -84; lat <= 84; lat += 6) {
        const [px, py, z3] = projectOrtho(lon, lat, rotLon, rotLat, cx, cy, R);
        if (z3 >= 0) {
          if (!started) { mCtx.moveTo(px, py); started = true; }
          else mCtx.lineTo(px, py);
        } else { started = false; }
      }
      mCtx.stroke();
    }

    mCtx.lineJoin = 'round';
    mCtx.lineCap = 'round';
    const baseStrokeW = Math.max(0.45, Math.min(0.95, 0.72 / Math.sqrt(mGlobeState.zoom)));

    // 1. Background landmasses
    mCtx.fillStyle = '#324259';
    mCtx.strokeStyle = '#101b2d';
    mCtx.lineWidth = baseStrokeW;
    for (let i = 0; i < GLOBE_BG.length; i++) {
      mCtx.beginPath();
      if (traceMasteryRingsPath(GLOBE_BG[i], cosL, sinL, cosP, sinP, cx, cy, R)) {
        mCtx.fill('evenodd');
        mCtx.stroke();
      }
    }

    // 2. Mastery-colored country polygons
    let selItem = null;
    for (let i = 0; i < GLOBE_ITEMS.length; i++) {
      const g = GLOBE_ITEMS[i];
      if (!g.polys.length) continue;
      if (g.k === mGlobeState.selectedKey) selItem = g;

      const z1 = g.cx * sinL + g.cz * cosL;
      const cz = g.cy * sinP + z1 * cosP;
      if (cz < -0.45 && (g.bb[1] - g.bb[0] < 38) && (g.bb[3] - g.bb[2] < 30)) continue;

      mCtx.beginPath();
      let anyVisible = false;
      for (let p = 0; p < g.polys.length; p++) {
        if (traceMasteryRingsPath(g.polys[p], cosL, sinL, cosP, sinP, cx, cy, R)) {
          anyVisible = true;
        }
      }
      if (!anyVisible) continue;

      mCtx.fillStyle = masteryFillFor(g.k, g.k === mGlobeState.hoverKey);
      mCtx.fill('evenodd');
      mCtx.strokeStyle = '#101b2d';
      mCtx.lineWidth = baseStrokeW;
      mCtx.stroke();
    }

    // Crisp highlight outline on selected country
    if (selItem && selItem.polys.length) {
      mCtx.beginPath();
      let vis = false;
      for (let p = 0; p < selItem.polys.length; p++) {
        if (traceMasteryRingsPath(selItem.polys[p], cosL, sinL, cosP, sinP, cx, cy, R)) vis = true;
      }
      if (vis) {
        mCtx.strokeStyle = '#f8fafc';
        mCtx.lineWidth = Math.max(1.3, baseStrokeW * 2.0);
        mCtx.stroke();
      }
    }

    // 3. Mastery-colored tiny island & microstate dots
    for (let i = 0; i < GLOBE_ITEMS.length; i++) {
      const g = GLOBE_ITEMS[i];
      if (!g.t) continue;
      const z1 = g.cx * sinL + g.cz * cosL;
      const z2 = g.cy * sinP + z1 * cosP;
      if (z2 <= 0.08) continue;
      const x1 = g.cx * cosL - g.cz * sinL;
      const y2 = g.cy * cosP - z1 * sinP;
      const px = cx + x1 * R;
      const py = cy - y2 * R;
      const sel = (g.k === mGlobeState.selectedKey);
      const hov = (g.k === mGlobeState.hoverKey);
      mCtx.beginPath();
      mCtx.arc(px, py, sel ? 5.2 : (hov ? 4.4 : 3.2), 0, Math.PI * 2);
      mCtx.fillStyle = masteryFillFor(g.k, hov);
      mCtx.fill();
      mCtx.strokeStyle = sel ? '#f8fafc' : '#0f172a';
      mCtx.lineWidth = sel ? 1.6 : 1.0;
      mCtx.stroke();
    }

    // 3D rim shading
    const rim = mCtx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.65, cx, cy, R);
    rim.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    rim.addColorStop(0.85, 'rgba(0, 0, 0, 0)');
    rim.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
    mCtx.fillStyle = rim;
    mCtx.fillRect(cx - R, cy - R, R * 2, R * 2);
    mCtx.restore();

    // Crisp sphere outline
    mCtx.beginPath();
    mCtx.arc(cx, cy, R, 0, Math.PI * 2);
    mCtx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    mCtx.lineWidth = 1.2;
    mCtx.stroke();
  }

  function stopMasteryGlobeLoop() {
    if (mGlobeState.rafId) { cancelAnimationFrame(mGlobeState.rafId); mGlobeState.rafId = null; }
  }

  function startMasteryGlobeLoop() {
    resizeMasteryGlobe();
    requestAnimationFrame(resizeMasteryGlobe);
    stopMasteryGlobeLoop();
    function loop() {
      if (app.view !== 'mastery') return;
      if (mGlobeState.targetLon !== null && mGlobeState.targetLat !== null) {
        let dLon = mGlobeState.targetLon - mGlobeState.lon;
        if (dLon > 180) dLon -= 360;
        if (dLon < -180) dLon += 360;
        const dLat = mGlobeState.targetLat - mGlobeState.lat;
        mGlobeState.lon += dLon * 0.14;
        mGlobeState.lat += dLat * 0.14;
        if (Math.abs(dLon) < 0.25 && Math.abs(dLat) < 0.25) {
          mGlobeState.lon = mGlobeState.targetLon;
          mGlobeState.lat = mGlobeState.targetLat;
          mGlobeState.targetLon = null;
          mGlobeState.targetLat = null;
        }
      } else if (mGlobeState.autoSpin && !mDrag.active) {
        mGlobeState.lon = ((mGlobeState.lon + 0.18 + 180) % 360 + 360) % 360 - 180;
      }
      drawMasteryGlobe();
      mGlobeState.rafId = requestAnimationFrame(loop);
    }
    mGlobeState.rafId = requestAnimationFrame(loop);
  }

  const mDrag = { active: false, moved: false, startX: 0, startY: 0, startLon: 0, startLat: 0 };
  const mPointers = new Map();
  let mPinch = null;

  function initMasteryGlobeOnce() {
    if (masteryGlobeInited) return;
    masteryGlobeInited = true;

    window.addEventListener('resize', () => {
      if (app.view === 'mastery') resizeMasteryGlobe();
    });

    mGlobeCanvas.addEventListener('pointerdown', (e) => {
      mPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { mGlobeCanvas.setPointerCapture(e.pointerId); } catch (err) {}
      mGlobeState.targetLon = null;
      mGlobeState.targetLat = null;
      if (mPointers.size === 2) {
        const pts = Array.from(mPointers.values());
        mPinch = {
          dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1,
          startZoom: mGlobeState.zoom
        };
        mDrag.active = false;
        mDrag.moved = true;
        return;
      }
      if (mPointers.size === 1) {
        mDrag.active = true;
        mDrag.moved = false;
        mDrag.startX = e.clientX;
        mDrag.startY = e.clientY;
        mDrag.startLon = mGlobeState.lon;
        mDrag.startLat = mGlobeState.lat;
        mGlobeCanvas.classList.add('dragging');
      }
    });

    mGlobeCanvas.addEventListener('pointermove', (e) => {
      if (mPointers.has(e.pointerId)) mPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const rect = mGlobeCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (mPointers.size === 2 && mPinch) {
        const pts = Array.from(mPointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        mGlobeState.zoom = Math.max(0.75, Math.min(7.0, mPinch.startZoom * (dist / mPinch.dist)));
        mGlobeTip.classList.remove('visible');
        return;
      }
      if (mDrag.active && mPointers.size === 1) {
        const dx = e.clientX - mDrag.startX;
        const dy = e.clientY - mDrag.startY;
        if (Math.hypot(dx, dy) > 5) mDrag.moved = true;
        const sens = 0.34 / Math.sqrt(mGlobeState.zoom);
        mGlobeState.lon = ((mDrag.startLon - dx * sens + 180) % 360 + 360) % 360 - 180;
        mGlobeState.lat = Math.max(-80, Math.min(80, mDrag.startLat + dy * sens));
        mGlobeTip.classList.remove('visible');
        return;
      }

      const hit = pickMasteryGlobeCountry(x, y);
      mGlobeState.hoverKey = hit;
      mGlobeCanvas.style.cursor = hit ? 'pointer' : 'grab';
      if (hit && quizByKey[hit]) {
        const tier = getMasteryTier(hit);
        const tierLbl = { unseen: 'Unseen', weak: 'Needs Practice', learning: 'Learning', mastered: 'Mastered' }[tier];
        mGlobeTip.textContent = quizByKey[hit].n + ' • ' + tierLbl;
        mGlobeTip.style.left = x + 'px';
        mGlobeTip.style.top = y + 'px';
        mGlobeTip.classList.add('visible');
      } else {
        mGlobeTip.classList.remove('visible');
      }
    });

    function endMPtr(e) {
      const rect = mGlobeCanvas.getBoundingClientRect();
      const wasClick = mDrag.active && !mDrag.moved && mPointers.size <= 1;
      mPointers.delete(e.pointerId);
      mDrag.active = false;
      mGlobeCanvas.classList.remove('dragging');
      try { mGlobeCanvas.releasePointerCapture(e.pointerId); } catch (err) {}
      if (wasClick) {
        const hit = pickMasteryGlobeCountry(e.clientX - rect.left, e.clientY - rect.top);
        if (hit) showMasteryCountryDetail(hit);
      }
    }
    mGlobeCanvas.addEventListener('pointerup', endMPtr);
    mGlobeCanvas.addEventListener('pointercancel', endMPtr);
    mGlobeCanvas.addEventListener('pointerleave', () => {
      if (mPointers.size === 0) mGlobeTip.classList.remove('visible');
    });

    mGlobeCanvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.14 : (1 / 1.14);
      mGlobeState.zoom = Math.max(0.75, Math.min(7.0, mGlobeState.zoom * factor));
    }, { passive: false });

    document.getElementById('masteryZoomInBtn').addEventListener('click', () => {
      mGlobeState.zoom = Math.min(7.0, mGlobeState.zoom * 1.28);
    });
    document.getElementById('masteryZoomOutBtn').addEventListener('click', () => {
      mGlobeState.zoom = Math.max(0.75, mGlobeState.zoom / 1.28);
    });
    document.getElementById('masterySpinBtn').addEventListener('click', () => {
      mGlobeState.autoSpin = !mGlobeState.autoSpin;
    });
    document.getElementById('masteryZoomResetBtn').addEventListener('click', () => {
      mGlobeState.lon = 20; mGlobeState.lat = 15; mGlobeState.zoom = 1.0; mGlobeState.autoSpin = false;
      mGlobeState.targetLon = null; mGlobeState.targetLat = null;
    });

    mSearchInput.addEventListener('input', () => {
      const q = normalizeFull(mSearchInput.value || '');
      if (!q) { mJumpList.classList.add('hidden'); return; }
      const matches = GLOBE_ITEMS
        .map(g => quizByKey[g.k])
        .filter(it => it && (normalizeFull(it.n).includes(q) || normalizeFull(it.p).includes(q)))
        .slice(0, 7);
      if (!matches.length) { mJumpList.classList.add('hidden'); return; }
      mJumpList.innerHTML = matches.map(it =>
        '<div class="country-item" data-mglobe-key="' + it.k + '"><span class="ci-left"><span class="ci-flag">' + renderFlagHtml(it.f, true) + '</span><span class="ci-name">' + it.n + '</span></span><span class="ci-meta">' + it.p + '</span></div>'
      ).join('');
      mJumpList.classList.remove('hidden');
    });
    mJumpList.addEventListener('click', (e) => {
      const row = e.target.closest('[data-mglobe-key]');
      if (!row) return;
      const k = row.dataset.mglobeKey;
      const g = globeByKey[k];
      if (g) {
        mGlobeState.targetLon = g.x;
        mGlobeState.targetLat = Math.max(-75, Math.min(75, g.y));
        mGlobeState.autoSpin = false;
      }
      showMasteryCountryDetail(k);
      mSearchInput.value = '';
      mJumpList.classList.add('hidden');
    });
  }

  function showMasteryCountryDetail(id) {
    const it = quizByKey[id];
    if (!it) return;
    mGlobeState.selectedKey = id;
    const r = masteryData[id] || { ok: 0, miss: 0 };
    const tot = r.ok + r.miss;
    const acc = tot ? Math.round((r.ok / tot) * 100) + '%' : '—';
    const tier = getMasteryTier(id);
    const tierName = { unseen: 'Unseen', weak: 'Needs Practice', learning: 'Learning', mastered: 'Mastered' }[tier];
    document.getElementById('masteryDetailBox').innerHTML =
      '<div style="display:flex;align-items:center;gap:12px;">' +
        renderFlagHtml(it.f, true).replace('ci-flag-img', 'ci-flag-img" style="height:38px;width:auto;') +
        '<div><div style="font-weight:800;font-size:1.02rem;">' + it.n + '</div><div style="font-size:0.8rem;color:var(--muted);">Capital: ' + it.p + ' &bull; ' + it.g + '</div></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;">' +
        '<div class="modal-stat" style="padding:6px;"><div class="ms-label">Status</div><div style="font-weight:700;font-size:0.82rem;">' + tierName + '</div></div>' +
        '<div class="modal-stat" style="padding:6px;"><div class="ms-label">Record</div><div style="font-weight:700;font-size:0.82rem;">' + r.ok + '✓ / ' + r.miss + '✕</div></div>' +
        '<div class="modal-stat" style="padding:6px;"><div class="ms-label">Accuracy</div><div style="font-weight:700;font-size:0.82rem;">' + acc + '</div></div>' +
      '</div>';
    playCorrectSound();
  }

  function openMasteryMap() {
    initMasteryGlobeOnce();
    const counts = { mastered: 0, learning: 0, weak: 0, unseen: 0 };
    COUNTRIES.forEach(c => {
      counts[getMasteryTier(c.id)]++;
    });
    document.getElementById('mCountMastered').textContent = counts.mastered;
    document.getElementById('mCountLearning').textContent = counts.learning;
    document.getElementById('mCountWeak').textContent = counts.weak;
    document.getElementById('mCountUnseen').textContent = counts.unseen;
    startMasteryGlobeLoop();
  }

  function getWeakestKeys(limit) {
    const scored = COUNTRIES.map(c => {
      const r = masteryData[c.id] || { ok: 0, miss: 0 };
      const tier = getMasteryTier(c.id);
      const priority = tier === 'weak' ? 0 : (tier === 'unseen' ? 1 : (tier === 'learning' ? 2 : 3));
      return { id: c.id, priority, score: r.ok - r.miss * 2, rand: Math.random() };
    });
    scored.sort((a, b) => (a.priority - b.priority) || (a.score - b.score) || (a.rand - b.rand));
    return scored.slice(0, limit).map(x => x.id);
  }

  document.querySelectorAll('[data-mpractice]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mpractice;
      const keys = getWeakestKeys(15);
      openGame(mode, { customKeys: keys });
    });
  });

  const resetMasteryModal = document.getElementById('resetMasteryModal');
  document.getElementById('resetMasteryBtn').addEventListener('click', () => resetMasteryModal.classList.add('visible'));
  document.getElementById('cancelResetMasteryBtn').addEventListener('click', () => resetMasteryModal.classList.remove('visible'));
  document.getElementById('confirmResetMasteryBtn').addEventListener('click', () => {
    masteryData = Object.create(null);
    saveMastery();
    resetMasteryModal.classList.remove('visible');
    openMasteryMap();
    showToast('Mastery history reset.');
  });

  // =========================================================================
  // KEYBOARD SHORTCUTS (FLASHCARDS) & MOBILE KEYBOARD FIT & CHALLENGE LINK PARSER
  // =========================================================================
  document.addEventListener('keydown', (e) => {
    if (app.view !== 'flashcards' && app.view !== 'outlineFlashcards') return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'Space') {
      e.preventDefault();
      flipFlashcard();
      playFlipSound();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepFlashcard(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepFlashcard(-1);
    } else if (e.key === 's' || e.key === 'S') {
      e.preventDefault();
      buildFlashDeck(true);
    } else if ((e.key === 'p' || e.key === 'P') && flashCard.classList.contains('flipped') && flashDeck.length > 0) {
      e.preventDefault();
      playCountryPronunciation(flashDeck[flashIdx]);
    } else if ((e.key === 'c' || e.key === 'C') && flashMode === 'flags' && flashCard.classList.contains('flipped') && flashDeck.length > 0) {
      e.preventDefault();
      playCapitalPronunciation(flashDeck[flashIdx]);
    }
  });

  if (window.visualViewport) {
    let maxSeenH = window.innerHeight;
    function syncMobileViewport() {
      const vv = window.visualViewport;
      if (window.innerHeight > maxSeenH) maxSeenH = window.innerHeight;
      const isMobile = window.innerWidth <= 760;
      const kbOpen = isMobile && (maxSeenH - vv.height > 130);
      document.documentElement.classList.toggle('kb-open', kbOpen);
      document.body.classList.toggle('kb-open', kbOpen);
      if (kbOpen) {
        document.documentElement.style.setProperty('--vvh', Math.round(vv.height) + 'px');
        if (window.scrollY > 0 || vv.offsetTop > 0) {
          window.scrollTo(0, 0);
        }
      } else {
        document.documentElement.style.removeProperty('--vvh');
      }
    }
    window.visualViewport.addEventListener('resize', syncMobileViewport);
    window.visualViewport.addEventListener('scroll', syncMobileViewport);
    document.addEventListener('focusin', (e) => {
      if (window.innerWidth <= 760 && e.target && e.target.tagName === 'INPUT') {
        setTimeout(() => { syncMobileViewport(); window.scrollTo(0, 0); }, 120);
      }
    });
    document.addEventListener('focusout', () => {
      if (window.innerWidth <= 760) {
        setTimeout(syncMobileViewport, 120);
      }
    });
  }

  function checkStartupChallengeLink() {
    try {
      const params = new URLSearchParams(window.location.search || (window.location.hash.includes('?') ? window.location.hash.split('?')[1] : ''));
      const raw = params.get('challenge');
      if (!raw) return false;
      const parts = raw.split(':');
      if (parts.length < 5) return false;
      const mode = parts[0];
      const continent = decodeURIComponent(parts[1] || 'All');
      const pool = parts[2] || 'countries';
      const count = Math.max(5, Math.min(245, parseInt(parts[3], 10) || 20));
      const seed = parseInt(parts[4], 10) || 12345;
      const targetText = params.get('target') || '';
      if (pool === 'all' || pool === 'countries') setPool(pool);
      if (mode === 'flag' || mode === 'capital' || mode === 'outline' || mode === 'pinit') {
        openGame(mode, { continent, challenge: { seed, count, targetText } });
        return true;
      }
    } catch (e) {}
    return false;
  }

  // ===== V27: ATLAS COVERFLOW HOME CAROUSEL =====
  const CF_ICONS = {
    daily: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="cfDBody" x1="16" y1="20" x2="80" y2="86" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0369a1"/></linearGradient>
        <linearGradient id="cfDTop" x1="16" y1="16" x2="80" y2="34" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#075985"/></linearGradient>
        <linearGradient id="cfDStar" x1="36" y1="40" x2="62" y2="74" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#facc15"/><stop offset="100%" stop-color="#ea580c"/></linearGradient>
      </defs>
      <rect x="14" y="20" width="68" height="62" rx="15" fill="url(#cfDBody)"/>
      <path d="M14 35a15 15 0 0 1 15-15h38a15 15 0 0 1 15 15v5H14v-5z" fill="url(#cfDTop)"/>
      <rect x="27" y="10" width="9" height="18" rx="4.5" fill="#e2e8f0"/>
      <rect x="60" y="10" width="9" height="18" rx="4.5" fill="#e2e8f0"/>
      <rect x="29" y="12" width="3" height="14" rx="1.5" fill="#ffffff" opacity="0.7"/>
      <rect x="62" y="12" width="3" height="14" rx="1.5" fill="#ffffff" opacity="0.7"/>
      <rect x="18" y="42" width="60" height="36" rx="10" fill="#082f49" opacity="0.32"/>
      <path d="M48 42l4.7 9.6 10.6 1.5-7.7 7.5 1.8 10.6L48 66.2l-9.4 5 1.8-10.6-7.7-7.5 10.6-1.5L48 42z" fill="url(#cfDStar)"/>
    </svg>`,
    map: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="cfBOcean" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#7dd3fc"/><stop offset="45%" stop-color="#0284c7"/><stop offset="100%" stop-color="#0c4a6e"/></radialGradient>
        <linearGradient id="cfBLand" x1="20" y1="20" x2="76" y2="78" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#4ade80"/><stop offset="100%" stop-color="#15803d"/></linearGradient>
      </defs>
      <circle cx="48" cy="48" r="39" fill="url(#cfBOcean)"/>
      <ellipse cx="48" cy="48" rx="39" ry="15" stroke="#bae6fd" stroke-width="1.2" opacity="0.24"/>
      <ellipse cx="48" cy="48" rx="18" ry="39" stroke="#bae6fd" stroke-width="1.2" opacity="0.22"/>
      <path d="M22 33c5-5 14-4 17 2 2 5-3 9-1 14 2 6 10 7 9 14-1 7-11 11-18 8-8-4-12-13-11-23 1-6 1-11 4-15z" fill="url(#cfBLand)"/>
      <path d="M56 18c9 3 19 10 22 21 2 9-3 18-11 19-6 1-11-4-11-10 0-5 4-9 2-14-2-5-7-11-2-16z" fill="url(#cfBLand)"/>
      <path d="M55 62c5-2 12 1 13 6 1 4-4 9-10 9-5 0-8-4-7-9 0-3 2-5 4-6z" fill="#22c55e"/>
      <circle cx="48" cy="48" r="39" stroke="#bae6fd" stroke-width="2" opacity="0.32"/>
      <path d="M26 24a28 28 0 0 1 28-10" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.45"/>
    </svg>`,
    pinit: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="cfPMapL" x1="10" y1="36" x2="38" y2="82" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#059669"/></linearGradient>
        <linearGradient id="cfPMapM" x1="36" y1="36" x2="62" y2="82" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#047857"/></linearGradient>
        <linearGradient id="cfPPin" x1="48" y1="10" x2="48" y2="62" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fb7185"/><stop offset="55%" stop-color="#ef4444"/><stop offset="100%" stop-color="#b91c1c"/></linearGradient>
      </defs>
      <path d="M12 42l22-8v44l-22 8V42z" fill="url(#cfPMapL)"/>
      <path d="M34 34l28 8v44l-28-8V34z" fill="url(#cfPMapM)"/>
      <path d="M62 42l22-8v44l-22 8V42z" fill="url(#cfPMapL)"/>
      <path d="M18 58c8-4 14 2 22 0s16-8 26-4 12 4 14 2" stroke="#a7f3d0" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>
      <ellipse cx="48" cy="65" rx="11" ry="4.2" fill="#064e3b" opacity="0.55"/>
      <path d="M48 11c-11.6 0-21 9.2-21 20.6 0 14.8 21 33.4 21 33.4s21-18.6 21-33.4C69 20.2 59.6 11 48 11z" fill="url(#cfPPin)"/>
      <circle cx="48" cy="31" r="8" fill="#fff1f2"/><circle cx="48" cy="31" r="4" fill="#ef4444"/>
    </svg>`,
    flag: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="cfFPole" x1="20" y1="14" x2="28" y2="86" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient>
        <linearGradient id="cfFCloth" x1="26" y1="18" x2="82" y2="60" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fb7185"/><stop offset="50%" stop-color="#ef4444"/><stop offset="100%" stop-color="#be123c"/></linearGradient>
      </defs>
      <rect x="20" y="16" width="6.5" height="70" rx="3.25" fill="url(#cfFPole)"/>
      <circle cx="23.25" cy="14" r="5" fill="#fbbf24"/>
      <path d="M26 20c14-6 26 6 40 0 6-2.5 11-2 15 0v34c-4-2-9-2.5-15 0-14 6-26-6-40 0V20z" fill="url(#cfFCloth)"/>
      <path d="M26 32c14-6 26 6 40 0 6-2.5 11-2 15 0v10c-4-2-9-2.5-15 0-14 6-26-6-40 0V32z" fill="#f8fafc" opacity="0.92"/>
      <circle cx="43" cy="36" r="5.5" fill="#f59e0b"/>
    </svg>`,
    capital: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs><linearGradient id="cfCDome" x1="30" y1="16" x2="66" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fde047"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs>
      <rect x="46.5" y="10" width="3" height="10" rx="1.5" fill="#fde047"/>
      <circle cx="48" cy="10" r="3" fill="#fef08a"/>
      <path d="M28 42a20 20 0 0 1 40 0H28z" fill="url(#cfCDome)"/>
      <rect x="20" y="42" width="56" height="7" rx="3" fill="#f1f5f9"/>
      <rect x="25" y="49" width="7" height="23" rx="2" fill="#e2e8f0"/>
      <rect x="38" y="49" width="7" height="23" rx="2" fill="#f1f5f9"/>
      <rect x="51" y="49" width="7" height="23" rx="2" fill="#f1f5f9"/>
      <rect x="64" y="49" width="7" height="23" rx="2" fill="#cbd5e1"/>
      <rect x="16" y="72" width="64" height="6" rx="3" fill="#e2e8f0"/>
      <rect x="12" y="78" width="72" height="7" rx="3.5" fill="#94a3b8"/>
    </svg>`,
    outline: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs><linearGradient id="cfOShape" x1="26" y1="22" x2="72" y2="74" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#c084fc"/><stop offset="55%" stop-color="#818cf8"/><stop offset="100%" stop-color="#4f46e5"/></linearGradient></defs>
      <circle cx="48" cy="48" r="38" stroke="#818cf8" stroke-width="2" stroke-dasharray="5 5" opacity="0.55"/>
      <circle cx="48" cy="48" r="28" stroke="#38bdf8" stroke-width="1.2" opacity="0.32"/>
      <path d="M48 6v8M48 82v8M6 48h8M82 48h8" stroke="#7dd3fc" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>
      <path d="M32 30c6-4 14-6 21-2 5 3 12 2 16 8 3 5 1 13-3 18-3 4-5 11-11 14-7 3-13-2-18-6-5-3-11-6-12-13-1-8 1-15 7-19z" fill="url(#cfOShape)" stroke="#e0e7ff" stroke-width="2.5"/>
      <circle cx="52" cy="45" r="3.5" fill="#fef08a"/>
    </svg>`,
    directory: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M16 24c0-5 4-9 9-9h21c5 0 9 3 9 8v55c-3-4-8-5-13-5H22c-3 0-6-3-6-6V24z" fill="#0ea5e9"/>
      <path d="M80 24c0-5-4-9-9-9H50c-5 0-9 3-9 8v55c3-4 8-5 13-5h20c3 0 6-3 6-6V24z" fill="#0284c7"/>
      <path d="M22 23h18c3 0 5 2 5 5v39H22V23z" fill="#e0f2fe"/>
      <path d="M74 23H56c-3 0-5 2-5 5v39h23V23z" fill="#f0f9ff"/>
      <rect x="26" y="31" width="14" height="3.5" rx="1.75" fill="#0284c7"/>
      <rect x="26" y="39" width="12" height="3.5" rx="1.75" fill="#38bdf8"/>
      <rect x="26" y="47" width="15" height="3.5" rx="1.75" fill="#38bdf8"/>
      <circle cx="62" cy="41" r="8" fill="#38bdf8" opacity="0.35"/>
      <path d="M58 39c2-2 6-2 7 1s-2 5-5 5-4-4-2-6z" fill="#22c55e"/>
      <path d="M62 67v14l-5-4-5 4V67h10z" fill="#f59e0b"/>
    </svg>`,
    flashcards: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <g transform="rotate(-10 42 48)"><rect x="16" y="20" width="52" height="60" rx="12" fill="#2563eb"/><rect x="24" y="30" width="24" height="4" rx="2" fill="#bae6fd" opacity="0.7"/></g>
      <g transform="rotate(7 54 52)"><rect x="28" y="22" width="52" height="60" rx="12" fill="#ec4899"/><rect x="36" y="32" width="36" height="22" rx="5" fill="#fff1f2" opacity="0.94"/><rect x="36" y="32" width="12" height="22" rx="3" fill="#38bdf8"/><rect x="60" y="32" width="12" height="22" rx="3" fill="#fb7185"/><circle cx="54" cy="43" r="4.5" fill="#fbbf24"/><rect x="38" y="62" width="32" height="4.5" rx="2.25" fill="#fbcfe8"/></g>
    </svg>`,
    outlineFlashcards: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <g transform="rotate(-10 42 48)"><rect x="16" y="20" width="52" height="60" rx="12" fill="#312e81"/><rect x="24" y="30" width="24" height="4" rx="2" fill="#a5b4fc" opacity="0.65"/></g>
      <g transform="rotate(7 54 52)"><rect x="28" y="22" width="52" height="60" rx="12" fill="#6366f1"/><rect x="35" y="30" width="38" height="28" rx="6" fill="#eef2ff" opacity="0.94"/><path d="M45 36l8-3 9 5-2 7 4 5-8 4-9-2-4-7 2-9z" fill="#4f46e5" stroke="#312e81" stroke-width="1.5" stroke-linejoin="round"/><rect x="38" y="64" width="32" height="4.5" rx="2.25" fill="#c7d2fe"/></g>
    </svg>`,
    globe: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs><radialGradient id="cfGSphere" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#67e8f9"/><stop offset="55%" stop-color="#0284c7"/><stop offset="100%" stop-color="#1e3a8a"/></radialGradient></defs>
      <circle cx="48" cy="42" r="28" fill="url(#cfGSphere)"/>
      <path d="M32 34c4-5 12-5 14 1 1 5-4 8-3 13 1 5 7 6 6 11-2 5-10 6-15 2-6-5-7-19-2-27z" fill="#34d399"/>
      <path d="M55 24c7 2 14 8 15 16 1 6-3 12-9 12-5 0-8-5-7-10 1-5 3-13 1-18z" fill="#22c55e"/>
      <path d="M68 17a34 34 0 0 1-42 52" stroke="#f59e0b" stroke-width="5" stroke-linecap="round"/>
      <rect x="45" y="70" width="6" height="10" rx="2" fill="#d97706"/>
      <rect x="30" y="79" width="36" height="7" rx="3.5" fill="#f59e0b"/>
    </svg>`,
    mastery: `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="37" fill="#0f254a" stroke="#38bdf8" stroke-width="2"/>
      <path d="M23 39c5-5 13-5 16 1 2 5-3 9-1 14 1 5 7 7 6 13-2 6-10 8-16 4-7-5-10-22-5-32z" fill="#22c55e"/>
      <path d="M53 23c8 2 17 9 19 19 1 7-4 14-11 14-6 0-9-5-9-11 0-5 4-15 1-22z" fill="#f59e0b"/>
      <path d="M54 62c5-2 11 1 12 5 1 4-4 8-9 8-4 0-7-3-6-8 0-2 1-4 3-5z" fill="#fb7185"/>
      <path d="M14 55c12 12 56 12 68-8" stroke="#34d399" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="78" cy="43" r="4.5" fill="#4ade80"/>
    </svg>`
  };

  const CF_CATALOG = {
    games: [
      { id: 'daily', name: 'Daily Challenge', bestId: 'homeBestDaily', desc: '10-question daily mix.', glow: '#38bdf8', cta: 'Play' },
      { id: 'map', name: 'Country Blitz', bestId: 'homeBestMap', desc: 'Name every UN country on the map.', glow: '#22c55e', cta: 'Play' },
      { id: 'pinit', name: 'Pin It', bestId: 'homeBestPinIt', desc: 'Find each country on the map.', glow: '#10b981', cta: 'Play' },
      { id: 'flag', name: 'Flag Quiz', bestId: 'homeBestFlag', desc: 'Identify countries by their flag.', glow: '#fb7185', cta: 'Play' },
      { id: 'capital', name: 'Capital Quiz', bestId: 'homeBestCapital', desc: 'Name every country’s capital.', glow: '#f59e0b', cta: 'Play' },
      { id: 'outline', name: 'Outline Quiz', bestId: 'homeBestOutline', desc: 'Identify countries by shape.', glow: '#818cf8', cta: 'Play' }
    ],
    learn: [
      { id: 'directory', name: 'Countries List', staticBest: '245 entries', desc: 'Browse countries, flags & capitals.', glow: '#38bdf8', cta: 'Open' },
      { id: 'flashcards', name: 'Flag Flashcards', staticBest: 'Flip & study', desc: 'Study flags, capitals & audio.', glow: '#f472b6', cta: 'Open' },
      { id: 'outlineFlashcards', name: 'Outline Flashcards', staticBest: 'Flip & study', desc: 'Study country shapes & flags.', glow: '#818cf8', cta: 'Open' },
      { id: 'globe', name: '3D Globe', staticBest: 'Interactive', desc: 'Explore the world in 3D.', glow: '#22c55e', cta: 'Open' },
      { id: 'mastery', name: 'Mastery Map', bestId: 'homeBestMastery', desc: 'Track your progress in 3D.', glow: '#f59e0b', cta: 'Open' }
    ]
  };

  const homeCfState = {
    cat: 'games',
    idxByCat: { games: 0, learn: 0 },
    dragOffset: 0,
    isDragging: false,
    startX: 0,
    moved: false
  };

  function getHomeCfItems() {
    return CF_CATALOG[homeCfState.cat];
  }

  function buildHomeCarouselNodes() {
    const vp = document.getElementById('homeCfViewport');
    const dotsEl = document.getElementById('homeCfDots');
    if (!vp || !dotsEl) return;
    const items = getHomeCfItems();
    vp.innerHTML = '';
    dotsEl.innerHTML = '';
    items.forEach((item, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cf-item';
      btn.setAttribute('aria-label', item.name);
      btn.innerHTML =
        '<div class="cf-icon-wrap">' +
          '<div class="cf-glow" style="background:' + item.glow + ';"></div>' +
          CF_ICONS[item.id] +
        '</div>';
      btn.addEventListener('click', () => {
        if (homeCfState.moved) return;
        const curIdx = homeCfState.idxByCat[homeCfState.cat];
        if (i === curIdx) {
          openGame(item.id);
        } else {
          homeCfState.idxByCat[homeCfState.cat] = i;
          renderHomeCarousel();
        }
      });
      vp.appendChild(btn);

      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'cf-dot';
      dot.setAttribute('aria-label', item.name);
      dot.addEventListener('click', () => {
        homeCfState.idxByCat[homeCfState.cat] = i;
        renderHomeCarousel();
      });
      dotsEl.appendChild(dot);
    });
    renderHomeCarousel();
  }

  function renderHomeCarousel() {
    const vp = document.getElementById('homeCfViewport');
    const infoEl = document.getElementById('homeCfInfo');
    const dotsEl = document.getElementById('homeCfDots');
    if (!vp || !infoEl || !dotsEl) return;
    const items = getHomeCfItems();
    const index = homeCfState.idxByCat[homeCfState.cat];
    const spacing = window.innerWidth <= 640 ? 156 : 185;
    const frac = homeCfState.dragOffset / spacing;

    vp.querySelectorAll('.cf-item').forEach((node, i) => {
      const diff = i - index + frac;
      const abs = Math.abs(diff);
      const tx = diff * spacing;
      const ty = Math.min(26, abs * 10);
      const scale = Math.max(0.56, 1.08 - abs * 0.28);
      const opacity = Math.max(0, 1 - abs * 0.42);
      const rot = Math.max(-18, Math.min(18, diff * -9));
      node.style.transform = `translate(-50%, -50%) translate3d(${tx}px, ${ty}px, 0) scale(${scale}) rotateY(${rot}deg)`;
      node.style.opacity = opacity.toFixed(3);
      node.style.zIndex = String(Math.round(50 - abs * 10));
      node.style.pointerEvents = abs > 2.4 ? 'none' : 'auto';
      node.classList.toggle('is-center', abs < 0.35);
      node.classList.toggle('dragging', homeCfState.isDragging);
    });

    const cur = items[index];
    let bestHtml = cur.staticBest || '';
    if (cur.bestId) {
      const cacheEl = document.getElementById(cur.bestId);
      if (cacheEl) bestHtml = cacheEl.innerHTML;
    }
    infoEl.innerHTML =
      '<div class="cf-focus-name-row">' +
        '<div class="cf-focus-name">' + cur.name + '</div>' +
        '<button type="button" class="mode-info-btn" id="homeCfInfoBtn" title="How to play ' + cur.name + '" aria-label="How to play ' + cur.name + '">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"></circle><line x1="12" y1="11.5" x2="12" y2="16"></line><circle cx="12" cy="8" r="1.2" fill="currentColor" stroke="none"></circle></svg>' +
        '</button>' +
      '</div>' +
      '<div class="cf-focus-best">' + bestHtml + '</div>' +
      '<div class="cf-focus-desc">' + cur.desc + '</div>' +
      '<button type="button" class="cf-play-cta" id="homeCfPlayBtn">' + cur.cta + ' ' + cur.name + ' &#8594;</button>';
    const playBtn = document.getElementById('homeCfPlayBtn');
    if (playBtn) playBtn.addEventListener('click', () => openGame(cur.id));
    const modeInfoTrigger = document.getElementById('homeCfInfoBtn');
    if (modeInfoTrigger) modeInfoTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      openModeInfoModal(cur.id, true);
    });

    dotsEl.querySelectorAll('.cf-dot').forEach((d, i) => {
      d.classList.toggle('active', i === index);
    });
  }

  function stepHomeCarousel(delta) {
    const items = getHomeCfItems();
    const cur = homeCfState.idxByCat[homeCfState.cat];
    homeCfState.idxByCat[homeCfState.cat] = Math.max(0, Math.min(items.length - 1, cur + delta));
    renderHomeCarousel();
  }

  function initHomeCarousel() {
    const vp = document.getElementById('homeCfViewport');
    const prevBtn = document.getElementById('homeCfPrev');
    const nextBtn = document.getElementById('homeCfNext');
    const toggle = document.getElementById('homeCatToggle');
    if (!vp) return;

    if (prevBtn) prevBtn.addEventListener('click', () => stepHomeCarousel(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepHomeCarousel(1));

    if (toggle) {
      toggle.querySelectorAll('.cf-seg-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const cat = btn.dataset.cat;
          if (cat === homeCfState.cat) return;
          homeCfState.cat = cat;
          toggle.querySelectorAll('.cf-seg-btn').forEach(b => b.classList.toggle('active', b === btn));
          buildHomeCarouselNodes();
        });
      });
    }

    let capturedPointerId = null;
    vp.addEventListener('pointerdown', (e) => {
      homeCfState.isDragging = true;
      homeCfState.moved = false;
      homeCfState.startX = e.clientX;
      homeCfState.dragOffset = 0;
      capturedPointerId = null;
    });
    vp.addEventListener('pointermove', (e) => {
      if (!homeCfState.isDragging) return;
      homeCfState.dragOffset = e.clientX - homeCfState.startX;
      if (Math.abs(homeCfState.dragOffset) > 8) {
        homeCfState.moved = true;
        if (capturedPointerId === null) {
          try { vp.setPointerCapture(e.pointerId); capturedPointerId = e.pointerId; } catch (_) {}
        }
        renderHomeCarousel();
      }
    });
    function finishDrag(e) {
      if (!homeCfState.isDragging) return;
      homeCfState.isDragging = false;
      if (capturedPointerId !== null) {
        try { vp.releasePointerCapture(capturedPointerId); } catch (_) {}
        capturedPointerId = null;
      }
      if (homeCfState.moved) {
        const items = getHomeCfItems();
        let idx = homeCfState.idxByCat[homeCfState.cat];
        if (homeCfState.dragOffset < -46 && idx < items.length - 1) idx++;
        else if (homeCfState.dragOffset > 46 && idx > 0) idx--;
        homeCfState.idxByCat[homeCfState.cat] = idx;
        homeCfState.dragOffset = 0;
        renderHomeCarousel();
        setTimeout(() => { homeCfState.moved = false; }, 60);
      } else {
        homeCfState.dragOffset = 0;
      }
    }
    vp.addEventListener('pointerup', finishDrag);
    vp.addEventListener('pointercancel', finishDrag);

    let wheelLock = false;
    vp.addEventListener('wheel', (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 12) return;
      e.preventDefault();
      if (wheelLock) return;
      wheelLock = true;
      stepHomeCarousel(delta > 0 ? 1 : -1);
      setTimeout(() => { wheelLock = false; }, 230);
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (app.view !== 'home') return;
      if (e.key === 'ArrowRight') stepHomeCarousel(1);
      else if (e.key === 'ArrowLeft') stepHomeCarousel(-1);
    });

    window.addEventListener('resize', () => {
      if (app.view === 'home') renderHomeCarousel();
    });

    buildHomeCarouselNodes();
  }

  // Init
  initTheme();

  // ===== V48: PER-MODE INFO POPUPS & ABOUT LANDLOCKED MODAL =====
  const MODE_GUIDES = {
    daily: {
      title: 'Daily Challenge',
      subtitle: '10-Question Global Mix',
      cta: 'Play Daily Challenge',
      summary: 'A fresh 10-question geography mix every day, shared by all players worldwide.',
      works: [
        'Every run follows the same 10-question order: 3 Flag questions, 3 Capital questions, 2 Outline questions, and 2 Pin It map questions.',
        'Everyone gets the exact same 10 countries on that date, and a new challenge unlocks at midnight.',
        'Your score out of 10 and total time are ranked on the Global Daily Leaderboard when signed in.'
      ],
      play: [
        'Type the country or capital name for questions 1 to 8, then click the matching country on the world map for questions 9 and 10.',
        'Play each day to build your daily streak and share your result card with friends.'
      ]
    },
    map: {
      title: 'Country Blitz',
      subtitle: '195 UN Countries Map Speedrun',
      cta: 'Play Country Blitz',
      summary: 'Race the clock to name all 195 UN countries on a live interactive world map.',
      works: [
        'Type any country name in any order. Correct answers light up green on the map immediately.',
        'Your timer starts on your first input and stops once all 195 countries are found or when you give up.',
        'Completed runs post to the All-Time Country Blitz Leaderboard.'
      ],
      play: [
        'Scroll or pinch to zoom into crowded regions like Europe, the Caribbean, or Oceania, and drag to pan.',
        'Small island nations and microstates show helper dots as you zoom in. You can pause the timer anytime.'
      ]
    },
    pinit: {
      title: 'Pin It',
      subtitle: 'Locate Countries on the Map',
      cta: 'Play Pin It',
      summary: 'You are given a country name and must find and click it on the world map.',
      works: [
        'Filter by continent or play the full 195 UN Countries pool (full-world runs qualify for the All-Time Leaderboard).',
        'Your accuracy and consecutive first-try streaks are tracked throughout the round.',
        'Use Skip or Reveal if you get stuck to highlight where the country sits on the map.'
      ],
      play: [
        'Zoom with the scroll wheel or pinch gesture, drag to pan, and click directly on the matching country.',
        'Watch for microstate dots on smaller nations so you can tap them accurately.'
      ]
    },
    flag: {
      title: 'Flag Quiz',
      subtitle: 'National & Territory Flags',
      cta: 'Play Flag Quiz',
      summary: 'Identify countries and territories from their national flags.',
      works: [
        'Filter by continent or switch between Countries (195) and All Countries & Territories (245).',
        'Full 195-country timed runs qualify for the All-Time Flag Quiz Leaderboard.',
        'Your answers feed directly into your 3D Mastery Map.'
      ],
      play: [
        'Type the country name in the box. Correct answers advance automatically.',
        'Use Hint or Skip if a flag stumps you, or create a Challenge Link to race a friend on the exact same deck.'
      ]
    },
    capital: {
      title: 'Capital Quiz',
      subtitle: 'World Capital Cities',
      cta: 'Play Capital Quiz',
      summary: 'Name the capital city for each country or territory shown.',
      works: [
        'Practice by continent or take on the full 195 UN Countries or 245 All Entries deck.',
        'Full 195-country runs count toward the All-Time Capital Quiz Leaderboard.',
        'Common alternate spellings and unaccented letters are accepted automatically.'
      ],
      play: [
        'Look at the country name and flag, then type its capital city.',
        'Build streaks for consecutive correct answers, or share a Challenge Link to compete head-to-head.'
      ]
    },
    outline: {
      title: 'Outline Quiz',
      subtitle: 'Identify Countries by Shape',
      cta: 'Play Outline Quiz',
      summary: 'Recognize countries and territories from their silhouette alone.',
      works: [
        'Each round displays an isolated country shape without borders or neighboring labels.',
        'Filter by region or play the full 195-country deck to rank on the All-Time Outline Quiz Leaderboard.',
        'You can review tricky shapes anytime in Outline Flashcards.'
      ],
      play: [
        'Type the country name that matches the silhouette shown.',
        'If you need a clue, tap Context Map or Hint to reveal its regional surroundings before answering.'
      ]
    },
    directory: {
      title: 'Countries List',
      subtitle: 'Searchable Reference Table',
      cta: 'Open Countries List',
      summary: 'A fast, searchable offline reference of all 245 countries and territories.',
      works: [
        'Browse every flag, country name, capital city, and continent in one clean table.',
        'Switch between 195 UN Countries and All 245 entries including territories.'
      ],
      play: [
        'Tap a continent pill or type in the search bar to look up any country or capital instantly.'
      ]
    },
    flashcards: {
      title: 'Flag Flashcards',
      subtitle: 'Flags, Capitals & Audio',
      cta: 'Open Flag Flashcards',
      summary: 'Flip-style study cards for learning flags, country names, capitals, and pronunciations.',
      works: [
        'The front shows a flag. Flipping reveals the country name, capital city, and region.',
        'Tap the speaker icon beside the country name or capital to hear clear British English pronunciation.'
      ],
      play: [
        'Tap the card (or press Space) to flip, use left and right arrows to move through the deck, and click Shuffle to mix the order.',
        'Press P on a flipped card to hear the country name, or C to hear the capital.'
      ]
    },
    outlineFlashcards: {
      title: 'Outline Flashcards',
      subtitle: 'Country Shapes & Flags',
      cta: 'Open Outline Flashcards',
      summary: 'Flip-style study cards for learning country silhouettes alongside their flags and names.',
      works: [
        'The front shows a country outline. Flipping reveals its flag, country name, region, and audio pronunciation.',
        'Filter by continent or switch between 195 Countries and All 245 entries.'
      ],
      play: [
        'Tap the card (or press Space) to flip, use left and right arrows to step through, and tap the speaker icon (or press P) to hear the name.'
      ]
    },
    globe: {
      title: '3D Globe',
      subtitle: 'Interactive World Explorer',
      cta: 'Open 3D Globe',
      summary: 'An interactive offline 3D Earth you can spin, zoom, and explore freely.',
      works: [
        'Every country and territory can be clicked directly on the 3D globe.',
        'Selecting a place shows its flag, capital, and continent in the side panel.'
      ],
      play: [
        'Drag to rotate, scroll or pinch to zoom, use the search bar to spin straight to any country, or toggle auto-spin.'
      ]
    },
    mastery: {
      title: 'Mastery Map',
      subtitle: 'Personal Progress in 3D',
      cta: 'Open Mastery Map',
      summary: 'Track your personal geography mastery across the entire world in 3D.',
      works: [
        'As you play quizzes, countries color-code on your 3D globe based on your accuracy across modes.',
        'Sign in to sync your mastery history and personal bests across all your devices.'
      ],
      play: [
        'Rotate the globe and click any country to inspect your hit rate and spot weak regions to practice next.'
      ]
    }
  };

  let activeInfoModalMode = null;
  const modeInfoModal = document.getElementById('modeInfoModal');
  const aboutModal = document.getElementById('aboutModal');
  const headerInfoBtn = document.getElementById('headerInfoBtn');

  function openModeInfoModal(modeId, showLaunchBtn) {
    const guide = MODE_GUIDES[modeId];
    if (!guide || !modeInfoModal) return;
    activeInfoModalMode = modeId;
    document.getElementById('modeInfoTitle').textContent = guide.title;
    document.getElementById('modeInfoSubtitle').textContent = guide.subtitle;
    document.getElementById('modeInfoSummary').textContent = guide.summary;
    document.getElementById('modeInfoWorksList').innerHTML = guide.works.map(t => '<li>' + t + '</li>').join('');
    document.getElementById('modeInfoPlayList').innerHTML = guide.play.map(t => '<li>' + t + '</li>').join('');
    const launchBtn = document.getElementById('modeInfoLaunchBtn');
    if (launchBtn) {
      launchBtn.textContent = guide.cta;
      launchBtn.classList.toggle('hidden', !showLaunchBtn);
    }
    modeInfoModal.classList.add('visible');
  }

  function closeModeInfoModal() {
    if (modeInfoModal) modeInfoModal.classList.remove('visible');
  }

  function openAboutModal() {
    if (aboutModal) aboutModal.classList.add('visible');
  }

  function closeAboutModal() {
    if (aboutModal) aboutModal.classList.remove('visible');
  }

  if (headerInfoBtn) {
    headerInfoBtn.addEventListener('click', () => {
      if (app.view && app.view !== 'home' && MODE_GUIDES[app.view]) {
        openModeInfoModal(app.view, false);
      } else {
        openAboutModal();
      }
    });
  }
  const homeAboutBtn = document.getElementById('homeAboutBtn');
  if (homeAboutBtn) homeAboutBtn.addEventListener('click', openAboutModal);

  const closeModeInfoBtn = document.getElementById('closeModeInfoBtn');
  const modeInfoDoneBtn = document.getElementById('modeInfoDoneBtn');
  const modeInfoLaunchBtn = document.getElementById('modeInfoLaunchBtn');
  if (closeModeInfoBtn) closeModeInfoBtn.addEventListener('click', closeModeInfoModal);
  if (modeInfoDoneBtn) modeInfoDoneBtn.addEventListener('click', closeModeInfoModal);
  if (modeInfoLaunchBtn) modeInfoLaunchBtn.addEventListener('click', () => {
    const target = activeInfoModalMode;
    closeModeInfoModal();
    if (target) openGame(target);
  });
  if (modeInfoModal) modeInfoModal.addEventListener('click', (e) => {
    if (e.target === modeInfoModal) closeModeInfoModal();
  });

  const closeAboutModalBtn = document.getElementById('closeAboutModalBtn');
  const aboutDoneBtn = document.getElementById('aboutDoneBtn');
  const aboutOpenBugBtn = document.getElementById('aboutOpenBugBtn');
  if (closeAboutModalBtn) closeAboutModalBtn.addEventListener('click', closeAboutModal);
  if (aboutDoneBtn) aboutDoneBtn.addEventListener('click', closeAboutModal);
  if (aboutOpenBugBtn) aboutOpenBugBtn.addEventListener('click', () => {
    closeAboutModal();
    const bugBtn = document.getElementById('bugReportBtn');
    if (bugBtn) bugBtn.click();
  });
  if (aboutModal) aboutModal.addEventListener('click', (e) => {
    if (e.target === aboutModal) closeAboutModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModeInfoModal();
      closeAboutModal();
    }
  });

  initHomeCarousel();
  loadBests();
  loadMastery();
  computeGeoCentroids();
  initMap();
  applyTransform();
  updateMapScoreAndLists();
  window.LANDLOCKED_BRIDGE = {
    getLocalProgress: () => ({
      bests: app.bests || {},
      daily_stats: loadDailyStore(),
      mastery: masteryData || {}
    }),
    applyMergedProgress: (merged) => {
      if (merged && merged.bests) {
        app.bests = merged.bests;
        try { localStorage.setItem(BESTS_KEY, JSON.stringify(app.bests)); } catch (e) {}
      }
      if (merged && merged.mastery) {
        masteryData = merged.mastery;
        try { localStorage.setItem(MASTERY_KEY, JSON.stringify(masteryData)); } catch (e) {}
      }
      if (merged && merged.daily_stats) {
        try { localStorage.setItem(DAILY_STORE_KEY, JSON.stringify(merged.daily_stats)); } catch (e) {}
      }
      renderHomeBests();
      renderActiveBest();
    },
    getTodayMeta,
    formatTime,
    showToast
  };

  if (!checkStartupChallengeLink()) {
    showHome();
  }
})();
