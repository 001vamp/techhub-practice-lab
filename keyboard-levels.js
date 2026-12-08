(function () {
  'use strict';

  const app = window.TechHubApp = window.TechHubApp || {};
  const tr = (en, es, ar) => ({ en, es, ar });
  const terms = {
    Shift: tr('Shift', 'mayúsculas', 'شيفت'),
    Backspace: tr('Backspace', 'borrar', 'الحذف للخلف'),
    Enter: tr('Enter', 'intro', 'الإدخال'),
    Space: tr('Space', 'espacio', 'المسافة')
  };
  const copy = {
    keyboard: tr('US QWERTY practice keyboard', 'Teclado de práctica QWERTY de EE. UU.', 'لوحة مفاتيح أمريكية للتدريب'),
    layout: tr('US English keyboard layout', 'Teclado inglés de EE. UU.', 'تخطيط لوحة مفاتيح إنجليزية أمريكية'),
    progress: tr('Step {current} of {total}', 'Paso {current} de {total}', 'الخطوة {current} من {total}'),
    type: tr('Type the highlighted letter in {word}.', 'Escriba la letra resaltada en {word}.', 'اكتب الحرف المميز في {word}.'),
    space: tr('Press {key} to put a space between the words.', 'Presione {key} para dejar un espacio entre las palabras.', 'اضغط على {key} لإضافة مسافة بين الكلمتين.'),
    nextLine: tr('Press {key} to go to the next line.', 'Presione {key} para pasar a la línea siguiente.', 'اضغط على {key} للانتقال إلى السطر التالي.'),
    endLine: tr('Press {key} to finish the last line.', 'Presione {key} para terminar la última línea.', 'اضغط على {key} لإنهاء السطر الأخير.'),
    erase: tr('Press {key} once to erase the marked last letter in {word}.', 'Presione {key} una vez para borrar la última letra marcada en {word}.', 'اضغط على {key} مرة واحدة لحذف الحرف الأخير المميز في {word}.'),
    shift: tr('Hold {key} and press {base} to type {char}. On screen, click the two highlighted keys in order. Either Shift key works.', 'Mantenga presionada la tecla {key} y presione {base} para escribir {char}. En pantalla, haga clic en las dos teclas resaltadas en orden. Puede usar cualquiera de las dos teclas Shift.', 'اضغط باستمرار على {key} ثم اضغط على {base} لكتابة {char}. على الشاشة، انقر على المفتاحين المميزين بالترتيب. يمكنك استخدام أيٍّ من مفتاحَي {shiftName}.'),
    atTip: tr('Use the key with @ on it (Shift + 2 on US keyboards). On screen, click the two highlighted keys in order. Either Shift key works.', 'Use la tecla que tiene @ (Shift + 2 en teclados de EE. UU.). En pantalla, haga clic en las dos teclas resaltadas en orden. Puede usar cualquiera de las dos teclas Shift.', 'استخدم المفتاح الذي يحمل الرمز {char} ({chord} على لوحة المفاتيح الأمريكية). على الشاشة، انقر على المفتاحين المميزين بالترتيب. يمكنك استخدام أيٍّ من مفتاحَي {shiftName}.'),
    arabicLayout: tr('Your keyboard is in Arabic mode. Press {chord} to switch to English, or click the highlighted key on screen.', 'Su teclado está en modo árabe. Presione {chord} para cambiar a inglés o haga clic en la tecla resaltada en pantalla.', 'لوحة المفاتيح في الوضع العربي. اضغط على {chord} للتبديل إلى الإنجليزية أو انقر على المفتاح المميز على الشاشة.'),
    caps: tr('{key} is on. Press it once.', '{key} está activada. Presiónela una vez.', 'مفتاح {key} مفعّل. اضغط عليه مرة واحدة.'),
    hint: tr('Press the highlighted key or click it on screen.', 'Presione la tecla resaltada o haga clic en ella en pantalla.', 'اضغط على المفتاح المميز أو انقر عليه على الشاشة.'),
    shiftHint: tr('Try the two highlighted keys together. On screen, click {key} first.', 'Pruebe las dos teclas resaltadas a la vez. En pantalla, haga clic primero en {key}.', 'جرّب المفتاحين المميزين معًا. على الشاشة، انقر على {key} أولًا.'),
    name: tr('Name', 'Nombre', 'الاسم'),
    email: tr('Email', 'Correo electrónico', 'البريد الإلكتروني'),
    submit: tr('Finish practice', 'Terminar práctica', 'إنهاء التدريب'),
    nameStep: tr('Click Name. When the cursor blinks, type at least two letters.', 'Haga clic en Nombre. Cuando parpadee el cursor, escriba al menos dos letras.', 'انقر على خانة الاسم. عندما يومض المؤشر، اكتب حرفين على الأقل.'),
    nameTrackpad: tr('Tap or click the Name box. When the cursor blinks, type at least two letters.', 'Toque el panel táctil o haga clic en la casilla Nombre. Cuando parpadee el cursor, escriba al menos dos letras.', 'اضغط بخفة أو انقر على خانة الاسم. عندما يومض المؤشر، اكتب حرفين على الأقل.'),
    emailStep: tr('Click the Email box and type a practice email like {email}.', 'Haga clic en Correo electrónico y escriba una dirección de práctica como {email}.', 'انقر على خانة البريد الإلكتروني واكتب عنوانًا للتدريب مثل {email}.'),
    emailTrackpad: tr('Tap or click the Email box and type a practice email like {email}.', 'Toque el panel táctil o haga clic en la casilla Correo electrónico y escriba una dirección de práctica como {email}.', 'اضغط بخفة أو انقر على خانة البريد الإلكتروني واكتب عنوانًا للتدريب مثل {email}.'),
    submitStep: tr('Click Finish practice.', 'Haga clic en Terminar práctica.', 'انقر على زر إنهاء التدريب.'),
    example: tr('Example:', 'Ejemplo:', 'مثال:'),
    nameError: tr('Type at least 2 letters for your name.', 'Escriba al menos dos letras para su nombre.', 'اكتب حرفين على الأقل لاسمك.'),
    atError: tr('Add {at} between the two parts of the email.', 'Agregue {at} entre las dos partes del correo electrónico.', 'أضف {at} بين جزأَي عنوان البريد الإلكتروني.'),
    emailError: tr('Use one {at}, with text on both sides and no spaces.', 'Use una sola {at}, con texto a ambos lados y sin espacios.', 'استخدم {at} مرة واحدة، مع نص على الجانبين ومن دون مسافات.'),
    finished: tr('Done', 'Listo', 'تم'),
    left: tr('left', 'izquierda', 'يسار'),
    right: tr('right', 'derecha', 'يمين')
  };

  function element(tag, className, value) {
    const node = document.createElement(tag);
    node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function english(node) {
    node.dir = 'ltr';
    node.lang = 'en';
    node.classList.add('ltr-keep');
    return node;
  }

  function localize(api) {
    const t = (translations, values = {}) => (
      (translations[api.lang] || translations.en).replace(/\{(\w+)\}/g, (_, key) => values[key])
    );
    const term = key => {
      const translated = t(terms[key]);
      return api.lang === 'en' ? key : isolated(key) + ' (' + translated + ')';
    };
    return { t, term };
  }

  const rows = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Backspace'],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'Enter'],
    ['ShiftLeft', 'z', 'x', 'c', 'v', 'b', 'n', 'm', 'ShiftRight'],
    [' ']
  ];

  function createKeyboard(root, api, onKey, options) {
    const { t } = localize(api);
    const keyboard = english(element('div', 'th-kb-keyboard'));
    keyboard.setAttribute('role', 'group');
    keyboard.setAttribute('aria-label', t(copy.keyboard));
    const keys = new Map();
    const physical = new Map();
    let latched = null;
    let targeted = [];
    const shifts = ['ShiftLeft', 'ShiftRight'];

    function setLatch(value) {
      latched = value;
      shifts.forEach(id => keys.get(id).setAttribute('aria-pressed', String(value === id)));
    }

    rows.forEach(row => {
      const rowEl = element('div', 'th-kb-row');
      row.forEach(id => {
        const shift = shifts.includes(id);
        const label = shift ? 'Shift' : id === ' ' ? 'Space' : id.length === 1 ? id.toUpperCase() : id;
        const button = element('button', 'th-kb-key');
        button.type = 'button';
        if (shift || id.length > 1 || id === ' ') button.classList.add('th-kb-wide');
        if (id === ' ') button.classList.add('th-kb-space');
        if (id === '2') {
          button.append(element('span', 'th-kb-shift-symbol', '@'));
          button.setAttribute('aria-label', '2 / @');
        }
        if (shift) {
          button.setAttribute('aria-label', 'Shift (' + t(id === 'ShiftLeft' ? copy.left : copy.right) + ')');
          button.setAttribute('aria-pressed', 'false');
        }
        button.append(element('span', '', label));
        button.addEventListener('mousedown', event => event.preventDefault(), options);
        let releaseClick;
        button.addEventListener('click', () => {
          const wasTarget = button.classList.contains('is-target');
          window.clearTimeout(releaseClick);
          button.classList.add('is-clicked');
          if (wasTarget) button.classList.add('is-hit-ok');
          releaseClick = window.setTimeout(() => button.classList.remove('is-clicked', 'is-hit-ok'), 170);
          if (shift) {
            setLatch(latched ? null : id);
            onKey('Shift', true);
            return;
          }
          const shifted = latched || shifts.some(id => keys.get(id).classList.contains('is-pressed'));
          const key = shifted && id === '2' ? '@' : shifted && /^[a-z]$/.test(id) ? id.toUpperCase() : id;
          setLatch(null);
          onKey(key, shifted);
        }, options);
        keys.set(id, button);
        rowEl.append(button);
      });
      keyboard.append(rowEl);
    });
    root.append(keyboard);

    function physicalId(event) {
      if (/^Key[A-Z]$/.test(event.code)) return event.code.slice(3).toLowerCase();
      if (/^Digit[0-9]$/.test(event.code)) return event.code.slice(5);
      if (event.key === 'Shift') return event.location === 2 ? 'ShiftRight' : 'ShiftLeft';
      if (event.key === '@') return '2';
      return event.key.length === 1 ? event.key.toLowerCase() : event.key;
    }

    return {
      down(event) {
        const id = physicalId(event);
        const button = keys.get(id);
        if (!button) return;
        const wasTarget = button.classList.contains('is-target');
        physical.set(event.code || id, button);
        button.classList.add('is-pressed', 'is-clicked');
        if (wasTarget) button.classList.add('is-hit-ok');
        window.clearTimeout(button._thHitTimer);
        button._thHitTimer = window.setTimeout(() => {
          button.classList.remove('is-clicked', 'is-hit-ok');
        }, 170);
      },
      up(event) {
        const code = event.code || physicalId(event);
        const button = physical.get(code);
        if (button) button.classList.remove('is-pressed');
        physical.delete(code);
      },
      reset() {
        physical.forEach(button => button.classList.remove('is-pressed'));
        physical.clear();
        setLatch(null);
      },
      target(char) {
        targeted.forEach(button => button.classList.remove('is-target', 'is-chord'));
        const shifted = char === '@' || /^[A-Z]$/.test(char || '');
        const id = char === '@' ? '2' : shifted ? char.toLowerCase() : char;
        const shift = 'qwertasdfgzxcvb2'.includes(id) ? shifts[1] : shifts[0];
        targeted = (shifted ? [shift, id] : [id]).map(key => keys.get(key)).filter(Boolean);
        targeted.forEach(button => {
          button.classList.add('is-target');
          button.classList.toggle('is-chord', shifted);
        });
        return targeted;
      }
    };
  }

  function mountKeyboard(container, api, reason, setup) {
    const root = element('section', 'th-kb');
    root.dir = api.lang === 'ar' ? 'rtl' : 'ltr';
    const exercise = element('div', 'th-kb-exercise');
    const { t } = localize(api);
    const explanation = t(reason);
    const layout = element('p', 'th-kb-layout', t(copy.layout));
    const cue = element('div', 'th-kb-cue');
    cue.setAttribute('role', 'status');
    root.append(exercise, cue, layout);
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let game;
    let transitionTimer;
    let hint = '';
    let finished = false;
    let lastNudge = -Infinity;

    function activity() {
      cue.replaceChildren();
      if (api.activity) api.activity();
    }

    function nudge(parts) {
      if (parts && cue.textContent !== parts.join('')) {
        cue.replaceChildren(parts[0], english(element('bdi', '', parts[1])), parts[2]);
      }
      const now = performance.now();
      if (now - lastNudge < 2000) return;
      lastNudge = now;
      api.pulseHint(parts ? parts.join('') : hint);
    }

    const keyboard = createKeyboard(root, api, (key, shifted) => {
      if (finished || document.body.classList.contains('has-modal')) return;
      game.virtual(key, shifted);
    }, options);
    const state = {
      exercise,
      options,
      nudge,
      activity,
      target(key, controls) {
        const keys = keyboard.target(key);
        if (api.setTargets) api.setTargets(controls || keys);
      },
      instruct(text, current, total, visualHtml, hintText) {
        hint = hintText;
        api.setInstruction({
          text,
          why: explanation,
          subStep: t(copy.progress, { current, total }),
          visualHtml,
          hintText
        });
      },
      wait(callback) {
        transitionTimer = window.setTimeout(callback, 420);
      },
      complete() {
        if (finished) return;
        finished = true;
        state.target(null);
        keyboard.reset();
        api.completeLevel();
      }
    };

    container.replaceChildren(root);
    game = setup(state);
    if (api.registerSnapshot && game.snapshot) api.registerSnapshot(game.snapshot);
    window.addEventListener('keydown', event => {
      if (finished || document.body.classList.contains('has-modal') ||
          event.key === 'Escape' || event.key === 'Tab' || event.isComposing) return;
      const altGraph = event.getModifierState && event.getModifierState('AltGraph');
      const directAt = event.key === '@' && (altGraph || !event.ctrlKey || event.altKey);
      if (event.metaKey || (!directAt && (event.ctrlKey || event.altKey))) return;
      keyboard.down(event);
      game.physical(event);
    }, options);
    window.addEventListener('keyup', event => keyboard.up(event), options);
    window.addEventListener('blur', () => keyboard.reset(), options);
    function cleanup() {
      if (controller.signal.aborted) return;
      finished = true;
      controller.abort();
      if (api.signal) api.signal.removeEventListener('abort', cleanup);
      window.clearTimeout(transitionTimer);
      keyboard.reset();
      root.remove();
    }
    if (api.signal) {
      if (api.signal.aborted) cleanup();
      else api.signal.addEventListener('abort', cleanup, { once: true });
    }
    return cleanup;
  }

  const isolated = value => '\u2066' + value + '\u2069';
  const badge = value => '<span class="th-kb-badge ltr-keep" lang="en" dir="ltr">' + value + '</span>';

  const why = {
    words: tr(
      'Finding letters on the keyboard helps you search the web, write messages, and fill out forms.',
      'Encontrar las letras en el teclado le ayuda a buscar en internet, escribir mensajes y llenar formularios.',
      'العثور على الحروف على لوحة المفاتيح يساعدك على البحث في الإنترنت وكتابة الرسائل وملء النماذج.'
    ),
    lines: tr(
      'Space separates words, and Enter starts a new line or submits a search.',
      'Space (espacio) separa las palabras y Enter (intro) empieza una línea nueva o inicia una búsqueda.',
      'يفصل مفتاح ⁦Space⁩ (المسافة) بين الكلمات، ويبدأ مفتاح ⁦Enter⁩ (الإدخال) سطرًا جديدًا أو ينفّذ البحث.'
    ),
    repair: tr(
      'Backspace erases one letter at a time so you can fix typing mistakes.',
      'Backspace (borrar) borra una letra a la vez para que pueda corregir errores al escribir.',
      'يحذف مفتاح ⁦Backspace⁩ (الحذف للخلف) حرفًا واحدًا في كل مرة لتصحيح أخطاء الكتابة.'
    ),
    shift: tr(
      'Hold Shift to type capital letters and the symbols at the top of keys, like @ for email addresses.',
      'Mantenga presionada la tecla Shift (mayúsculas) para escribir letras mayúsculas y los símbolos de arriba de las teclas, como @ en las direcciones de correo electrónico.',
      'اضغط باستمرار على مفتاح ⁦Shift⁩ (شيفت) لكتابة الحروف الكبيرة والرموز أعلى المفاتيح، مثل ⁦@⁩ في عناوين البريد الإلكتروني.'
    ),
    form: tr(
      'Websites use boxes like these to sign in, book appointments, and apply for jobs.',
      'En los sitios web, usted usa casillas como estas para iniciar sesión, pedir citas y solicitar empleo.',
      'تستخدم مواقع الويب خانات مثل هذه لتسجيل الدخول وحجز المواعيد والتقدم للوظائف.'
    )
  };

  function drill(container, api, groups, mode) {
    return mountKeyboard(container, api, why[mode], state => {
      const { t, term } = localize(api);
      let { groupIndex = 0, position = 0, waiting = false } = api.restoreState || {};
      const lines = mode === 'lines';
      const repair = mode === 'repair';
      const board = english(element('div', 'th-kb-board'));
      state.exercise.append(board);

      function expected() {
        if (repair) return 'Backspace';
        if (waiting && !lines) return groups[groupIndex].slice(-1);
        return groups[groupIndex][position] || 'Enter';
      }

      function draw() {
        board.replaceChildren();
        const visibleGroups = lines ? groups : [groups[groupIndex]];
        visibleGroups.forEach((word, rowIndex) => {
          const index = lines ? rowIndex : groupIndex;
          const active = index === groupIndex;
          const line = element('div', 'th-kb-tiles');
          const text = repair && waiting ? word.slice(0, -1) : word;
          const letters = Array.from(text);
          if (lines) letters.push('Enter');
          letters.forEach((char, column) => {
            const tile = element('span', 'th-kb-tile', char === ' ' ? '␣' : char === 'Enter' ? '↵' : char);
            if (char === ' ' || char === 'Enter') tile.setAttribute('aria-label', term(char === ' ' ? 'Space' : 'Enter'));
            const targetColumn = repair ? word.length - 1 : position;
            if (index < groupIndex || (active && (waiting || (!repair && column < position)))) {
              tile.classList.add('is-done');
            } else if (active && column === targetColumn) {
              tile.classList.add('is-target');
              if (repair) tile.classList.add('is-typo');
              if (lines && (char === ' ' || char === 'Enter')) tile.classList.add('has-caret-before');
            }
            if (active && repair && column === letters.length - 1) tile.classList.add('has-caret-after');
            line.append(tile);
          });
          board.append(line);
        });
      }

      function guide() {
        const key = expected();
        const word = isolated(groups[groupIndex]);
        let text = t(copy.type, { word });
        let visual = badge(key);
        let hint = t(copy.hint);
        if (key === 'Backspace' || key === ' ' || key === 'Enter') {
          const name = key === ' ' ? 'Space' : key;
          const phrase = repair ? copy.erase : key === ' ' ? copy.space : groupIndex === 0 ? copy.nextLine : copy.endLine;
          text = t(phrase, { key: term(name), word });
          visual = badge(name);
        } else if (mode === 'shift' && (key === '@' || /^[A-Z]$/.test(key))) {
          const base = key === '@' ? '2' : key;
          text = t(key === '@' ? copy.atTip : copy.shift, {
            key: term('Shift'), base: isolated(base), char: isolated(key),
            chord: isolated('Shift + 2'), shiftName: isolated('Shift')
          });
          visual = badge('Shift + ' + base);
          hint = t(copy.shiftHint, { key: term('Shift') });
        }
        state.target(waiting ? null : key);
        state.instruct(text, groupIndex + 1, groups.length, visual, hint);
      }

      function press(key, shifted) {
        if (waiting) return;
        if (key === 'Shift') {
          if (mode === 'shift') state.activity();
          return;
        }
        const target = expected();
        const typed = mode !== 'shift' && /^[a-z]$/i.test(key) ? key.toLowerCase() : key;
        if (typed !== target || (/^[A-Z]$/.test(target) && !shifted)) {
          state.nudge();
          return;
        }
        state.activity();
        api.playSound('key');
        position += 1;
        if (!repair && (position < groups[groupIndex].length || (lines && key !== 'Enter'))) {
          draw();
          guide();
          return;
        }
        waiting = true;
        draw();
        state.target(null);
        api.playSound('success');
        advance();
      }

      function advance() {
        state.wait(() => {
          if (groupIndex === groups.length - 1) {
            state.complete();
            return;
          }
          groupIndex += 1;
          position = 0;
          waiting = false;
          state.activity();
          draw();
          guide();
        });
      }

      draw();
      guide();
      if (waiting) advance();
      return {
        snapshot: () => ({ groupIndex, position, waiting }),
        virtual(key, shifted) {
          if (api.focusStage) api.focusStage();
          press(key, shifted);
        },
        physical(event) {
          const focused = document.activeElement;
          if (focused && !container.contains(focused) &&
              focused.closest('button, a[href], input, textarea, select, [contenteditable="true"], [role="button"]')) return;
          if (event.key === 'Shift' && !event.repeat) {
            press(event.key, true);
            return;
          }
          if (event.key.length !== 1 && event.key !== 'Backspace' && event.key !== 'Enter') return;
          event.preventDefault();
          if (waiting || event.repeat) return;
          const target = expected();
          if (/^[a-z]$/i.test(target) && event.code === 'Key' + target.toUpperCase() &&
              /[\u0600-\u06FF]/.test(event.key)) {
            state.nudge(t(copy.arabicLayout, { chord: '|Alt + Shift|' }).split('|'));
            return;
          }
          if (mode === 'shift' && event.getModifierState && event.getModifierState('CapsLock') &&
              /^[a-z]$/i.test(target) && event.key.toLowerCase() === target.toLowerCase() &&
              (event.key !== target || (/^[A-Z]$/.test(target) && !event.shiftKey))) {
            state.nudge(t(copy.caps, { key: '|Caps Lock|' }).split('|'));
            return;
          }
          press(event.key, event.shiftKey);
        }
      };
    });
  }

  function graduation(container, api) {
    return mountKeyboard(container, api, why.form, state => {
      const { t } = localize(api);
      const trackpad = api.device === 'trackpad';
      const form = element('form', 'th-kb-form');
      form.noValidate = true;
      const practiceEmail = 'maria@techhub.org';

      function field(label, direction) {
        const wrapper = element('label', 'th-kb-field');
        const input = element('input', 'th-kb-input');
        input.dir = direction;
        input.autocomplete = 'off';
        wrapper.append(element('span', '', t(label)), input);
        form.append(wrapper);
        return input;
      }

      const name = field(copy.name, 'auto');
      const email = field(copy.email, 'ltr');
      email.inputMode = 'email';
      const example = element('small', 'th-kb-example', t(copy.example) + ' ');
      example.id = 'th-kb-email-example';
      example.append(english(element('bdi', '', practiceEmail)));
      email.setAttribute('aria-describedby', example.id);
      email.closest('label').append(example);

      const submit = element('button', 'th-kb-submit', t(copy.submit));
      submit.type = 'submit';
      const error = element('p', 'th-kb-error');
      error.id = 'th-kb-form-error';
      error.setAttribute('aria-live', 'polite');
      form.append(submit, error);
      state.exercise.append(form);
      const inputs = [name, email];
      const restore = api.restoreState || {};
      inputs.forEach((input, index) => {
        input.value = (restore.values || [])[index] || '';
      });
      let lastInput = inputs[restore.activeField] || null;
      let shownStep = 0;
      let attempted = Boolean(restore.attempted);
      let done = Boolean(restore.done);

      function step() {
        if ((name.value.match(/\p{L}/gu) || []).length < 2) return 1;
        if (!/^[^\s@]+@[^\s@]+$/.test(email.value.trim())) return 2;
        return 3;
      }

      function guide() {
        const next = step();
        const [target, phrase, icon] = [
          [name, trackpad ? copy.nameTrackpad : copy.nameStep, 'Aa'],
          [email, trackpad ? copy.emailTrackpad : copy.emailStep, '@'],
          [submit, copy.submitStep, '✓']
        ][next - 1];
        inputs.forEach(input => input.classList.toggle('is-active', input === lastInput));
        [name, email, submit].forEach(control => control.classList.toggle('is-target', control === target && !done));
        const atTarget = next === 2 && lastInput === email && email.value.length > 0 && !email.value.includes('@');
        state.target(atTarget ? '@' : null, done ? [] : [target]);
        if (next !== shownStep) {
          shownStep = next;
          const instruction = t(phrase, { email: isolated(practiceEmail) });
          state.instruct(instruction, next, 3, badge(icon), instruction);
        }
        const invalid = attempted && next !== 3 ? target : null;
        const message = invalid === name ? copy.nameError : email.value.includes('@') ? copy.emailError : copy.atError;
        const feedback = invalid ? t(message, { at: isolated('@') }) : '';
        if (error.textContent !== feedback) error.textContent = feedback;
        inputs.forEach(input => {
          const description = input === email ? [example.id] : [];
          if (input === invalid) {
            input.setAttribute('aria-invalid', 'true');
            description.push(error.id);
          } else input.removeAttribute('aria-invalid');
          if (description.length) input.setAttribute('aria-describedby', description.join(' '));
          else input.removeAttribute('aria-describedby');
        });
      }

      function typed() {
        state.activity();
        api.playSound('key');
        guide();
      }

      inputs.forEach(input => {
        input.addEventListener('focus', () => {
          lastInput = input;
          guide();
        }, state.options);
        input.addEventListener('input', () => {
          lastInput = input;
          typed();
        }, state.options);
      });

      function finish() {
        name.readOnly = true;
        email.readOnly = true;
        submit.disabled = true;
        submit.textContent = t(copy.finished);
        guide();
        state.complete();
      }

      form.addEventListener('submit', event => {
        event.preventDefault();
        if (done) return;
        attempted = true;
        const next = step();
        if (next !== 3) {
          (next === 1 ? name : email).focus();
          guide();
          return;
        }
        done = true;
        state.activity();
        finish();
      }, state.options);

      function enter(input) {
        state.activity();
        if (input === name) email.focus();
        else form.requestSubmit();
      }

      guide();
      if (done) state.wait(finish);
      else if (lastInput) {
        const restoredInput = lastInput;
        const restoreFocus = () => {
          restoredInput.focus({ preventScroll: true });
          restoredInput.setSelectionRange(restore.start, restore.end, restore.direction);
        };
        restoreFocus();
        // The shell can focus the stage synchronously and again after the toggle click.
        container.addEventListener('focus', restoreFocus, state.options);
        queueMicrotask(() => window.setTimeout(() => container.removeEventListener('focus', restoreFocus), 0));
      }
      return {
        snapshot() {
          const focused = document.activeElement;
          const active = inputs.includes(focused) ? focused : lastInput;
          return {
            values: inputs.map(input => input.value),
            activeField: inputs.indexOf(active),
            start: active && active.selectionStart,
            end: active && active.selectionEnd,
            direction: active && active.selectionDirection,
            attempted,
            done
          };
        },
        physical(event) {
          if (event.key !== 'Enter' || !inputs.includes(event.target)) return;
          event.preventDefault();
          if (!event.repeat) enter(event.target);
        },
        virtual(key) {
          if (key === 'Shift') {
            state.activity();
            return;
          }
          if (!lastInput) {
            state.nudge();
            return;
          }
          if (key === 'Enter') {
            enter(lastInput);
            return;
          }
          const start = lastInput.selectionStart;
          const end = lastInput.selectionEnd;
          const backspace = key === 'Backspace';
          const from = backspace && start === end ? Math.max(0, start - 1) : start;
          lastInput.setRangeText(backspace ? '' : key, from, end, 'end');
          lastInput.focus();
          typed();
        }
      };
    });
  }

  app.KeyboardLevels = [
    {
      title: tr('Find the letters', 'Encuentre las letras', 'اعثر على الحروف'),
      subtitle: tr('Type five words.', 'Escriba cinco palabras.', 'اكتب خمس كلمات.'),
      recap: tr('You typed five words by finding the letters on the keyboard.', 'Escribió cinco palabras al encontrar las letras en el teclado.', 'كتبت خمس كلمات بعد العثور على حروفها على لوحة المفاتيح.'),
      mount: (container, api) => drill(container, api, ['hi', 'sun', 'hola', 'tech', 'web'], 'words')
    },
    {
      title: tr('Spaces and new lines', 'Espacios y líneas nuevas', 'المسافات والأسطر الجديدة'),
      subtitle: tr('Use Space and Enter.', 'Use Space (espacio) y Enter (intro).', 'استخدم ⁦Space⁩ (المسافة) و⁦Enter⁩ (الإدخال).'),
      recap: tr('You used Space to separate words and Enter to start a new line.', 'Usó Space (espacio) para separar palabras y Enter (intro) para empezar una línea nueva.', 'استخدمت مفتاح ⁦Space⁩ (المسافة) للفصل بين الكلمات ومفتاح ⁦Enter⁩ (الإدخال) لبدء سطر جديد.'),
      mount: (container, api) => drill(container, api, ['hello world', 'good job'], 'lines')
    },
    {
      title: tr('Erase extra letters', 'Borre letras de más', 'احذف الحروف الزائدة'),
      subtitle: tr('Erase one extra letter at a time.', 'Borre una letra de más cada vez.', 'احذف حرفًا زائدًا في كل مرة.'),
      recap: tr('You used Backspace to erase extra letters.', 'Usó Backspace (borrar) para borrar las letras de más.', 'استخدمت مفتاح ⁦Backspace⁩ (الحذف للخلف) لحذف الحروف الزائدة.'),
      mount: (container, api) => drill(container, api, ['helloo', 'holaa', 'computerr'], 'repair')
    },
    {
      title: tr('Capital letters and @', 'Mayúsculas y arroba', 'الحروف الكبيرة والرمز @'),
      subtitle: tr('Type capital letters and @ with Shift.', 'Escriba mayúsculas y @ con la tecla Shift.', 'اكتب الحروف الكبيرة والرمز @ باستخدام مفتاح ⁦Shift⁩ (شيفت).'),
      recap: tr('You used Shift to type capital letters and the @ symbol.', 'Usó la tecla Shift para escribir letras mayúsculas y el símbolo @.', 'استخدمت مفتاح ⁦Shift⁩ (شيفت) لكتابة الحروف الكبيرة والرمز @.'),
      mount: (container, api) => drill(container, api, ['Holyoke', '@', 'Hi@'], 'shift')
    },
    {
      title: tr('Practice form', 'Formulario de práctica', 'نموذج للتدريب'),
      subtitle: tr('Use the mouse and keyboard to fill out a form.', 'Use el mouse y el teclado para llenar un formulario.', 'استخدم الفأرة ولوحة المفاتيح لملء النموذج.'),
      recap: tr('You entered a name and practice email address and submitted a form.', 'Escribió un nombre y una dirección de práctica y envió un formulario.', 'كتبت اسمًا وعنوان بريد إلكتروني للتدريب وأرسلت النموذج.'),
      mount: graduation
    }
  ].map((level, index) => ({
    id: 'kb-' + (index + 1),
    track: 'keyboard',
    number: index + 1,
    icon: 'kb-' + (index + 1),
    ...level
  }));
}());
