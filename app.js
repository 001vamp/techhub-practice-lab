/* Tech Hub Practice Lab, Module 1
 * app.js — shell: routing, home, level host + api, progress, language, sound,
 * read-aloud, idle nudges, confetti, "Skill unlocked" card and certificate.
 * Classic script: uses window.TechHubApp (I18n, MouseLevels, KeyboardLevels).
 */
(function () {
  'use strict';

  var NS = window.TechHubApp = window.TechHubApp || {};
  var I18n = NS.I18n;
  if (!I18n) {
    document.getElementById('th-main').innerHTML = '<p class="th-noscript">i18n.js did not load.</p>';
    return;
  }

  var TOTAL_LEVELS = 11;
  var IDLE_MS = 6000;
  var KEYS = {
    lang: 'techhub.m1.lang',
    sound: 'techhub.m1.sound',
    terms: 'techhub.m1.showEnTerms',
    progress: 'techhub.m1.progress',
    name: 'techhub.m1.studentName',
    gradDate: 'techhub.m1.gradDate'
  };

  /* ---------- storage (safe on file://, private windows, blocked storage) ---------- */
  var store = {
    get: function (k, fallback) {
      try {
        var v = window.localStorage.getItem(k);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set: function (k, v) {
      try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ }
    },
    remove: function (k) {
      try { window.localStorage.removeItem(k); } catch (e) { /* ignore */ }
    }
  };

  function initialLang() {
    var saved = store.get(KEYS.lang, null);
    if (saved && I18n.isSupported(saved)) return saved;
    var nav = String((navigator.languages && navigator.languages[0]) || navigator.language || 'en').slice(0, 2).toLowerCase();
    return I18n.isSupported(nav) ? nav : 'en';
  }

  /* Pointing device: 'mouse' | 'trackpad', saved as a plain string under `th_device`. */
  var DEVICE_KEY = 'th_device';
  var DEVICES = ['mouse', 'trackpad'];
  function initialDevice() {
    var v = null;
    try { v = window.localStorage.getItem(DEVICE_KEY); } catch (e) { /* ignore */ }
    return v === 'trackpad' ? 'trackpad' : 'mouse';
  }
  function saveDevice(d) {
    try { window.localStorage.setItem(DEVICE_KEY, d); } catch (e) { /* ignore */ }
  }

  function loadProgress() {
    var p = store.get(KEYS.progress, {});
    return (p && typeof p === 'object' && !Array.isArray(p)) ? p : {};
  }

  var state = {
    lang: initialLang(),
    device: initialDevice(),
    guideOpen: false,       // the Trackpad guide modal is open
    sound: store.get(KEYS.sound, true) !== false,
    showEnTerms: store.get(KEYS.terms, false) === true,
    progress: loadProgress(),
    view: 'home',
    levelId: null,
    cleanup: null,
    mountToken: 0,
    completedThisMount: false,
    winCard: null,          // { levelId, recap } while the win card is open
    continueBar: null,      // { levelId, recap } while the on-stage Continue bar is shown
    handoff: null,          // { nextId } while the Mouse → Keyboard handoff card is open
    certOpen: false,
    pendingCert: false,
    snapshotFn: null,       // level-registered () => serializable state
    targets: null,          // elements the shell lights up on idle (null = level never set any)
    abortCtl: null,         // AbortController for the mounted level
    gateCleanup: null,      // tear-down for the Welcome Gate hover engine
    robotArrive: false,     // the Welcome robot just handed off to Level 1 (header robot pops in)
    modalCleanups: [],      // tear-downs run when the open modal closes
    starFlying: false,      // a just-earned star is flying to the top-bar chip
    mirror: null,           // { paint, cleanup } — live mouse-button mirror on the banner diagram
    ghostPlan: null,        // level-registered () => { kind, target, to } for the ghost cursor
    ghostEntryDelay: null,  // set while mounting when the level asks for an entry demo
    instruction: { text: '', why: '', subStep: null, visualHtml: '', hintText: '', terms: null }
  };

  function t(key, vars) { return I18n.t(key, state.lang, vars); }
  function pick(obj) { return I18n.pick(obj, state.lang); }
  function isPad() { return state.device === 'trackpad'; }
  /** Device-aware UI string: in Trackpad mode, `<key>Tp` wins when it exists. */
  function td(key, vars) {
    if (isPad() && I18n.STRINGS.en[key + 'Tp'] != null) return t(key + 'Tp', vars);
    return t(key, vars);
  }
  /** Device-aware pick for level text: a `tp` sub-object holds the Trackpad wording. */
  function pickDev(obj) {
    if (obj && typeof obj === 'object' && obj.tp && isPad()) return pick(obj.tp);
    return pick(obj);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- shared icon registry (defined in i18n.js) ---------- */
  if (typeof NS.icon !== 'function') {
    NS.icon = function () { return ''; };
    NS.icon.has = function () { return false; };
  }
  /** Decorative SVG icon markup ('' for unknown names). */
  function icon(name, size, cls) { return NS.icon(name, { size: size || 24, className: cls }); }
  /** A level's icon: the registered SVG when `level.icon` is a known key, else its raw text. */
  function lvIcon(level, size) {
    var k = level && level.icon;
    if (!k) return '';
    return NS.icon.has(k) ? icon(k, size) : '<span class="th-icon-text">' + esc(k) + '</span>';
  }
  function prefersReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ---------- Robot Teacher (shared SVG mascot) ----------
   * robotSvg({ id, mode, fillPct })
   *   mode: 'idle' (default) | 'happy' (^ ^ eyes) | 'fill' (shell fills with peach as fillPct goes 0 → 1)
   * Eyes only, no mouth. Only the eyes move: they follow a real mouse pointer (see trackRobotEyes). */
  var robotSeq = 0;
  var ROBOT_INK = '#24334b';
  function robotSvg(o) {
    o = o || {};
    var id = String(o.id || ('r' + (++robotSeq))).replace(/[^\w-]/g, '');
    var mode = o.mode || 'idle';
    var filling = mode === 'fill';
    var S = ' stroke="' + ROBOT_INK + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"';
    var ears = 'x="19" y="48" width="80" height="21" rx="6"';
    var shell = 'x="25" y="30" width="68" height="50" rx="13"';
    var body;
    if (filling) {
      var c = robotClip(o.fillPct || 0);
      body = '<defs><clipPath id="th-robot-clip-' + id + '"><rect class="th-robot-clip" data-fill-clip x="0" y="' + c.y + '" width="120" height="' + c.h + '"/></clipPath></defs>' +
        '<rect ' + ears + ' fill="#E7ECF3"' + S + '/>' +
        '<rect ' + ears + ' fill="#f3b682" clip-path="url(#th-robot-clip-' + id + ')"/>' +
        '<rect ' + ears + ' fill="none"' + S + '/>' +
        '<rect ' + shell + ' fill="#EEF2F7"' + S + '/>' +
        '<rect ' + shell + ' fill="#f7c7a0" clip-path="url(#th-robot-clip-' + id + ')"/>' +
        '<rect ' + shell + ' fill="none"' + S + '/>';
    } else {
      body = '<rect ' + ears + ' fill="#f3b682"' + S + '/>' +
        '<rect ' + shell + ' fill="#f7c7a0"' + S + '/>';
    }
    return '<svg class="th-robot th-robot--' + esc(mode) + (mode === 'happy' || o.happy ? ' is-happy' : '') + '" viewBox="0 0 120 110" aria-hidden="true" focusable="false">' +
      '<path d="M52 33v-9l12-7" fill="none"' + S + '/>' +
      '<circle class="th-robot-glow" cx="68" cy="15" r="10"/>' +
      '<circle class="th-robot-ball" cx="68" cy="15" r="5" fill="#f3b682"' + S + '/>' +
      '<rect x="37" y="74" width="44" height="24" rx="9" fill="#8aa4c2"' + S + '/>' +
      '<path d="M49 86h20" fill="none"' + S + '/>' +
      body +
      '<rect x="33" y="39" width="52" height="32" rx="8" fill="#ffffff"' + S + '/>' +
      '<g class="th-robot-eyes">' +
        '<g class="th-robot-open" fill="#1E2235"><ellipse cx="49" cy="55" rx="3.2" ry="4.8"/><ellipse cx="69" cy="55" rx="3.2" ry="4.8"/></g>' +
        '<path class="th-robot-happy" d="M45 57.5q4-7 8 0M65 57.5q4-7 8 0" fill="none" stroke="#1E2235" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</g>' +
    '</svg>';
  }
  /** Peach fill rises from the bottom of the ears/shell (y 80) to the top of the shell (y 30). */
  function robotClip(p) {
    p = Math.max(0, Math.min(1, +p || 0));
    var h = 52 * p;
    return { y: (81 - h).toFixed(2), h: h.toFixed(2) };
  }
  function setRobotFill(root, p) {
    $$('[data-fill-clip]', root).forEach(function (r) {
      var c = robotClip(p);
      r.setAttribute('y', c.y);
      r.setAttribute('height', c.h);
    });
  }
  NS.robotSvg = robotSvg;

  /* Cursor-tracking eyes: on a real mouse move, every visible robot's eyes shift up to
   * ±3.5 (SVG units) toward the pointer. Leaving the window recenters them. */
  var eyePt = null, eyeRaf = 0;
  var EYE_MAX = 3.5;
  function paintEyes() {
    eyeRaf = 0;
    $$('.th-robot-eyes').forEach(function (g) {
      var svg = g.ownerSVGElement;
      var r = svg && svg.getBoundingClientRect();
      if (!r || !r.width) return;
      if (!eyePt) { g.style.transform = ''; return; }
      var ex = r.left + r.width * (59 / 120), ey = r.top + r.height * (55 / 110);
      var vx = eyePt.x - ex, vy = eyePt.y - ey;
      var len = Math.sqrt(vx * vx + vy * vy);
      if (len < 1) { g.style.transform = 'translate(0px, 0px)'; return; }
      var k = Math.min(1, len / Math.max(60, r.width * 1.5)) * EYE_MAX / len;
      g.style.transform = 'translate(' + (vx * k).toFixed(2) + 'px, ' + (vy * k * 0.85).toFixed(2) + 'px)';
    });
  }
  function queueEyes() { if (!eyeRaf) eyeRaf = window.requestAnimationFrame(paintEyes); }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || prefersReduced()) return;
    eyePt = { x: e.clientX, y: e.clientY };
    queueEyes();
  }, { passive: true });
  function recenterEyes() { eyePt = null; queueEyes(); }
  document.addEventListener('pointerout', function (e) { if (!e.relatedTarget) recenterEyes(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', recenterEyes, { passive: true });
  window.addEventListener('blur', recenterEyes);

  /** Header robot helpers (level banner). */
  function bannerRobot() { return $('.th-banner-robot'); }
  var robotHappyTimer = 0;
  function robotHappy(ms) {
    var r = bannerRobot();
    if (!r) return;
    r.classList.add('is-happy');
    window.clearTimeout(robotHappyTimer);
    if (ms) robotHappyTimer = window.setTimeout(function () { r.classList.remove('is-happy'); }, ms);
  }

  /* ---------- DOM refs ---------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var main = $('#th-main');
  var modalRoot = $('#th-modal-root');
  var announcer = $('#th-announcer');
  var starChip = $('#th-star-chip');
  var soundToggle = $('#th-sound-toggle');
  var termsToggle = $('#th-terms-toggle');
  var homeLink = $('.th-home-link');
  var guideBtn = $('#th-guide-btn');

  /* ---------- Mouse | Trackpad segmented control (top bar, Welcome screen, All levels) ---------- */
  function deviceLabel(d) { return d === 'trackpad' ? t('deviceTrackpad') : t('deviceMouse'); }
  function deviceSwitchHtml(cls) {
    return '<div class="th-device ' + (cls || '') + '" role="group" aria-label="' + esc(t('deviceLabel')) + '">' +
      DEVICES.map(function (d) {
        return '<button type="button" class="th-device-btn" data-device="' + d + '" aria-pressed="' + (d === state.device) + '">' +
          '<span class="th-device-icon" aria-hidden="true">' + icon(d, 22) + '</span>' +
          '<span class="th-device-label">' + esc(deviceLabel(d)) + '</span></button>';
      }).join('') + '</div>';
  }
  /** Refresh pressed state + labels of every device control under `root`. */
  function paintDeviceButtons(root) {
    $$('.th-device', root).forEach(function (g) { g.setAttribute('aria-label', t('deviceLabel')); });
    $$('[data-device]', root).forEach(function (b) {
      if (b.tagName !== 'BUTTON') return;
      var d = b.getAttribute('data-device');
      b.setAttribute('aria-pressed', String(d === state.device));
      var lab = $('.th-device-label, .th-welcome-pill-text', b);
      if (lab) lab.textContent = deviceLabel(d);
      var ic = $('.th-device-icon', b);
      if (ic && !ic.firstChild) ic.innerHTML = icon(d, 22);
      b.title = deviceLabel(d);
    });
  }

  function announce(msg) {
    announcer.textContent = '';
    window.setTimeout(function () { announcer.textContent = msg; }, 30);
  }

  /* ---------- levels ---------- */
  function mouseLevels() { return Array.isArray(NS.MouseLevels) ? NS.MouseLevels : []; }
  function keyboardLevels() { return Array.isArray(NS.KeyboardLevels) ? NS.KeyboardLevels : []; }
  function allLevels() { return mouseLevels().concat(keyboardLevels()); }
  function findLevel(id) {
    var list = allLevels();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function totalLevels() { return Math.max(TOTAL_LEVELS, allLevels().length); }
  function isDone(id) { return state.progress[id] === true; }
  function starCount() {
    var n = Object.keys(state.progress).filter(function (k) { return state.progress[k] === true; }).length;
    return Math.min(n, totalLevels());
  }
  function allDone() {
    var list = allLevels();
    return list.length >= TOTAL_LEVELS && list.every(function (l) { return isDone(l.id); });
  }
  function nextLevelAfter(id) {
    var list = allLevels();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i + 1] || null;
    return null;
  }
  function firstIncomplete() {
    var list = allLevels();
    for (var i = 0; i < list.length; i++) if (!isDone(list[i].id)) return list[i];
    return null;
  }
  /** Continuous 1–11 numbering across both tracks. */
  function gnum(level) {
    var list = allLevels();
    for (var i = 0; i < list.length; i++) if (list[i].id === level.id) return i + 1;
    return level.number;
  }
  /** Where "Next" goes: the following level, or the first unfinished one after the last level. */
  function nextTarget(level) {
    var n = nextLevelAfter(level.id);
    if (n) return n;
    var f = firstIncomplete();
    return f && f.id !== level.id ? f : null;
  }
  function gateWanted() { return !isDone('mouse-2'); }
  function trackName(track) { return track === 'keyboard' ? t('keyboardTrack') : td('mouseTrack'); }
  function trackIcon(track, size) { return icon(track === 'keyboard' ? 'keyboard' : (isPad() ? 'trackpad' : 'mouse'), size || 24); }
  function levelHref(level) { return '#/level/' + encodeURIComponent(level.id); }

  /* ---------- chrome (top bar, html lang/dir) ---------- */
  function applyChrome() {
    var info = I18n.langInfo(state.lang);
    var html = document.documentElement;
    html.lang = state.lang;
    html.dir = info.dir;
    html.setAttribute('data-lang', state.lang);

    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    $('.th-brand').setAttribute('aria-label', t('appName') + ', ' + t('home'));

    $$('.th-lang-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === state.lang));
    });

    $$('[data-icon]').forEach(function (el) {
      if (!el.firstChild) el.innerHTML = icon(el.getAttribute('data-icon'), +el.getAttribute('data-icon-size') || 22);
    });
    html.setAttribute('data-device', state.device);
    paintDeviceButtons(document);
    if (guideBtn) {
      guideBtn.setAttribute('aria-label', t('trackpadGuide'));
      guideBtn.title = t('trackpadGuide');
      guideBtn.setAttribute('aria-expanded', String(state.guideOpen));
    }
    soundToggle.setAttribute('aria-pressed', String(state.sound));
    $('.th-toggle-icon', soundToggle).innerHTML = icon(state.sound ? 'sound-on' : 'sound-off', 22);
    $('.th-toggle-label', soundToggle).textContent = state.sound ? t('soundOn') : t('soundOff');
    soundToggle.setAttribute('aria-label', state.sound ? t('soundOn') : t('soundOff'));
    soundToggle.title = state.sound ? t('soundOn') : t('soundOff');

    termsToggle.hidden = state.lang === 'en';
    termsToggle.setAttribute('aria-pressed', String(state.showEnTerms));
    termsToggle.setAttribute('aria-label', t('showEnTerms'));
    termsToggle.title = t('showEnTerms');

    homeLink.hidden = state.view !== 'level';
    homeLink.setAttribute('aria-label', t('home'));
    var body = document.body;
    body.classList.toggle('view-level', state.view === 'level');
    body.classList.toggle('view-gate', state.view === 'gate');
    body.classList.toggle('view-home', state.view === 'home');
    updateStarChip();
  }

  function updateStarChip() {
    // While a freshly earned star is flying up here, keep showing the old count.
    var shown = Math.max(0, starCount() - (state.starFlying ? 1 : 0));
    var n = $('.th-star-chip-n', starChip);
    if (!n) {
      starChip.innerHTML = '<span class="th-star-chip-icon" aria-hidden="true"></span><span class="th-star-chip-n"></span>';
      n = $('.th-star-chip-n', starChip);
    }
    var ic = $('.th-star-chip-icon', starChip);
    if (ic && !ic.firstChild) ic.innerHTML = icon('star', 22);
    n.textContent = shown + ' / ' + totalLevels();
    starChip.setAttribute('aria-label', t('yourProgress') + ': ' + t('starsEarned', { n: starCount(), total: totalLevels() }));
  }

  function setTitle(extra) {
    document.title = (extra ? extra + ' · ' : '') + t('appName');
  }

  /* ---------- sound (Web Audio, no files) ---------- */
  var audioCtx = null;
  var master = null;
  function audio() {
    // Browsers block audio until the person has clicked or pressed a key.
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        audioCtx = new AC();
        master = audioCtx.createGain();
        master.gain.value = 0.7;
        master.connect(audioCtx.destination);
      } catch (e) { audioCtx = null; return null; }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  /** A soft wooden "mallet" note: two slightly detuned triangles + a quick 4th-partial
   * tick (the marimba bar's bright overtone), through a gentle low-pass, crisp decay. */
  function mallet(freq, start, dur, gain) {
    var c = audio();
    if (!c) return;
    var t0 = c.currentTime + start;
    var peak = gain || 0.15;
    var env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(peak, t0 + 0.006);
    env.gain.exponentialRampToValueAtTime(peak * 0.32, t0 + Math.min(0.1, dur * 0.3));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    var lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(8000, freq * 5), t0);
    lp.Q.value = 0.4;
    env.connect(lp);
    lp.connect(master);
    [['triangle', 1, -5, 1], ['triangle', 1, 6, 0.5], ['sine', 4, 0, 0.16]].forEach(function (v) {
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = v[0];
      o.frequency.setValueAtTime(freq * v[1], t0);
      o.detune.setValueAtTime(v[2], t0);
      g.gain.setValueAtTime(v[3], t0);
      if (v[1] > 1) g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
      o.connect(g);
      g.connect(env);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    });
  }
  var SOUNDS = {
    pop: function () { mallet(783.99, 0, 0.3, 0.2); mallet(1174.66, 0.05, 0.24, 0.07); },
    key: function () { mallet(1318.5, 0, 0.12, 0.07); },
    success: function () { mallet(659.25, 0, 0.42, 0.16); mallet(987.77, 0.09, 0.52, 0.14); },
    levelComplete: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { mallet(f, i * 0.1, 0.62, 0.15); });
      mallet(1567.98, 0.46, 0.85, 0.06);
    },
    gentle: function () { mallet(392, 0, 0.5, 0.09); mallet(523.25, 0.14, 0.55, 0.07); }
  };
  function playSound(type) {
    if (!state.sound) return;
    var fn = SOUNDS[type] || SOUNDS.pop;
    try { fn(); } catch (e) { /* audio is optional */ }
  }

  /* ---------- read aloud (Web Speech API) ---------- */
  var hasSpeech = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  function voicesFor(lang) {
    if (!hasSpeech) return { voice: null, known: false };
    var voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return { voice: null, known: false };
    var code = I18n.langInfo(lang).speech.toLowerCase();
    var exact = voices.filter(function (v) { return String(v.lang).toLowerCase().replace('_', '-') === code; });
    var prefix = voices.filter(function (v) { return String(v.lang).toLowerCase().indexOf(lang) === 0; });
    var list = exact.length ? exact : prefix;
    var local = list.filter(function (v) { return v.localService; });
    return { voice: (local[0] || list[0] || null), known: true };
  }
  function cleanForSpeech(text) {
    var s = String(text || '')
      .replace(/\s*\(⁦[^)]*⁩\)/g, '')     // English helper words
      .replace(/[⁦-⁩]/g, '')
      .replace(/✕/g, 'X');
    try { s = s.replace(/[\p{Extended_Pictographic}️‍]/gu, ''); } catch (e) { /* old engines */ }
    return s.replace(/\s{2,}/g, ' ').trim();
  }
  function setSpeakingUI(on) {
    $$('.th-speak').forEach(function (b) {
      b.classList.toggle('is-speaking', on);
      b.setAttribute('aria-pressed', String(on));
      var label = $('.th-speak-label', b);
      if (label) label.textContent = on ? t('stopReading') : t('readAloud');
    });
  }
  function stopSpeaking() {
    if (hasSpeech) window.speechSynthesis.cancel();
    setSpeakingUI(false);
  }
  function speak(text) {
    if (!hasSpeech || !text) return false;
    var clean = cleanForSpeech(text);
    if (!clean) return false;
    var found = voicesFor(state.lang);
    if (found.known && !found.voice && state.lang !== 'en') {
      showHint(t('noVoice'), true);
      return false;
    }
    var synth = window.speechSynthesis;
    synth.cancel();
    var u = new window.SpeechSynthesisUtterance(clean);
    u.lang = I18n.langInfo(state.lang).speech;
    if (found.voice) u.voice = found.voice;
    u.rate = 0.88;
    u.pitch = 1;
    u.onstart = function () { setSpeakingUI(true); };
    u.onend = u.onerror = function () { setSpeakingUI(false); };
    synth.speak(u);
    return true;
  }
  if (hasSpeech && typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', function () { /* warms the voice list */ });
    window.speechSynthesis.getVoices();
  }

  /* ---------- confetti ---------- */
  /* A small, themed burst of stars and dots from one point (no full-screen cannons). */
  var confetti = { canvas: $('#th-confetti'), parts: [], raf: 0 };
  var BURST_COLORS = ['#FFC63D', '#F0846A', '#8FCB9B', '#9CC0F5', '#C3B1EE'];
  function celebrate(origin, strength) {
    if (prefersReduced()) return;
    var cv = confetti.canvas;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    var o = origin || stageCenter() || { x: w / 2, y: h * 0.5 };
    var count = Math.round(34 * (strength || 1));
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      var sp = 3 + Math.random() * 5.5;
      confetti.parts.push({
        x: o.x, y: o.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2.2,
        r: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.2,
        color: BURST_COLORS[i % BURST_COLORS.length],
        shape: i % 3 === 0 ? 0 : (i % 3 === 1 ? 1 : 2),
        life: 0, max: 70 + Math.random() * 30
      });
    }
    cv.classList.add('is-active');
    if (!confetti.raf) confetti.raf = window.requestAnimationFrame(stepConfetti);
  }
  function starPath(ctx, r) {
    ctx.beginPath();
    for (var k = 0; k < 10; k++) {
      var rr = k % 2 ? r * 0.45 : r;
      var ang = -Math.PI / 2 + k * Math.PI / 5;
      ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
  }
  function stepConfetti() {
    var cv = confetti.canvas;
    var ctx = cv.getContext('2d');
    var dpr = cv.width / Math.max(1, window.innerWidth);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    confetti.parts = confetti.parts.filter(function (p) { return p.life < p.max; });
    confetti.parts.forEach(function (p) {
      p.life++;
      p.vy += 0.16; p.vx *= 0.97; p.vy *= 0.97;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#1E2235';
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.globalAlpha = Math.max(0, 1 - Math.pow(p.life / p.max, 2));
      if (p.shape === 0) { starPath(ctx, p.r * 1.3); ctx.fill(); ctx.stroke(); }
      else if (p.shape === 1) { ctx.beginPath(); ctx.arc(0, 0, p.r / 1.7, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillRect(-p.r * 0.5, -p.r * 0.5, p.r, p.r); }
      ctx.restore();
    });
    if (confetti.parts.length) {
      confetti.raf = window.requestAnimationFrame(stepConfetti);
    } else {
      confetti.raf = 0;
      ctx.clearRect(0, 0, cv.width, cv.height);
      cv.classList.remove('is-active');
    }
  }

  /* ---------- pointer tracking (for the reward origin + ghost demo stop) ---------- */
  var lastPtr = null;
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    lastPtr = { x: e.clientX, y: e.clientY };
  }, { capture: true, passive: true });
  document.addEventListener('pointerdown', function (e) { lastPtr = { x: e.clientX, y: e.clientY }; }, { capture: true, passive: true });

  function stageCenter() {
    var st = $('#th-stage');
    if (!st) return null;
    var r = st.getBoundingClientRect();
    if (!r.width) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  /** Where the reward starts: the learner's last pointer spot on the stage, else its centre. */
  function rewardOrigin() {
    var st = $('#th-stage');
    if (st && lastPtr) {
      var r = st.getBoundingClientRect();
      if (lastPtr.x >= r.left && lastPtr.x <= r.right && lastPtr.y >= r.top && lastPtr.y <= r.bottom) return lastPtr;
    }
    return stageCenter();
  }

  /* ---------- flying star reward ---------- */
  function flyStar(from, done) {
    var target = $('.th-star-chip-icon', starChip) || starChip;
    var tr = target.getBoundingClientRect();
    if (prefersReduced() || !from || !tr.width || typeof document.body.animate !== 'function') { done(); return; }
    var S = 64;
    var el = document.createElement('div');
    el.className = 'th-fly-star';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = icon('star', S);
    document.body.appendChild(el);
    var sx = from.x - S / 2, sy = from.y - S / 2;
    var ex = tr.left + tr.width / 2 - S / 2, ey = tr.top + tr.height / 2 - S / 2;
    var mx = sx + (ex - sx) * 0.45, my = Math.min(sy, ey) + (sy - Math.min(sy, ey)) * 0.25 - 60;
    function tf(x, y, s, r) { return 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s + ') rotate(' + r + 'deg)'; }
    var anim;
    try {
      anim = el.animate([
        { transform: tf(sx, sy, 0.3, -40), opacity: 0 },
        { transform: tf(sx, sy - 26, 1.2, 0), opacity: 1, offset: 0.24 },
        { transform: tf(mx, my, 0.85, 30), opacity: 1, offset: 0.62 },
        { transform: tf(ex, ey, 0.36, 72), opacity: 1 }
      ], { duration: 920, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' });
    } catch (e) { el.remove(); done(); return; }
    var finished = false;
    function end() { if (finished) return; finished = true; if (el.parentNode) el.parentNode.removeChild(el); done(); }
    anim.onfinish = end;
    window.setTimeout(end, 1400); // safety net (background tabs throttle animations)
  }
  function tickStarChip() {
    updateStarChip();
    restartAnimation(starChip, 'is-ticking');
  }

  /* ---------- ghost cursor visual guide ----------
   * A soft "ghost" arrow shows the learner what to do whenever they are not doing it:
   *  - Welcome Gate: glides from circle to circle, previewing the hover ring filling
   *    (it never triggers anything), on open and again after ~5s without input.
   *  - Level 1 Win Card / Continue bar: previews hovering the Continue circle after ~4s.
   *  - Mouse levels: demonstrates the CURRENT next action (the level's ghost plan) on
   *    entry and again after ~6s without input.
   * Any real pointer movement, click, key, wheel or touch fades it out in 150ms.
   * Purely visual (pointer-events: none) and skipped under prefers-reduced-motion. */
  var GHOST_ARROW = '<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true" focusable="false">' +
    '<path d="M5 3 L5 35 L13.5 27 L19.5 40 L25.5 37.5 L19.5 24.8 L31 24.8 Z" fill="#fff" stroke="#1E2235" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  var GHOST_IDLE = { gate: 5000, win: 4000, level: 6000 };
  var GHOST_FADE_MS = 150;
  function ghostMouseBadge(part) {
    if (isPad()) {
      // Mini trackpad: 1 sun fingertip for a tap / drag, 2 for a right-click or scroll.
      var two = part === 'right' || part === 'wheel';
      var dot = function (cx) { return '<circle cx="' + cx + '" cy="11" r="3.4" fill="#FFC63D" stroke="#1E2235" stroke-width="1.6"/>'; };
      return '<svg viewBox="0 0 34 28" width="34" height="28" aria-hidden="true" focusable="false">' +
        '<rect x="2" y="2" width="30" height="24" rx="5" fill="#fff" stroke="#1E2235" stroke-width="2"/>' +
        '<path d="M2 19.5h30" stroke="#1E2235" stroke-width="1.4" stroke-opacity=".45"/>' +
        (part ? (two ? dot(13) + dot(21) : dot(17)) : '') + '</svg>';
    }
    var L =part === 'left' ? '#FFC63D' : '#fff', R = part === 'right' ? '#FFC63D' : '#fff', W = part === 'wheel' ? '#F0846A' : '#C9CCD8';
    return '<svg viewBox="0 0 28 36" width="28" height="36" aria-hidden="true" focusable="false">' +
      '<path d="M14 2C7 2 3 7 3 14v8c0 7 5 12 11 12s11-5 11-12v-8C25 7 21 2 14 2z" fill="#fff"/>' +
      '<path d="M13.4 2.2C7.3 2.6 3.3 7.3 3.1 14H13.4z" fill="' + L + '"/><path d="M14.6 2.2C20.7 2.6 24.7 7.3 24.9 14H14.6z" fill="' + R + '"/>' +
      '<path d="M14 2C7 2 3 7 3 14v8c0 7 5 12 11 12s11-5 11-12v-8C25 7 21 2 14 2zM14 2v12M3 14h22" fill="none" stroke="#1E2235" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="12" y="5" width="4" height="7" rx="2" fill="' + W + '" stroke="#1E2235" stroke-width="1.6"/></svg>';
  }

  var ghost = null;        // { layer, stop(fade), kind }
  var ghostArmTimer = 0;   // pending (re)play
  var pointerHeld = false; // a real button is down (never interrupt a drag in progress)

  function stopGhost(fade) {
    if (!ghost) return;
    var g = ghost;
    ghost = null;
    g.stop(!!fade);
  }
  function disarmGhost() {
    window.clearTimeout(ghostArmTimer);
    ghostArmTimer = 0;
  }

  /** Builds an empty ghost layer inside `host`; returns helpers shared by every ghost kind. */
  function ghostLayer(host, extraClass) {
    var layer = document.createElement('div');
    layer.className = 'th-ghost' + (extraClass ? ' ' + extraClass : '');
    layer.setAttribute('aria-hidden', 'true');
    host.appendChild(layer);
    var anims = [];
    var removed = false;
    function remove() {
      if (removed) return;
      removed = true;
      anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* ignore */ } });
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }
    function stop(fade) {
      if (ghost && ghost.layer === layer) ghost = null;
      if (removed) return;
      if (fade && typeof layer.animate === 'function') {
        anims.forEach(function (a) { try { a.pause(); } catch (e) { /* ignore */ } });
        var f;
        try {
          f = layer.animate([{ opacity: getComputedStyle(layer).opacity }, { opacity: 0 }], { duration: GHOST_FADE_MS, easing: 'ease-out', fill: 'forwards' });
        } catch (e) { remove(); return; }
        f.onfinish = remove;
        window.setTimeout(remove, GHOST_FADE_MS + 250); // background tabs throttle animations
      } else {
        remove();
      }
    }
    try {
      anims.push(layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out', fill: 'forwards' }));
    } catch (e) { /* fine: shows at full opacity */ }
    return { layer: layer, anims: anims, stop: stop };
  }

  /** Hover-circle preview: glide onto each circle in turn, pause while a ghost ring fills
   * around it, then glide on. Loops until real input. One circle: in, fill, out, repeat. */
  function ghostCircles(host, els) {
    stopGhost();
    if (prefersReduced() || !host || !host.isConnected || typeof host.animate !== 'function') return;
    var hr = host.getBoundingClientRect();
    var pts = (els || []).filter(function (el) { return el && el.isConnected; }).map(function (el) {
      var r = el.getBoundingClientRect();
      var rad = Math.min(r.width, r.height) / 2;
      var cx = r.left - hr.left + r.width / 2, cy = r.top - hr.top + r.height / 2;
      // The arrow tip rests inside the circle, just below the label so it never hides the words.
      return { cx: cx, cy: cy, r: rad, x: cx + rad * 0.16, y: cy + rad * 0.42 };
    }).filter(function (p) { return p.r > 8; });
    if (!pts.length || !hr.width) return;

    var g = ghostLayer(host, 'th-ghost--circles');
    var layer = g.layer, anims = g.anims;
    layer.innerHTML = '<div class="th-ghost-cursor">' + GHOST_ARROW + '</div>';
    var cursor = layer.firstChild;
    var rings = pts.map(function (p) {
      var wrap = document.createElement('div');
      wrap.className = 'th-ghost-ring';
      wrap.style.left = (p.cx - p.r) + 'px';
      wrap.style.top = (p.cy - p.r) + 'px';
      wrap.style.width = wrap.style.height = (p.r * 2) + 'px';
      wrap.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle class="th-ghost-ring-fill" cx="50" cy="50" r="46" pathLength="100"/></svg>';
      layer.appendChild(wrap);
      return wrap.querySelector('.th-ghost-ring-fill');
    });

    var GLIDE = 1000, FILL = HOVER_FILL_MS, HOLD = 300, OUT = 200;
    var DWELL = FILL + HOLD + OUT;
    function at(p) { return 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)'; }
    var ease = 'cubic-bezier(.4,0,.2,1)';
    var T, frames = [], ringStarts = [];
    if (pts.length === 1) {
      var p = pts[0];
      var rtl = document.documentElement.dir === 'rtl';
      var s = {
        x: Math.max(16, Math.min(hr.width - 40, p.x + (rtl ? 1 : -1) * Math.max(120, p.r * 1.1))),
        y: Math.max(16, Math.min(hr.height - 44, p.y + p.r * 0.5))
      };
      var IN = 350, REST = 900;
      T = IN + GLIDE + DWELL + IN + REST;
      frames = [
        { offset: 0, transform: at(s), opacity: 0 },
        { offset: IN / T, transform: at(s), opacity: 0.92, easing: ease },
        { offset: (IN + GLIDE) / T, transform: at(p), opacity: 0.92 },
        { offset: (IN + GLIDE + DWELL) / T, transform: at(p), opacity: 0.92 },
        { offset: (IN + GLIDE + DWELL + IN) / T, transform: at(p), opacity: 0 },
        { offset: 1, transform: at(s), opacity: 0 }
      ];
      ringStarts = [IN + GLIDE];
    } else {
      var SEG = GLIDE + DWELL;
      T = SEG * pts.length;
      var last = pts[pts.length - 1];
      frames.push({ offset: 0, transform: at(last), opacity: 0.92, easing: ease });
      pts.forEach(function (pt, i) {
        var t0 = i * SEG;
        frames.push({ offset: (t0 + GLIDE) / T, transform: at(pt), opacity: 0.92 });
        frames.push({ offset: Math.min(1, (t0 + SEG) / T), transform: at(pt), opacity: 0.92, easing: ease });
        ringStarts.push(t0 + GLIDE);
      });
      frames[frames.length - 1].offset = 1;
      // Ends where it started (on the last circle), so the loop is seamless.
    }
    try {
      anims.push(cursor.animate(frames, { duration: T, iterations: Infinity, fill: 'both' }));
      rings.forEach(function (ring, i) {
        var a = ringStarts[i];
        anims.push(ring.animate([
          { offset: 0, strokeDashoffset: '100', opacity: 0 },
          { offset: a / T, strokeDashoffset: '100', opacity: 0 },
          { offset: (a + 60) / T, strokeDashoffset: '96', opacity: 0.9 },
          { offset: (a + FILL) / T, strokeDashoffset: '0', opacity: 0.9 },
          { offset: (a + FILL + HOLD) / T, strokeDashoffset: '0', opacity: 0.9 },
          { offset: Math.min(1, (a + FILL + HOLD + OUT) / T), strokeDashoffset: '0', opacity: 0 },
          { offset: 1, strokeDashoffset: '100', opacity: 0 }
        ], { duration: T, iterations: Infinity, fill: 'both' }));
      });
    } catch (e) { g.stop(false); return; }
    ghost = { layer: layer, stop: g.stop, kind: 'circles' };
  }

  /** One ~2s demonstration of a mouse action on the current target.
   * opts: { host, kind: 'hover'|'click'|'double'|'right'|'drag'|'wheel', target, to } */
  function ghostDemo(opts) {
    stopGhost();
    if (prefersReduced() || !opts) return;
    var host = opts.host, target = opts.target;
    if (!host || !target || !target.isConnected || !host.isConnected) return;
    if (typeof host.animate !== 'function') return;
    var hr = host.getBoundingClientRect(), tr = target.getBoundingClientRect();
    if (!hr.width || !tr.width) return;
    var kind = opts.kind || 'hover';
    var rtl = document.documentElement.dir === 'rtl';
    function rel(r) { return { x: r.left - hr.left + r.width / 2, y: r.top - hr.top + r.height / 2 }; }
    function clampPt(p) { return { x: Math.max(20, Math.min(hr.width - 40, p.x)), y: Math.max(20, Math.min(hr.height - 44, p.y)) }; }
    var T = clampPt(rel(tr));
    var start = clampPt({ x: T.x + (rtl ? 150 : -150), y: T.y + 110 });
    if (Math.abs(start.x - T.x) + Math.abs(start.y - T.y) < 80) start = clampPt({ x: T.x + (rtl ? -150 : 150), y: T.y - 90 });
    var D = opts.to && opts.to.isConnected ? clampPt(rel(opts.to.getBoundingClientRect())) : null;

    var g = ghostLayer(host);
    var layer = g.layer, anims = g.anims;
    var part = kind === 'right' ? 'right' : kind === 'wheel' ? 'wheel' : kind === 'hover' ? '' : 'left';
    layer.innerHTML = '<div class="th-ghost-cursor">' + GHOST_ARROW +
      (part ? '<span class="th-ghost-badge">' + ghostMouseBadge(part) + (kind === 'wheel' ? '<span class="th-ghost-chev"></span>' : '') + '</span>' : '') +
      '</div>';
    var cursor = layer.firstChild;
    var badge = cursor.querySelector('.th-ghost-badge');
    var DUR = kind === 'drag' ? 2400 : 2100;

    function at(p, s, extra) { return 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) scale(' + (s || 1) + ')' + (extra || ''); }
    var frames;
    if (kind === 'hover') {
      frames = [
        { transform: at(start), opacity: 0 }, { transform: at(start), opacity: 0.92, offset: 0.1 },
        { transform: at(T), offset: 0.5 }, { transform: at({ x: T.x + 14, y: T.y - 10 }), offset: 0.62 },
        { transform: at({ x: T.x - 12, y: T.y + 6 }), offset: 0.74 }, { transform: at(T), opacity: 0.92, offset: 0.86 },
        { transform: at(T), opacity: 0 }
      ];
    } else if (kind === 'drag' && D) {
      var grab = { x: T.x, y: T.y };
      frames = [
        { transform: at(start), opacity: 0 }, { transform: at(start), opacity: 0.92, offset: 0.08 },
        { transform: at(grab), offset: 0.32 }, { transform: at(grab, 0.9), offset: 0.38 },
        { transform: at(D, 0.9), offset: 0.8 }, { transform: at(D, 1), opacity: 0.92, offset: 0.88 },
        { transform: at(D), opacity: 0 }
      ];
    } else {
      frames = [
        { transform: at(start), opacity: 0 }, { transform: at(start), opacity: 0.92, offset: 0.1 },
        { transform: at(T), offset: 0.45 }, { transform: at(T, 0.9), offset: 0.5 }, { transform: at(T, 1), offset: 0.55 },
        { transform: at(T, kind === 'double' ? 0.9 : 1), offset: 0.6 }, { transform: at(T, 1), opacity: 0.92, offset: 0.86 },
        { transform: at(T), opacity: 0 }
      ];
    }
    try {
      anims.push(cursor.animate(frames, { duration: DUR, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }));
      if (badge) {
        anims.push(badge.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.4 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }],
          { duration: DUR, fill: 'forwards' }));
      }
      var ripple = function (p, delay, cls) {
        var rp = document.createElement('span');
        rp.className = 'th-ghost-ripple' + (cls ? ' ' + cls : '');
        rp.style.left = p.x + 'px';
        rp.style.top = p.y + 'px';
        layer.appendChild(rp);
        anims.push(rp.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.35)', opacity: 0.9, offset: 0.05 },
          { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }], { duration: 620, delay: delay, easing: 'ease-out', fill: 'both' }));
      };
      if (kind === 'click' || kind === 'right') ripple(T, DUR * 0.5, kind === 'right' ? 'is-right' : '');
      if (kind === 'double') { ripple(T, DUR * 0.5); ripple(T, DUR * 0.6); }
      if (kind === 'drag' && D) {
        var chip = document.createElement('span');
        chip.className = 'th-ghost-carry';
        layer.appendChild(chip);
        anims.push(chip.animate([
          { transform: at(grab, 1, ' translate(-50%,-50%)'), opacity: 0 }, { transform: at(grab, 1, ' translate(-50%,-50%)'), opacity: 0, offset: 0.36 },
          { transform: at(grab, 1, ' translate(-50%,-50%)'), opacity: 0.85, offset: 0.4 }, { transform: at(D, 1, ' translate(-50%,-50%)'), opacity: 0.85, offset: 0.8 },
          { transform: at(D, 0.4, ' translate(-50%,-50%)'), opacity: 0, offset: 0.9 }, { transform: at(D, 0.4, ' translate(-50%,-50%)'), opacity: 0 }
        ], { duration: DUR, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }));
      }
    } catch (e) { g.stop(false); return; }

    var self = { layer: layer, stop: g.stop, kind: kind };
    // Finished on its own: clear it and replay after the next idle stretch.
    anims[1].onfinish = function () {
      if (ghost !== self) return;
      ghost = null;
      g.stop(false);
      armGhost();
    };
    ghost = self;
  }

  /** What the ghost should show right now (null = nothing here). */
  function ghostContext() {
    if (prefersReduced()) return null;
    if (state.view === 'gate') {
      var gate = $('.th-gate');
      if (!gate || gate.classList.contains('is-leaving')) return null;
      var bot = $('.th-welcome-robot', gate);
      if (!bot) return null;
      return {
        delay: GHOST_IDLE.gate,
        run: function () {
          ghostCircles(gate, [bot]);
          // His antenna ball glows while he shows the way.
          restartAnimation(bot, 'is-tip');
          window.setTimeout(function () { bot.classList.remove('is-tip'); }, 3600);
        }
      };
    }
    if (state.view !== 'level' || state.handoff || state.certOpen) return null;
    if (state.winCard) {
      var dlg = $('.th-modal-dialog', modalRoot);
      var hb = dlg && $('[data-hover]:not(.is-chosen)', dlg);
      return hb ? { delay: GHOST_IDLE.win, run: function () { ghostCircles(dlg, [hb]); } } : null;
    }
    if (state.continueBar) {
      var wrapEl = $('.th-stage-wrap');
      var cb = $('.th-continue [data-hover]:not(.is-chosen)');
      return wrapEl && cb ? { delay: GHOST_IDLE.win, run: function () { ghostCircles(wrapEl, [cb]); } } : null;
    }
    if (modalOpen() || state.completedThisMount || typeof state.ghostPlan !== 'function') return null;
    return {
      delay: GHOST_IDLE.level,
      run: function () {
        var plan = null;
        try { plan = state.ghostPlan(); } catch (e) { plan = null; }
        if (plan && plan.target) ghostDemo({ host: $('.th-stage-wrap'), kind: plan.kind, target: plan.target, to: plan.to });
      }
    };
  }

  /** (Re)schedules the ghost for the current screen after `delay` ms (default: its idle time). */
  function armGhost(delay) {
    disarmGhost();
    var ctx = ghostContext();
    if (!ctx) return;
    ghostArmTimer = window.setTimeout(function () {
      ghostArmTimer = 0;
      if (ghost) return;                                   // already showing
      if (pointerHeld || document.hidden) { armGhost(); return; }
      var now = ghostContext();
      if (now) now.run();
    }, delay != null ? delay : ctx.delay);
  }

  /* Real input: fade the ghost out at once and restart the idle clock. */
  var ghostLastPt = null;
  function onGhostInput(e) {
    if (e.type === 'pointermove') {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen' || !e.pointerType) {
        var p = { x: e.clientX, y: e.clientY };
        var same = ghostLastPt && Math.abs(p.x - ghostLastPt.x) + Math.abs(p.y - ghostLastPt.y) < 2;
        ghostLastPt = p;
        if (same) return; // layout shifts can re-fire a move without the hand moving
      }
    }
    if (e.type === 'pointerdown') pointerHeld = true;
    if (e.type === 'pointerup' || e.type === 'pointercancel') pointerHeld = false;
    if (ghost) stopGhost(true);
    armGhost();
  }
  ['pointermove', 'pointerdown', 'pointerup', 'pointercancel', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, onGhostInput, { capture: true, passive: true });
  });
  window.addEventListener('blur', function () { pointerHeld = false; });

  /* ---------- live mouse mirror (mouse levels) ----------
   * Real left / right button presses on the stage light up and press down the
   * matching button on the banner's mouse diagram, live. The right-click menu is
   * suppressed on the stage only. */
  function wireMirror(stage) {
    var held = { left: false, right: false };
    var wheelTimer = 0;
    function visual() { return $('.th-banner-visual'); }
    function paint() {
      var v = visual();
      if (!v) return;
      var l = $('.m-svg-btn--left', v), r = $('.m-svg-btn--right', v);
      if (l) l.classList.toggle('is-pressed', held.left);
      if (r) r.classList.toggle('is-pressed', held.right);
      // Trackpad diagram: the pad itself lights up while a press is held.
      var pad = $('.m-tp-pad', v);
      if (pad) pad.classList.toggle('is-pressed', held.left || held.right);
    }
    function fromButtons(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var b = typeof e.buttons === 'number' ? e.buttons : 0;
      var l = !!(b & 1), r = !!(b & 2);
      if (l !== held.left || r !== held.right) { held.left = l; held.right = r; paint(); }
    }
    function onDown(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (typeof e.buttons !== 'number' || !e.buttons) {
        if (e.button === 0) held.left = true;
        if (e.button === 2) held.right = true;
        paint();
      } else fromButtons(e);
    }
    function onUp(e) { fromButtons(e); }
    function onMove(e) { if (held.left || held.right || e.buttons) fromButtons(e); }
    function release() { held.left = held.right = false; paint(); }
    function onCtx(e) { e.preventDefault(); }
    function onWheel() {
      var w = $('.m-svg-wheel', visual() || document.createElement('div'));
      if (!w) return;
      w.classList.add('is-rolling');
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(function () { w.classList.remove('is-rolling'); }, 260);
    }
    stage.addEventListener('pointerdown', onDown, true);
    stage.addEventListener('mousedown', onDown, true);
    document.addEventListener('pointerup', onUp, true);
    document.addEventListener('mouseup', onUp, true);
    document.addEventListener('pointermove', onMove, { capture: true, passive: true });
    stage.addEventListener('contextmenu', onCtx);
    stage.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('blur', release);
    return {
      paint: paint,
      cleanup: function () {
        window.clearTimeout(wheelTimer);
        stage.removeEventListener('pointerdown', onDown, true);
        stage.removeEventListener('mousedown', onDown, true);
        document.removeEventListener('pointerup', onUp, true);
        document.removeEventListener('mouseup', onUp, true);
        document.removeEventListener('pointermove', onMove, { capture: true, passive: true });
        stage.removeEventListener('contextmenu', onCtx);
        stage.removeEventListener('wheel', onWheel, { passive: true });
        window.removeEventListener('blur', release);
      }
    };
  }

  /* ---------- instruction banner ---------- */
  var hintTimer = 0;
  function bannerRefs() {
    return {
      banner: $('.th-banner'),
      instr: $('#th-instr'),
      why: $('.th-why'),
      substep: $('.th-substep'),
      terms: $('.th-terms'),
      visual: $('.th-banner-visual'),
      hint: $('.th-hint'),
      hintText: $('.th-hint-text'),
      stage: $('#th-stage')
    };
  }

  function formatSubStep(sub) {
    if (sub == null || sub === '' || sub === false) return '';
    if (typeof sub === 'object') {
      var a = sub.current != null ? sub.current : sub.step;
      var b = sub.total;
      if (a != null && b != null) return t('stepOf', { a: a, b: b });
      return pick(sub);
    }
    return String(sub);
  }

  function renderInstruction(animate) {
    var r = bannerRefs();
    if (!r.instr) return;
    var ins = state.instruction;
    if (r.instr.textContent !== ins.text) {
      r.instr.textContent = ins.text;
      if (animate) restartAnimation(r.instr, 'is-updating');
    }
    if (r.why) {
      var why = ins.why || '';
      r.why.hidden = !why;
      if (r.why.textContent !== why) r.why.textContent = why;
      r.banner.classList.toggle('has-why', !!why);
    }
    var sub = formatSubStep(ins.subStep);
    r.substep.hidden = !sub;
    if (sub && r.substep.textContent !== sub) {
      r.substep.textContent = sub;
      restartAnimation(r.substep, 'is-updating');
    }
    if (r.visual.getAttribute('data-html') !== String(ins.visualHtml || '')) {
      r.visual.innerHTML = ins.visualHtml || '';
      r.visual.setAttribute('data-html', String(ins.visualHtml || ''));
      if (state.mirror) state.mirror.paint();
    }
    r.visual.hidden = !ins.visualHtml;
    r.banner.classList.toggle('has-visual', !!ins.visualHtml);

    var showTerms = state.showEnTerms && state.lang !== 'en' && Array.isArray(ins.terms) && ins.terms.length;
    r.terms.hidden = !showTerms;
    if (showTerms) {
      r.terms.innerHTML = '<span class="th-terms-label">' + esc(t('englishWords')) + ':</span> ' +
        ins.terms.filter(function (k) { return I18n.TERMS[k]; }).map(function (k) {
          var e = I18n.TERMS[k];
          return '<span class="th-term"><bdi class="th-term-en" lang="en" dir="ltr">' + esc(e.en) + '</bdi>' +
            '<span aria-hidden="true"> = </span><bdi>' + esc(e[state.lang] || e.en) + '</bdi></span>';
        }).join('');
    }
  }

  function setInstruction(o) {
    o = o || {};
    var ins = state.instruction;
    ins.text = o.text != null ? String(o.text) : '';
    ins.why = o.why != null ? String(o.why) : '';
    ins.subStep = o.subStep != null ? o.subStep : null;
    ins.hintText = o.hintText != null ? String(o.hintText) : '';
    ins.terms = Array.isArray(o.terms) ? o.terms : null;
    if (o.visualHtml !== undefined) ins.visualHtml = o.visualHtml || '';
    clearNudge();
    hideHint();
    renderInstruction(true);
    resetIdle();
  }

  function showHint(message, withSound) {
    var r = bannerRefs();
    if (!r.hint || !message) return;
    r.hintText.textContent = message;
    r.hint.hidden = false;
    restartAnimation(r.hint, 'is-shown');
    // The robot "has a tip": his antenna ball lights up sun-yellow.
    restartAnimation(bannerRobot(), 'is-tip');
    if (withSound) playSound('gentle');
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(hideHint, 5200);
  }
  function hideHint() {
    window.clearTimeout(hintTimer);
    var r = bannerRefs();
    if (r.hint) { r.hint.classList.remove('is-shown'); r.hint.hidden = true; }
    var rb = bannerRobot();
    if (rb) rb.classList.remove('is-tip');
  }
  function pulseHint(message) {
    var r = bannerRefs();
    if (r.banner) restartAnimation(r.banner, 'is-nudging');
    showHint(message || state.instruction.hintText || t('idleHint'), true);
  }

  function restartAnimation(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth; // reflow so the animation plays again
    el.classList.add(cls);
  }

  /* ---------- idle nudges (Golden Rule: read the screen) ---------- */
  /* The shell owns the ONE idle timer. Levels report progress with api.activity()
   * and say what to light up with api.setTargets(). */
  var idleTimer = 0, nudgeClearTimer = 0;
  function modalOpen() { return !!modalRoot.firstChild; }
  function idlePaused() {
    return state.view !== 'level' || modalOpen() || state.completedThisMount || !!state.continueBar || !!state.handoff;
  }
  function resetIdle() {
    window.clearTimeout(idleTimer);
    if (idlePaused()) return;
    idleTimer = window.setTimeout(idleNudge, IDLE_MS);
  }
  function currentTargets() {
    var stage = $('#th-stage');
    if (state.targets) {
      return state.targets.filter(function (el) { return el && el.isConnected; });
    }
    // Fallback for levels that have not adopted setTargets(): first [data-th-target].
    var el = stage && stage.querySelector('[data-th-target]');
    return el ? [el] : [];
  }
  function idleNudge() {
    if (idlePaused()) return;
    var r = bannerRefs();
    if (!r.banner) return;
    restartAnimation(r.banner, 'is-nudging');
    $$('.th-nudge').forEach(function (el) { el.classList.remove('th-nudge'); });
    currentTargets().forEach(function (el) { el.classList.add('th-nudge'); });
    showHint(state.instruction.hintText || t('idleHint'), false);
    window.clearTimeout(nudgeClearTimer);
    nudgeClearTimer = window.setTimeout(clearNudge, 5500);
    idleTimer = window.setTimeout(idleNudge, IDLE_MS + 6000);
  }
  function clearNudge() {
    window.clearTimeout(nudgeClearTimer);
    var r = bannerRefs();
    if (r.banner) r.banner.classList.remove('is-nudging');
    $$('.th-nudge').forEach(function (el) { el.classList.remove('th-nudge'); });
  }
  function setTargets(els) {
    var list;
    if (els == null) list = [];
    else if (Array.isArray(els)) list = els.slice();
    else if (typeof els.length === 'number' && !els.nodeType) list = Array.prototype.slice.call(els);
    else list = [els];
    // Drop glow from anything no longer a target.
    $$('.th-nudge').forEach(function (el) { if (list.indexOf(el) < 0) el.classList.remove('th-nudge'); });
    $$('.th-target').forEach(function (el) { if (list.indexOf(el) < 0) el.classList.remove('th-target'); });
    state.targets = list.filter(function (el) { return el && el.nodeType === 1; });
    // "Only the target moves": the current target(s) carry the one warm sun halo.
    state.targets.forEach(function (el) { el.classList.add('th-target'); });
  }
  function activity() {
    clearNudge();
    resetIdle();
  }
  function focusStage() {
    var st = $('#th-stage');
    if (st) { try { st.focus({ preventScroll: true }); } catch (e) { st.focus(); } }
  }
  ['pointerdown', 'touchstart', 'wheel'].forEach(function (ev) {
    document.addEventListener(ev, function () { audio(); }, { capture: true, passive: true }); // unlock audio on first gesture
  });

  /* ---------- hover-to-activate circles (Welcome Gate + Level 1 "Next") ----------
   * Safety rules: a parked cursor never triggers (we need real movement INSIDE a
   * circle after it appears); fill ≈1.3s; slipping out drains ≈2× slower; progress
   * never transfers between circles; blur / tab switch resets everything.
   * Click, tap, Enter and Space activate immediately (they are real <button>s). */
  var HOVER_FILL_MS = 1300;
  var HOVER_DRAIN_MS = 2600;
  var HOVER_ARM_PX = 6;

  function hoverRingSvg() {
    return '<svg class="th-hover-ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<circle class="th-hover-ring-track" cx="50" cy="50" r="46"/>' +
      '<circle class="th-hover-ring-fill" cx="50" cy="50" r="46" pathLength="100"/></svg>';
  }

  function hoverGroup(els, onActivate) {
    var prog = els.map(function () { return 0; });
    var active = -1;        // circle currently filling
    var inside = -1;        // circle the pointer is inside (armed or not)
    var travel = 0;         // movement inside `inside` since entering it
    var last = null;        // last pointer position seen
    var raf = 0, prevT = 0, done = false;

    function paint(i) {
      var el = els[i];
      var fillEl = el.querySelector('.th-hover-ring-fill');
      if (fillEl) {
        fillEl.style.strokeDashoffset = String(100 - prog[i] * 100);
        fillEl.style.opacity = prog[i] > 0.004 ? '1' : '0'; // hide the round-cap dot at 0
      }
      el.style.setProperty('--fill', prog[i].toFixed(3));
      el.classList.toggle('is-filling', i === active);
      // A robot inside the circle fills up with warm peach as the ring fills.
      if (el.hasAttribute('data-robot-fill')) setRobotFill(el, prog[i]);
    }
    function hitIndex(x, y) {
      for (var i = 0; i < els.length; i++) {
        var r = els[i].getBoundingClientRect();
        if (!r.width) continue;
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var rad = Math.min(r.width, r.height) / 2;
        var dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= rad * rad) return i;
      }
      return -1;
    }
    function tick(now) {
      raf = 0;
      if (done) return;
      var dt = prevT ? Math.min(100, now - prevT) : 16;
      prevT = now;
      var any = false;
      for (var i = 0; i < els.length; i++) {
        if (i === active) prog[i] = Math.min(1, prog[i] + dt / HOVER_FILL_MS);
        else prog[i] = Math.max(0, prog[i] - dt / HOVER_DRAIN_MS);
        paint(i);
        if (prog[i] > 0 || i === active) any = true;
        if (prog[i] >= 1) { fire(i); return; }
      }
      if (any) raf = window.requestAnimationFrame(tick);
      else prevT = 0;
    }
    function kick() { if (!raf && !done) { prevT = 0; raf = window.requestAnimationFrame(tick); } }
    function onMove(e) {
      if (done || e.pointerType === 'touch') return;
      var p = { x: e.clientX, y: e.clientY };
      var moved = last ? Math.abs(p.x - last.x) + Math.abs(p.y - last.y) : 0;
      var first = !last;
      last = p;
      var idx = hitIndex(p.x, p.y);
      // Entering a circle (or the first event we ever see) never counts as movement inside it.
      if (idx !== inside) { inside = idx; travel = 0; active = -1; kick(); return; }
      if (first || idx < 0) { kick(); return; }
      travel += moved;
      if (travel >= HOVER_ARM_PX) active = idx;
      kick();
    }
    function onOut(e) {
      if (!e.relatedTarget) { inside = -1; active = -1; kick(); }
    }
    function reset() {
      active = -1; inside = -1; travel = 0; last = null;
      for (var i = 0; i < prog.length; i++) { prog[i] = 0; paint(i); }
    }
    function onVis() { if (document.hidden) reset(); }
    function fire(i) {
      if (done) return;
      done = true;
      prog[i] = 1; paint(i);
      els[i].classList.add('is-chosen');
      teardown();
      onActivate(i, els[i]);
    }
    function onClick(e) {
      var i = els.indexOf(e.currentTarget);
      if (i >= 0) { e.preventDefault(); fire(i); }
    }
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', onVis);
    els.forEach(function (el) { el.addEventListener('click', onClick); paint(els.indexOf(el)); });
    function teardown() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onOut);
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', onVis);
      els.forEach(function (el) { el.removeEventListener('click', onClick); });
    }
    return { destroy: function () { done = true; teardown(); }, reset: reset };
  }

  /* ---------- modal ---------- */
  var modalReturnFocus = null;
  function openModal(html, opts) {
    opts = opts || {};
    closeModal(true);
    modalReturnFocus = document.activeElement;
    var wrap = document.createElement('div');
    wrap.className = 'th-modal' + (opts.className ? ' ' + opts.className : '');
    wrap.innerHTML = '<div class="th-modal-backdrop"></div>' +
      '<div class="th-modal-dialog" role="dialog" aria-modal="true"' +
      (opts.labelledBy ? ' aria-labelledby="' + opts.labelledBy + '"' : '') + '>' + html + '</div>';
    modalRoot.appendChild(wrap);
    main.setAttribute('aria-hidden', 'true');
    document.body.classList.add('has-modal');
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && opts.onEscape) { e.preventDefault(); opts.onEscape(); return; }
      if (e.key !== 'Tab') return;
      var f = $$('button, [href], input, [tabindex]:not([tabindex="-1"])', wrap).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    window.clearTimeout(idleTimer);
    clearNudge();
    stopGhost();
    disarmGhost();
    var focusEl = (opts.focus && $(opts.focus, wrap)) || $('button', wrap);
    window.setTimeout(function () { if (focusEl) focusEl.focus(); }, 60);
    return wrap;
  }
  function closeModal(silent) {
    state.modalCleanups.splice(0).forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } });
    if (!modalRoot.firstChild) return;
    modalRoot.innerHTML = '';
    main.removeAttribute('aria-hidden');
    document.body.classList.remove('has-modal');
    state.winCard = null;
    state.handoff = null;
    state.certOpen = false;
    if (!silent && modalReturnFocus && document.contains(modalReturnFocus)) modalReturnFocus.focus();
    modalReturnFocus = null;
    resetIdle();
    stopGhost();
    armGhost();
  }

  /* ---------- level hosting ---------- */
  function unmountLevel() {
    if (state.cleanup) {
      try { state.cleanup(); } catch (e) { console.error('[TechHub] cleanup failed', e); }
    }
    state.cleanup = null;
    if (state.abortCtl) { try { state.abortCtl.abort(); } catch (e) { /* ignore */ } }
    state.abortCtl = null;
    state.snapshotFn = null;
    $$('.th-target').forEach(function (el) { el.classList.remove('th-target'); });
    state.targets = null;
    if (state.mirror) { state.mirror.cleanup(); state.mirror = null; }
    stopGhost();
    disarmGhost();
    state.ghostPlan = null;
    state.ghostEntryDelay = null;
    state.mountToken++;
    window.clearTimeout(idleTimer);
    clearNudge();
    hideHint();
    hideContinueBar();
    stopSpeaking();
  }

  /** Ask the mounted level for its snapshot (used right before a language / terms re-mount). */
  function readSnapshot() {
    if (typeof state.snapshotFn !== 'function') return null;
    try {
      var snap = state.snapshotFn();
      return snap == null ? null : JSON.parse(JSON.stringify(snap));
    } catch (e) {
      console.warn('[TechHub] snapshot failed', e);
      return null;
    }
  }

  function makeApi(token, level, restoreState, signal) {
    function alive() { return token === state.mountToken && state.view === 'level' && state.levelId === level.id; }
    return {
      lang: state.lang,
      /** 'mouse' | 'trackpad': which pointing device the learner practices with. */
      device: state.device,
      showEnTerms: state.showEnTerms && state.lang !== 'en',
      restoreState: restoreState || null,
      signal: signal,
      setInstruction: function (o) { if (alive()) setInstruction(o); },
      pulseHint: function (msg) { if (alive()) pulseHint(msg); },
      playSound: function (type) { if (alive()) playSound(type); },
      celebrate: function () { if (alive()) { celebrate(); robotHappy(1400); } },
      completeLevel: function (recapOverride) { if (alive()) completeLevel(level, recapOverride); },
      speak: function (text) { return alive() ? speak(text) : false; },
      registerSnapshot: function (readFn) { if (alive() && typeof readFn === 'function') state.snapshotFn = readFn; },
      setTargets: function (els) { if (alive()) setTargets(els); },
      activity: function () { if (alive()) activity(); },
      focusStage: function () { if (alive()) focusStage(); },
      /** Shared hand-drawn icon registry (same as window.TechHubApp.icon). */
      icon: function (name, opts) { return NS.icon(name, opts); },
      /** Ghost cursor plan: fn() => { kind, target, to } for the CURRENT next action.
       * The shell plays it on entry and replays it whenever the learner sits idle. */
      ghostPlan: function (fn) { if (alive() && typeof fn === 'function') state.ghostPlan = fn; },
      /** Ask for the entry demo (~0.5s after mount). Skipped on re-mounts (language switch). */
      ghostDemo: function (o) {
        if (!alive()) return;
        if (o && typeof state.ghostPlan !== 'function') state.ghostPlan = function () { return o; };
        if (!restoreState) state.ghostEntryDelay = 520;
      }
    };
  }

  /** The Robot Teacher's header: a white speech bubble (chip, step, instruction, words,
   * Read aloud, Restart, live mouse diagram) pointing at the robot at the inline-end side. */
  function levelShellHtml(level) {
    return '' +
      '<div class="th-level" data-track="' + esc(level.track) + '">' +
        '<section class="th-banner" aria-label="' + esc(t('instructionsRegion')) + '">' +
          '<div class="th-banner-inner">' +
            '<div class="th-bubble th-say th-say--end">' +
              '<div class="th-banner-main">' +
                '<div class="th-banner-meta">' +
                  '<h1 class="th-level-title">' +
                    '<span class="th-level-num-chip">' + esc(t('levelOfTotal', { n: gnum(level), total: totalLevels() })) + '</span>' +
                    '<span class="th-level-title-text">' + esc(pick(level.title)) + '</span>' +
                  '</h1>' +
                  '<span class="th-substep" hidden></span>' +
                '</div>' +
                '<p class="th-instr" id="th-instr" tabindex="-1" aria-live="polite"></p>' +
                '<p class="th-why" hidden></p>' +
                '<div class="th-terms" hidden></div>' +
                '<div class="th-banner-actions">' +
                  '<button type="button" class="th-speak" aria-pressed="false">' +
                    '<span class="th-speak-icon" aria-hidden="true">' + icon('speak', 22) + '</span><span class="th-speak-label">' + esc(t('readAloud')) + '</span>' +
                  '</button>' +
                  '<button type="button" class="th-restart"><span class="th-restart-icon" aria-hidden="true">' + icon('restart', 20) + '</span><span>' + esc(t('restartLevel')) + '</span></button>' +
                '</div>' +
              '</div>' +
              '<div class="th-banner-visual" aria-hidden="true" hidden></div>' +
              '<div class="th-hint" role="status" hidden><span class="th-hint-icon" aria-hidden="true">' + icon('hint', 24) + '</span><span class="th-hint-text"></span></div>' +
            '</div>' +
            '<div class="th-banner-robot' + (state.robotArrive ? ' is-arriving' : '') + '" role="img" aria-label="' + esc(t('robotName')) + '">' + robotSvg({ id: 'banner' }) + '</div>' +
          '</div>' +
        '</section>' +
        '<section class="th-stage-wrap" aria-label="' + esc(t('activityRegion')) + '">' +
          '<div class="th-stage" id="th-stage" tabindex="-1"></div>' +
        '</section>' +
      '</div>';
  }

  function showLevel(level, opts) {
    opts = opts || {};
    teardownGate();
    unmountLevel();
    state.view = 'level';
    state.levelId = level.id;
    applyChrome();
    setTitle(pick(level.title));
    main.innerHTML = levelShellHtml(level);
    state.robotArrive = false;
    enterScreen();
    queueEyes();
    window.scrollTo(0, 0);
    $('.th-speak', main).addEventListener('click', function () {
      if ($('.th-speak', main).classList.contains('is-speaking')) { stopSpeaking(); return; }
      // Read the action sentence, then the calm "why" line.
      var ins = state.instruction;
      speak(ins.why ? ins.text + ' ' + ins.why : ins.text);
    });
    $('.th-restart', main).addEventListener('click', function () { closeModal(true); mountCurrent(null); });
    mountCurrent(opts.restore || null, !!opts.completed);
    if (opts.focus !== false) focusStage();
  }

  function mountCurrent(restoreState, alreadyCompleted) {
    var level = findLevel(state.levelId);
    if (!level) return;
    unmountLevel();
    var token = state.mountToken;
    // When re-mounting behind an open Win Card, keep the level from completing twice.
    state.completedThisMount = !!alreadyCompleted;
    state.instruction = { text: pickDev(level.subtitle), why: '', subStep: null, visualHtml: '', hintText: '', terms: null };
    renderInstruction(false);
    window.clearTimeout(robotHappyTimer);
    if (bannerRobot()) bannerRobot().classList.remove('is-happy', 'is-tip');
    if (alreadyCompleted) robotHappy(0);

    var oldStage = $('#th-stage');
    var stage = document.createElement('div');
    stage.className = 'th-stage';
    stage.id = 'th-stage';
    stage.setAttribute('tabindex', '-1');
    stage.setAttribute('data-level', level.id);
    oldStage.parentNode.replaceChild(stage, oldStage);

    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    state.abortCtl = ctl;
    if (level.track === 'mouse') state.mirror = wireMirror(stage);
    try {
      var cleanup = level.mount(stage, makeApi(token, level, restoreState, ctl ? ctl.signal : undefined));
      if (token === state.mountToken) state.cleanup = typeof cleanup === 'function' ? cleanup : null;
      else if (typeof cleanup === 'function') cleanup();
    } catch (e) {
      console.error('[TechHub] level failed to mount', level.id, e);
      stage.innerHTML = '<p class="th-stage-error">' + esc(t('levelError')) + '</p>';
    }
    resetIdle();
    if (token === state.mountToken) armGhost(state.ghostEntryDelay);
  }

  function completeLevel(level, recapOverride) {
    if (state.completedThisMount) return;
    state.completedThisMount = true;
    setTargets([]);
    stopGhost(true);
    disarmGhost();
    var newStar = !isDone(level.id);
    var wasAllDone = allDone();
    state.progress[level.id] = true;
    store.set(KEYS.progress, state.progress);
    if (!wasAllDone && allDone()) store.set(KEYS.gradDate, new Date().toISOString());
    window.clearTimeout(idleTimer);
    clearNudge();
    hideHint();
    robotHappy(0);
    playSound('levelComplete');
    var origin = rewardOrigin();
    celebrate(origin, 1);
    announce(t('levelComplete', { n: gnum(level) }) + '. ' + t('starEarned') + '.');
    var token = state.mountToken;
    var flying = newStar && !prefersReduced();
    if (newStar) {
      state.starFlying = flying;
      updateStarChip();
      flyStar(origin, function () { state.starFlying = false; tickStarChip(); });
    } else {
      updateStarChip();
    }
    window.setTimeout(function () {
      if (token === state.mountToken && state.view === 'level') showWinCard(level, recapOverride);
    }, flying ? 1050 : 750);
  }

  /* ---------- Win Card, Continue bar, Mouse → Keyboard handoff ---------- */
  var WIN_FOCUS = '[data-act="next"], [data-act="cert"], [data-act="home"]';

  /** The primary action for a finished level. Level 1 gets a hover-to-continue circle
   * (clicking has not been taught yet). */
  function primaryActionHtml(level) {
    var next = nextTarget(level);
    if (allDone()) {
      return '<button type="button" class="th-btn th-btn--primary th-btn--lg" data-act="cert"><span class="th-btn-icon" aria-hidden="true">' + icon('cert', 26) + '</span>' + esc(t('seeCertificate')) + '</button>';
    }
    if (next && level.id === 'mouse-1') {
      // Hover on the (celebrating) robot to continue: his shell fills up as the ring fills.
      return '<button type="button" class="th-hover-btn th-hover-btn--next th-hover-btn--robot" data-act="next" data-hover data-robot-fill' +
        ' aria-label="' + esc(t('nextLevel') + '. ' + t('hoverToContinue')) + '">' + hoverRingSvg() +
        '<span class="th-hover-inner"><span class="th-hover-robot">' + robotSvg({ mode: 'fill', fillPct: 0, happy: true }) + '</span>' +
        '<span class="th-hover-big">' + esc(t('nextLevel')) + '</span>' +
        '<span class="th-hover-small">' + esc(t('hoverToContinue')) + '</span></span></button>';
    }
    if (next) {
      var label = nextLevelAfter(level.id) ? t('nextLevel') : t('continueLevel', { n: gnum(next) });
      return '<button type="button" class="th-btn th-btn--primary th-btn--lg" data-act="next">' + esc(label) +
        '<span class="th-btn-sub"><span class="th-btn-sub-icon" aria-hidden="true">' + lvIcon(next, 18) + '</span>' + esc(pick(next.title)) + '</span></button>';
    }
    return '<button type="button" class="th-btn th-btn--primary th-btn--lg" data-act="home">' + esc(t('backHome')) + '</button>';
  }

  /** Wires hover circles inside `root`; returns a cleanup. */
  function wireHoverButtons(root, onActivate) {
    var els = $$('[data-hover]', root);
    if (!els.length) return function () {};
    var g = hoverGroup(els, function (i, el) { onActivate(el); });
    return g.destroy;
  }

  function doWinAction(act, level, recap) {
    var next = nextTarget(level);
    if (act === 'speak') return;
    closeModal(true);
    hideContinueBar();
    if (act === 'next' && next) {
      if (level.track === 'mouse' && next.track === 'keyboard') showHandoff(next);
      else go(levelHref(next));
    } else if (act === 'replay') { mountCurrent(null); focusStage(); }
    else if (act === 'home') { go('#/'); }
    else if (act === 'cert') { state.pendingCert = true; go('#/levels'); }
  }

  /** Scalloped sun seal with ribbon tails and an icon in the middle (drawn, not emoji). */
  function scallopPath(cx, cy, r, bumps, depth) {
    var d = '';
    for (var i = 0; i <= bumps; i++) {
      var a = (i / bumps) * Math.PI * 2 - Math.PI / 2;
      var am = ((i - 0.5) / bumps) * Math.PI * 2 - Math.PI / 2;
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) { d += 'M' + x.toFixed(2) + ' ' + y.toFixed(2); continue; }
      var qx = cx + Math.cos(am) * (r + depth), qy = cy + Math.sin(am) * (r + depth);
      d += 'Q' + qx.toFixed(2) + ' ' + qy.toFixed(2) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2);
    }
    return d + 'Z';
  }
  function sealSvg(levelOrIcon, size) {
    var name = typeof levelOrIcon === 'string' ? levelOrIcon : (levelOrIcon && levelOrIcon.icon);
    var inner;
    if (name && NS.icon.has(name)) {
      inner = NS.icon(name, { size: 52 }).replace('<svg ', '<svg x="34" y="30" ');
    } else {
      inner = '<text x="60" y="66" text-anchor="middle" dominant-baseline="middle" font-size="40">' + esc(name || '') + '</text>';
    }
    return '<svg class="th-seal" viewBox="0 0 120 124" width="' + (size || 112) + '" height="' + Math.round((size || 112) * 124 / 120) + '" aria-hidden="true" focusable="false">' +
      '<g stroke="#1E2235" stroke-width="3" stroke-linejoin="round">' +
        '<path d="M40 76 L28 118 L44 110 L54 121 L62 82 Z" fill="#F0846A"/>' +
        '<path d="M80 76 L92 118 L76 110 L66 121 L58 82 Z" fill="#F0846A"/>' +
        '<path d="' + scallopPath(60, 56, 44, 18, 6) + '" fill="#FFC63D"/>' +
        '<circle cx="60" cy="56" r="34" fill="#FFF7EC" stroke-width="2.5"/>' +
      '</g>' + inner + '</svg>';
  }

  function showWinCard(level, recapOverride) {
    var recap = recapOverride ? pickDev(recapOverride) : pickDev(level.recap);
    var hoverNext = level.id === 'mouse-1' && !allDone() && !!nextTarget(level);
    var recapHtml = '<p class="th-win-recap th-say ' + (hoverNext ? 'th-say--end' : 'th-say--start') + '"><span class="th-win-recap-text">' + esc(recap) + '</span>' +
      '<button type="button" class="th-speak th-speak--icon" data-act="speak" aria-pressed="false" aria-label="' + esc(t('readAloud')) + '" title="' + esc(t('readAloud')) + '">' +
        '<span class="th-speak-icon" aria-hidden="true">' + icon('speak', 20) + '</span><span class="th-speak-label th-sr-only">' + esc(t('readAloud')) + '</span></button>' +
      '</p>';
    var html = '' +
      '<div class="th-win' + (hoverNext ? ' th-win--hover' : '') + '">' +
        '<div class="th-win-main">' +
          '<h2 id="th-win-title" class="th-win-title"><span class="th-win-star" aria-hidden="true">' + icon('star', 34) + '</span>' + esc(t('levelComplete', { n: gnum(level) })) + '</h2>' +
          // Level 1: the bubble points at the robot inside the hover circle. Others: robot + bubble.
          (hoverNext ? recapHtml :
            '<div class="th-robot-say"><span class="th-robot-say-bot" aria-hidden="true">' + robotSvg({ mode: 'happy' }) + '</span>' + recapHtml + '</div>') +
        '</div>' +
        '<div class="th-win-actions">' + primaryActionHtml(level) +
          '<button type="button" class="th-linkbtn" data-act="replay"><span class="th-linkbtn-icon" aria-hidden="true">' + icon('restart', 18) + '</span>' + esc(t('replay')) + '</button>' +
        '</div>' +
      '</div>';
    var wrap = openModal(html, {
      labelledBy: 'th-win-title',
      className: 'th-modal--win' + (hoverNext ? ' th-modal--wide' : ''),
      focus: WIN_FOCUS,
      // Escape never strands the learner: the card closes into a big Continue bar on the stage.
      onEscape: function () { closeModal(true); showContinueBar(level, recapOverride); }
    });
    state.winCard = { levelId: level.id, recap: recapOverride };
    armGhost();
    state.modalCleanups.push(wireHoverButtons(wrap, function (el) {
      window.setTimeout(function () { doWinAction(el.getAttribute('data-act'), level, recap); }, 260);
    }));
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b || b.hasAttribute('data-hover')) return;
      var act = b.getAttribute('data-act');
      if (act === 'speak') {
        if (b.classList.contains('is-speaking')) stopSpeaking(); else speak(recap);
        return;
      }
      doWinAction(act, level, recap);
    });
  }

  var continueCleanup = null;
  function hideContinueBar() {
    if (continueCleanup) { continueCleanup(); continueCleanup = null; }
    if (state.continueBar) stopGhost();
    var bar = $('.th-continue');
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    state.continueBar = null;
  }
  function showContinueBar(level, recapOverride) {
    hideContinueBar();
    var wrapEl = $('.th-stage-wrap');
    if (!wrapEl) return;
    var bar = document.createElement('div');
    bar.className = 'th-continue';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', t('levelComplete', { n: gnum(level) }));
    bar.innerHTML = '<p class="th-continue-text"><span class="th-continue-icon" aria-hidden="true">' + icon('star', 30) + '</span>' + esc(t('levelComplete', { n: gnum(level) })) + '</p>' +
      '<div class="th-continue-actions">' + primaryActionHtml(level) +
      '<button type="button" class="th-linkbtn th-linkbtn--light" data-act="replay"><span class="th-linkbtn-icon" aria-hidden="true">' + icon('restart', 18) + '</span>' + esc(t('replay')) + '</button></div>';
    wrapEl.appendChild(bar);
    state.continueBar = { levelId: level.id, recap: recapOverride };
    var recap = recapOverride ? pickDev(recapOverride) : pickDev(level.recap);
    var offHover = wireHoverButtons(bar, function (el) {
      window.setTimeout(function () { doWinAction(el.getAttribute('data-act'), level, recap); }, 260);
    });
    function onClick(e) {
      var b = e.target.closest('[data-act]');
      if (!b || b.hasAttribute('data-hover')) return;
      doWinAction(b.getAttribute('data-act'), level, recap);
    }
    bar.addEventListener('click', onClick);
    continueCleanup = function () { offHover(); bar.removeEventListener('click', onClick); };
    var f = $(WIN_FOCUS, bar);
    if (f) f.focus({ preventScroll: true });
    armGhost();
  }

  /** "Let go of the mouse. Put your hands on the keyboard. Press any key." */
  function showHandoff(next) {
    var html = '' +
      '<div class="th-handoff">' +
        '<div class="th-handoff-art" aria-hidden="true"><span class="th-handoff-mouse">' + icon('mouse', 56) + '</span><span class="th-handoff-arrow">' + (state.lang === 'ar' ? '←' : '→') + '</span><span class="th-handoff-kb">' + icon('keyboard', 72) + '</span></div>' +
        '<h2 id="th-handoff-title" class="th-handoff-title">' + esc(t('handoffTitle')) + '</h2>' +
        // The robot says the three steps; the one to do now carries the sun halo.
        '<div class="th-robot-say"><span class="th-robot-say-bot" aria-hidden="true">' + robotSvg({ id: 'handoff' }) + '</span>' +
          '<div class="th-say th-say--start th-handoff-say"><span class="th-sr-only">' + esc(td('robotHandoff')) + '</span>' +
            '<ol class="th-handoff-steps" aria-hidden="true">' +
              '<li><span class="th-handoff-step-icon" aria-hidden="true">' + icon('hand', 26) + '</span>' + esc(td('handoffStep1')) + '</li>' +
              '<li><span class="th-handoff-step-icon" aria-hidden="true">' + icon('keyboard', 26) + '</span>' + esc(t('handoffStep2')) + '</li>' +
              '<li class="th-handoff-key"><span class="th-handoff-step-icon" aria-hidden="true">' + icon('key', 26) + '</span>' + esc(t('handoffStep3')) + '</li>' +
            '</ol>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="th-btn th-btn--primary th-btn--lg" data-act="go">' + esc(t('handoffButton')) + '</button>' +
      '</div>';
    var wrap = openModal(html, { labelledBy: 'th-handoff-title', className: 'th-modal--handoff', focus: '[data-act="go"]', onEscape: null });
    state.handoff = { nextId: next.id };
    var openedAt = Date.now();
    var leaving = false;
    var heldCode = null;
    var leaveTimer = 0;
    function leave() {
      if (!state.handoff) return;
      window.clearTimeout(leaveTimer);
      closeModal(true);
      go(levelHref(next));
    }
    function onKeyDown(e) {
      // Swallow every key while the card is open so nothing leaks into Keyboard Level 1.
      e.preventDefault();
      e.stopImmediatePropagation();
      if (leaving || e.repeat || e.isComposing || Date.now() - openedAt < 250) return;
      leaving = true;
      heldCode = e.code || e.key;
      wrap.classList.add('is-going');
      var hb = $('.th-robot', wrap);
      if (hb) hb.classList.add('is-happy');
      playSound('success');
      // Wait for the key to come back up (or a short moment) so its keyup can't leak either.
      leaveTimer = window.setTimeout(leave, 900);
    }
    function onKeyUp(e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (leaving && (e.code || e.key) === heldCode) { window.clearTimeout(leaveTimer); leaveTimer = window.setTimeout(leave, 120); }
    }
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    function onClick(e) {
      if (leaving) return;
      if (e.target.closest('[data-act="go"]') || e.target.closest('.th-handoff')) { leaving = true; leave(); }
    }
    wrap.addEventListener('click', onClick);
    state.modalCleanups.push(function () {
      window.clearTimeout(leaveTimer);
      window.removeEventListener('keydown', onKeyDown, true);
      // Keep swallowing the matching keyup briefly after we navigate away.
      window.setTimeout(function () { window.removeEventListener('keyup', onKeyUp, true); }, 400);
    });
  }

  /* ---------- certificate ---------- */
  function showCertificate(party) {
    var name = store.get(KEYS.name, '') || '';
    var iso = store.get(KEYS.gradDate, null);
    var date = iso ? new Date(iso) : new Date();
    var dateStr;
    try {
      dateStr = new Intl.DateTimeFormat(state.lang === 'ar' ? 'ar-u-nu-latn' : state.lang, { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
    } catch (e) { dateStr = date.toDateString(); }
    var skills = allLevels().map(function (l) {
      var done = isDone(l.id);
      return '<li class="' + (done ? 'is-done' : 'is-todo') + '"><span class="th-cert-mark" aria-hidden="true">' +
        (done ? icon('tick', 20) : '') + '</span><span>' + esc(pick(l.title)) + '</span>' +
        '<span class="th-sr-only">, ' + esc(done ? t('completed') : t('notCompleted')) + '</span></li>';
    }).join('');
    var html = '' +
      '<div class="th-cert" id="th-cert">' +
        '<div class="th-cert-sheet">' +
          '<div class="th-cert-paper">' +
            '<span class="th-cert-robot" aria-hidden="true">' + robotSvg({ id: 'cert', mode: 'happy' }) + '</span>' +
            '<p class="th-cert-org">' + esc(t('orgName')) + '</p>' +
            '<h2 class="th-cert-title" id="th-cert-title">' + esc(t('certTitle')) + '</h2>' +
            '<p class="th-cert-line">' + esc(t('certThisCertifies')) + '</p>' +
            '<label class="th-cert-name-label th-sr-only" for="th-cert-name">' + esc(t('certNameLabel')) + '</label>' +
            '<input class="th-cert-name" id="th-cert-name" type="text" autocomplete="name" maxlength="60" dir="auto" placeholder="' + esc(t('certNamePlaceholder')) + '" value="' + esc(name) + '">' +
            '<p class="th-cert-line">' + esc(t('certCompleted')) + ' <strong class="th-cert-module">' + esc(t('moduleName')) + '</strong></p>' +
            '<div class="th-cert-skills"><p class="th-cert-skills-label">' + esc(t('certSkills')) + '</p><ul>' + skills + '</ul></div>' +
            '<div class="th-cert-foot">' +
              '<div class="th-cert-sig"><span class="th-cert-sig-line"><bdi>' + esc(dateStr) + '</bdi></span><span class="th-cert-k">' + esc(t('certDate')) + '</span></div>' +
              '<div class="th-cert-seal" aria-hidden="true">' + sealSvg('kb-5', 92) +
                '<span class="th-cert-stars"><span class="th-cert-stars-icon">' + icon('star', 18) + '</span>' + starCount() + ' / ' + totalLevels() + '</span></div>' +
              '<div class="th-cert-sig"><span class="th-cert-sig-line"></span><span class="th-cert-k">' + esc(t('certInstructor')) + '</span></div>' +
            '</div>' +
            '<p class="th-sr-only">' + esc(t('certStars')) + ': ' + esc(t('starsEarned', { n: starCount(), total: totalLevels() })) + '</p>' +
          '</div>' +
        '</div>' +
        '<p class="th-cert-msg">' + esc(t('gradMessage')) + '</p>' +
        '<div class="th-cert-actions">' +
          '<button type="button" class="th-btn th-btn--primary" data-act="print"><span class="th-btn-icon" aria-hidden="true">' + icon('print', 24) + '</span>' + esc(t('printCertificate')) + '</button>' +
          '<button type="button" class="th-btn th-btn--quiet" data-act="close">' + esc(t('close')) + '</button>' +
        '</div>' +
      '</div>';
    var wrap = openModal(html, { labelledBy: 'th-cert-title', className: 'th-modal--cert', focus: '.th-cert-name', onEscape: function () { closeModal(); } });
    state.certOpen = true;
    var input = $('#th-cert-name', wrap);
    input.addEventListener('input', function () { store.set(KEYS.name, input.value.slice(0, 60)); });
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.getAttribute('data-act') === 'print') window.print();
      else closeModal();
    });
    if (party) {
      playSound('levelComplete');
      var seal = $('.th-cert-seal', wrap);
      window.setTimeout(function () {
        var r = seal && seal.getBoundingClientRect();
        celebrate(r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 3 } : null, 1.4);
      }, 320);
    }
  }

  /* ---------- home ---------- */
  function langPickerHtml(cls) {
    return '<div class="th-lang th-lang--big ' + (cls || '') + '" role="group" aria-label="' + esc(t('chooseLanguage')) + '">' +
      I18n.LANGS.map(function (l) {
        return '<button type="button" class="th-lang-btn" data-lang="' + l.code + '" lang="' + l.code + '" dir="' + l.dir + '" aria-pressed="' + (l.code === state.lang) + '">' + esc(l.label) + '</button>';
      }).join('') + '</div>';
  }

  /* ---------- Welcome screen: the Robot Teacher introduces himself (zero clicks) ----------
   * Language pills switch on click, tap, keyboard OR a short hover (~0.8s with real movement).
   * Hovering the robot fills his ring and his peach shell (~1.3s) and starts Level 1.
   * Same safety rules as every hover circle (see hoverGroup). */
  var LANG_HOVER_MS = 800;

  function teardownGate() {
    stopGhost();
    disarmGhost();
    if (state.gateCleanup) { state.gateCleanup(); state.gateCleanup = null; }
  }

  /** Short fade-in for a freshly rendered screen (skipped under reduced motion via CSS). */
  function enterScreen() {
    var el = main.firstElementChild;
    if (el) restartAnimation(el, 'th-enter');
  }

  function welcomePillsHtml() {
    return I18n.LANGS.map(function (l) {
      return '<button type="button" class="th-welcome-pill" data-lang="' + l.code + '" lang="' + l.code + '" dir="' + l.dir + '" aria-pressed="' + (l.code === state.lang) + '">' +
        '<span class="th-welcome-pill-text">' + esc(l.label) + '</span><span class="th-welcome-pill-bar" aria-hidden="true"></span></button>';
    }).join('');
  }
  /** Mouse | Trackpad pills on the Welcome screen: same hover-or-click rules as the language pills. */
  function welcomeDevicePillsHtml() {
    return DEVICES.map(function (d) {
      return '<button type="button" class="th-welcome-pill th-welcome-pill--dev" data-device="' + d + '" aria-pressed="' + (d === state.device) + '">' +
        '<span class="th-device-icon" aria-hidden="true">' + icon(d, 26) + '</span>' +
        '<span class="th-welcome-pill-text">' + esc(deviceLabel(d)) + '</span><span class="th-welcome-pill-bar" aria-hidden="true"></span></button>';
    }).join('');
  }

  /** Language changed while the Welcome screen is open: update it in place (no re-render,
   * so the robot's hover progress and the ghost demo keep going). */
  function updateWelcomeLang() {
    var w = $('.th-welcome');
    if (!w) return;
    var bubble = $('.th-welcome-say', w);
    if (bubble) {
      bubble.textContent = td('robotHello');
      bubble.setAttribute('lang', state.lang);
      restartAnimation(bubble, 'is-updating');
    }
    var bot = $('.th-welcome-robot', w);
    if (bot) bot.setAttribute('aria-label', td('robotHello'));
    var pills = $('.th-welcome-langs', w);
    if (pills) pills.setAttribute('aria-label', t('chooseLanguage'));
    var devs = $('.th-welcome-devs', w);
    if (devs) devs.setAttribute('aria-label', t('deviceLabel'));
    $$('.th-welcome-pill[data-lang]', w).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === state.lang)); });
    paintDeviceButtons(w);
    var all = $('.th-gate-all', w);
    if (all) all.textContent = t('allLevels');
    var gl = $('.th-gate-guide-label', w);
    if (gl) gl.textContent = t('trackpadGuide');
  }

  /** Hover-to-choose on the language pills: needs real movement over the pill, then ~0.8s. */
  function wirePillHover(root) {
    var timer = 0, armedOn = null, lastPt = null;
    function clear() {
      window.clearTimeout(timer); timer = 0;
      if (armedOn) armedOn.classList.remove('is-arming');
      armedOn = null;
    }
    function onMove(e) {
      if (e.pointerType === 'touch') return;
      var p = { x: e.clientX, y: e.clientY };
      var moved = lastPt ? Math.abs(p.x - lastPt.x) + Math.abs(p.y - lastPt.y) : 0;
      lastPt = p;
      var pill = e.target.closest ? e.target.closest('.th-welcome-pill') : null;
      if (pill !== armedOn) clear();
      if (!pill || moved < 1 || armedOn || pill.getAttribute('aria-pressed') === 'true') return;
      armedOn = pill;
      pill.classList.add('is-arming');
      timer = window.setTimeout(function () {
        clear();
        choose(pill);
      }, LANG_HOVER_MS);
    }
    function choose(pill) {
      if (pill.hasAttribute('data-device')) setDevice(pill.getAttribute('data-device'));
      else setLang(pill.getAttribute('data-lang'));
    }
    function onClick(e) {
      var pill = e.target.closest('.th-welcome-pill');
      if (!pill) return;
      clear();
      choose(pill);
    }
    function onLeave() { clear(); }
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave, { passive: true });
    root.addEventListener('click', onClick);
    window.addEventListener('blur', onLeave);
    return function () {
      clear();
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('click', onClick);
      window.removeEventListener('blur', onLeave);
    };
  }

  function showGate() {
    teardownGate();
    unmountLevel();
    state.view = 'gate';
    state.levelId = null;
    applyChrome();
    setTitle('');
    main.innerHTML = '' +
      '<div class="th-gate th-welcome">' +
        '<p class="th-say th-say--down th-welcome-say" lang="' + state.lang + '" aria-live="polite">' + esc(td('robotHello')) + '</p>' +
        '<button type="button" class="th-hover-btn th-welcome-robot" data-hover data-robot-fill aria-label="' + esc(td('robotHello')) + '">' +
          hoverRingSvg() +
          '<span class="th-welcome-robot-art">' + robotSvg({ id: 'welcome', mode: 'fill', fillPct: 0 }) + '</span>' +
        '</button>' +
        '<div class="th-welcome-choices">' +
          '<div class="th-welcome-langs" role="group" aria-label="' + esc(t('chooseLanguage')) + '">' + welcomePillsHtml() + '</div>' +
          '<span class="th-welcome-sep" aria-hidden="true"></span>' +
          '<div class="th-welcome-devs" role="group" aria-label="' + esc(t('deviceLabel')) + '">' + welcomeDevicePillsHtml() + '</div>' +
        '</div>' +
        '<button type="button" class="th-gate-guide" aria-haspopup="dialog"><span class="th-device-icon" aria-hidden="true">' + icon('trackpad', 22) + '</span><span class="th-gate-guide-label">' + esc(t('trackpadGuide')) + '</span></button>' +
        '<a class="th-gate-all" href="#/levels">' + esc(t('allLevels')) + '</a>' +
      '</div>';
    enterScreen();
    queueEyes();
    var gate = main.querySelector('.th-gate');
    var bot = $('.th-welcome-robot', gate);
    // The ghost cursor glides onto the robot and previews the ring filling, shortly after
    // the screen opens and again whenever the learner sits idle (see ghostContext).
    armGhost(700);
    var offPills = wirePillHover($('.th-welcome-choices', gate));
    $('.th-gate-guide', gate).addEventListener('click', function () { showTrackpadGuide(); });
    var group = hoverGroup([bot], function () {
      gate.classList.add('is-leaving');
      var svg = $('.th-robot', bot);
      if (svg) svg.classList.add('is-happy');
      if (!prefersReduced()) {
        // Glide toward where he will sit in the lesson header (top end corner).
        var br = bot.getBoundingClientRect();
        var rtl = document.documentElement.dir === 'rtl';
        var tx = rtl ? 70 : window.innerWidth - 70;
        var ty = 150;
        var dx = tx - (br.left + br.width / 2), dy = ty - (br.top + br.height / 2);
        var sc = Math.max(0.3, Math.min(1, 110 / Math.max(1, br.width)));
        bot.style.transform = 'translate(' + (dx * 0.55).toFixed(1) + 'px,' + (dy * 0.55).toFixed(1) + 'px) scale(' + (1 - (1 - sc) * 0.55).toFixed(3) + ')';
      }
      stopGhost(true);
      disarmGhost();
      playSound('success');
      var start = isDone('mouse-1') ? findLevel('mouse-2') : findLevel('mouse-1');
      // The robot glides up toward the lesson header (~220ms), then Level 1 opens.
      window.setTimeout(function () {
        if (state.view === 'gate' && start) { state.robotArrive = !prefersReduced(); go(levelHref(start)); }
      }, prefersReduced() ? 60 : 260);
    });
    state.gateCleanup = function () { group.destroy(); offPills(); };
  }

  function levelRowHtml(level, isStartHere) {
    var done = isDone(level.id);
    var label = t('levelN', { n: gnum(level) }) + ': ' + pick(level.title) + ', ' + (done ? t('completed') : t('notCompleted'));
    return '<li><a class="th-level-row' + (done ? ' is-done' : '') + (isStartHere ? ' is-start' : '') + '" href="' + levelHref(level) + '" aria-label="' + esc(label) + '">' +
      '<span class="th-level-num" aria-hidden="true">' + esc(gnum(level)) + '</span>' +
      '<span class="th-level-icon" aria-hidden="true">' + lvIcon(level, 34) + '</span>' +
      '<span class="th-level-text" aria-hidden="true"><span class="th-level-name">' + esc(pick(level.title)) + '</span>' +
        '<span class="th-level-sub">' + esc(pickDev(level.subtitle)) + '</span></span>' +
      (isStartHere ? '<span class="th-badge" aria-hidden="true">' + esc(t('startHere')) + '</span>' : '') +
      '<span class="th-level-star" aria-hidden="true">' + icon(done ? 'star' : 'star-empty', 28) + '</span>' +
    '</a></li>';
  }

  function trackCardHtml(track, levels, expected) {
    var doneN = levels.filter(function (l) { return isDone(l.id); }).length;
    var stars = levels.map(function (l) {
      return '<a href="' + levelHref(l) + '" class="th-star-link' + (isDone(l.id) ? ' is-done' : '') + '" tabindex="-1" aria-hidden="true" title="' + esc(t('levelN', { n: gnum(l) }) + ': ' + pick(l.title)) + '">' + icon(isDone(l.id) ? 'star' : 'star-empty', 20) + '</a>';
    }).join('');
    var rows;
    if (levels.length) {
      // "Start here" only while nothing has been done yet.
      rows = levels.map(function (l) { return levelRowHtml(l, l.id === 'mouse-1' && starCount() === 0); }).join('');
    } else {
      rows = '';
      for (var i = 1; i <= expected; i++) {
        rows += '<li><span class="th-level-row is-disabled"><span class="th-level-num">' + i + '</span><span class="th-level-text"><span class="th-level-name">' + esc(t('comingSoon')) + '</span></span></span></li>';
      }
    }
    return '' +
      '<article class="th-track th-track--' + track + '" aria-labelledby="th-track-' + track + '">' +
        '<header class="th-track-head">' +
          '<span class="th-track-icon" aria-hidden="true">' + trackIcon(track, 40) + '</span>' +
          '<div class="th-track-titles">' +
            '<h2 id="th-track-' + track + '">' + esc(trackName(track)) + '</h2>' +
            '<p>' + esc(track === 'mouse' ? td('mouseTrackDesc') : t('keyboardTrackDesc')) + '</p>' +
          '</div>' +
          '<div class="th-track-meta">' +
            '<span class="th-track-stars">' + stars + '</span>' +
            '<span class="th-sr-only">' + esc(t('starsEarned', { n: doneN, total: levels.length || expected })) + '</span>' +
          '</div>' +
        '</header>' +
        (levels.length ? '' : '<p class="th-track-empty">' + esc(t('trackLoading')) + '</p>') +
        '<ol class="th-level-list">' + rows + '</ol>' +
      '</article>';
  }

  function showHome(opts) {
    opts = opts || {};
    teardownGate();
    unmountLevel();
    state.view = 'home';
    state.levelId = null;
    applyChrome();
    setTitle('');
    var stars = starCount();
    var total = totalLevels();
    var pct = Math.round((stars / total) * 100);
    var graduate = allDone();
    var next = firstIncomplete();
    var cta;
    if (graduate) {
      cta = '<button type="button" class="th-btn th-btn--primary th-btn--lg" data-act="cert"><span class="th-btn-icon" aria-hidden="true">' + icon('cert', 26) + '</span>' + esc(t('allDoneCta')) + '</button>';
    } else if (next) {
      var label = stars === 0 ? t('startLevel1') : t('continueLevel', { n: gnum(next) }) + ': ' + pick(next.title);
      cta = '<a class="th-btn th-btn--primary th-btn--lg" href="' + levelHref(next) + '"><span class="th-btn-icon" aria-hidden="true">' + (lvIcon(next, 26) || '▶') + '</span>' + esc(label) + '</a>';
    } else {
      cta = '';
    }

    main.innerHTML = '' +
      '<div class="th-home">' +
        '<section class="th-hero">' +
          '<div class="th-hero-copy">' +
            '<h1 class="th-hero-title">' + esc(t('welcomeTitle')) + '</h1>' +
            '<p class="th-hero-body">' + esc(t('welcomeBody')) + '</p>' +
            '<div class="th-hero-lang"><p class="th-hero-lang-label" id="th-choose-lang">' + esc(t('chooseLanguage')) + '</p>' + langPickerHtml() + '</div>' +
            '<div class="th-hero-lang th-hero-device"><p class="th-hero-lang-label">' + esc(t('deviceLabel')) + '</p>' +
              '<div class="th-hero-device-row">' + deviceSwitchHtml('th-device--big') +
                '<button type="button" class="th-btn th-btn--quiet th-btn--small th-guide-link" data-act="guide" aria-haspopup="dialog">' +
                  '<span class="th-btn-icon" aria-hidden="true">' + icon('trackpad', 22) + '</span>' + esc(t('trackpadGuide')) + '</button>' +
              '</div></div>' +
            '<div class="th-hero-cta">' + cta + '</div>' +
          '</div>' +
          '<div class="th-hero-art th-hero-robot">' +
            '<p class="th-say th-say--down th-hero-say">' + esc(t('robotHomeHello')) + '</p>' +
            '<span class="th-hero-bot" role="img" aria-label="' + esc(t('robotName')) + '">' + robotSvg({ id: 'home' }) + '</span>' +
          '</div>' +
        '</section>' +
        '<section class="th-rule" aria-label="Golden rule"><span class="th-rule-icon" aria-hidden="true">' + icon('eye', 34) + '</span><p>' + esc(t('goldenRule')) + '</p></section>' +
        '<section class="th-progress" aria-labelledby="th-progress-title">' +
          '<div class="th-progress-head">' +
            '<h2 id="th-progress-title">' + esc(t('yourProgress')) + '</h2>' +
            '<p class="th-progress-count"><span class="th-progress-icon" aria-hidden="true">' + icon('star', 32) + '</span><span class="th-progress-num">' + stars + ' / ' + total + '</span></p>' +
          '</div>' +
          '<div class="th-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + stars + '" aria-label="' + esc(t('starsEarned', { n: stars, total: total })) + '">' +
            '<span style="width:' + pct + '%"></span></div>' +
          '<div class="th-progress-foot"><p>' + esc(t('progressNote')) + '</p>' +
            (graduate ? '<button type="button" class="th-btn th-btn--secondary" data-act="cert"><span class="th-btn-icon" aria-hidden="true">' + icon('cert', 22) + '</span>' + esc(t('seeCertificate')) + '</button>' : '') +
            (stars > 0 ? '<button type="button" class="th-btn th-btn--quiet th-btn--small" data-act="reset">' + esc(t('startOver')) + '</button>' : '') +
          '</div>' +
        '</section>' +
        '<section class="th-tracks">' +
          trackCardHtml('mouse', mouseLevels(), 6) +
          trackCardHtml('keyboard', keyboardLevels(), 5) +
        '</section>' +
      '</div>';

    enterScreen();
    main.querySelector('.th-home').addEventListener('click', function (e) {
      var langBtn = e.target.closest('.th-lang-btn');
      if (langBtn) { setLang(langBtn.getAttribute('data-lang')); return; }
      var devBtn = e.target.closest('.th-device-btn');
      if (devBtn) { setDevice(devBtn.getAttribute('data-device')); return; }
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'guide') showTrackpadGuide();
      if (act === 'cert') showCertificate(true);
      if (act === 'reset' && window.confirm(t('confirmReset'))) resetProgress();
    });
    if (opts.focus) main.focus({ preventScroll: true });
    if (opts.scrollTop) window.scrollTo(0, 0);
  }

  /** "Start over (new student)": wipe saved progress and go back to the Welcome Gate. */
  function resetProgress() {
    closeModal(true);
    state.progress = {};
    state.pendingCert = false;
    store.remove(KEYS.progress);
    store.remove(KEYS.gradDate);
    store.remove(KEYS.name);
    updateStarChip();
    go('#/');
  }

  /* ---------- language / toggles ---------- */
  function rerenderCurrent() {
    // A card hidden under the Trackpad guide counts as open (it comes back instead of the guide).
    var under = state.guidePrev || {};
    var win = state.winCard || under.win || null;
    var bar = state.continueBar;
    var handoff = state.handoff || under.handoff || null;
    var cert = state.certOpen || !!under.cert;
    var guide = state.guideOpen;
    // Read the level's snapshot right before its cleanup runs.
    var snap = state.view === 'level' ? readSnapshot() : null;
    closeModal(true);
    if (state.view === 'level') {
      var level = findLevel(state.levelId);
      if (!level) { showHome(); return; }
      var finished = !!((win && win.levelId === level.id) || (bar && bar.levelId === level.id) || handoff);
      showLevel(level, { focus: false, restore: snap, completed: finished });
      if (handoff) {
        var nx = findLevel(handoff.nextId);
        if (nx) showHandoff(nx);
      } else if (win && win.levelId === level.id) {
        showWinCard(level, win.recap);
      } else if (bar && bar.levelId === level.id) {
        showContinueBar(level, bar.recap);
      } else {
        focusStage();
      }
    } else if (state.view === 'gate') {
      showGate();
    } else {
      showHome();
      if (cert) showCertificate(false);
    }
    // The Trackpad guide stays open across a language / device switch.
    if (guide && !modalOpen()) showTrackpadGuide();
  }

  /** Switch Mouse ↔ Trackpad. Mid-level, the level re-mounts from its snapshot (same as a language switch). */
  function setDevice(device) {
    if (DEVICES.indexOf(device) < 0 || device === state.device) return;
    state.device = device;
    saveDevice(device);
    stopSpeaking();
    if (state.view === 'gate' && $('.th-welcome')) {
      // Stay on the Welcome screen: the robot re-says hello for the chosen device.
      applyChrome();
      updateWelcomeLang();
      playSound('pop');
    } else {
      applyChrome();
      rerenderCurrent();
      playSound('pop');
    }
    announce(deviceLabel(device));
  }

  /* ---------- Trackpad guide: all 6 gestures at a glance ---------- */
  var GUIDE_KINDS = [
    { kind: 'move', name: 'tpMove', say: 'tpMoveSay' },
    { kind: 'left', name: 'tpLeft', say: 'tpLeftSay' },
    { kind: 'double', name: 'tpDouble', say: 'tpDoubleSay' },
    { kind: 'right', name: 'tpRight', say: 'tpRightSay' },
    { kind: 'drag', name: 'tpDrag', say: 'tpDragSay' },
    { kind: 'wheel', name: 'tpWheel', say: 'tpWheelSay' }
  ];
  function padSvg(kind) {
    return NS.MouseDiagram && typeof NS.MouseDiagram.trackpad === 'function' ? NS.MouseDiagram.trackpad(kind) : '';
  }
  /** Re-open the card the guide covered (Win Card, keyboard handoff or certificate). */
  function restoreUnderGuide(p) {
    if (!p || modalOpen()) return;
    if (p.handoff && state.view === 'level') {
      var nx = findLevel(p.handoff.nextId);
      if (nx) showHandoff(nx);
    } else if (p.win && state.view === 'level' && state.levelId === p.win.levelId) {
      showWinCard(findLevel(p.win.levelId), p.win.recap);
    } else if (p.cert && state.view === 'home') {
      showCertificate(false);
    }
  }
  function showTrackpadGuide() {
    var prev = { win: state.winCard, handoff: state.handoff, cert: state.certOpen };
    var cards = GUIDE_KINDS.map(function (g) {
      return '<li class="th-guide-card" tabindex="0" data-kind="' + g.kind + '">' +
        '<span class="th-guide-pic ltr-keep" dir="ltr" aria-hidden="true">' + padSvg(g.kind) + '</span>' +
        '<span class="th-guide-text"><span class="th-guide-name">' + esc(t(g.name)) + '</span>' +
        '<span class="th-guide-say">' + esc(t(g.say)) + '</span></span></li>';
    }).join('');
    var html = '' +
      '<div class="th-guide">' +
        '<div class="th-guide-head">' +
          '<h2 id="th-guide-title" class="th-guide-title"><span class="th-guide-title-icon" aria-hidden="true">' + icon('trackpad', 30) + '</span>' + esc(t('trackpadGuide')) + '</h2>' +
          '<button type="button" class="th-guide-close" data-act="close" aria-label="' + esc(t('close')) + '"><span aria-hidden="true">✕</span><span class="th-guide-close-label">' + esc(t('close')) + '</span></button>' +
        '</div>' +
        '<p class="th-guide-intro">' + esc(t('tpGuideIntro')) + '</p>' +
        '<p class="th-guide-tip"><span class="th-guide-tip-icon" aria-hidden="true">' + icon('hint', 24) + '</span><span>' + esc(t('tpGuideTip')) + '</span></p>' +
        '<ul class="th-guide-grid">' + cards + '</ul>' +
        '<p class="th-guide-foot">' + esc(t('tpGuideTapTip')) + '</p>' +
      '</div>';
    var wrap = openModal(html, {
      labelledBy: 'th-guide-title', className: 'th-modal--guide', focus: '.th-guide-close',
      onEscape: function () { closeModal(); }
    });
    state.guideOpen = true;
    state.guidePrev = (prev.win || prev.handoff || prev.cert) ? prev : null;
    if (guideBtn) guideBtn.setAttribute('aria-expanded', 'true');
    // Pointing at (or focusing) a card plays its little demo again.
    var lastReplay = null;
    function replay(e) {
      var card = e.target.closest && e.target.closest('.th-guide-card');
      if (!card || card === lastReplay) return;
      lastReplay = card;
      var pic = $('.th-guide-pic', card);
      if (pic) pic.innerHTML = padSvg(card.getAttribute('data-kind'));
    }
    wrap.addEventListener('pointerover', replay);
    wrap.addEventListener('focusin', replay);
    wrap.addEventListener('pointerout', function (e) {
      var to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.th-guide-card') : null;
      if (to !== lastReplay) lastReplay = null;
    });
    wrap.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="close"]') || e.target.classList.contains('th-modal-backdrop')) closeModal();
    });
    state.modalCleanups.push(function () {
      state.guideOpen = false;
      var p = state.guidePrev;
      state.guidePrev = null;
      if (guideBtn) guideBtn.setAttribute('aria-expanded', 'false');
      if (p) window.setTimeout(function () { restoreUnderGuide(p); }, 0);
    });
  }

  function setLang(lang) {
    if (!I18n.isSupported(lang) || lang === state.lang) return;
    state.lang = lang;
    store.set(KEYS.lang, lang);
    stopSpeaking();
    if (state.view === 'gate' && $('.th-welcome')) {
      // Stay on the Welcome screen: the robot simply says hello in the new language.
      applyChrome();
      updateWelcomeLang();
      playSound('pop');
    } else {
      rerenderCurrent();
    }
    announce(I18n.langInfo(lang).label);
  }

  $$('.th-topbar .th-lang-btn').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });
  $$('.th-topbar .th-device-btn').forEach(function (b) {
    b.addEventListener('click', function () { setDevice(b.getAttribute('data-device')); });
  });
  if (guideBtn) {
    guideBtn.addEventListener('click', function () {
      if (state.guideOpen) closeModal();
      else showTrackpadGuide();
    });
  }
  soundToggle.addEventListener('click', function () {
    state.sound = !state.sound;
    store.set(KEYS.sound, state.sound);
    applyChrome();
    if (state.sound) playSound('pop');
  });
  termsToggle.addEventListener('click', function () {
    state.showEnTerms = !state.showEnTerms;
    store.set(KEYS.terms, state.showEnTerms);
    rerenderCurrent();
  });

  // After a banner / top-bar control is used during a level, hand focus back to the
  // stage so Space / Enter in keyboard levels never re-trigger that control.
  document.addEventListener('click', function (e) {
    if (state.view !== 'level') return;
    var ctl = e.target.closest && e.target.closest('.th-topbar button, .th-banner button');
    if (!ctl) return;
    window.setTimeout(function () {
      if (state.view === 'level' && !modalOpen() && !state.continueBar) focusStage();
    }, 0);
  });

  /* ---------- routing ---------- */
  function parseHash() {
    var h = String(location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/');
    if (parts[0] === 'level' && parts[1]) return { view: 'level', id: decodeURIComponent(parts[1]) };
    if (parts[0] === 'levels') return { view: 'home', all: true };
    return { view: 'home' };
  }
  function go(hash) {
    if (location.hash === hash || (hash === '#/' && !location.hash)) route();
    else location.hash = hash;
  }
  var firstRoute = true;
  function route() {
    closeModal(true);
    var r = parseHash();
    if (r.view === 'level') {
      var level = findLevel(r.id);
      if (level) { showLevel(level, { focus: true }); firstRoute = false; return; }
    }
    if (!r.all && gateWanted() && !state.pendingCert) {
      showGate();
      firstRoute = false;
      return;
    }
    showHome({ focus: !firstRoute, scrollTop: !firstRoute });
    firstRoute = false;
    if (state.pendingCert) { state.pendingCert = false; showCertificate(true); }
  }
  window.addEventListener('hashchange', route);

  // Stop speech when the tab is hidden; keep things tidy.
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopSpeaking(); });

  /* ---------- classroom URL presets (?fresh=1&lang=es&device=trackpad&start=mouse-1) ---------- */
  function applyPresets() {
    if (!location.search || typeof URLSearchParams !== 'function') return;
    var q = new URLSearchParams(location.search);
    var changed = false;
    if (q.get('fresh') === '1') {
      state.progress = {};
      store.remove(KEYS.progress);
      store.remove(KEYS.gradDate);
      store.remove(KEYS.name);
      changed = true;
    }
    var qlang = String(q.get('lang') || '').toLowerCase();
    if (qlang && I18n.isSupported(qlang)) {
      state.lang = qlang;
      store.set(KEYS.lang, qlang);
      changed = true;
    }
    var qdev = String(q.get('device') || '').toLowerCase();
    if (DEVICES.indexOf(qdev) >= 0) {
      state.device = qdev;
      saveDevice(qdev);
      changed = true;
    }
    var newHash = location.hash || '';
    var hasValidLevelHash = parseHash().view === 'level' && !!findLevel(parseHash().id);
    var qstart = String(q.get('start') || '').trim();
    if (qstart && !hasValidLevelHash) {
      if (qstart === 'gate') newHash = '#/';
      else if (qstart === 'home' || qstart === 'levels') newHash = '#/levels';
      else if (findLevel(qstart)) newHash = '#/level/' + encodeURIComponent(qstart);
      changed = true;
    }
    if (changed) {
      try {
        history.replaceState(null, '', location.pathname + newHash);
      } catch (e) {
        if (newHash && newHash !== location.hash) location.hash = newHash;
      }
    }
  }

  /* ---------- boot ---------- */
  applyPresets();
  applyChrome();
  route();

  NS.App = {
    version: '2.0.0',
    go: go,
    getState: function () {
      return {
        lang: state.lang, view: state.view, levelId: state.levelId, stars: starCount(), total: totalLevels(),
        winCard: !!state.winCard, continueBar: !!state.continueBar, handoff: !!state.handoff
      };
    },
    resetProgress: resetProgress
  };
})();
