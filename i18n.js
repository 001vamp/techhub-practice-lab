/* Tech Hub Practice Lab, Module 1
 * i18n.js: UI strings, tech-term glossary and language helpers (EN / ES / AR).
 * Classic script: attaches to window.TechHubApp.I18n
 */
(function () {
  'use strict';
  var NS = window.TechHubApp = window.TechHubApp || {};

  var LANGS = [
    { code: 'en', label: 'English', dir: 'ltr', speech: 'en-US' },
    { code: 'es', label: 'Español', dir: 'ltr', speech: 'es-US' },
    { code: 'ar', label: 'العربية', dir: 'rtl', speech: 'ar-SA' }
  ];

  var STRINGS = {
    en: {
      appName: 'Tech Hub Practice Lab',
      orgName: 'Tech Hub Holyoke',
      moduleName: 'Module 1: Mouse and keyboard basics',
      skipToActivity: 'Skip to the activity',
      home: 'Home',
      languageLabel: 'Language',
      chooseLanguage: 'Choose your language',
      soundOn: 'Sound on',
      soundOff: 'Sound off',
      showEnTerms: 'Show English tech words',
      readAloud: 'Read aloud',
      stopReading: 'Stop',
      noVoice: 'This computer does not have a reading voice for this language. You can still read the words on the screen.',
      welcomeTitle: "Let's practice together!",
      welcomeBody: 'Short, friendly games to help you use a computer with confidence. Go at your own pace. Mistakes are okay. That is how we learn!',
      goldenRule: 'Golden rule: always read what the robot says at the top of the screen. He tells you what to do.',
      startLevel1: 'Start Level 1',
      continueLevel: 'Continue level {n}',
      allDoneCta: 'See my certificate',
      yourProgress: 'Your progress',
      starsEarned: '{n} of {total} stars',
      progressNote: 'You earn one star for each level.',
      startOver: 'Start over (new student)',
      confirmReset: 'Erase all stars on this computer and start over?',
      mouseTrack: 'Mouse track',
      keyboardTrack: 'Keyboard track',
      mouseTrackDesc: 'Move, click, double-click, right-click, drag and scroll.',
      keyboardTrackDesc: 'Find keys, type words, and fix mistakes.',
      levelsCount: '{n} levels',
      startHere: 'Start here',
      level: 'Level',
      levelN: 'Level {n}',
      levelOfTotal: 'Level {n} of {total}',
      completed: 'Completed',
      notCompleted: 'Not done yet',
      comingSoon: 'Coming soon',
      trackLoading: 'This track is not available right now.',
      stepOf: 'Step {a} of {b}',
      restartLevel: 'Start this level again',
      backHome: 'Back to home',
      englishWords: 'English words',
      instructionsRegion: 'Instructions',
      activityRegion: 'Activity',
      starEarned: 'Star earned',
      levelComplete: 'Level {n} complete',
      nextLevel: 'Next level',
      replay: 'Play again',
      seeCertificate: 'See my certificate',
      levelError: 'This level could not start. Please tell your teacher.',
      idleHint: 'Take your time. Look for the yellow ring.',
      certTitle: 'Certificate of completion',
      certThisCertifies: 'This certifies that',
      certNamePlaceholder: 'Type your name here',
      certNameLabel: 'Your name',
      certCompleted: 'has completed',
      certSkills: 'Skills practiced',
      certDate: 'Date',
      certStars: 'Stars earned',
      printCertificate: 'Print certificate',
      close: 'Close',
      gradMessage: 'You did it! You can use a mouse and a keyboard. Be proud of yourself!',
      allLevels: 'All levels',
      hoverToContinue: 'Move the arrow here to keep going',
      handoffTitle: 'Time for the keyboard!',
      handoffStep1: 'Let go of the mouse.',
      handoffStep2: 'Put your hands on the keyboard.',
      handoffStep3: 'Press any key.',
      handoffButton: 'I am ready',
      certInstructor: 'Instructor signature',
      footer: 'Your progress is saved on this computer.',
      robotName: 'Your computer guide',
      robotHello: "Hi! I'm your computer guide. Move your mouse onto me to start.",
      robotHomeHello: 'Pick a level. I will help you on every step.',
      robotHandoff: 'Let go of the mouse. Put your hands on the keyboard. Press any key.',
      langHoverHint: 'Point at a language to choose it',
      deviceLabel: 'I am using a',
      deviceMouse: 'Mouse',
      deviceTrackpad: 'Trackpad',
      trackpadGuide: 'Trackpad guide',
      tpGuideIntro: 'A trackpad is the flat pad on a laptop. Your finger does the job of a mouse.',
      tpGuideTip: 'Run out of room on the pad? Lift your finger, set it back in the center, and keep sliding.',
      tpGuideTapTip: 'Prefer pressing instead of tapping? Press the bottom-LEFT side to left-click, or the bottom-RIGHT corner to right-click.',
      tpMove: 'Move', tpMoveSay: 'Slide 1 finger lightly to move the arrow.',
      tpLeft: 'Click', tpLeftSay: 'Tap lightly with 1 finger, or press the bottom-LEFT side.',
      tpDouble: 'Double-click', tpDoubleSay: 'Tap 2 times fast with 1 finger, or press the bottom-LEFT side twice.',
      tpRight: 'Right-click', tpRightSay: 'Tap with 2 fingers together, or press the bottom-RIGHT corner.',
      tpDrag: 'Drag', tpDragSay: 'Hold the bottom corner with your thumb. Slide another finger.',
      tpWheel: 'Scroll', tpWheelSay: 'Put 2 fingers on the pad. Slide them up or down together.',
      robotHelloTp: "Hi! I'm your computer guide. Slide 1 finger on the trackpad to move the arrow onto me.",
      robotHandoffTp: 'Lift your hand off the trackpad. Put your hands on the keyboard. Press any key.',
      handoffStep1Tp: 'Lift your hand off the trackpad.',
      mouseTrackTp: 'Trackpad track',
      mouseTrackDescTp: 'Slide, tap, double-tap, 2-finger tap, drag and scroll.'
    },
    es: {
      appName: 'Laboratorio de práctica Tech Hub',
      orgName: 'Tech Hub Holyoke',
      moduleName: 'Módulo 1: Lo básico del mouse y el teclado',
      skipToActivity: 'Ir a la actividad',
      home: 'Inicio',
      languageLabel: 'Idioma',
      chooseLanguage: 'Elija su idioma',
      soundOn: 'Sonido: sí',
      soundOff: 'Sonido: no',
      showEnTerms: 'Ver palabras técnicas en inglés',
      readAloud: 'Leer en voz alta',
      stopReading: 'Parar',
      noVoice: 'Esta computadora no tiene una voz para leer en este idioma. Puede leer las palabras en la pantalla.',
      welcomeTitle: '¡Vamos a practicar juntos!',
      welcomeBody: 'Juegos cortos y amigables para usar la computadora con confianza. Vaya a su propio ritmo. Equivocarse está bien: ¡así se aprende!',
      goldenRule: 'Regla de oro: siempre lea lo que dice el robot arriba de la pantalla. Él le dice lo que tiene que hacer.',
      startLevel1: 'Empezar el nivel 1',
      continueLevel: 'Seguir con el nivel {n}',
      allDoneCta: 'Ver mi certificado',
      yourProgress: 'Su progreso',
      starsEarned: '{n} de {total} estrellas',
      progressNote: 'Gana una estrella por cada nivel.',
      startOver: 'Empezar de nuevo (otro estudiante)',
      confirmReset: '¿Borrar todas las estrellas de esta computadora y empezar de nuevo?',
      mouseTrack: 'Ruta del mouse',
      keyboardTrack: 'Ruta del teclado',
      mouseTrackDesc: 'Mover, hacer clic, doble clic, clic derecho, arrastrar y desplazarse.',
      keyboardTrackDesc: 'Encontrar teclas, escribir palabras y corregir errores.',
      levelsCount: '{n} niveles',
      startHere: 'Empiece aquí',
      level: 'Nivel',
      levelN: 'Nivel {n}',
      levelOfTotal: 'Nivel {n} de {total}',
      completed: 'Completado',
      notCompleted: 'Todavía no',
      comingSoon: 'Muy pronto',
      trackLoading: 'Esta ruta no está disponible ahora.',
      stepOf: 'Paso {a} de {b}',
      restartLevel: 'Empezar este nivel otra vez',
      backHome: 'Volver al inicio',
      englishWords: 'Palabras en inglés',
      instructionsRegion: 'Instrucciones',
      activityRegion: 'Actividad',
      starEarned: 'Estrella ganada',
      levelComplete: 'Nivel {n} completado',
      nextLevel: 'Siguiente nivel',
      replay: 'Jugar otra vez',
      seeCertificate: 'Ver mi certificado',
      levelError: 'Lo sentimos, este nivel no pudo empezar. Por favor, avise a su maestro o maestra.',
      idleHint: 'Tómese su tiempo. Busque el círculo amarillo.',
      certTitle: 'Certificado de finalización',
      certThisCertifies: 'Se certifica que',
      certNamePlaceholder: 'Escriba su nombre aquí',
      certNameLabel: 'Su nombre',
      certCompleted: 'ha completado',
      certSkills: 'Habilidades practicadas',
      certDate: 'Fecha',
      certStars: 'Estrellas',
      printCertificate: 'Imprimir certificado',
      close: 'Cerrar',
      gradMessage: '¡Lo logró! Ya sabe usar el mouse y el teclado. ¡Siéntase orgulloso u orgullosa!',
      allLevels: 'Todos los niveles',
      hoverToContinue: 'Lleve la flecha aquí para seguir',
      handoffTitle: '¡Ahora el teclado!',
      handoffStep1: 'Suelte el mouse.',
      handoffStep2: 'Ponga las manos sobre el teclado.',
      handoffStep3: 'Presione cualquier tecla.',
      handoffButton: 'Estoy listo o lista',
      certInstructor: 'Firma del instructor',
      footer: 'Su progreso se guarda en esta computadora.',
      robotName: 'Su guía de computadora',
      robotHello: '¡Hola! Soy su guía de computadora. Mueva el mouse sobre mí para empezar.',
      robotHomeHello: 'Elija un nivel. Yo le ayudo en cada paso.',
      robotHandoff: 'Suelte el mouse. Ponga las manos sobre el teclado. Presione cualquier tecla.',
      langHoverHint: 'Señale un idioma para elegirlo',
      deviceLabel: 'Estoy usando',
      deviceMouse: 'Mouse',
      deviceTrackpad: 'Panel táctil',
      trackpadGuide: 'Guía del panel táctil',
      tpGuideIntro: 'El panel táctil es la superficie plana de la laptop. Su dedo hace el trabajo del mouse.',
      tpGuideTip: '¿Se le acabó el espacio en el panel? Levante el dedo, póngalo otra vez en el centro y siga deslizando.',
      tpGuideTapTip: '¿Prefiere presionar en lugar de tocar? Presione el lado inferior IZQUIERDO para clic izquierdo, o la esquina inferior DERECHA para clic derecho.',
      tpMove: 'Mover', tpMoveSay: 'Deslice 1 dedo suavemente para mover la flecha.',
      tpLeft: 'Clic', tpLeftSay: 'Toque suavemente con 1 dedo o presione el lado inferior IZQUIERDO.',
      tpDouble: 'Doble clic', tpDoubleSay: 'Toque 2 veces rápido con 1 dedo o presione el lado inferior IZQUIERDO dos veces.',
      tpRight: 'Clic derecho', tpRightSay: 'Toque con 2 dedos juntos o presione la esquina inferior DERECHA.',
      tpDrag: 'Arrastrar', tpDragSay: 'Mantenga la esquina de abajo con el pulgar. Deslice otro dedo.',
      tpWheel: 'Desplazarse', tpWheelSay: 'Ponga 2 dedos en el panel. Deslícelos juntos hacia arriba o hacia abajo.',
      robotHelloTp: '¡Hola! Soy su guía de computadora. Deslice 1 dedo en el panel táctil para llevar la flecha hasta mí.',
      robotHandoffTp: 'Levante la mano del panel táctil. Ponga las manos sobre el teclado. Presione cualquier tecla.',
      handoffStep1Tp: 'Levante la mano del panel táctil.',
      mouseTrackTp: 'Ruta del panel táctil',
      mouseTrackDescTp: 'Deslizar, tocar, doble toque, toque con 2 dedos, arrastrar y desplazarse.'
    },
    ar: {
      appName: 'مختبر التدريب في Tech Hub',
      orgName: 'Tech Hub Holyoke',
      moduleName: 'الوحدة 1: أساسيات الفأرة (الماوس) ولوحة المفاتيح',
      skipToActivity: 'انتقل إلى النشاط',
      home: 'الرئيسية',
      languageLabel: 'اللغة',
      chooseLanguage: 'اختر لغتك',
      soundOn: 'الصوت: يعمل',
      soundOff: 'الصوت: متوقف',
      showEnTerms: 'إظهار الكلمات التقنية بالإنجليزية',
      readAloud: 'اقرأ بصوت عالٍ',
      stopReading: 'إيقاف',
      noVoice: 'لا يوجد صوت للقراءة بهذه اللغة على هذا الحاسوب. يمكنك قراءة الكلمات على الشاشة.',
      welcomeTitle: 'هيّا نتدرّب معاً!',
      welcomeBody: 'ألعاب قصيرة وسهلة تساعدك على استخدام الحاسوب بثقة. تقدّم على مهلك. لا بأس بالأخطاء، هكذا نتعلّم!',
      goldenRule: 'القاعدة الذهبية: اقرأ دائماً ما يقوله الروبوت في أعلى الشاشة. هو يخبرك بما يجب أن تفعله.',
      startLevel1: 'ابدأ المستوى 1',
      continueLevel: 'تابِع المستوى {n}',
      allDoneCta: 'اعرض شهادتي',
      yourProgress: 'تقدّمك',
      starsEarned: '{n} من {total} نجمة',
      progressNote: 'تحصل على نجمة عن كل مستوى.',
      startOver: 'ابدأ من جديد (متعلّم جديد)',
      confirmReset: 'هل تريد مسح كل النجوم على هذا الحاسوب والبدء من جديد؟',
      mouseTrack: 'مسار الفأرة (الماوس)',
      keyboardTrack: 'مسار لوحة المفاتيح',
      mouseTrackDesc: 'التحريك، النقر، النقر المزدوج، النقر بالزر الأيمن، السحب والتمرير.',
      keyboardTrackDesc: 'إيجاد المفاتيح، كتابة الكلمات، وتصحيح الأخطاء.',
      levelsCount: '{n} مستويات',
      startHere: 'ابدأ من هنا',
      level: 'المستوى',
      levelN: 'المستوى {n}',
      levelOfTotal: 'المستوى {n} من {total}',
      completed: 'مكتمل',
      notCompleted: 'لم يكتمل بعد',
      comingSoon: 'قريباً',
      trackLoading: 'هذا المسار غير متاح الآن.',
      stepOf: 'الخطوة {a} من {b}',
      restartLevel: 'أعِد هذا المستوى من البداية',
      backHome: 'العودة إلى الرئيسية',
      englishWords: 'كلمات بالإنجليزية',
      instructionsRegion: 'التعليمات',
      activityRegion: 'النشاط',
      starEarned: 'حصلت على نجمة',
      levelComplete: 'اكتمل المستوى {n}',
      nextLevel: 'المستوى التالي',
      replay: 'العب مرة أخرى',
      seeCertificate: 'اعرض شهادتي',
      levelError: 'عذراً، لم يبدأ هذا المستوى. من فضلك أخبر المعلّم.',
      idleHint: 'خذ وقتك. ابحث عن الدائرة الصفراء.',
      certTitle: 'شهادة إتمام',
      certThisCertifies: 'تشهد هذه الشهادة بأنّ',
      certNamePlaceholder: 'اكتب اسمك هنا',
      certNameLabel: 'اسمك',
      certCompleted: 'أتمّ بنجاح',
      certSkills: 'المهارات التي تدرّبت عليها',
      certDate: 'التاريخ',
      certStars: 'النجوم',
      printCertificate: 'اطبع الشهادة',
      close: 'إغلاق',
      gradMessage: 'لقد نجحت! أصبحت تعرف استخدام الفأرة ولوحة المفاتيح. افخر بنفسك!',
      allLevels: 'كل المستويات',
      hoverToContinue: 'ضع السهم هنا للمتابعة',
      handoffTitle: 'حان وقت لوحة المفاتيح!',
      handoffStep1: 'اترك الفأرة (الماوس).',
      handoffStep2: 'ضع يديك على لوحة المفاتيح.',
      handoffStep3: 'اضغط أي مفتاح.',
      handoffButton: 'أنا جاهز',
      certInstructor: 'توقيع المدرّب',
      footer: 'يُحفظ تقدّمك على هذا الحاسوب.',
      robotName: 'مرشدكم للكمبيوتر',
      robotHello: 'مرحبًا! أنا مرشدكم للكمبيوتر. حرّكوا الفأرة (الماوس) فوقي للبدء.',
      robotHomeHello: 'اختر مستوى. سأساعدك في كل خطوة.',
      robotHandoff: 'اترك الفأرة (الماوس). ضع يديك على لوحة المفاتيح. اضغط أي مفتاح.',
      langHoverHint: 'أشِر إلى لغة لاختيارها',
      deviceLabel: 'أستخدم',
      deviceMouse: 'الماوس',
      deviceTrackpad: 'لوحة اللمس',
      trackpadGuide: 'دليل لوحة اللمس',
      tpGuideIntro: 'لوحة اللمس هي المساحة المسطّحة في الحاسوب المحمول. إصبعك يقوم بعمل الماوس.',
      tpGuideTip: 'انتهت المساحة على اللوحة؟ ارفع إصبعك، ضعه مرة أخرى في الوسط، وواصل التمرير.',
      tpGuideTapTip: 'تفضّل الضغط بدلاً من النقر الخفيف؟ اضغط الجانب السفلي الأيسر للنقر الأيسر، أو الزاوية السفلية اليمنى للنقر الأيمن.',
      tpMove: 'التحريك', tpMoveSay: 'مرّر إصبعاً واحداً بخفّة لتحريك السهم.',
      tpLeft: 'النقر', tpLeftSay: 'انقر بخفّة بإصبع واحد، أو اضغط الجانب السفلي الأيسر.',
      tpDouble: 'النقر المزدوج', tpDoubleSay: 'انقر مرتين بسرعة بإصبع واحد، أو اضغط الجانب السفلي الأيسر مرتين.',
      tpRight: 'النقر بالزر الأيمن', tpRightSay: 'انقر بإصبعين معاً، أو اضغط الزاوية السفلية اليمنى.',
      tpDrag: 'السحب', tpDragSay: 'اضغط الزاوية السفلى بإبهامك باستمرار، ومرّر إصبعاً آخر.',
      tpWheel: 'التمرير', tpWheelSay: 'ضع إصبعين على اللوحة، ومرّرهما معاً إلى الأعلى أو الأسفل.',
      robotHelloTp: 'مرحبًا! أنا مرشدكم للكمبيوتر. مرّروا إصبعاً واحداً على لوحة اللمس لتضعوا السهم فوقي.',
      robotHandoffTp: 'ارفع يدك عن لوحة اللمس. ضع يديك على لوحة المفاتيح. اضغط أي مفتاح.',
      handoffStep1Tp: 'ارفع يدك عن لوحة اللمس.',
      mouseTrackTp: 'مسار لوحة اللمس',
      mouseTrackDescTp: 'التمرير بالإصبع، النقر، النقر المزدوج، النقر بإصبعين، السحب والتمرير.'
    }
  };

  /* Tech-term glossary used for the "Show English tech words" helper. */
  var TERMS = {
    mouse:       { en: 'mouse',          es: 'mouse',                 ar: 'الفأرة (الماوس)' },
    touchpad:    { en: 'touchpad',       es: 'panel táctil',          ar: 'لوحة اللمس' },
    trackpad:    { en: 'trackpad',       es: 'panel táctil',          ar: 'لوحة اللمس' },
    tap:         { en: 'tap',            es: 'toque',                 ar: 'النقر الخفيف' },
    twoFingers:  { en: 'two-finger tap', es: 'toque con dos dedos',   ar: 'النقر بإصبعين' },
    cursor:      { en: 'cursor',         es: 'cursor (la flecha)',    ar: 'المؤشر (السهم)' },
    hover:       { en: 'hover',          es: 'pasar el cursor',       ar: 'وضع المؤشر فوق شيء' },
    click:       { en: 'click',          es: 'clic',                  ar: 'النقر' },
    leftButton:  { en: 'left button',    es: 'botón izquierdo',       ar: 'الزر الأيسر' },
    rightButton: { en: 'right button',   es: 'botón derecho',         ar: 'الزر الأيمن' },
    leftClick:   { en: 'left-click',     es: 'clic izquierdo',        ar: 'النقر بالزر الأيسر' },
    rightClick:  { en: 'right-click',    es: 'clic derecho',          ar: 'النقر بالزر الأيمن' },
    doubleClick: { en: 'double-click',   es: 'doble clic',            ar: 'النقر المزدوج' },
    drag:        { en: 'drag',           es: 'arrastrar',             ar: 'السحب' },
    drop:        { en: 'drop',           es: 'soltar',                ar: 'الإفلات' },
    dragDrop:    { en: 'drag and drop',  es: 'arrastrar y soltar',    ar: 'السحب والإفلات' },
    scroll:      { en: 'scroll',         es: 'desplazarse',           ar: 'التمرير' },
    scrollWheel: { en: 'scroll wheel',   es: 'rueda del mouse',       ar: 'عجلة التمرير' },
    icon:        { en: 'icon',           es: 'ícono',                 ar: 'الأيقونة' },
    window:      { en: 'window',         es: 'ventana',               ar: 'النافذة' },
    closeX:      { en: 'close (X)',      es: 'cerrar (X)',            ar: 'إغلاق (X)' },
    folder:      { en: 'folder',         es: 'carpeta',               ar: 'المجلد' },
    file:        { en: 'file',           es: 'archivo',               ar: 'الملف' },
    menu:        { en: 'menu',           es: 'menú',                  ar: 'القائمة' },
    button:      { en: 'button',         es: 'botón',                 ar: 'الزر' },
    keyboard:    { en: 'keyboard',       es: 'teclado',               ar: 'لوحة المفاتيح' },
    key:         { en: 'key',            es: 'tecla',                 ar: 'المفتاح' }
  };

  function langInfo(lang) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === lang) return LANGS[i];
    return LANGS[0];
  }

  function isSupported(lang) {
    return LANGS.some(function (l) { return l.code === lang; });
  }

  function format(str, vars) {
    if (!vars) return str;
    return String(str).replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : m;
    });
  }

  /** UI string lookup with English fallback. */
  function t(key, lang, vars) {
    var table = STRINGS[lang] || STRINGS.en;
    var s = table[key];
    if (s == null) s = STRINGS.en[key];
    if (s == null) s = key;
    return format(s, vars);
  }

  /** Pick a value out of a { en, es, ar } object (strings pass through). */
  function pick(obj, lang) {
    if (obj == null) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.en || '';
  }

  /** A glossary term in the current language, optionally with the English word. */
  function term(key, lang, showEn) {
    var e = TERMS[key];
    if (!e) return key;
    var local = e[lang] || e.en;
    if (showEn && lang !== 'en' && local.toLowerCase() !== e.en.toLowerCase()) {
      // Isolate the English word so it renders cleanly inside RTL text.
      return local + ' (⁦' + e.en + '⁩)';
    }
    return local;
  }

  NS.I18n = {
    LANGS: LANGS,
    STRINGS: STRINGS,
    TERMS: TERMS,
    DEFAULT_LANG: 'en',
    langInfo: langInfo,
    isSupported: isSupported,
    isRTL: function (lang) { return langInfo(lang).dir === 'rtl'; },
    format: format,
    t: t,
    pick: pick,
    term: term
  };
})();

