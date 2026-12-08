/* Tech Hub Practice Lab, Module 1
 * mouse-levels.js: Mouse track, 6 mini-games.
 * Classic script: defines window.TechHubApp.MouseLevels
 * Each level: { id, track, number, icon, title, subtitle, recap, mount(containerEl, api) -> cleanup }
 * Convention: levels tell the shell what to light up on idle with api.setTargets([...]) and report progress with api.activity().
 */
(function () {
  'use strict';
  var NS = window.TechHubApp = window.TechHubApp || {};

  /* ================= helpers ================= */

  /** Localized string. A `tp` sub-object holds the Trackpad-mode wording (used when api.device === 'trackpad'). */
  function L(api, obj, vars) {
    if (obj && obj.tp && isPad(api)) obj = obj.tp;
    var s = obj ? (obj[api.lang] || obj.en || '') : '';
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : m; });
    }
    return s;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** Tracks timers + listeners so cleanup() removes everything. */
  function scope() {
    var timers = [];
    var offs = [];
    var dead = false;
    return {
      timeout: function (fn, ms) {
        var id = window.setTimeout(function () { if (!dead) fn(); }, ms);
        timers.push(id);
        return id;
      },
      on: function (el, ev, fn, opts) {
        el.addEventListener(ev, fn, opts);
        offs.push(function () { el.removeEventListener(ev, fn, opts); });
      },
      isDead: function () { return dead; },
      cleanup: function () {
        dead = true;
        timers.forEach(function (id) { window.clearTimeout(id); });
        timers = [];
        offs.splice(0).forEach(function (f) { f(); });
      }
    };
  }

  /** Only show a gentle hint once every few seconds. */
  function throttled(ms) {
    var last = 0;
    return function (fn) {
      var now = Date.now();
      if (now - last < ms) return;
      last = now;
      fn();
    };
  }

  /* Shared shell-contract helpers (tolerate an older shell without these api methods). */
  function targets(api, els) { if (typeof api.setTargets === 'function') api.setTargets(els || []); }
  function poke(api) { if (typeof api.activity === 'function') api.activity(); }
  function snapshot(api, fn) { if (typeof api.registerSnapshot === 'function') api.registerSnapshot(fn); }
  function restored(api) { return api.restoreState && typeof api.restoreState === 'object' ? api.restoreState : null; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function isPad(api) { return !!api && api.device === 'trackpad'; }
  /** Glossary keys for the "English words" strip: mouse words in Mouse mode, trackpad words in Trackpad mode. */
  function words(api, mouseList, padList) { return isPad(api) ? padList : mouseList; }
  /** Ghost cursor guide: `plan()` returns { kind, target, to } for the CURRENT next action.
   * The shell plays it shortly after the level starts and replays it whenever the learner
   * sits idle, so it always points at what to do now (not what was first). */
  function guide(api, plan) {
    if (typeof api.ghostPlan === 'function') api.ghostPlan(plan);
    if (typeof api.ghostDemo === 'function') api.ghostDemo(typeof api.ghostPlan === 'function' ? null : plan());
  }
  /** Is `el` actually on screen inside `box` (e.g. the chest inside the scrolling map)? */
  function visibleIn(el, box) {
    if (!el || !box) return false;
    var a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    return a.width > 0 && a.bottom > b.top + 20 && a.top < b.bottom - 20;
  }

  /** Shared hand-drawn SVG icon (see i18n.js). Decorative; '' if the registry is missing. */
  function ic(name, size) {
    return typeof NS.icon === 'function' ? NS.icon(name, { size: size || 24 }) : '';
  }

  var STEP = { en: 'Step {a} of {b}', es: 'Paso {a} de {b}', ar: 'الخطوة {a} من {b}' };

  var PRAISE = {
    en: ['Great!', 'Nice!', 'Yes!', 'You got it!', 'Wonderful!', 'Super!'],
    es: ['¡Muy bien!', '¡Bien!', '¡Eso es!', '¡Excelente!', '¡Genial!', '¡Súper!'],
    ar: ['رائع!', 'أحسنت!', 'ممتاز!', 'نعم!', 'عمل جميل!', 'برافو!']
  };
  function praise(api, i) {
    var list = PRAISE[api.lang] || PRAISE.en;
    return list[i % list.length];
  }

  /** Floating "+1"-style feedback text, positioned relative to root. */
  function floatText(root, targetEl, text) {
    var rr = root.getBoundingClientRect();
    var tr = targetEl.getBoundingClientRect();
    var el = document.createElement('span');
    el.className = 'm-float';
    el.textContent = text;
    el.style.left = (tr.left - rr.left + tr.width / 2) + 'px';
    el.style.top = (tr.top - rr.top) + 'px';
    root.appendChild(el);
    window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1200);
  }

  /** Progress chip ("Targets: 2 / 6"), shown inside the activity area. */
  function progressChip(api, label, total) {
    var el = document.createElement('div');
    el.className = 'm-progress';
    el.setAttribute('role', 'status');
    function set(n) {
      el.innerHTML = '<span class="m-progress-label">' + esc(L(api, label, { n: n, t: total })) + '</span>';
    }
    set(0);
    return { el: el, set: set };
  }

  /* ---------- the animated mouse diagram ---------- */

  var CAP = {
    move:   { en: 'Move the mouse',               es: 'Mueva el mouse',                       ar: 'حرّك الفأرة (الماوس)' },
    left:   { en: 'Left button, 1 click',         es: 'Botón izquierdo, 1 clic',              ar: 'الزر الأيسر، نقرة واحدة' },
    double: { en: 'Left button, 2 fast clicks',   es: 'Botón izquierdo, 2 clics rápidos',     ar: 'الزر الأيسر، نقرتان سريعتان' },
    right:  { en: 'Right button, 1 click',        es: 'Botón derecho, 1 clic',                ar: 'الزر الأيمن، نقرة واحدة' },
    drag:   { en: 'Hold the left button and move', es: 'Mantenga el botón izquierdo y mueva', ar: 'اضغط الزر الأيسر باستمرار وحرّك' },
    wheel:  { en: 'Roll the scroll wheel',        es: 'Gire la rueda',                        ar: 'أدِر عجلة التمرير' }
  };
  var CAP_TP = {
    move:   { en: 'Slide 1 finger',                  es: 'Deslice 1 dedo',                    ar: 'مرّر إصبعاً واحداً' },
    left:   { en: 'Tap 1 time',                      es: 'Toque 1 vez',                       ar: 'انقر مرة واحدة' },
    double: { en: 'Tap 2 times fast',                es: 'Toque 2 veces rápido',              ar: 'انقر مرتين بسرعة' },
    right:  { en: 'Tap with 2 fingers',              es: 'Toque con 2 dedos',                 ar: 'انقر بإصبعين' },
    drag:   { en: 'Hold with thumb, slide a finger', es: 'Pulgar abajo, deslice otro dedo',   ar: 'اضغط بالإبهام ومرّر إصبعاً' },
    wheel:  { en: 'Slide 2 fingers up or down',      es: 'Deslice 2 dedos arriba o abajo',    ar: 'مرّر إصبعين للأعلى أو الأسفل' }
  };
  var CAP_EN_TERM = { move: 'move the mouse', left: 'left-click', double: 'double-click', right: 'right-click', drag: 'drag and drop', wheel: 'scroll' };
  var CAP_EN_TERM_TP = { move: 'slide', left: 'tap', double: 'double tap', right: 'two-finger tap', drag: 'drag and drop', wheel: 'two-finger scroll' };

  function mouseSvg(kind) {
    function hl(part) {
      var on = kind === part || (part === 'left' && (kind === 'double' || kind === 'drag'));
      return on ? ' is-hl' : '';
    }
    var extra = '';
    if (kind === 'move') {
      extra = '<g class="m-svg-arrows">' +
        '<path class="m-svg-arrow m-svg-arrow--l" d="M14 112 l14 -12 v24 z"/>' +
        '<path class="m-svg-arrow m-svg-arrow--r" d="M146 112 l-14 -12 v24 z"/>' +
        '<path class="m-svg-arrow m-svg-arrow--d" d="M80 198 l-12 -12 h24 z"/>' +
        '</g>';
    } else if (kind === 'left' || kind === 'drag') {
      extra = '<circle class="m-svg-ripple" cx="60" cy="66" r="12"/>';
      if (kind === 'drag') {
        extra += '<g class="m-svg-trail"><path d="M10 150 h22 M4 136 h22 M12 122 h18"/></g>';
      }
    } else if (kind === 'double') {
      extra = '<circle class="m-svg-ripple" cx="60" cy="66" r="12"/>' +
        '<circle class="m-svg-ripple m-svg-ripple--2" cx="60" cy="66" r="12"/>' +
        '<g class="m-svg-badge"><circle cx="24" cy="40" r="19"/><text x="24" y="47" text-anchor="middle">×2</text></g>';
    } else if (kind === 'right') {
      extra = '<circle class="m-svg-ripple" cx="100" cy="66" r="12"/>';
    } else if (kind === 'wheel') {
      extra = '<g class="m-svg-scroll">' +
        '<path class="m-svg-chev m-svg-chev--up" d="M140 62 l-10 10 h20 z"/>' +
        '<path class="m-svg-chev m-svg-chev--down" d="M140 104 l-10 -10 h20 z"/>' +
        '<path class="m-svg-chev m-svg-chev--down2" d="M140 120 l-10 -10 h20 z"/>' +
        '</g>';
    }
    return '' +
      '<svg class="m-mouse m-mouse--' + kind + '" viewBox="0 0 160 205" width="124" height="158" aria-hidden="true" focusable="false">' +
        '<g class="m-svg-body">' +
          '<path class="m-svg-cord" d="M80 32 C80 16 94 10 108 4"/>' +
          '<path class="m-svg-shell" d="M80 32 C50 32 38 58 38 88 L38 138 C38 168 57 188 80 188 C103 188 122 168 122 138 L122 88 C122 58 110 32 80 32 Z"/>' +
          '<path class="m-svg-btn m-svg-btn--left' + hl('left') + '" d="M77.5 35 C53 37 41.5 60 41 88 L41 98 L77.5 98 Z"/>' +
          '<path class="m-svg-btn m-svg-btn--right' + hl('right') + '" d="M82.5 35 C107 37 118.5 60 119 88 L119 98 L82.5 98 Z"/>' +
          '<rect class="m-svg-wheel' + hl('wheel') + '" x="72" y="48" width="16" height="34" rx="8"/>' +
          '<path class="m-svg-wheel-lines" d="M75 58 h10 M75 65 h10 M75 72 h10"/>' +
        '</g>' + extra +
      '</svg>';
  }

  /* ---------- the animated laptop trackpad diagram ----------
   * trackpadSvg(kind): same ink-outline language as the mouse. White pad, a subtle
   * click line near the bottom, fingertips in sun yellow. kind: move | left | double |
   * right | drag | wheel. It demonstrates twice when it appears, then rests. */
  /** One fingertip seen from above, reaching in from the bottom edge (tip centered at cx, cy). */
  function finger(cx, cy, r) {
    r = r || 14;
    var n = Math.round(r * 0.5);
    return '<g class="m-tp-finger">' +
      '<path class="m-tp-tip" d="M' + (cx - r) + ' 150 V' + (cy + 2) + ' a' + r + ' ' + r + ' 0 0 1 ' + (2 * r) + ' 0 V150"/>' +
      '<path class="m-tp-nail" d="M' + (cx - n) + ' ' + (cy + n + 3) + ' v-' + n + ' a' + n + ' ' + n + ' 0 0 1 ' + (2 * n) + ' 0 v' + n + ' z"/>' +
    '</g>';
  }
  function trackpadSvg(kind) {
    var under = '', over = '';
    if (kind === 'move') {
      over = '<g class="m-tp-glide">' + finger(80, 38) + '</g>' +
        '<path class="m-svg-arrow" d="M16 46 l13 -10 v20 z"/>' +
        '<path class="m-svg-arrow" d="M144 46 l-13 -10 v20 z"/>';
    } else if (kind === 'left') {
      over = '<g class="m-tp-press">' + finger(80, 38) + '</g>' +
        '<circle class="m-svg-ripple" cx="80" cy="36" r="14"/>';
    } else if (kind === 'double') {
      over = '<g class="m-tp-press m-tp-press--2">' + finger(80, 38) + '</g>' +
        '<circle class="m-svg-ripple" cx="80" cy="36" r="14"/>' +
        '<circle class="m-svg-ripple m-svg-ripple--2" cx="80" cy="36" r="14"/>' +
        '<g class="m-svg-badge"><circle cx="30" cy="30" r="15"/><text x="30" y="36.5" text-anchor="middle">×2</text></g>';
    } else if (kind === 'right') {
      over = '<g class="m-tp-press">' + finger(64, 42) + finger(96, 38) + '</g>' +
        '<circle class="m-svg-ripple" cx="64" cy="40" r="14"/>' +
        '<circle class="m-svg-ripple" cx="96" cy="36" r="14"/>';
    } else if (kind === 'drag') {
      under = '<path class="m-tp-zone" d="M8 86 H80 V112 H22 a14 14 0 0 1 -14 -14 Z"/>';
      over = '<g class="m-svg-trail"><path d="M52 30 h16 M46 42 h20 M54 54 h12"/></g>' +
        '<g class="m-tp-drag">' + finger(92, 34) + '</g>' +
        '<g class="m-tp-thumb" transform="rotate(-40 40 100)">' + finger(40, 94, 16) + '</g>';
    } else if (kind === 'wheel') {
      over = '<g class="m-tp-scroll">' + finger(64, 42) + finger(96, 38) + '</g>' +
        '<path class="m-svg-chev m-svg-chev--up" d="M136 24 l-9 9 h18 z"/>' +
        '<path class="m-svg-chev m-svg-chev--down" d="M136 64 l-9 -9 h18 z"/>' +
        '<path class="m-svg-chev m-svg-chev--down2" d="M136 78 l-9 -9 h18 z"/>';
    }
    return '' +
      '<svg class="m-pad m-pad--' + kind + '" viewBox="0 0 160 120" width="132" height="99" aria-hidden="true" focusable="false">' +
        '<rect class="m-tp-pad" x="8" y="8" width="144" height="104" rx="14"/>' +
        under +
        '<path class="m-tp-line" d="M8 86 H152"/>' +
        '<rect class="m-tp-edge" x="8" y="8" width="144" height="104" rx="14"/>' +
        over +
      '</svg>';
  }

  function viz(api, kind) {
    var pad = isPad(api);
    return '<div class="m-viz m-viz--' + kind + (pad ? ' m-viz--pad' : '') + '">' +
      '<div class="m-viz-pic ltr-keep" dir="ltr">' + (pad ? trackpadSvg(kind) : mouseSvg(kind)) + '</div>' +
      '<p class="m-viz-cap">' + esc(L(api, (pad ? CAP_TP : CAP)[kind])) +
        (api.showEnTerms ? '<span class="m-viz-en" lang="en" dir="ltr">' + esc((pad ? CAP_EN_TERM_TP : CAP_EN_TERM)[kind]) + '</span>' : '') +
      '</p></div>';
  }

  /* ---------- "Why this matters": one plain line per level (Robot Teacher voice) ---------- */
  var WHY = {
    move: {
      en: 'Moving the arrow (the cursor) is the main way you get around a computer screen.',
      es: 'Mover la flecha (el cursor) es la forma principal de moverse por la pantalla de la computadora.',
      ar: 'تحريك السهم (المؤشر) هو الطريقة الأساسية للتنقّل في شاشة الحاسوب.',
      tp: {
        en: 'Moving the arrow is how you get around the screen. Slide lightly, and lift your finger at the edge.',
        es: 'Mover la flecha es la forma de moverse por la pantalla. Deslice suavemente y levante el dedo en el borde.',
        ar: 'تحريك السهم هو طريقتك للتنقّل في الشاشة. مرّر بخفّة، وارفع إصبعك عند حافة اللوحة.'
      }
    },
    click: {
      en: 'A single click is how you press buttons, open links, and select items.',
      es: 'Un solo clic sirve para presionar botones, abrir enlaces y seleccionar cosas.',
      ar: 'النقرة الواحدة هي طريقتك للضغط على الأزرار وفتح الروابط واختيار العناصر.',
      tp: {
        en: 'A single tap is a click. It presses buttons, opens links, and selects items.',
        es: 'Un toque es un clic. Sirve para presionar botones, abrir enlaces y seleccionar cosas.',
        ar: 'النقرة الخفيفة تعمل كالنقر. تضغط الأزرار وتفتح الروابط وتختار العناصر.'
      }
    },
    double: {
      en: 'Double-clicking opens apps and folders on your desktop.',
      es: 'El doble clic abre programas y carpetas en el escritorio.',
      ar: 'النقر المزدوج يفتح البرامج والمجلدات على سطح المكتب.',
      tp: {
        en: 'A fast double tap opens apps and folders on your desktop.',
        es: 'Dos toques rápidos abren programas y carpetas en el escritorio.',
        ar: 'نقرتان سريعتان تفتحان البرامج والمجلدات على سطح المكتب.'
      }
    },
    right: {
      en: 'Right-clicking opens a hidden menu with extra options like Copy, Rename, or Delete.',
      es: 'El clic derecho abre un menú escondido con más opciones, como Copiar, Cambiar nombre o Eliminar.',
      ar: 'النقر بالزر الأيمن يفتح قائمة مخفية فيها خيارات إضافية مثل نسخ أو إعادة تسمية أو حذف.',
      tp: {
        en: 'A 2-finger tap is a right-click. It opens a hidden menu with options like Copy, Rename, or Delete.',
        es: 'Tocar con 2 dedos es un clic derecho. Abre un menú escondido con opciones como Copiar, Cambiar nombre o Eliminar.',
        ar: 'النقر بإصبعين يعمل كالزر الأيمن. يفتح قائمة مخفية فيها خيارات مثل نسخ أو إعادة تسمية أو حذف.'
      }
    },
    drag: {
      en: 'Dragging lets you move files into folders and organize your screen.',
      es: 'Arrastrar le permite mover archivos a carpetas y ordenar su pantalla.',
      ar: 'السحب يتيح لك نقل الملفات إلى المجلدات وترتيب شاشتك.'
    },
    scroll: {
      en: 'Scrolling lets you read long websites, emails, and documents from top to bottom.',
      es: 'Desplazarse le permite leer páginas web, correos y documentos largos de principio a fin.',
      ar: 'التمرير يتيح لك قراءة المواقع والرسائل والمستندات الطويلة من أعلاها إلى أسفلها.'
    }
  };

  /* ================= LEVEL 1: Wake up the cursor ================= */

  var L1 = {
    instr: {
      en: 'Slide the mouse on the table. Move the arrow onto each glowing star. No clicking!',
      es: 'Deslice el mouse sobre la mesa. Lleve la flecha a cada estrella que brilla. ¡No hace falta hacer clic!',
      ar: 'حرّك الفأرة (الماوس) على الطاولة. ضع السهم فوق كل نجمة تلمع. بدون نقر!',
      tp: {
        en: 'Slide 1 finger lightly on the trackpad. Move the arrow onto each glowing star. No tapping!',
        es: 'Deslice 1 dedo suavemente sobre el panel táctil. Lleve la flecha a cada estrella que brilla. ¡No hace falta tocar!',
        ar: 'مرّر إصبعاً واحداً بخفّة على لوحة اللمس. ضع السهم فوق كل نجمة تلمع. بدون نقر!'
      }
    },
    instrMore: {
      en: 'You are doing it! Find the stars that are still sleepy.',
      es: '¡Lo está logrando! Busque las estrellas que todavía duermen.',
      ar: 'أنت تتقدّم! ابحث عن النجوم التي ما زالت نائمة.',
      tp: {
        en: 'You are doing it! Slide 1 finger on the trackpad to wake the sleepy stars.',
        es: '¡Lo está logrando! Deslice 1 dedo en el panel táctil para despertar las estrellas.',
        ar: 'أنت تتقدّم! مرّر إصبعاً واحداً على لوحة اللمس لإيقاظ النجوم النائمة.'
      }
    },
    hint: {
      en: "Can't find the arrow? Wiggle the mouse a little. Then move it onto a star.",
      es: '¿No ve la flecha? Mueva el mouse un poquito. Luego llévela a una estrella.',
      ar: 'لا ترى السهم؟ حرّك الفأرة قليلاً، ثم ضعه فوق نجمة.',
      tp: {
        en: "Can't find the arrow? Slide your finger a little. Out of room? Lift it and start again in the middle.",
        es: '¿No ve la flecha? Deslice el dedo un poquito. ¿Se acabó el espacio? Levántelo y empiece otra vez en el centro.',
        ar: 'لا ترى السهم؟ مرّر إصبعك قليلاً. انتهت المساحة؟ ارفعه وابدأ من الوسط مرة أخرى.'
      }
    },
    done: { en: 'All the stars are awake!', es: '¡Todas las estrellas están despiertas!', ar: 'استيقظت كل النجوم!' },
    progress: { en: 'Stars awake: {n} / {t}', es: 'Estrellas despiertas: {n} / {t}', ar: 'النجوم المضيئة: ⁦{n} / {t}⁩' },
    sleepy: { en: 'Sleepy star', es: 'Estrella dormida', ar: 'نجمة نائمة' },
    awake: { en: 'Shining star', es: 'Estrella brillante', ar: 'نجمة مضيئة' }
  };

  var STAR_PATH = 'M50 5 L62 35 L95 37 L69 58 L78 91 L50 73 L22 91 L31 58 L5 37 L38 35 Z';

  function mountLevel1(container, api) {
    var s = scope();
    var positions = [{ x: 15, y: 50 }, { x: 34, y: 26 }, { x: 53, y: 68 }, { x: 72, y: 30 }, { x: 87, y: 70 }];
    var total = positions.length;
    var lit = 0;

    // A brief beat after mounting so the hover that chose a language / pressed "Next"
    // can't accidentally wake a star that happens to sit under the arrow.
    var readyAt = Date.now() + 350;

    var root = document.createElement('div');
    root.className = 'm-root m-sky m-bigcursor';
    var chip = progressChip(api, L1.progress, total);
    root.appendChild(chip.el);
    root.insertAdjacentHTML('beforeend',
      '<div class="m-sky-glow" aria-hidden="true"></div>' +
      positions.map(function (p, i) {
        return '<div class="m-star" tabindex="0" role="img" data-i="' + i + '" aria-label="' + esc(L(api, L1.sleepy)) + '" ' +
          'style="left:' + p.x + '%;top:' + p.y + '%">' +
          '<span class="m-star-float" style="animation-delay:-' + (i * 0.9) + 's">' +
            '<svg class="m-star-svg" viewBox="0 0 100 100" aria-hidden="true"><path d="' + STAR_PATH + '"/></svg>' +
            '<span class="m-star-burst" aria-hidden="true"></span>' +
          '</span></div>';
      }).join(''));
    container.appendChild(root);

    function instruct() {
      api.setInstruction({
        text: L(api, lit === 0 ? L1.instr : L1.instrMore),
        why: L(api, WHY.move),
        subStep: null,
        visualHtml: viz(api, 'move'),
        hintText: L(api, L1.hint),
        terms: words(api, ['mouse', 'cursor', 'hover'], ['trackpad', 'cursor', 'hover'])
      });
    }

    var stars = Array.prototype.slice.call(root.querySelectorAll('.m-star'));
    function sleepy() { return stars.filter(function (st) { return !st.classList.contains('is-awake'); }); }

    function finish() {
      targets(api, []);
      api.setInstruction({ text: L(api, L1.done), subStep: null, hintText: '', terms: null });
      s.timeout(function () { api.completeLevel(); }, 900);
    }

    function wake(star, quiet) {
      if (star.classList.contains('is-awake') || lit >= total) return;
      star.classList.add('is-awake');
      if (quiet) star.classList.add('is-restored');
      star.setAttribute('aria-label', L(api, L1.awake));
      lit++;
      chip.set(lit);
      targets(api, sleepy());
      if (quiet) return;
      poke(api);
      api.playSound('pop');
      floatText(root, star, praise(api, lit - 1));
      if (lit === 1) instruct();
      if (lit === total) finish();
    }

    stars.forEach(function (star) {
      function tryWake() { if (Date.now() >= readyAt) wake(star); }
      s.on(star, 'pointerenter', tryWake);
      s.on(star, 'pointermove', tryWake);
      s.on(star, 'pointerdown', function () { wake(star); }); // touch screens
      s.on(star, 'focus', function () { wake(star); });       // keyboard users
    });

    snapshot(api, function () {
      return { lit: stars.map(function (st, i) { return st.classList.contains('is-awake') ? i : -1; }).filter(function (i) { return i >= 0; }) };
    });
    var rs = restored(api);
    if (rs) arr(rs.lit).forEach(function (i) { if (stars[i]) wake(stars[i], true); });

    instruct();
    targets(api, sleepy());
    if (lit === total) finish();
    else guide(api, function () { var z = sleepy(); return z.length ? { kind: 'hover', target: z[0] } : null; });
    return s.cleanup;
  }

  /* ================= LEVEL 2: Pop the targets ================= */

  var L2 = {
    instr: {
      en: 'Point the arrow at the target. Press the LEFT button one time.',
      es: 'Ponga la flecha sobre el blanco. Presione el botón IZQUIERDO una vez.',
      ar: 'ضع السهم على الهدف. اضغط الزر الأيسر مرة واحدة.',
      tp: {
        en: 'Slide 1 finger to put the arrow on the target. Then tap lightly with 1 finger, or press the bottom-LEFT side of the pad.',
        es: 'Deslice 1 dedo para poner la flecha sobre el blanco. Luego toque suavemente con 1 dedo o presione el lado inferior IZQUIERDO.',
        ar: 'مرّر إصبعاً واحداً لتضع السهم على الهدف. ثم انقر بخفّة بإصبع واحد أو اضغط الجانب السفلي الأيسر من اللوحة.'
      }
    },
    instrSmall: {
      en: 'Great aim! The targets are smaller now. Point carefully, then click.',
      es: '¡Buena puntería! Los blancos son más pequeños. Apunte con calma y haga clic.',
      ar: 'تصويب ممتاز! الأهداف أصغر الآن. صوّب بهدوء ثم انقر.',
      tp: {
        en: 'Great aim! The targets are smaller now. Slide slowly, then tap.',
        es: '¡Buena puntería! Los blancos son más pequeños. Deslice despacio y luego toque.',
        ar: 'تصويب ممتاز! الأهداف أصغر الآن. مرّر ببطء ثم انقر.'
      }
    },
    hint: {
      en: 'First put the arrow right on the target. Then press the left button.',
      es: 'Primero ponga la flecha justo encima del blanco. Luego presione el botón izquierdo.',
      ar: 'ضع السهم فوق الهدف أولاً، ثم اضغط الزر الأيسر.',
      tp: {
        en: 'Put the arrow right on the target, then tap with 1 finger. If a tap does nothing, press the pad down until it clicks.',
        es: 'Ponga la flecha justo encima del blanco y toque con 1 dedo. Si el toque no hace nada, presione el panel hasta que haga clic.',
        ar: 'ضع السهم فوق الهدف، ثم انقر بإصبع واحد. إذا لم يحدث شيء، اضغط على اللوحة حتى تشعر بنقرة.'
      }
    },
    miss: {
      en: 'So close! Move the arrow onto the target, then click.',
      es: '¡Casi! Lleve la flecha encima del blanco y haga clic.',
      ar: 'اقتربت! ضع السهم فوق الهدف ثم انقر.',
      tp: {
        en: 'So close! Slide the arrow onto the target, then tap.',
        es: '¡Casi! Lleve la flecha encima del blanco y toque.',
        ar: 'اقتربت! ضع السهم فوق الهدف ثم انقر.'
      }
    },
    rightBtn: {
      en: 'That was the right button. This time, use the LEFT button.',
      es: 'Ese fue el botón derecho. Esta vez use el botón IZQUIERDO.',
      ar: 'كان هذا الزر الأيمن. هذه المرة استخدم الزر الأيسر.',
      tp: {
        en: 'That was a right-click (bottom-right corner or 2 fingers). To left-click, tap lightly with 1 finger or press the bottom-LEFT side.',
        es: 'Eso fue un clic derecho (esquina inferior derecha o 2 dedos). Para hacer clic izquierdo, toque suavemente con 1 dedo o presione el lado inferior IZQUIERDO.',
        ar: 'كانت هذه نقرة بالزر الأيمن (الزاوية السفلية اليمنى أو بإصبعين). للنقر الأيسر، انقر بخفّة بإصبع واحد أو اضغط الجانب السفلي الأيسر.'
      }
    },
    sub: { en: 'Target {n} of {t}', es: 'Blanco {n} de {t}', ar: 'الهدف {n} من {t}' },
    label: { en: 'Target {n}', es: 'Blanco {n}', ar: 'الهدف {n}' },
    done: { en: 'All targets popped!', es: '¡Todos los blancos listos!', ar: 'أصبت كل الأهداف!' },
    progress: { en: 'Targets: {n} / {t}', es: 'Blancos: {n} / {t}', ar: 'الأهداف: ⁦{n} / {t}⁩' }
  };

  function mountLevel2(container, api) {
    var s = scope();
    var sizes = [168, 140, 116, 96, 80, 64];
    var spots = [{ x: 50, y: 55 }, { x: 24, y: 42 }, { x: 74, y: 62 }, { x: 38, y: 74 }, { x: 66, y: 32 }, { x: 18, y: 68 }];
    var total = sizes.length;
    var hits = 0;
    var gentle = throttled(2600);

    var root = document.createElement('div');
    root.className = 'm-root m-range m-bigcursor';
    var chip = progressChip(api, L2.progress, total);
    root.appendChild(chip.el);
    container.appendChild(root);

    function instruct() {
      // The in-stage dots already count targets, so no extra "Target n of t" counter here.
      api.setInstruction({
        text: L(api, hits >= 3 ? L2.instrSmall : L2.instr),
        why: L(api, WHY.click),
        subStep: null,
        visualHtml: viz(api, 'left'),
        hintText: L(api, L2.hint),
        terms: words(api, ['leftClick', 'leftButton', 'cursor'], ['tap', 'click', 'cursor'])
      });
    }

    function finish() {
      targets(api, []);
      api.setInstruction({ text: L(api, L2.done), subStep: null, hintText: '', terms: null });
      s.timeout(function () { api.completeLevel(); }, 500);
    }

    function spawn(focusIt) {
      var size = sizes[hits];
      var p = spots[hits];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'm-target';
      btn.setAttribute('aria-label', L(api, L2.label, { n: hits + 1 }));
      btn.style.setProperty('--size', size + 'px');
      btn.style.left = p.x + '%';
      btn.style.top = p.y + '%';
      btn.innerHTML = '<span class="m-target-rings" aria-hidden="true"></span>';
      root.appendChild(btn);
      s.on(btn, 'click', function (e) {
        if (e.button !== 0 || btn.classList.contains('is-popping')) return;
        // e.detail === 0 → activated from the keyboard (Enter / Space).
        pop(btn, e.detail === 0);
      });
      instruct();
      targets(api, [btn]);
      // Keyboard users: hand focus to the replacement target so it isn't lost on <body>.
      if (focusIt) btn.focus({ preventScroll: true });
    }

    function pop(btn, viaKeyboard) {
      btn.classList.add('is-popping');
      api.playSound('pop');
      floatText(root, btn, praise(api, hits));
      hits++;
      chip.set(hits);
      targets(api, []);
      poke(api);
      var hadFocus = !!viaKeyboard;
      if (hadFocus && typeof api.focusStage === 'function') api.focusStage(); // hold focus somewhere sane while it pops
      s.timeout(function () {
        if (btn.parentNode) btn.parentNode.removeChild(btn);
        if (hits < total) spawn(hadFocus);
        else finish();
      }, 380);
    }

    snapshot(api, function () { return { hits: hits }; });

    s.on(root, 'pointerdown', function (e) {
      if (e.target.closest('.m-target')) {
        if (e.button === 2) gentle(function () { api.pulseHint(L(api, L2.rightBtn)); });
        return;
      }
      if (e.button === 0) gentle(function () { api.pulseHint(L(api, L2.miss)); });
    });
    s.on(root, 'contextmenu', function (e) {
      e.preventDefault();
      gentle(function () { api.pulseHint(L(api, L2.rightBtn)); });
    });

    var rs = restored(api);
    if (rs && rs.hits > 0) {
      hits = Math.min(total, Math.max(0, rs.hits | 0));
      chip.set(hits);
    }
    if (hits >= total) finish();
    else {
      spawn(false);
      guide(api, function () { var tg = root.querySelector('.m-target:not(.is-popping)'); return tg ? { kind: 'click', target: tg } : null; });
    }
    return s.cleanup;
  }

  /* ================= LEVEL 3: Open and close (double-click) ================= */

  var L3 = {
    step1: {
      en: 'Double-click an icon to open it: press the LEFT button two times, fast. Click-click!',
      es: 'Haga doble clic en un ícono para abrirlo: presione el botón IZQUIERDO dos veces, rápido. ¡Clic-clic!',
      ar: 'انقر نقراً مزدوجاً على أيقونة لفتحها: اضغط الزر الأيسر مرتين بسرعة. طَق-طَق!',
      tp: {
        en: 'Open an icon with a double tap: tap the pad 2 times, fast, with 1 finger. Tap-tap!',
        es: 'Abra un ícono con doble toque: toque el panel 2 veces, rápido, con 1 dedo. ¡Toc-toc!',
        ar: 'افتح أيقونة بنقرة مزدوجة: انقر على اللوحة مرتين بسرعة بإصبع واحد. طَق-طَق!'
      }
    },
    step1b: {
      en: 'Nice! Now double-click another icon.',
      es: '¡Muy bien! Ahora haga doble clic en otro ícono.',
      ar: 'أحسنت! الآن انقر نقراً مزدوجاً على أيقونة أخرى.',
      tp: {
        en: 'Nice! Now double tap another icon.',
        es: '¡Muy bien! Ahora haga doble toque en otro ícono.',
        ar: 'أحسنت! الآن انقر مرتين بسرعة على أيقونة أخرى.'
      }
    },
    step2: {
      en: 'The {app} window is open! Now click the red ✕ one time to close it.',
      es: '¡La ventana de {app} está abierta! Ahora haga clic una vez en la ✕ roja para cerrarla.',
      ar: 'نافذة {app} مفتوحة! الآن انقر مرة واحدة على ✕ الحمراء لإغلاقها.',
      tp: {
        en: 'The {app} window is open! Now tap the red ✕ one time to close it.',
        es: '¡La ventana de {app} está abierta! Ahora toque una vez la ✕ roja para cerrarla.',
        ar: 'نافذة {app} مفتوحة! الآن انقر مرة واحدة على ✕ الحمراء لإغلاقها.'
      }
    },
    hint1: {
      en: 'Keep the mouse still while you click two times quickly. Touchpad? Tap two times quickly.',
      es: 'No mueva el mouse mientras hace los dos clics rápidos. ¿Panel táctil? Toque dos veces rápido.',
      ar: 'لا تحرّك الفأرة وأنت تنقر مرتين بسرعة. لوحة لمس؟ انقر عليها مرتين بسرعة.',
      tp: {
        en: 'Keep your finger in one spot and tap 2 times quickly. No sliding between taps.',
        es: 'Deje el dedo en el mismo lugar y toque 2 veces rápido. No lo deslice entre los toques.',
        ar: 'أبقِ إصبعك في المكان نفسه وانقر مرتين بسرعة، بدون تحريكه بين النقرتين.'
      }
    },
    oneClick: { en: '1 click…', es: '1 clic…', ar: 'نقرة واحدة…', tp: { en: '1 tap…', es: '1 toque…', ar: 'نقرة واحدة…' } },
    twoClicks: { en: '2 clicks!', es: '¡2 clics!', ar: 'نقرتان!', tp: { en: '2 taps!', es: '¡2 toques!', ar: 'نقرتان!' } },
    openBtn: { en: 'Open', es: 'Abrir', ar: 'فتح' },
    openHelp: {
      en: 'Double-clicking is tricky! You can also press the Open button. Keep practicing the fast click-click.',
      es: '¡El doble clic es difícil! También puede presionar el botón Abrir. Siga practicando el clic-clic rápido.',
      ar: 'النقر المزدوج صعب أحياناً! يمكنك أيضاً الضغط على زر «فتح». واصل التدرّب على طَق-طَق السريعة.',
      tp: {
        en: 'Double tapping is tricky! You can also tap the Open button. Keep practicing the fast tap-tap.',
        es: '¡El doble toque es difícil! También puede tocar el botón Abrir. Siga practicando el toc-toc rápido.',
        ar: 'النقر المزدوج صعب أحياناً! يمكنك أيضاً النقر على زر «فتح». واصل التدرّب على طَق-طَق السريعة.'
      }
    },
    hint2: {
      en: 'Look at the top corner of the window for the red ✕.',
      es: 'Busque la ✕ roja en la esquina de arriba de la ventana.',
      ar: 'ابحث عن ✕ الحمراء في الزاوية العليا من النافذة.'
    },
    slow: {
      en: 'Good! Now click faster. Two quick clicks, no waiting.',
      es: '¡Bien! Ahora más rápido: dos clics seguidos, sin esperar.',
      ar: 'جيد! الآن أسرع. نقرتان متتاليتان بدون انتظار.',
      tp: {
        en: 'Good! Now tap faster. Two quick taps, no waiting.',
        es: '¡Bien! Ahora más rápido: dos toques seguidos, sin esperar.',
        ar: 'جيد! الآن أسرع. نقرتان متتاليتان بدون انتظار.'
      }
    },
    closeFirst: {
      en: 'First close the open window with the red ✕.',
      es: 'Primero cierre la ventana abierta con la ✕ roja.',
      ar: 'أغلق النافذة المفتوحة أولاً بالضغط على ✕ الحمراء.'
    },
    done: { en: 'All done! You opened and closed 3 windows.', es: '¡Listo! Abrió y cerró 3 ventanas.', ar: 'انتهيت! فتحت وأغلقت 3 نوافذ.' },
    progress: { en: 'Opened and closed: {n} / {t}', es: 'Abiertos y cerrados: {n} / {t}', ar: 'فتح وإغلاق: ⁦{n} / {t}⁩' },
    close: { en: 'Close', es: 'Cerrar', ar: 'إغلاق' },
    apps: {
      chrome: { en: 'Chrome', es: 'Chrome', ar: 'Chrome' },
      photos: { en: 'Photos', es: 'Fotos', ar: 'الصور' },
      music: { en: 'Music', es: 'Música', ar: 'الموسيقى' }
    },
    browserText: {
      en: 'Hello! This is a web browser. You use it to visit websites.',
      es: '¡Hola! Esto es un navegador web. Sirve para visitar páginas de internet.',
      ar: 'مرحباً! هذا متصفح الإنترنت. نستخدمه لزيارة المواقع.'
    },
    search: { en: 'Search the web', es: 'Buscar en internet', ar: 'ابحث في الإنترنت' },
    photosText: { en: 'Your pictures live here.', es: 'Aquí se guardan sus fotos.', ar: 'هنا تُحفظ صورك.' },
    musicText: { en: 'Now playing: Holyoke Morning', es: 'Sonando: Mañana en Holyoke', ar: 'يُعزف الآن: صباح هوليوك' }
  };

  var APP_ICONS = {
    chrome: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#2F6FDB"/><ellipse cx="24" cy="24" rx="9" ry="20" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M4 24h40M8 14h32M8 34h32" stroke="#fff" stroke-width="2.5" fill="none"/></svg>',
    photos: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="8" width="40" height="32" rx="6" fill="#0E7C78"/><circle cx="34" cy="17" r="5" fill="#FFC63D"/><path d="M4 36 L17 21 L27 31 L32 26 L44 38 L44 40 L4 40 Z" fill="#BDEFD9"/></svg>',
    music: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="4" width="40" height="40" rx="10" fill="#C8432B"/><path d="M20 12 L36 9 L36 30" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M20 12 L20 34" stroke="#fff" stroke-width="3.5"/><circle cx="16" cy="34" r="5" fill="#fff"/><circle cx="32" cy="30" r="5" fill="#fff"/></svg>'
  };

  function mountLevel3(container, api) {
    var s = scope();
    var order = ['chrome', 'photos', 'music'];
    var total = order.length;
    var done = {};
    var doneCount = 0;
    var opened = null;
    var lastClick = null;
    var lastDbl = 0;
    var slowMisses = 0;
    var gentle = throttled(2600);

    var root = document.createElement('div');
    root.className = 'm-root m-desktop m-bigcursor';
    var chip = progressChip(api, L3.progress, total);
    root.appendChild(chip.el);
    root.insertAdjacentHTML('beforeend',
      '<div class="m-icons">' + order.map(function (app) {
        return '<button type="button" class="m-icon" data-app="' + app + '">' +
          '<span class="m-icon-tile">' + APP_ICONS[app] + '</span>' +
          '<span class="m-icon-label">' + esc(L(api, L3.apps[app])) + '</span>' +
          '<span class="m-icon-check" aria-hidden="true">' + ic('check', 34) + '</span></button>';
      }).join('') + '</div>' +
      '<button type="button" class="m-open-fallback" hidden><span class="m-btn-icon" aria-hidden="true">' + ic('folder', 26) + '</span><span class="m-open-fallback-label"></span></button>' +
      '<div class="m-window-layer"></div>' +
      '<div class="m-taskbar" aria-hidden="true"><span class="m-taskbar-start"></span><span class="m-taskbar-apps">' +
        order.map(function (app) { return '<span class="m-taskbar-app" data-app="' + app + '">' + APP_ICONS[app] + '</span>'; }).join('') +
      '</span><span class="m-taskbar-clock ltr-keep" dir="ltr">10:30</span></div>');
    container.appendChild(root);

    var icons = Array.prototype.slice.call(root.querySelectorAll('.m-icon'));
    var layer = root.querySelector('.m-window-layer');
    var openBtn = root.querySelector('.m-open-fallback');
    var selectedApp = null;

    function nextIcon() {
      for (var i = 0; i < icons.length; i++) if (!done[icons[i].getAttribute('data-app')]) return icons[i];
      return null;
    }

    function refreshTargets() {
      if (opened) {
        var c = root.querySelector('.m-window:not(.is-closing) .m-close');
        targets(api, c ? [c] : []);
        return;
      }
      var n = nextIcon();
      var list = n ? [n] : [];
      if (!openBtn.hidden && n) list.push(openBtn);
      targets(api, list);
    }

    function updateOpenBtn() {
      var n = nextIcon();
      var show = slowMisses >= 2 && !opened && !!n;
      openBtn.hidden = !show;
      if (show) {
        var app = selectedApp && !done[selectedApp] ? selectedApp : n.getAttribute('data-app');
        openBtn.setAttribute('data-app', app);
        openBtn.querySelector('.m-open-fallback-label').textContent = L(api, L3.openBtn) + ' ' + L(api, L3.apps[app]);
      }
    }

    function step1() {
      api.setInstruction({
        text: L(api, doneCount === 0 ? L3.step1 : L3.step1b),
        why: L(api, WHY.double),
        subStep: L(api, STEP, { a: 1, b: 2 }),
        visualHtml: viz(api, 'double'),
        hintText: L(api, slowMisses >= 2 ? L3.openHelp : L3.hint1),
        terms: words(api, ['doubleClick', 'icon', 'touchpad'], ['doubleClick', 'tap', 'icon'])
      });
      updateOpenBtn();
      refreshTargets();
    }

    function step2(app) {
      api.setInstruction({
        text: L(api, L3.step2, { app: L(api, L3.apps[app]) }),
        why: L(api, WHY.double),
        subStep: L(api, STEP, { a: 2, b: 2 }),
        visualHtml: viz(api, 'left'),
        hintText: L(api, L3.hint2),
        terms: words(api, ['closeX', 'window', 'click'], ['closeX', 'window', 'tap'])
      });
    }

    function windowBody(app) {
      if (app === 'chrome') {
        return '<div class="m-addr ltr-keep" dir="ltr"><span class="m-addr-icon" aria-hidden="true">' + ic('lock', 16) + '</span>https://techhub.example</div>' +
          '<div class="m-browser"><p class="m-browser-logo" aria-hidden="true">' + ic('globe', 56) + '</p>' +
          '<div class="m-browser-search" aria-hidden="true">' + ic('search', 18) + '<span>' + esc(L(api, L3.search)) + '</span></div>' +
          '<p>' + esc(L(api, L3.browserText)) + '</p></div>';
      }
      if (app === 'photos') {
        return '<div class="m-photos" aria-hidden="true">' +
          ['flower', 'mountain', 'house', 'tree', 'fish', 'boat'].map(function (e, i) { return '<span class="m-photo m-photo--' + i + '">' + ic(e, 40) + '</span>'; }).join('') +
          '</div><p class="m-window-note">' + esc(L(api, L3.photosText)) + '</p>';
      }
      return '<div class="m-music"><div class="m-eq" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>' +
        '<p class="m-window-note"><span class="m-note-icon" aria-hidden="true">' + ic('music', 20) + '</span>' + esc(L(api, L3.musicText)) + '</p></div>';
    }

    function openWindow(app, viaKeyboard, quiet) {
      if (opened || done[app]) {
        if (opened) gentle(function () { api.pulseHint(L(api, L3.closeFirst)); });
        return;
      }
      opened = app;
      lastDbl = Date.now();
      root.classList.add('has-window');
      openBtn.hidden = true;
      var win = document.createElement('div');
      win.className = 'm-window m-window--' + app;
      win.setAttribute('role', 'dialog');
      win.setAttribute('aria-label', L(api, L3.apps[app]));
      win.innerHTML = '<div class="m-window-bar">' +
          '<span class="m-window-title"><span class="m-window-icon">' + APP_ICONS[app] + '</span>' + esc(L(api, L3.apps[app])) + '</span>' +
          '<span class="m-window-ctrls" aria-hidden="true"><span>—</span><span>▢</span></span>' +
          '<button type="button" class="m-close" aria-label="' + esc(L(api, L3.close)) + '">✕</button>' +
        '</div><div class="m-window-body">' + windowBody(app) + '</div>';
      layer.appendChild(win);
      var tb = root.querySelector('.m-taskbar-app[data-app="' + app + '"]');
      if (tb) tb.classList.add('is-open');
      if (!quiet) { api.playSound('success'); poke(api); }
      step2(app);
      refreshTargets();
      var closeBtn = win.querySelector('.m-close');
      s.on(closeBtn, 'click', function () { closeWindow(app, win); });
      if (viaKeyboard) closeBtn.focus();
    }

    function markDone(app) {
      done[app] = true;
      doneCount++;
      var icon = root.querySelector('.m-icon[data-app="' + app + '"]');
      icon.classList.add('is-done');
      icon.classList.remove('is-selected');
      chip.set(doneCount);
      return icon;
    }

    function finish() {
      targets(api, []);
      openBtn.hidden = true;
      api.setInstruction({ text: L(api, L3.done), subStep: null, hintText: '', terms: null });
      s.timeout(function () { api.completeLevel(); }, 700);
    }

    function closeWindow(app, win) {
      if (opened !== app) return;
      var closeHadFocus = document.activeElement && document.activeElement.classList.contains('m-close');
      opened = null;
      win.classList.add('is-closing');
      root.classList.remove('has-window');
      var tb = root.querySelector('.m-taskbar-app[data-app="' + app + '"]');
      if (tb) tb.classList.remove('is-open');
      var icon = markDone(app);
      api.playSound('pop');
      poke(api);
      floatText(root, icon, praise(api, doneCount));
      s.timeout(function () { if (win.parentNode) win.parentNode.removeChild(win); }, 260);
      if (doneCount === total) {
        finish();
      } else {
        step1();
        var n = nextIcon();
        if (n && closeHadFocus) n.focus();
      }
    }

    icons.forEach(function (icon) {
      var app = icon.getAttribute('data-app');
      s.on(icon, 'click', function (e) {
        if (e.detail === 0) return; // keyboard "click" — handled by keydown
        if (opened) { gentle(function () { api.pulseHint(L(api, L3.closeFirst)); }); return; }
        if (done[app]) return;
        icons.forEach(function (i) { i.classList.toggle('is-selected', i === icon); });
        selectedApp = app;
        if (e.detail === 1) floatText(root, icon, L(api, L3.oneClick)); // immediate "1 click!" feedback
        var now = Date.now();
        if (lastClick && lastClick.app === app && now - lastClick.t < 1800 && e.detail === 1) {
          var t0 = now;
          lastClick = null;
          // If the browser didn't count it as a double-click, the clicks were too slow.
          s.timeout(function () {
            if (lastDbl < t0 && !done[app] && !opened) {
              slowMisses++;
              api.pulseHint(L(api, slowMisses >= 2 ? L3.openHelp : L3.slow));
              if (slowMisses === 2) step1();
              else updateOpenBtn();
            }
          }, 90);
        } else {
          lastClick = { app: app, t: now };
        }
        updateOpenBtn();
      });
      s.on(icon, 'dblclick', function () {
        if (done[app] || opened) return;
        floatText(root, icon, L(api, L3.twoClicks));
        openWindow(app, false);
      });
      s.on(icon, 'keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openWindow(app, true); }
      });
      // Touch screens: a double-tap often zooms instead, so offer the Open button right away.
      s.on(icon, 'pointerdown', function (e) {
        if (e.pointerType === 'touch' && slowMisses < 2) { slowMisses = 2; step1(); }
      });
    });

    s.on(openBtn, 'click', function (e) {
      var app = openBtn.getAttribute('data-app');
      if (app) openWindow(app, e.detail === 0);
    });

    s.on(root, 'contextmenu', function (e) {
      e.preventDefault();
      gentle(function () { api.pulseHint(L(api, L2.rightBtn)); });
    });

    s.on(root, 'click', function (e) {
      if (!opened) return;
      if (e.target.closest('.m-window') || e.target.closest('.m-icon')) return;
      gentle(function () { api.pulseHint(L(api, L3.hint2)); });
    });

    snapshot(api, function () {
      return { done: order.filter(function (a) { return done[a]; }), opened: opened, slowMisses: slowMisses };
    });

    var rs = restored(api);
    if (rs) {
      slowMisses = Math.max(0, rs.slowMisses | 0);
      arr(rs.done).forEach(function (a) { if (order.indexOf(a) >= 0 && !done[a]) markDone(a); });
    }
    if (doneCount === total) { finish(); return s.cleanup; }
    step1();
    guide(api, function () {
      if (opened) {
        var c = root.querySelector('.m-window:not(.is-closing) .m-close');
        return c ? { kind: 'click', target: c } : null; // window open: click the red X
      }
      var n = nextIcon();
      return n ? { kind: 'double', target: n.querySelector('.m-icon-tile') } : null;
    });
    if (rs && rs.opened && order.indexOf(rs.opened) >= 0 && !done[rs.opened]) openWindow(rs.opened, false, true);
    return s.cleanup;
  }

  /* ================= LEVEL 4: Secret menu (right-click) ================= */

  var L4 = {
    step1: {
      en: 'Point at a mystery box. Press the RIGHT button one time. (Laptop touchpad: tap with two fingers.)',
      es: 'Ponga la flecha sobre una caja misteriosa. Presione el botón DERECHO una vez. (Panel táctil: toque con dos dedos).',
      ar: 'ضع السهم فوق صندوق غامض. اضغط الزر الأيمن مرة واحدة. (لوحة اللمس: انقر بإصبعين).',
      tp: {
        en: 'Point at a mystery box. Tap with 2 fingers, or press the bottom-RIGHT corner of the pad.',
        es: 'Ponga la flecha sobre una caja misteriosa. Toque con 2 dedos o presione la esquina inferior DERECHA del panel.',
        ar: 'ضع السهم فوق صندوق غامض. انقر بإصبعين أو اضغط الزاوية السفلية اليمنى من اللوحة.'
      }
    },
    step1b: {
      en: 'Well done! Now right-click another mystery box. (Touchpad: two-finger tap.)',
      es: '¡Muy bien! Ahora haga clic derecho en otra caja misteriosa. (Panel táctil: toque con dos dedos).',
      ar: 'أحسنت! الآن انقر بالزر الأيمن على صندوق غامض آخر. (لوحة اللمس: نقرة بإصبعين).',
      tp: {
        en: 'Well done! Now tap another mystery box with 2 fingers.',
        es: '¡Muy bien! Ahora toque otra caja misteriosa con 2 dedos.',
        ar: 'أحسنت! الآن انقر على صندوق غامض آخر بإصبعين.'
      }
    },
    step2: {
      en: 'A secret menu opened! Use the LEFT button to click “Open”.',
      es: '¡Se abrió un menú secreto! Con el botón IZQUIERDO haga clic en «Abrir».',
      ar: 'ظهرت قائمة سرية! استخدم الزر الأيسر لتنقر على «فتح».',
      tp: {
        en: 'A secret menu opened! Slide to “Open” and tap with 1 finger.',
        es: '¡Se abrió un menú secreto! Lleve la flecha a «Abrir» y toque con 1 dedo.',
        ar: 'ظهرت قائمة سرية! حرّك السهم إلى «فتح» وانقر بإصبع واحد.'
      }
    },
    step2color: {
      en: 'New color! Now click “Open” to see the surprise.',
      es: '¡Color nuevo! Ahora haga clic en «Abrir» para ver la sorpresa.',
      ar: 'لون جديد! الآن انقر على «فتح» لترى المفاجأة.',
      tp: {
        en: 'New color! Now tap “Open” to see the surprise.',
        es: '¡Color nuevo! Ahora toque «Abrir» para ver la sorpresa.',
        ar: 'لون جديد! الآن انقر على «فتح» لترى المفاجأة.'
      }
    },
    showChoices: { en: 'Show choices', es: 'Mostrar opciones', ar: 'اعرض الخيارات' },
    showChoicesHelp: {
      en: 'No right button? Use the “Show choices” button under the boxes.',
      es: '¿No tiene botón derecho? Use el botón «Mostrar opciones» debajo de las cajas.',
      ar: 'لا يوجد زر أيمن؟ استخدم زر «اعرض الخيارات» تحت الصناديق.',
      tp: {
        en: '2-finger tap not working? Use the “Show choices” button under the boxes.',
        es: '¿No funciona el toque con 2 dedos? Use el botón «Mostrar opciones» debajo de las cajas.',
        ar: 'النقر بإصبعين لا يعمل؟ استخدم زر «اعرض الخيارات» تحت الصناديق.'
      }
    },
    hint1: {
      en: 'The right button is on the right side of the mouse. Laptop touchpad? Tap with two fingers.',
      es: 'El botón derecho está en el lado derecho del mouse. ¿Panel táctil de laptop? Toque con dos dedos.',
      ar: 'الزر الأيمن على الجهة اليمنى من الفأرة. تستخدم لوحة اللمس؟ انقر بإصبعين.',
      tp: {
        en: 'Put 2 fingers on the pad together and tap once. You can also press the bottom right corner of the pad.',
        es: 'Ponga 2 dedos juntos en el panel y toque una vez. También puede presionar la esquina de abajo a la derecha.',
        ar: 'ضع إصبعين معاً على اللوحة وانقر مرة. يمكنك أيضاً الضغط على الزاوية السفلية اليمنى من اللوحة.'
      }
    },
    hint2: {
      en: 'Move the arrow onto a choice in the menu. Then click with the left button.',
      es: 'Lleve la flecha a una opción del menú. Luego haga clic con el botón izquierdo.',
      ar: 'ضع السهم على أحد الخيارات في القائمة، ثم انقر بالزر الأيسر.',
      tp: {
        en: 'Slide the arrow onto a choice in the menu. Then tap with 1 finger.',
        es: 'Lleve la flecha a una opción del menú. Luego toque con 1 dedo.',
        ar: 'ضع السهم على أحد الخيارات في القائمة، ثم انقر بإصبع واحد.'
      }
    },
    leftNotRight: {
      en: 'That was the left button. Try the RIGHT button on the box.',
      es: 'Ese fue el botón izquierdo. Pruebe con el botón DERECHO sobre la caja.',
      ar: 'كان هذا الزر الأيسر. جرّب الزر الأيمن على الصندوق.',
      tp: {
        en: 'That was a left-click (1-finger tap or bottom-left side). To right-click, tap with 2 fingers or press the bottom-RIGHT corner.',
        es: 'Eso fue un clic izquierdo (toque con 1 dedo o lado inferior izquierdo). Para hacer clic derecho, toque con 2 dedos o presione la esquina inferior DERECHA.',
        ar: 'كانت هذه نقرة يسرى (نقرة بإصبع واحد أو الجانب السفلي الأيسر). للنقر الأيمن، انقر بإصبعين أو اضغط الزاوية السفلية اليمنى.'
      }
    },
    offBox: {
      en: 'Right-click right on top of a mystery box.',
      es: 'Haga clic derecho justo encima de una caja misteriosa.',
      ar: 'انقر بالزر الأيمن فوق صندوق غامض تماماً.',
      tp: {
        en: 'Put the arrow right on top of a mystery box, then tap with 2 fingers.',
        es: 'Ponga la flecha justo encima de una caja misteriosa y toque con 2 dedos.',
        ar: 'ضع السهم فوق صندوق غامض تماماً، ثم انقر بإصبعين.'
      }
    },
    boxDone: {
      en: 'This box is finished. Try a box with a question mark.',
      es: 'Esta caja ya está lista. Pruebe con una caja que tenga signo de pregunta.',
      ar: 'هذا الصندوق انتهى. جرّب صندوقاً عليه علامة استفهام.'
    },
    open: { en: 'Open', es: 'Abrir', ar: 'فتح' },
    color: { en: 'Change color', es: 'Cambiar color', ar: 'تغيير اللون' },
    surprise: { en: 'Surprise!', es: '¡Sorpresa!', ar: 'مفاجأة!' },
    newColor: { en: 'New color!', es: '¡Color nuevo!', ar: 'لون جديد!' },
    box: { en: 'Mystery box {n}', es: 'Caja misteriosa {n}', ar: 'صندوق غامض {n}' },
    menuLabel: { en: 'Box menu', es: 'Menú de la caja', ar: 'قائمة الصندوق' },
    done: { en: 'You found every secret!', es: '¡Encontró todos los secretos!', ar: 'اكتشفت كل الأسرار!' },
    progress: { en: 'Boxes: {n} / {t}', es: 'Cajas: {n} / {t}', ar: 'الصناديق: ⁦{n} / {t}⁩' }
  };

  function mountLevel4(container, api) {
    var s = scope();
    var total = 3;
    var prizes = ['balloon', 'star', 'clover'];
    var doneCount = 0;
    var menu = null;
    var menuBox = null;
    var recolored = false;  // Change color was used in the open menu
    var leftTries = 0;
    var gentle = throttled(2400);
    var rtl = api.lang === 'ar';

    var root = document.createElement('div');
    root.className = 'm-root m-boxes m-bigcursor';
    var chip = progressChip(api, L4.progress, total);
    root.appendChild(chip.el);
    var row = document.createElement('div');
    row.className = 'm-box-row';
    for (var i = 0; i < total; i++) {
      row.insertAdjacentHTML('beforeend',
        '<button type="button" class="m-box m-box--c' + i + '" data-color="' + i + '" data-i="' + i + '" aria-label="' + esc(L(api, L4.box, { n: i + 1 })) + '">' +
          '<span class="m-box-prize" aria-hidden="true">' + ic(prizes[i], 56) + '</span>' +
          '<span class="m-box-lid" aria-hidden="true"></span>' +
          '<span class="m-box-body" aria-hidden="true"><span class="m-box-q">?</span></span>' +
          '<span class="m-box-check" aria-hidden="true">' + ic('check', 40) + '</span>' +
        '</button>');
    }
    root.appendChild(row);
    // Fallback for touch screens, keyboards and missing right buttons.
    root.insertAdjacentHTML('beforeend',
      '<button type="button" class="m-show-choices" hidden><span class="m-btn-icon" aria-hidden="true">' + ic('menu', 24) + '</span>' + esc(L(api, L4.showChoices)) + '</button>');
    container.appendChild(root);
    var boxes = Array.prototype.slice.call(root.querySelectorAll('.m-box'));
    var choicesBtn = root.querySelector('.m-show-choices');

    function openBoxes() { return boxes.filter(function (b) { return !b.classList.contains('is-done'); }); }

    function revealChoices() {
      if (!choicesBtn.hidden || doneCount >= total) return;
      choicesBtn.hidden = false;
      if (!menu) step1();
    }

    function step1() {
      api.setInstruction({
        text: L(api, doneCount === 0 ? L4.step1 : L4.step1b),
        why: L(api, WHY.right),
        subStep: L(api, STEP, { a: 1, b: 2 }),
        visualHtml: viz(api, 'right'),
        hintText: L(api, choicesBtn.hidden ? L4.hint1 : L4.showChoicesHelp),
        terms: words(api, ['rightClick', 'rightButton', 'touchpad'], ['rightClick', 'twoFingers', 'menu'])
      });
      var list = openBoxes();
      if (!choicesBtn.hidden && list.length) list = list.concat([choicesBtn]);
      targets(api, list);
    }
    function step2() {
      api.setInstruction({
        text: L(api, recolored ? L4.step2color : L4.step2),
        why: L(api, WHY.right),
        subStep: L(api, STEP, { a: 2, b: 2 }),
        visualHtml: viz(api, 'left'),
        hintText: L(api, L4.hint2),
        terms: words(api, ['menu', 'leftClick'], ['menu', 'tap'])
      });
      var openItem = menu && menu.querySelector('[data-choice="open"]');
      targets(api, openItem ? [openItem] : []);
    }

    function closeMenu(backToStep1) {
      if (!menu) return;
      if (menu.parentNode) menu.parentNode.removeChild(menu);
      menu = null;
      if (menuBox) menuBox.classList.remove('is-menu-open');
      menuBox = null;
      recolored = false;
      if (backToStep1) step1();
    }

    function openMenu(box, clientX, clientY, viaKeyboard) {
      closeMenu(false);
      menuBox = box;
      box.classList.add('is-menu-open');
      menu = document.createElement('div');
      menu.className = 'm-menu';
      menu.setAttribute('role', 'menu');
      menu.setAttribute('aria-label', L(api, L4.menuLabel));
      menu.innerHTML =
        '<button type="button" role="menuitem" class="m-menu-item" data-choice="open"><span class="m-menu-icon" aria-hidden="true">' + ic('folder', 26) + '</span>' + esc(L(api, L4.open)) + '</button>' +
        '<button type="button" role="menuitem" class="m-menu-item" data-choice="color"><span class="m-menu-icon" aria-hidden="true">' + ic('palette', 26) + '</span>' + esc(L(api, L4.color)) + '</button>';
      root.appendChild(menu);
      var rr = root.getBoundingClientRect();
      var br = box.getBoundingClientRect();
      if (viaKeyboard || (!clientX && !clientY)) {
        clientX = br.left + br.width / 2;
        clientY = br.top + br.height / 2;
      }
      var mw = menu.offsetWidth, mh = menu.offsetHeight;
      var x = clientX - rr.left;
      var y = clientY - rr.top;
      if (rtl) x -= mw; // menus open toward the reading direction
      x = Math.max(8, Math.min(x, rr.width - mw - 8));
      y = Math.max(8, Math.min(y, rr.height - mh - 8));
      menu.style.left = x + 'px';
      menu.style.top = y + 'px';
      api.playSound('pop');
      poke(api);
      step2();
      var items = Array.prototype.slice.call(menu.querySelectorAll('.m-menu-item'));
      items.forEach(function (item) {
        s.on(item, 'click', function () { choose(item.getAttribute('data-choice')); });
      });
      s.on(menu, 'keydown', function (e) {
        var idx = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); items[(idx + 1) % items.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); items[(idx + items.length - 1) % items.length].focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); var b = menuBox; closeMenu(true); if (b) b.focus(); }
      });
      if (viaKeyboard) items[0].focus();
    }

    function recolor(box) {
      var c = (parseInt(box.getAttribute('data-color'), 10) + 1 + Math.floor(Math.random() * 3)) % 5;
      box.className = box.className.replace(/m-box--c\d/, 'm-box--c' + c);
      box.setAttribute('data-color', String(c));
      box.classList.remove('is-recolored');
      void box.offsetWidth;
      box.classList.add('is-recolored');
    }

    function markOpen(box) {
      box.classList.add('is-open', 'is-done');
      doneCount++;
      chip.set(doneCount);
    }

    function finish() {
      choicesBtn.hidden = true;
      targets(api, []);
      api.setInstruction({ text: L(api, L4.done), subStep: null, hintText: '', terms: null });
      s.timeout(function () { api.completeLevel(); }, 900);
    }

    function choose(choice) {
      var box = menuBox;
      if (!box) return;
      poke(api);
      if (choice === 'color') {
        // A fun extra — but the box only counts once it is opened.
        recolor(box);
        floatText(root, box, L(api, L4.newColor));
        api.playSound('key');
        recolored = true;
        step2();
        var openItem = menu && menu.querySelector('[data-choice="open"]');
        if (openItem && menu.contains(document.activeElement)) openItem.focus();
        return;
      }
      var focusWasInMenu = menu && menu.contains(document.activeElement);
      closeMenu(false);
      markOpen(box);
      floatText(root, box, L(api, L4.surprise));
      api.playSound('success');
      if (doneCount === total) {
        finish();
      } else {
        step1();
        if (focusWasInMenu) {
          var next = root.querySelector('.m-box:not(.is-done)');
          if (next) next.focus();
        }
      }
    }

    s.on(root, 'contextmenu', function (e) {
      e.preventDefault();
      var box = e.target.closest('.m-box');
      if (e.target.closest('.m-menu')) return;
      if (!box) { closeMenu(true); gentle(function () { api.pulseHint(L(api, L4.offBox)); }); return; }
      if (box.classList.contains('is-done')) { gentle(function () { api.pulseHint(L(api, L4.boxDone)); }); return; }
      // Context-menu key / Shift+F10 arrive with button 0 and no pointer type.
      var viaKeyboard = e.button !== 2 && e.pointerType !== 'touch' && e.pointerType !== 'pen';
      openMenu(box, e.clientX, e.clientY, viaKeyboard);
    });

    s.on(choicesBtn, 'click', function (e) {
      e.stopPropagation();
      var focused = document.activeElement && document.activeElement.closest && document.activeElement.closest('.m-box:not(.is-done)');
      var box = focused || openBoxes()[0];
      if (box) openMenu(box, 0, 0, e.detail === 0);
    });

    s.on(root, 'click', function (e) {
      if (e.target.closest('.m-menu') || e.target.closest('.m-show-choices')) return;
      if (menu) { closeMenu(true); return; }
      var box = e.target.closest('.m-box');
      if (!box || box.classList.contains('is-done')) return;
      if (e.detail === 0) { revealChoices(); return; } // Enter / Space on a box: keyboard user
      box.classList.remove('is-wiggle');
      void box.offsetWidth;
      box.classList.add('is-wiggle');
      leftTries++;
      if (leftTries >= 2) revealChoices();
      gentle(function () { api.pulseHint(L(api, leftTries >= 2 ? L4.showChoicesHelp : L4.leftNotRight)); });
    });

    s.on(root, 'pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') revealChoices();
    });
    s.on(root, 'keydown', function (e) {
      if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') revealChoices();
    });

    s.on(document, 'keydown', function (e) {
      if (e.key === 'Escape' && menu) closeMenu(true);
    });

    snapshot(api, function () {
      return {
        done: boxes.map(function (b, i) { return b.classList.contains('is-done') ? i : -1; }).filter(function (i) { return i >= 0; }),
        colors: boxes.map(function (b) { return parseInt(b.getAttribute('data-color'), 10) || 0; }),
        choices: !choicesBtn.hidden,
        leftTries: leftTries
      };
    });

    var rs = restored(api);
    if (rs) {
      arr(rs.colors).forEach(function (c, i) {
        var b = boxes[i];
        if (!b || typeof c !== 'number') return;
        b.className = b.className.replace(/m-box--c\d/, 'm-box--c' + (c % 5));
        b.setAttribute('data-color', String(c % 5));
      });
      arr(rs.done).forEach(function (i) { if (boxes[i] && !boxes[i].classList.contains('is-done')) markOpen(boxes[i]); });
      leftTries = rs.leftTries | 0;
      if (rs.choices && doneCount < total) choicesBtn.hidden = false;
    }
    if (doneCount >= total) finish();
    else {
      step1();
      guide(api, function () {
        var openItem = menu && menu.querySelector('[data-choice="open"]');
        if (openItem) return { kind: 'click', target: openItem }; // menu open: click Open
        var b = openBoxes()[0];
        return b ? { kind: 'right', target: b.querySelector('.m-box-body') || b } : null;
      });
    }
    return function () { closeMenu(false); s.cleanup(); };
  }

  /* ================= LEVEL 5: Tidy the desk (drag and drop) ================= */

  var L5 = {
    step1: {
      en: 'Point at an item. Press the LEFT button and HOLD it down. Don’t let go!',
      es: 'Ponga la flecha sobre un objeto. Presione el botón IZQUIERDO y MANTÉNGALO presionado. ¡No lo suelte!',
      ar: 'ضع السهم فوق عنصر. اضغط الزر الأيسر واستمر في الضغط. لا تتركه!',
      tp: {
        en: 'Point at an item. Press the bottom of the pad with your thumb and HOLD it down. Don’t let go!',
        es: 'Ponga la flecha sobre un objeto. Presione la parte de abajo del panel con el pulgar y MANTÉNGALO. ¡No lo suelte!',
        ar: 'ضع السهم فوق عنصر. اضغط أسفل اللوحة بإبهامك واستمر في الضغط. لا تتركه!'
      }
    },
    step1b: {
      en: 'It’s in the folder! Now drag the next item.',
      es: '¡Ya está en la carpeta! Ahora arrastre el siguiente objeto.',
      ar: 'أصبح في المجلد! الآن اسحب العنصر التالي.'
    },
    step2: {
      en: 'Keep holding! Move the item onto the folder. When the folder turns green, let go.',
      es: '¡Siga presionando! Lleve el objeto hasta la carpeta. Cuando la carpeta se ponga verde, suelte el botón.',
      ar: 'استمر في الضغط! حرّك العنصر إلى المجلد. عندما يصبح المجلد أخضر، اترك الزر.',
      tp: {
        en: 'Keep your thumb down! Slide another finger to move the item onto the folder. When it turns green, lift your thumb.',
        es: '¡Siga presionando con el pulgar! Deslice otro dedo para llevar el objeto a la carpeta. Cuando se ponga verde, levante el pulgar.',
        ar: 'أبقِ إبهامك مضغوطاً! مرّر إصبعاً آخر لتنقل العنصر إلى المجلد. عندما يصبح أخضر، ارفع إبهامك.'
      }
    },
    hint1: {
      en: 'Press down and keep your finger on the left button while you move the mouse. Touchpad? Hold the button down with your thumb and slide another finger.',
      es: 'Presione y deje el dedo sobre el botón izquierdo mientras mueve el mouse. ¿Panel táctil? Mantenga presionado el botón con el pulgar y deslice otro dedo.',
      ar: 'اضغط وأبقِ إصبعك على الزر الأيسر وأنت تحرّك الفأرة. لوحة لمس؟ اضغط الزر بإبهامك باستمرار ومرّر إصبعاً آخر.',
      tp: {
        en: 'Press and hold the bottom left corner of the pad with your thumb. Then slide your pointer finger to move.',
        es: 'Presione y mantenga la esquina de abajo a la izquierda del panel con el pulgar. Luego deslice el dedo índice para mover.',
        ar: 'اضغط باستمرار على الزاوية السفلية اليسرى من اللوحة بإبهامك، ثم مرّر إصبع السبابة للتحريك.'
      }
    },
    selectHelp: {
      en: 'Dragging is hard? You can also click an item, then click the folder.',
      es: '¿Le cuesta arrastrar? También puede hacer clic en un objeto y luego en la carpeta.',
      ar: 'السحب صعب؟ يمكنك أيضاً النقر على عنصر، ثم النقر على المجلد.',
      tp: {
        en: 'Dragging is hard? You can also tap an item, then tap the folder.',
        es: '¿Le cuesta arrastrar? También puede tocar un objeto y luego tocar la carpeta.',
        ar: 'السحب صعب؟ يمكنك أيضاً النقر على عنصر، ثم النقر على المجلد.'
      }
    },
    selected: {
      en: '{item} is chosen. Now click the folder to put it inside.',
      es: 'Eligió {item}. Ahora haga clic en la carpeta para guardarlo.',
      ar: 'اخترت {item}. الآن انقر على المجلد لتضعه بداخله.',
      tp: {
        en: '{item} is chosen. Now tap the folder to put it inside.',
        es: 'Eligió {item}. Ahora toque la carpeta para guardarlo.',
        ar: 'اخترت {item}. الآن انقر على المجلد لتضعه بداخله.'
      }
    },
    hint2: {
      en: 'Let go of the button when the arrow is on the folder.',
      es: 'Suelte el botón cuando la flecha esté sobre la carpeta.',
      ar: 'اترك الزر عندما يكون السهم فوق المجلد.',
      tp: {
        en: 'Lift your thumb when the arrow is on the folder.',
        es: 'Levante el pulgar cuando la flecha esté sobre la carpeta.',
        ar: 'ارفع إبهامك عندما يكون السهم فوق المجلد.'
      }
    },
    quickClick: {
      en: 'Hold the button down while you move. Don’t let go until you reach the folder.',
      es: 'Mantenga el botón presionado mientras mueve. No lo suelte hasta llegar a la carpeta.',
      ar: 'أبقِ الزر مضغوطاً وأنت تحرّك. لا تتركه حتى تصل إلى المجلد.',
      tp: {
        en: 'Keep your thumb pressed while the other finger slides. Don’t lift it until you reach the folder.',
        es: 'Mantenga el pulgar presionado mientras desliza el otro dedo. No lo levante hasta llegar a la carpeta.',
        ar: 'أبقِ إبهامك مضغوطاً وأنت تمرّر الإصبع الآخر. لا ترفعه حتى تصل إلى المجلد.'
      }
    },
    missed: {
      en: 'Almost! Bring it all the way to the folder. Let go when the folder turns green.',
      es: '¡Casi! Llévelo hasta la carpeta. Suelte cuando la carpeta se ponga verde.',
      ar: 'اقتربت! أوصله إلى المجلد. اترك الزر عندما يصبح المجلد أخضر.',
      tp: {
        en: 'Almost! Bring it all the way to the folder. Lift your thumb when the folder turns green.',
        es: '¡Casi! Llévelo hasta la carpeta. Levante el pulgar cuando la carpeta se ponga verde.',
        ar: 'اقتربت! أوصله إلى المجلد. ارفع إبهامك عندما يصبح المجلد أخضر.'
      }
    },
    letGo: { en: 'Let go!', es: '¡Suelte!', ar: 'اترك الآن!', tp: { en: 'Lift!', es: '¡Levante!', ar: 'ارفع الآن!' } },
    folder: { en: 'My Files', es: 'Mis archivos', ar: 'ملفاتي' },
    items: {
      photo: { en: 'Photo', es: 'Foto', ar: 'صورة' },
      doc: { en: 'Document', es: 'Documento', ar: 'مستند' },
      music: { en: 'Music', es: 'Música', ar: 'موسيقى' },
      note: { en: 'Note', es: 'Nota', ar: 'ملاحظة' }
    },
    done: { en: 'Your desk is tidy!', es: '¡Su escritorio está ordenado!', ar: 'سطح مكتبك مرتّب!' },
    progress: { en: 'In the folder: {n} / {t}', es: 'En la carpeta: {n} / {t}', ar: 'في المجلد: ⁦{n} / {t}⁩' }
  };

  var ITEM_ICONS = { photo: 'photo', doc: 'doc', music: 'music', note: 'note' };

  function mountLevel5(container, api) {
    var s = scope();
    var keys = ['photo', 'doc', 'music', 'note'];
    var total = keys.length;
    var filed = 0;
    var drag = null;
    var misses = 0;          // failed drag attempts
    var selectMode = false;  // "click item → click folder" fallback unlocked
    var selected = null;     // item chosen in select mode
    var gentle = throttled(2200);

    var root = document.createElement('div');
    root.className = 'm-root m-desk m-bigcursor';
    var chip = progressChip(api, L5.progress, total);
    root.appendChild(chip.el);
    root.insertAdjacentHTML('beforeend',
      '<div class="m-desk-items">' + keys.map(function (k, i) {
        return '<div class="m-item m-item--' + k + '" data-key="' + k + '" tabindex="0" role="button" aria-pressed="false" style="--tilt:' + [-4, 3, -2, 5][i] + 'deg" ' +
          'aria-label="' + esc(L(api, L5.items[k])) + '">' +
          '<span class="m-item-icon" aria-hidden="true">' + ic(ITEM_ICONS[k], 56) + '</span>' +
          '<span class="m-item-label">' + esc(L(api, L5.items[k])) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="m-folder" role="button" tabindex="0" aria-label="' + esc(L(api, L5.folder)) + '">' +
        '<svg class="m-folder-svg" viewBox="0 0 160 124" aria-hidden="true">' +
          '<path class="m-folder-back" d="M8 22 Q8 12 18 12 L60 12 L72 26 L142 26 Q152 26 152 36 L152 108 Q152 116 144 116 L16 116 Q8 116 8 108 Z"/>' +
          '<g class="m-folder-papers"></g>' +
          '<path class="m-folder-front" d="M4 46 Q4 38 12 38 L148 38 Q156 38 155 46 L148 108 Q147 116 139 116 L21 116 Q13 116 12 108 Z"/>' +
        '</svg>' +
        '<span class="m-folder-label">' + esc(L(api, L5.folder)) + '</span>' +
        '<span class="m-folder-letgo" aria-hidden="true">' + esc(L(api, L5.letGo)) + '</span>' +
      '</div>');
    container.appendChild(root);

    var folder = root.querySelector('.m-folder');
    var papers = root.querySelector('.m-folder-papers');
    var items = Array.prototype.slice.call(root.querySelectorAll('.m-item'));

    function remaining() { return items.filter(function (it) { return !it.classList.contains('is-filing') && !it.classList.contains('is-filed'); }); }

    function step1() {
      api.setInstruction({
        text: L(api, filed === 0 ? L5.step1 : L5.step1b),
        why: L(api, WHY.drag),
        subStep: L(api, STEP, { a: 1, b: 2 }),
        visualHtml: viz(api, 'drag'),
        hintText: L(api, selectMode ? L5.selectHelp : L5.hint1),
        terms: words(api, ['drag', 'leftButton', 'file', 'touchpad'], ['drag', 'trackpad', 'file'])
      });
      targets(api, remaining());
    }
    function step2() {
      api.setInstruction({
        text: L(api, L5.step2),
        why: L(api, WHY.drag),
        subStep: L(api, STEP, { a: 2, b: 2 }),
        visualHtml: viz(api, 'drag'),
        hintText: L(api, L5.hint2),
        terms: ['drop', 'folder']
      });
      targets(api, [folder]);
    }
    function stepSelected(item) {
      api.setInstruction({
        text: L(api, L5.selected, { item: L(api, L5.items[item.getAttribute('data-key')]) }),
        why: L(api, WHY.drag),
        subStep: L(api, STEP, { a: 2, b: 2 }),
        visualHtml: viz(api, 'left'),
        hintText: L(api, L5.selectHelp),
        terms: words(api, ['click', 'folder'], ['tap', 'folder'])
      });
      targets(api, [folder]);
    }

    function select(item, viaKeyboard) {
      if (selected) { selected.classList.remove('is-selected'); selected.setAttribute('aria-pressed', 'false'); }
      selected = item;
      item.classList.add('is-selected');
      item.setAttribute('aria-pressed', 'true');
      folder.classList.add('is-ready');
      api.playSound('key');
      poke(api);
      stepSelected(item);
      if (viaKeyboard) folder.focus();
    }
    function unselect() {
      if (!selected) return;
      selected.classList.remove('is-selected');
      selected.setAttribute('aria-pressed', 'false');
      selected = null;
      folder.classList.remove('is-ready');
    }

    function overFolder(x, y) {
      var r = folder.getBoundingClientRect();
      var pad = 28;
      return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
    }

    function addPaper() {
      papers.insertAdjacentHTML('beforeend', '<rect class="m-folder-paper m-folder-paper--' + filed + '" x="' + (26 + filed * 18) + '" y="' + (16 - filed * 2) + '" width="40" height="46" rx="4"/>');
    }

    function finish() {
      targets(api, []);
      folder.classList.remove('is-ready');
      api.setInstruction({ text: L(api, L5.done), subStep: null, hintText: '', terms: null });
      s.timeout(function () { api.completeLevel(); }, 900);
    }

    function fileItem(item, dx, dy, quiet) {
      if (item === selected) unselect();
      var ir = item.getBoundingClientRect();
      var fr = folder.getBoundingClientRect();
      var tx = dx + (fr.left + fr.width / 2) - (ir.left + ir.width / 2);
      var ty = dy + (fr.top + fr.height / 2) - (ir.top + ir.height / 2);
      item.classList.add('is-filing');
      item.setAttribute('aria-disabled', 'true');
      item.setAttribute('tabindex', '-1');
      filed++;
      chip.set(filed);
      addPaper();
      if (quiet) {
        item.classList.add('is-filed');
        return;
      }
      item.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(0.2)';
      folder.classList.remove('is-gulp');
      void folder.offsetWidth;
      folder.classList.add('is-gulp');
      api.playSound('success');
      poke(api);
      floatText(root, folder, praise(api, filed));
      s.timeout(function () { item.classList.add('is-filed'); }, 420);
      if (filed === total) finish();
      else step1();
    }

    function failedDrag(moved) {
      misses++;
      if (misses >= 2 && !selectMode) selectMode = true;
      step1();
      gentle(function () { api.pulseHint(L(api, selectMode ? L5.selectHelp : (moved ? L5.missed : L5.quickClick))); });
    }

    function endDrag(e, cancelled) {
      if (!drag) return;
      var d = drag;
      drag = null;
      var item = d.item;
      item.classList.remove('is-dragging');
      root.classList.remove('is-dragging');
      folder.classList.remove('is-over', 'is-ready');
      // Only trust coordinates from a real pointerup — never stale ones after a lost capture.
      if (!cancelled && e && d.moved && overFolder(e.clientX, e.clientY)) {
        fileItem(item, d.dx, d.dy);
        return;
      }
      item.classList.add('is-returning');
      item.style.transform = '';
      s.timeout(function () { item.classList.remove('is-returning'); }, 380);
      if (cancelled) { step1(); return; }
      if (!d.moved && selectMode) { select(item, false); return; } // click-to-select fallback
      failedDrag(d.moved);
    }

    items.forEach(function (item) {
      s.on(item, 'pointerdown', function (e) {
        if (drag || item.classList.contains('is-filing')) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        try { item.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        if (selected && selected !== item) unselect();
        drag = { item: item, id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: 0, dy: 0, moved: false };
        item.classList.add('is-dragging');
        root.classList.add('is-dragging');
        folder.classList.add('is-ready');
        api.playSound('key');
        poke(api);
        step2();
      });
      s.on(item, 'pointermove', function (e) {
        if (!drag || drag.item !== item || e.pointerId !== drag.id) return;
        drag.dx = e.clientX - drag.sx;
        drag.dy = e.clientY - drag.sy;
        if (Math.abs(drag.dx) + Math.abs(drag.dy) > 8) drag.moved = true;
        item.style.transform = 'translate(' + drag.dx + 'px,' + drag.dy + 'px) rotate(-3deg) scale(1.08)';
        var over = overFolder(e.clientX, e.clientY);
        if (over && !folder.classList.contains('is-over')) { api.playSound('key'); poke(api); }
        folder.classList.toggle('is-over', over);
      });
      s.on(item, 'pointerup', function (e) { if (drag && drag.item === item) endDrag(e, false); });
      s.on(item, 'pointercancel', function (e) { if (drag && drag.item === item) endDrag(e, true); });
      // Capture lost without a pointerup (window blur, touchpad hiccup): cancel cleanly.
      s.on(item, 'lostpointercapture', function () { if (drag && drag.item === item) endDrag(null, true); });
      s.on(item, 'keydown', function (e) {
        if ((e.key === 'Enter' || e.key === ' ') && !drag && !item.classList.contains('is-filing')) {
          e.preventDefault();
          select(item, true); // keyboard: choose the item, then press Enter on the folder
        }
      });
    });

    function dropSelected(viaKeyboard) {
      if (!selected) return false;
      var item = selected;
      fileItem(item, 0, 0);
      if (viaKeyboard) {
        var next = remaining()[0];
        if (next) next.focus();
      }
      return true;
    }
    s.on(folder, 'click', function (e) {
      if (drag) return;
      dropSelected(e.detail === 0);
    });
    s.on(folder, 'keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dropSelected(true); }
    });
    s.on(root, 'dragstart', function (e) { e.preventDefault(); });
    s.on(root, 'contextmenu', function (e) { e.preventDefault(); });

    snapshot(api, function () {
      return {
        filed: items.filter(function (it) { return it.classList.contains('is-filing') || it.classList.contains('is-filed'); })
          .map(function (it) { return it.getAttribute('data-key'); }),
        misses: misses,
        selectMode: selectMode,
        selected: selected ? selected.getAttribute('data-key') : null
      };
    });

    var rs = restored(api);
    if (rs) {
      misses = rs.misses | 0;
      selectMode = !!rs.selectMode;
      arr(rs.filed).forEach(function (k) {
        var it = root.querySelector('.m-item[data-key="' + k + '"]');
        if (it && !it.classList.contains('is-filing')) fileItem(it, 0, 0, true);
      });
    }
    if (filed >= total) { finish(); return s.cleanup; }
    step1();
    guide(api, function () {
      if (selected) return { kind: 'click', target: folder }; // click-to-select fallback: click the folder
      var it = remaining()[0];
      return it ? { kind: 'drag', target: it, to: folder } : null;
    });
    if (rs && rs.selected) {
      var sel = root.querySelector('.m-item[data-key="' + rs.selected + '"]:not(.is-filing)');
      if (sel) select(sel, false);
    }
    return s.cleanup;
  }

  /* ================= LEVEL 6: Find the treasure (scroll) ================= */

  var L6 = {
    step1: {
      en: 'Put the arrow inside the map. Roll the scroll wheel to travel down the map to the treasure.',
      es: 'Ponga la flecha dentro del mapa. Gire la rueda del mouse para bajar por el mapa hasta el tesoro.',
      ar: 'ضع السهم داخل الخريطة. أدِر عجلة التمرير لتنزل في الخريطة حتى الكنز.',
      tp: {
        en: 'Put the arrow inside the map. Slide 2 fingers up or down on the pad to travel to the treasure.',
        es: 'Ponga la flecha dentro del mapa. Deslice 2 dedos hacia arriba o hacia abajo en el panel para llegar al tesoro.',
        ar: 'ضع السهم داخل الخريطة. مرّر إصبعين إلى الأعلى أو الأسفل على اللوحة لتصل إلى الكنز.'
      }
    },
    half: {
      en: 'Halfway there! Keep rolling the wheel the same way.',
      es: '¡Ya va por la mitad! Siga girando la rueda igual.',
      ar: 'وصلت إلى المنتصف! واصل إدارة العجلة في الاتجاه نفسه.',
      tp: {
        en: 'Halfway there! Keep sliding 2 fingers the same way.',
        es: '¡Ya va por la mitad! Siga deslizando 2 dedos igual.',
        ar: 'وصلت إلى المنتصف! واصل تمرير الإصبعين في الاتجاه نفسه.'
      }
    },
    step2: {
      en: 'You found the treasure! Click the treasure chest to open it.',
      es: '¡Encontró el tesoro! Haga clic en el cofre para abrirlo.',
      ar: 'وجدت الكنز! انقر على صندوق الكنز لفتحه.',
      tp: {
        en: 'You found the treasure! Tap the treasure chest to open it.',
        es: '¡Encontró el tesoro! Toque el cofre para abrirlo.',
        ar: 'وجدت الكنز! انقر على صندوق الكنز لفتحه.'
      }
    },
    hint1: {
      en: 'The scroll wheel is the little wheel between the two buttons. Touchpad? Slide two fingers. If the map goes the other way, slide the opposite direction.',
      es: 'La rueda es la ruedita entre los dos botones del mouse. ¿Panel táctil? Deslice dos dedos; si el mapa va al revés, deslícelos en la otra dirección.',
      ar: 'عجلة التمرير هي العجلة الصغيرة بين الزرّين. لوحة لمس؟ مرّر إصبعين. وإذا تحرّكت الخريطة في الاتجاه الآخر، مرّرهما في الاتجاه المعاكس.',
      tp: {
        en: 'Use 2 fingers together, not 1. Out of room? Lift them, set them back in the middle, and slide again.',
        es: 'Use 2 dedos juntos, no 1. ¿Se acabó el espacio? Levántelos, póngalos en el centro y deslice otra vez.',
        ar: 'استخدم إصبعين معاً، وليس إصبعاً واحداً. انتهت المساحة؟ ارفعهما، ضعهما في الوسط، ومرّر من جديد.'
      }
    },
    locked: { en: 'Scroll to the bottom to open the chest', es: 'Baje hasta el final para abrir el cofre', ar: 'مرّر حتى النهاية لفتح الصندوق' },
    hint2: {
      en: 'Point at the treasure chest and click the left button.',
      es: 'Ponga la flecha sobre el cofre y haga clic con el botón izquierdo.',
      ar: 'ضع السهم على صندوق الكنز وانقر بالزر الأيسر.',
      tp: {
        en: 'Point at the treasure chest and tap with 1 finger.',
        es: 'Ponga la flecha sobre el cofre y toque con 1 dedo.',
        ar: 'ضع السهم على صندوق الكنز وانقر بإصبع واحد.'
      }
    },
    wrongWay: {
      en: 'Good scrolling! Either way works here. Keep going and the map will move down.',
      es: '¡Buen desplazamiento! Aquí sirve para los dos lados: siga y el mapa bajará.',
      ar: 'تمرير جيد! أي اتجاه يصلح هنا. واصل وستنزل الخريطة.'
    },
    signs: {
      start: { en: 'Start here ↓', es: 'Empiece aquí ↓', ar: 'ابدأ من هنا ↓' },
      keep: { en: 'Keep going ↓', es: 'Siga bajando ↓', ar: 'واصل النزول ↓' },
      half: { en: 'Halfway there!', es: '¡Va por la mitad!', ar: 'وصلت إلى المنتصف!' },
      almost: { en: 'Almost there!', es: '¡Ya casi!', ar: 'اقتربت!' },
      x: { en: 'X marks the spot', es: 'La X marca el lugar', ar: 'علامة X تدل على المكان' }
    },
    chest: { en: 'Open the treasure!', es: '¡Abra el tesoro!', ar: 'افتح الكنز!' },
    map: {
      en: 'Treasure map. Scroll down to find the treasure.',
      es: 'Mapa del tesoro. Baje para encontrar el tesoro.',
      ar: 'خريطة الكنز. مرّر للأسفل لتجد الكنز.'
    },
    found: { en: 'Treasure!', es: '¡Tesoro!', ar: 'كنز!' },
    done: { en: 'You opened the treasure!', es: '¡Abrió el tesoro!', ar: 'فتحت الكنز!' },
    progress: { en: 'Trip: {n}%', es: 'Recorrido: {n}%', ar: 'الرحلة: {n}%' }
  };

  var CHEST_SVG = '<svg class="m-chest-svg" viewBox="0 0 120 104" aria-hidden="true">' +
    '<g class="m-chest-lid"><path d="M10 46 Q10 14 60 14 Q110 14 110 46 Z" fill="#B8692B" stroke="#5E3311" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="52" y="15" width="16" height="31" fill="#FFC63D" stroke="#5E3311" stroke-width="3"/></g>' +
    '<rect x="10" y="46" width="100" height="50" rx="6" fill="#C97B35" stroke="#5E3311" stroke-width="4"/>' +
    '<path d="M10 62 H110" stroke="#5E3311" stroke-width="3"/>' +
    '<rect x="52" y="46" width="16" height="50" fill="#FFC63D" stroke="#5E3311" stroke-width="3"/>' +
    '<rect x="55" y="54" width="10" height="13" rx="3" fill="#5E3311"/></svg>';

  function mountLevel6(container, api) {
    var s = scope();
    var reachedEnd = false;
    var halfShown = false;
    var opened = false;
    var gentle = throttled(2600);

    var root = document.createElement('div');
    root.className = 'm-root m-hunt';
    var status = document.createElement('div');
    status.className = 'm-progress';
    status.setAttribute('role', 'status');
    root.appendChild(status);

    var stops = [
      { y: 70, side: 's', emoji: 'house', sign: 'start' },
      { y: 330, side: 'e', emoji: 'tree', sign: 'keep' },
      { y: 600, side: 's', emoji: 'bridge', sign: null },
      { y: 860, side: 'e', emoji: 'mountain', sign: 'half' },
      { y: 1130, side: 's', emoji: 'palm', sign: 'keep' },
      { y: 1400, side: 'e', emoji: 'cactus', sign: 'almost' },
      { y: 1660, side: 's', emoji: 'map', sign: 'x' }
    ];
    var decor = [
      { y: 30, x: 80, e: 'cloud' }, { y: 150, x: 14, e: 'bird' }, { y: 250, x: 84, e: 'flower' }, { y: 450, x: 12, e: 'pine' },
      { y: 520, x: 86, e: 'cloud' }, { y: 740, x: 16, e: 'pine' }, { y: 980, x: 84, e: 'fish' }, { y: 1050, x: 14, e: 'boat' },
      { y: 1240, x: 86, e: 'shell' }, { y: 1320, x: 12, e: 'palm' }, { y: 1540, x: 84, e: 'cactus' }, { y: 1760, x: 14, e: 'sparkle' }
    ];

    var html = '<div class="m-hunt-body">' +
      '<div class="m-scroll-frame">' +
      '<div class="m-scroll ltr-keep" dir="ltr" tabindex="0" role="region" aria-label="' + esc(L(api, L6.map)) + '">' +
        '<div class="m-path">' +
          '<svg class="m-path-line" viewBox="0 0 100 2000" preserveAspectRatio="none" aria-hidden="true">' +
            '<path d="M50 40 C 86 170, 14 300, 50 430 S 86 690, 50 820 S 14 1080, 50 1210 S 86 1470, 50 1600 S 30 1820, 50 1930"/></svg>' +
          decor.map(function (d) {
            return '<span class="m-decor" aria-hidden="true" style="top:' + d.y + 'px;left:' + d.x + '%">' + ic(d.e, 40) + '</span>';
          }).join('') +
          stops.map(function (st) {
            return '<div class="m-stop m-stop--' + st.side + '" style="top:' + st.y + 'px">' +
              '<span class="m-stop-emoji" aria-hidden="true">' + ic(st.emoji, 60) + '</span>' +
              (st.sign ? '<span class="m-sign" dir="auto">' + esc(L(api, L6.signs[st.sign])) + '</span>' : '') +
            '</div>';
          }).join('') +
          '<div class="m-end">' +
            '<span class="m-end-x" aria-hidden="true">✕</span>' +
            '<button type="button" class="m-chest">' + CHEST_SVG +
              '<span class="m-chest-gems" aria-hidden="true">' + ['gem', 'coin', 'sparkle', 'coin', 'gem'].map(function (g) { return '<span>' + ic(g, 30) + '</span>'; }).join('') + '</span>' +
              '<span class="m-chest-label" dir="auto">' + esc(L(api, L6.chest)) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '</div>' +
      '<div class="m-meter" aria-hidden="true">' +
        '<span class="m-meter-top">' + ic('house', 30) + '</span>' +
        '<span class="m-meter-track"><span class="m-meter-fill"></span><span class="m-meter-pin">' + ic('compass', 30) + '</span></span>' +
        '<span class="m-meter-bottom">' + ic('gem', 30) + '</span>' +
      '</div>' +
    '</div>';
    root.insertAdjacentHTML('beforeend', html);
    container.appendChild(root);

    var scroller = root.querySelector('.m-scroll');
    var frame = root.querySelector('.m-scroll-frame'); // carries the target halo (the scroller itself clips it)
    var chest = root.querySelector('.m-chest');
    var fill = root.querySelector('.m-meter-fill');
    var pin = root.querySelector('.m-meter-pin');
    var chestLabel = chest.querySelector('.m-chest-label');
    var lastPct = -1;
    var upNudges = 0;

    // The chest stays locked until the learner has really scrolled to the bottom.
    chest.disabled = true;
    chest.setAttribute('aria-disabled', 'true');
    chestLabel.textContent = L(api, L6.locked);

    function setStatus(pct) {
      status.innerHTML = '<span class="m-progress-label">' + esc(L(api, L6.progress, { n: pct })) + '</span>';
    }

    function step1(half) {
      api.setInstruction({
        text: L(api, half ? L6.half : L6.step1),
        why: L(api, WHY.scroll),
        subStep: L(api, STEP, { a: 1, b: 2 }),
        visualHtml: viz(api, 'wheel'),
        hintText: L(api, L6.hint1),
        terms: words(api, ['scrollWheel', 'scroll', 'touchpad'], ['scroll', 'trackpad'])
      });
      targets(api, [frame]);
    }
    function step2() {
      api.setInstruction({
        text: L(api, L6.step2),
        why: L(api, WHY.scroll),
        subStep: L(api, STEP, { a: 2, b: 2 }),
        visualHtml: viz(api, 'left'),
        hintText: L(api, L6.hint2),
        terms: words(api, ['click'], ['tap'])
      });
      targets(api, [chest]);
    }

    function unlock(quiet) {
      if (reachedEnd) return;
      reachedEnd = true;
      chest.disabled = false;
      chest.removeAttribute('aria-disabled');
      chestLabel.textContent = L(api, L6.chest);
      chest.classList.add('is-found');
      root.classList.add('is-found');
      if (!quiet) api.playSound('success');
      step2();
    }

    function onScroll() {
      var max = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
      var ratio = Math.min(1, Math.max(0, scroller.scrollTop / max));
      var pct = Math.round(ratio * 100);
      fill.style.height = pct + '%';
      pin.style.top = pct + '%';
      setStatus(pct);
      if (pct !== lastPct && lastPct >= 0) poke(api);
      lastPct = pct;
      if (!halfShown && ratio >= 0.45 && !reachedEnd) {
        halfShown = true;
        api.playSound('key');
        step1(true);
      }
      if (!reachedEnd && max - scroller.scrollTop < 70) unlock(false);
    }

    s.on(scroller, 'scroll', onScroll, { passive: true });
    // Accept either scroll direction until the treasure is found: mice, reversed
    // ("natural") touchpads and confused fingers all move the map toward the chest.
    s.on(scroller, 'wheel', function (e) {
      if (reachedEnd || e.ctrlKey || e.deltaY >= 0) return;
      e.preventDefault();
      var unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? scroller.clientHeight : 1;
      scroller.scrollTop += Math.abs(e.deltaY) * unit;
      upNudges++;
      if (upNudges === 3) gentle(function () { api.pulseHint(L(api, L6.wrongWay)); });
    }, { passive: false });
    s.on(chest, 'click', function () {
      if (opened || !reachedEnd) return;
      opened = true;
      chest.classList.add('is-open');
      targets(api, []);
      api.playSound('pop');
      poke(api);
      floatText(root.querySelector('.m-end'), chest, L(api, L6.found));
      api.setInstruction({ text: L(api, L6.done), subStep: null, hintText: '', terms: null });
      s.timeout(function () { api.completeLevel(); }, 1000);
    });

    snapshot(api, function () {
      return { scrollTop: scroller.scrollTop, reachedEnd: reachedEnd, halfShown: halfShown, opened: opened };
    });

    setStatus(0);
    var rs = restored(api);
    if (rs) {
      halfShown = !!rs.halfShown;
      step1(halfShown);
      var top = Math.max(0, +rs.scrollTop || 0);
      // Set it right away (the stage is already in the page), then again after layout
      // settles so the position sticks after a language / device re-mount.
      scroller.scrollTop = top;
      window.requestAnimationFrame(function () {
        if (s.isDead()) return;
        if (Math.abs(scroller.scrollTop - top) > 1) scroller.scrollTop = top;
        onScroll();
        if (rs.reachedEnd) unlock(true);
        if (rs.opened && !opened) {
          opened = true;
          chest.classList.add('is-open');
          targets(api, []);
          api.setInstruction({ text: L(api, L6.done), subStep: null, hintText: '', terms: null });
          s.timeout(function () { api.completeLevel(); }, 300);
        }
      });
    } else {
      step1(false);
    }
    guide(api, function () {
      if (opened) return null;
      if (reachedEnd && visibleIn(chest, scroller)) return { kind: 'click', target: chest }; // at the bottom: click the chest
      return { kind: 'wheel', target: frame };
    });
    return s.cleanup;
  }

  /* ================= level registry ================= */

  NS.MouseLevels = [
    {
      id: 'mouse-1', track: 'mouse', number: 1, icon: 'sparkle',
      title: { en: 'Wake up the cursor', es: 'Despierte el cursor', ar: 'أيقِظ المؤشر' },
      subtitle: { en: 'Move the mouse and touch the stars', es: 'Mueva el mouse y toque las estrellas', ar: 'حرّك الفأرة (الماوس) والمس النجوم',
        tp: { en: 'Slide a finger and touch the stars', es: 'Deslice un dedo y toque las estrellas', ar: 'مرّر إصبعك والمس النجوم' } },
      recap: {
        en: 'You can move the mouse! The arrow on the screen is called the cursor. It follows your hand.',
        es: '¡Ya sabe mover el mouse! La flecha en la pantalla se llama cursor. Sigue el movimiento de su mano.',
        ar: 'أصبحت تعرف كيف تحرّك الفأرة! السهم على الشاشة اسمه المؤشر، وهو يتبع حركة يدك.',
        tp: {
          en: 'You can move the arrow with the trackpad! The arrow is called the cursor. It follows your finger.',
          es: '¡Ya sabe mover la flecha con el panel táctil! La flecha se llama cursor. Sigue el movimiento de su dedo.',
          ar: 'أصبحت تعرف تحريك السهم بلوحة اللمس! السهم اسمه المؤشر، وهو يتبع حركة إصبعك.'
        }
      },
      mount: mountLevel1
    },
    {
      id: 'mouse-2', track: 'mouse', number: 2, icon: 'target',
      title: { en: 'Pop the targets', es: 'Clic en el blanco', ar: 'انقر على الأهداف' },
      subtitle: { en: 'One left-click on each target', es: 'Un clic izquierdo en cada blanco', ar: 'نقرة واحدة بالزر الأيسر على كل هدف',
        tp: { en: 'One tap on each target', es: 'Un toque en cada blanco', ar: 'نقرة خفيفة واحدة على كل هدف' } },
      recap: {
        en: 'You can left-click! One quick press of the left button chooses things on the screen.',
        es: '¡Ya sabe hacer clic izquierdo! Un toque rápido del botón izquierdo sirve para elegir cosas en la pantalla.',
        ar: 'أصبحت تعرف النقر بالزر الأيسر! ضغطة سريعة واحدة تختار الأشياء على الشاشة.',
        tp: {
          en: 'You can click with the trackpad! One light tap chooses things on the screen.',
          es: '¡Ya sabe hacer clic con el panel táctil! Un toque suave sirve para elegir cosas en la pantalla.',
          ar: 'أصبحت تعرف النقر بلوحة اللمس! نقرة خفيفة واحدة تختار الأشياء على الشاشة.'
        }
      },
      mount: mountLevel2
    },
    {
      id: 'mouse-3', track: 'mouse', number: 3, icon: 'window',
      title: { en: 'Open and close', es: 'Abrir y cerrar', ar: 'افتح وأغلق' },
      subtitle: { en: 'Double-click to open, click ✕ to close', es: 'Doble clic para abrir, clic en ✕ para cerrar', ar: 'انقر نقراً مزدوجاً للفتح، وانقر ✕ للإغلاق',
        tp: { en: 'Double tap to open, tap ✕ to close', es: 'Doble toque para abrir, toque la ✕ para cerrar', ar: 'انقر مرتين للفتح، وانقر ✕ للإغلاق' } },
      recap: {
        en: 'You can double-click to open programs and files, and click the ✕ to close a window.',
        es: 'Ya sabe hacer doble clic para abrir programas y archivos, y hacer clic en la ✕ para cerrar una ventana.',
        ar: 'أصبحت تعرف النقر المزدوج لفتح البرامج والملفات، والنقر على ✕ لإغلاق النافذة.',
        tp: {
          en: 'You can double tap to open programs and files, and tap the ✕ to close a window.',
          es: 'Ya sabe hacer doble toque para abrir programas y archivos, y tocar la ✕ para cerrar una ventana.',
          ar: 'أصبحت تعرف النقر المزدوج لفتح البرامج والملفات، والنقر على ✕ لإغلاق النافذة.'
        }
      },
      mount: mountLevel3
    },
    {
      id: 'mouse-4', track: 'mouse', number: 4, icon: 'gift',
      title: { en: 'Secret menu', es: 'El menú secreto', ar: 'القائمة السرية' },
      subtitle: { en: 'Right-click to find hidden choices', es: 'Clic derecho para ver opciones escondidas', ar: 'انقر بالزر الأيمن لتجد خيارات مخفية',
        tp: { en: 'Tap with 2 fingers to find hidden choices', es: 'Toque con 2 dedos para ver opciones escondidas', ar: 'انقر بإصبعين لتجد خيارات مخفية' } },
      recap: {
        en: 'You can right-click! The right button opens a menu with extra choices.',
        es: '¡Ya sabe hacer clic derecho! El botón derecho abre un menú con más opciones.',
        ar: 'أصبحت تعرف النقر بالزر الأيمن! الزر الأيمن يفتح قائمة فيها خيارات إضافية.',
        tp: {
          en: 'You can right-click with the trackpad! A 2-finger tap opens a menu with extra choices.',
          es: '¡Ya sabe hacer clic derecho con el panel táctil! Un toque con 2 dedos abre un menú con más opciones.',
          ar: 'أصبحت تعرف النقر بالزر الأيمن بلوحة اللمس! النقر بإصبعين يفتح قائمة فيها خيارات إضافية.'
        }
      },
      mount: mountLevel4
    },
    {
      id: 'mouse-5', track: 'mouse', number: 5, icon: 'folder',
      title: { en: 'Tidy the desk', es: 'Ordene el escritorio', ar: 'رتّب سطح المكتب' },
      subtitle: { en: 'Drag and drop items into the folder', es: 'Arrastre y suelte cosas en la carpeta', ar: 'اسحب العناصر وأفلتها في المجلد',
        tp: { en: 'Hold with your thumb, slide, and let go', es: 'Mantenga con el pulgar, deslice y suelte', ar: 'اضغط بإبهامك، مرّر، ثم اترك' } },
      recap: {
        en: 'You can drag and drop! Hold, move, let go. That is how you move files into folders.',
        es: '¡Ya sabe arrastrar y soltar! Mantener, mover y soltar: así se guardan archivos en carpetas.',
        ar: 'أصبحت تعرف السحب والإفلات! اضغط، حرّك، اترك. هكذا تنقل الملفات إلى المجلدات.',
        tp: {
          en: 'You can drag and drop! Hold with your thumb, slide a finger, lift. That is how you move files into folders.',
          es: '¡Ya sabe arrastrar y soltar! Mantenga con el pulgar, deslice un dedo y levante: así se guardan archivos en carpetas.',
          ar: 'أصبحت تعرف السحب والإفلات! اضغط بإبهامك، مرّر إصبعاً، ثم ارفع. هكذا تنقل الملفات إلى المجلدات.'
        }
      },
      mount: mountLevel5
    },
    {
      id: 'mouse-6', track: 'mouse', number: 6, icon: 'map',
      title: { en: 'Find the treasure', es: 'Busque el tesoro', ar: 'ابحث عن الكنز' },
      subtitle: { en: 'Use the scroll wheel to go down', es: 'Use la rueda para bajar', ar: 'استخدم عجلة التمرير للنزول',
        tp: { en: 'Slide 2 fingers to go down', es: 'Deslice 2 dedos para bajar', ar: 'مرّر إصبعين للنزول' } },
      recap: {
        en: 'You can scroll! The wheel moves long pages up and down so you can see everything.',
        es: '¡Ya sabe desplazarse! La rueda mueve las páginas largas hacia arriba y hacia abajo para ver todo.',
        ar: 'أصبحت تعرف التمرير! العجلة تحرّك الصفحات الطويلة إلى الأعلى والأسفل لترى كل شيء.',
        tp: {
          en: 'You can scroll! Sliding 2 fingers moves long pages up and down so you can see everything.',
          es: '¡Ya sabe desplazarse! Deslizar 2 dedos mueve las páginas largas hacia arriba y hacia abajo para ver todo.',
          ar: 'أصبحت تعرف التمرير! تمرير إصبعين يحرّك الصفحات الطويلة إلى الأعلى والأسفل لترى كل شيء.'
        }
      },
      mount: mountLevel6
    }
  ];

  // Shared drawing helper, in case other tracks want the same diagram.
  NS.MouseDiagram = { svg: mouseSvg, trackpad: trackpadSvg };
})();