/* ---------------------------------------------------------------------------
 * Shared hand-drawn icon registry — window.TechHubApp.icon(name, opts)
 * One visual system for both tracks: crisp #1E2235 ink outline (≈2.5–3px on
 * screen at any size), round joins, flat warm fills from the palette.
 * Icons are decorative (aria-hidden) unless opts.label is given.
 * ------------------------------------------------------------------------- */
(function () {
  'use strict';
  var NS = window.TechHubApp = window.TechHubApp || {};

  var C = {
    ink: '#1E2235', paper: '#FFFFFF', cream: '#FFF0C2', sun: '#FFC63D', amber: '#E3A21A',
    coral: '#F0846A', coralDeep: '#C8432B', leaf: '#8FCB9B', leafDeep: '#2E7D4A',
    sky: '#9CC0F5', plum: '#C3B1EE', navy: '#1F2A48', sand: '#F2D49A', wood: '#C98A4B',
    rose: '#F6B8A0', muted: '#B5A68C'
  };

  function P(d, fill, extra) {
    return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (extra || '') + '/>';
  }
  function O(cx, cy, r, fill, extra) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (fill || 'none') + '"' + (extra || '') + '/>';
  }
  function R(x, y, w, h, rx, fill, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + (fill || 'none') + '"' + (extra || '') + '/>';
  }
  var NOSTROKE = ' stroke="none"';

  var STAR = 'M12 2.9l2.75 5.6 6.15.9-4.45 4.35 1.05 6.15L12 17l-5.5 2.9 1.05-6.15L3.1 9.4l6.15-.9z';
  var SPEAKER = 'M3.5 9.5h3.5l5-4.5v14l-5-4.5H3.5z';
  var SHELL = 'M12 2.8c-3.9 0-6.2 2.9-6.2 7v4.6c0 3.9 2.6 6.8 6.2 6.8s6.2-2.9 6.2-6.8V9.8c0-4.1-2.3-7-6.2-7z';
  var HOUSE = P('M5.5 10L12 4.6l6.5 5.4V20h-13z', C.cream) + P('M3.5 11.5L12 4l8.5 7.5') + P('M10 20v-5.5h4V20', C.coral);

  var ICONS = {
    'home': HOUSE,
    'house': HOUSE,
    'sound-on': P(SPEAKER, C.sun) + P('M15.5 9.2a4 4 0 0 1 0 5.6') + P('M18 6.6a7.6 7.6 0 0 1 0 10.8'),
    'sound-off': P(SPEAKER, C.paper) + P('M16 9.5l5 5M21 9.5l-5 5'),
    'speak': P('M5 4.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5v-3.5H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z', C.cream) +
      P('M8.5 9.3v2.4M12 8v5M15.5 9.3v2.4'),
    'star': P(STAR, C.sun),
    'star-empty': P(STAR, '#FFF7EC', ' stroke="' + C.muted + '"'),
    'hint': P('M12 2.8a6.2 6.2 0 0 0-3.6 11.25c.7.5 1.1 1.3 1.1 2.15V17h5v-.8c0-.85.4-1.65 1.1-2.15A6.2 6.2 0 0 0 12 2.8z', C.sun) +
      P('M9.5 20.3h5'),
    'mouse': P(SHELL, C.paper, NOSTROKE) + P('M12 2.8c-3.9 0-6.2 2.9-6.2 7v.2H12z', C.sun, NOSTROKE) +
      P(SHELL) + P('M12 2.8V10M5.8 10h12.4') + R(10.9, 4.6, 2.2, 3.6, 1.1, C.coral),
    'keyboard': R(2.5, 6, 19, 12.5, 2.5, C.paper) + P('M6.3 10h.4M9.8 10h.4M13.8 10h.4M17.6 10h.4M8 14.5h8'),
    'check': O(12, 12, 9, C.leaf) + P('M7.8 12.4l2.9 2.9 5.6-6'),
    'tick': P('M5 12.8l4.4 4.4L19.5 7'),
    'restart': P('M20.5 12a8.5 8.5 0 1 1-2.5-6l2.5 2.4') + P('M20.5 3.5v4.9h-4.9'),
    'cert': R(3, 3.5, 18, 14, 2, C.cream) + P('M7 8h10M7 11.2h5.5') +
      P('M14.2 15.5l-1.2 5.5 2.8-1.5 2.8 1.5-1.2-5.5', C.coral) + O(16.6, 14.6, 3.4, C.sun),
    'print': P('M7 9V3.5h10V9', C.paper) + R(3, 9, 18, 8.5, 2, C.sky) + P('M7 14h10v6.5H7z', C.paper) + P('M17.6 12h.4'),
    'sparkle': P('M11 3c.7 4.6 2.4 6.3 7 7-4.6.7-6.3 2.4-7 7-.7-4.6-2.4-6.3-7-7 4.6-.7 6.3-2.4 7-7z', C.sun) +
      P('M18.5 15c.3 1.9 1 2.6 2.9 2.9-1.9.3-2.6 1-2.9 2.9-.3-1.9-1-2.6-2.9-2.9 1.9-.3 2.6-1 2.9-2.9z', C.coral),
    'target': O(12, 12, 9.2, C.coral) + O(12, 12, 6, C.paper) + O(12, 12, 2.6, C.coralDeep),
    'window': R(2.5, 4, 19, 16, 2.5, C.paper) + P('M2.5 6.5A2.5 2.5 0 0 1 5 4h14a2.5 2.5 0 0 1 2.5 2.5V9h-19z', C.sky) +
      P('M16.6 5.6l1.8 1.8M18.4 5.6l-1.8 1.8M6 13h8M6 16h5'),
    'gift': R(4.5, 10.5, 15, 10, 1.5, C.coral) + R(3, 7, 18, 3.8, 1.2, C.coral) + P('M10.6 7h2.8v13.5h-2.8z', C.sun) +
      P('M12 7c-1.5-3.8-5.6-3.6-4.6-1 .5 1.1 2.4 1 4.6 1z', C.sun) + P('M12 7c1.5-3.8 5.6-3.6 4.6-1-.5 1.1-2.4 1-4.6 1z', C.sun),
    'folder': P('M2.8 6.5a1.8 1.8 0 0 1 1.8-1.8h4.6l2.1 2.2h8.1a1.8 1.8 0 0 1 1.8 1.8v9.6a1.8 1.8 0 0 1-1.8 1.8H4.6a1.8 1.8 0 0 1-1.8-1.8z', C.amber) +
      P('M2.8 10.2h18.4v8.1a1.8 1.8 0 0 1-1.8 1.8H4.6a1.8 1.8 0 0 1-1.8-1.8z', C.sun),
    'map': P('M3 6.2L9 4l6 2.2L21 4v13.8L15 20l-6-2.2L3 20z', C.cream) + P('M9 4v13.8M15 6.2V20') +
      P('M5.4 15.2q2-3.2 5.2-2.2', 'none', ' stroke-dasharray="1.2 2.2"') + P('M16.4 9.4l2.6 2.6M19 9.4l-2.6 2.6', 'none', ' stroke="' + C.coralDeep + '"'),

    /* Keyboard Track — one icon per level */
    'kb-1': R(3.5, 3.5, 17, 17, 3.5, C.cream) + R(5.5, 5, 13, 11.5, 2.5, C.paper) + P('M9.6 14l2.4-6.5 2.4 6.5M10.5 11.8h3'),
    'kb-2': P('M13 3.5h6a1.8 1.8 0 0 1 1.8 1.8v13.4a1.8 1.8 0 0 1-1.8 1.8H5a1.8 1.8 0 0 1-1.8-1.8v-5A1.8 1.8 0 0 1 5 11.9h6.2V5.3A1.8 1.8 0 0 1 13 3.5z', C.sky) +
      P('M16.8 7.5V14H8M10.5 11.5L8 14l2.5 2.5'),
    'kb-3': P('M9 5.5h10.5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9L2.5 12z', C.coral) + P('M11.5 9.3l5.4 5.4M16.9 9.3l-5.4 5.4'),
    'kb-4': P('M12 3.5l8.5 8.8h-4.6v8.2H8.1v-8.2H3.5z', C.sun),
    'kb-5': P('M6.2 12v4.2c0 1.6 2.6 3 5.8 3s5.8-1.4 5.8-3V12', C.paper) + P('M1.8 9.6L12 5l10.2 4.6L12 14.2z', C.plum) +
      P('M20.3 10.5v4.6') + O(20.3, 16.4, 1.3, C.sun),

    /* pointing devices (Mouse | Trackpad switch) */
    'trackpad': R(2.5, 4, 19, 16, 3, C.paper) + P('M2.5 15.2h19M12 15.2V20', 'none', ' stroke-opacity=".45"') +
      P('M10.3 12.6V8.2a1.7 1.7 0 0 1 3.4 0v4.4z', C.sun),

    /* extras used across the app */
    'cursor':P('M5 3v16.5l4.3-4.1 3 6.2 3-1.3-2.9-6.1h5.8z', C.paper),
    'eye': P('M2.5 12C5 7 8.5 5 12 5s7 2 9.5 7c-2.5 5-6 7-9.5 7s-7-2-9.5-7z', C.paper) + O(12, 12, 3.4, C.sky) + O(12, 12, 1.1, C.ink),
    'hand': P('M8 12.5V6a1.5 1.5 0 0 1 3 0v5V4.5a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v7.5c0 4-2.6 7-6.2 7-2.4 0-3.8-1-5.2-3l-2.4-3.6a1.6 1.6 0 0 1 2.6-1.8z', C.cream),
    'key': R(4, 5, 16, 14, 3, C.cream) + R(6, 6.5, 12, 9, 2, C.paper) + P('M12 8.3v4.6M9.8 10.9l2.2 2.2 2.2-2.2'),
    'menu': R(3, 4, 18, 16, 2.5, C.paper) + P('M7 9h10M7 12h10M7 15h10'),
    'palette': P('M12 3a9 9 0 0 0 0 18c1.4 0 2-.9 2-1.8 0-1.4-1.2-1.6-1.2-2.8 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z', C.cream) +
      O(7.5, 11, 1.4, C.coral) + O(9.4, 7.2, 1.4, C.sky) + O(14.2, 6.8, 1.4, C.leaf) + O(17.2, 10, 1.4, C.sun),
    'balloon': P('M12 2.8c-3.6 0-6 2.8-6 6.4 0 4 3.2 7.4 6 7.4s6-3.4 6-7.4c0-3.6-2.4-6.4-6-6.4z', C.coral) +
      P('M11 16.6h2l-1 1.6z', C.coral) + P('M12 18.2c-1.5 1.4 1.5 2 0 3.6'),
    'clover': P('M12 12c1 4 2.5 6.5 5 8.5') + O(9.2, 8.6, 3.3, C.leaf) + O(14.8, 8.6, 3.3, C.leaf) + O(9.2, 14.2, 3.3, C.leaf) + O(14.8, 14.2, 3.3, C.leaf),
    'photo': R(3, 4.5, 18, 15, 2, C.paper, NOSTROKE) + P('M3 17l6-6 4 4 2.5-2.5 5.5 5.5v.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', C.leaf) +
      O(16, 9, 1.8, C.sun) + R(3, 4.5, 18, 15, 2),
    'doc': P('M6 2.8h8l4.5 4.5v13a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V4.3A1.5 1.5 0 0 1 6 2.8z', C.paper) +
      P('M14 2.8v4.5h4.5', C.cream) + P('M8 11.5h7M8 14.5h7M8 17.5h4.5'),
    'music': P('M9 17.5V6l10-2v11.5') + O(6.8, 17.6, 2.4, C.sky) + O(16.8, 15.5, 2.4, C.sky),
    'note': P('M4 4h16v11l-5 5H4z', C.sun) + P('M20 15h-5v5', C.amber) + P('M7.5 8.5h9M7.5 11.5h6'),
    'globe': O(12, 12, 9, C.sky) + P('M12 3c-3 3-3 15 0 18 3-3 3-15 0-18M3 12h18M3.8 8h16.4M3.8 16h16.4'),
    'search': O(10.5, 10.5, 6, C.paper) + P('M15 15l5 5'),
    'lock': R(5, 10.5, 14, 10, 2, C.sun) + P('M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2'),
    'tree': P('M12 15v6') + O(12, 9.5, 6.5, C.leaf),
    'pine': P('M12 15.5v5') + P('M12 2.5l5 7h-2.5l4 6H5.5l4-6H7z', C.leaf),
    'bridge': P('M3 14c2.5-6 15.5-6 18 0z', C.wood) + P('M2.5 14h19M6 14v5.5M18 14v5.5') +
      P('M3 20.5c1.5-1 3 1 4.5 0s3 1 4.5 0 3 1 4.5 0 3 1 4.5 0', 'none', ' stroke="#4C86D8"'),
    'mountain': P('M2.5 19.5l7-12 4 6 2.5-3.5 5.5 9.5z', C.plum) + P('M7.4 11.1l2.1-3.6 2.2 3.3-1.5 1-1.2-1.3z', C.paper),
    'palm': P('M3 20c3-3 15-3 18 0z', C.sand) + P('M12.5 18c0-4-.8-7.5-2-10') +
      P('M10.5 8c-2-2.5-5.5-2.5-7-.5 2.5-.5 4.5 0 7 .5z', C.leaf) + P('M10.5 8c1.5-3 5-3.5 7-2-2.5 0-4.5.8-7 2z', C.leaf) +
      P('M10.5 8c2.5-.6 5.5.6 6.5 3-2-1.2-4-1.8-6.5-3z', C.leaf),
    'cactus': P('M10 21V6a2 2 0 0 1 4 0v15z', C.leaf) + P('M10 13H8a2 2 0 0 1-2-2V8.5M14 11h2a2 2 0 0 0 2-2V7M5.5 21h13'),
    'cloud': P('M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9.2a3.9 3.9 0 0 1 .5 8.8z', C.paper),
    'bird': P('M3.5 11c2.5-2.5 5.5-2 8.5 1.5 3-3.5 6-4 8.5-1.5'),
    'flower': O(12, 6.5, 3, C.coral) + O(17, 10.2, 3, C.coral) + O(15.1, 16, 3, C.coral) + O(8.9, 16, 3, C.coral) + O(7, 10.2, 3, C.coral) + O(12, 11.8, 2.6, C.sun),
    'fish': P('M16.5 12l4-3.5v7z', C.sky) + P('M3.5 12c3-5 10-5.5 13 0-3 5.5-10 5-13 0z', C.sky) + P('M7.5 11h.2'),
    'boat': P('M3 14.5h18l-2.5 4.5h-13z', C.wood) + P('M12 14.5v-11') + P('M12 4l6.5 8.5H12z', C.paper) + P('M12 6.5l-5 6H12z', C.coral),
    'shell': P('M12 20L4 10.5c2-5 14-5 16 0z', C.rose) + P('M12 20L8.3 7.4M12 20V6.6M12 20l3.7-12.6'),
    'gem': P('M7 4.5h10l4 5-9 11-9-11z', C.sky) + P('M3 9.5h18M8.5 9.5L12 20.5l3.5-11M9.5 4.5L8.5 9.5M14.5 4.5l1 5'),
    'coin': O(12, 12, 8.5, C.sun) + O(12, 12, 5),
    'compass': O(12, 12, 9, C.paper) + P('M12 5.5l2.4 6.5H9.6z', C.coral) + P('M9.6 12h4.8L12 18.5z', C.sky)
  };

  var ALIASES = { 'sound': 'sound-on', 'mute': 'sound-off', 'read': 'speak', 'bulb': 'hint', 'tip': 'hint', 'graduation': 'kb-5' };

  function resolve(name) {
    var k = String(name == null ? '' : name).trim();
    if (Object.prototype.hasOwnProperty.call(ICONS, k)) return k;
    if (Object.prototype.hasOwnProperty.call(ALIASES, k)) return ALIASES[k];
    return null;
  }

  /**
   * icon(name, { size = 24, className, label, stroke }) → '<svg …>' (or '' if unknown).
   * The ink stroke is sized so it lands at ~2.5px (small) / 3px (≥40px) on screen.
   */
  function icon(name, opts) {
    var key = resolve(name);
    if (!key) return '';
    opts = opts || {};
    var size = Math.max(8, +opts.size || 24);
    var px = size >= 40 ? 3 : 2.5;
    var sw = opts.stroke != null ? +opts.stroke : Math.min(2.6, px * 24 / size);
    var a11y = opts.label
      ? ' role="img" aria-label="' + String(opts.label).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }) + '"'
      : ' aria-hidden="true"';
    return '<svg class="th-icon th-icon--' + key + (opts.className ? ' ' + opts.className : '') + '" viewBox="0 0 24 24" width="' + size + '" height="' + size + '"' +
      a11y + ' focusable="false" fill="none" stroke="' + C.ink + '" stroke-width="' + (+sw.toFixed(3)) + '" stroke-linecap="round" stroke-linejoin="round">' +
      ICONS[key] + '</svg>';
  }
  icon.has = function (name) { return !!resolve(name); };
  icon.names = Object.keys(ICONS);
  icon.palette = C;

  NS.icon = icon;
})();
