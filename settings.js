// Last Service · load after #menu. The game reads Prefs and owns all playback and input.
(() => {
  'use strict';

  const storageKey = 'last-service.settings.v1';
  const ranges = {
    sens:      [4, 40, 1],
    adsSens:   [.2, 1, .01],
    smoothing: [0, 80, 1],
    bob:       [0, 1, .01],
    fov:       [50, 88, 1],
    master:    [0, 1, .01],
    music:     [0, 1, .01],
    rain:      [0, 1, .01],
    effects:   [0, 1, .01]
  };
  const choices = {
    detail: [['1', 'Rich'], ['0', 'Light']],
    scale:  [['1', '100%'], ['.8', '80%'], ['.65', '65%']],
    limit:  [['0', 'Display'], ['60', '60'], ['120', '120']],
    gore:   [['full', 'Full'], ['blood', 'Blood only'], ['off', 'Off']]
  };
  const defaults = {
    sens: 16, adsSens: .62, smoothing: 20, invert: false, toggleAim: false,
    master: 1, music: .7, rain: .72, effects: 1,
    fov: 65, bob: 1, detail: '1', scale: '1', limit: '0', gore: 'full'
  };
  const actions = {
    KeyW: 'Move forward', KeyS: 'Move backward', KeyA: 'Strafe left', KeyD: 'Strafe right',
    ShiftLeft: 'Sprint', KeyC: 'Crouch / slide', Space: 'Fire',
    KeyR: 'Reload', KeyB: 'Board up', KeyE: 'Interact', KeyF: 'Flashlight',
    KeyP: 'Pause', KeyV: 'Performance stats'
  };
  const codes = Object.keys(actions);
  const defaultKeys = Object.fromEntries(codes.map(code => [code, code]));
  const keyNames = {
    ShiftLeft: 'L Shift', ShiftRight: 'R Shift', ControlLeft: 'L Ctrl', ControlRight: 'R Ctrl',
    AltLeft: 'L Alt', AltRight: 'R Alt', Backquote: '`', Minus: '−', Equal: '=',
    BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'",
    Comma: ',', Period: '.', Slash: '/', CapsLock: 'Caps Lock', PageUp: 'Page Up', PageDown: 'Page Down'
  };
  function keyLabel(code) {
    return keyNames[code] || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
  }

  // Tab opens the map. Number keys 1–6 are reserved for purchases.
  function bindable(code) {
    return typeof code === 'string' && (Object.hasOwn(keyNames, code) ||
      /^(Key[A-Z]|Digit[0789]|Space|Backspace|Delete|Insert|Home|End|F[1-9]|F1[0-2]|Numpad[0-9]|Numpad(Add|Subtract|Multiply|Divide|Decimal))$/.test(code));
  }

  let values = { ...defaults };
  let keys = { ...defaultKeys };
  let canSave = true;
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey));
  } catch (error) {
    canSave = error instanceof SyntaxError; // A new save can replace malformed JSON.
  }
  for (const key of Object.keys(defaults)) {
    const value = saved?.values?.[key];
    if (ranges[key]) {
      const [min, max, step] = ranges[key];
      if (Number.isFinite(value) && value >= min && value <= max) {
        values[key] = Number((Math.round(value / step) * step).toFixed(2));
      }
    } else if (choices[key] ? choices[key].some(([id]) => id === value) : typeof value === 'boolean') {
      values[key] = value;
    }
  }
  // Keep valid pre-06 bindings, even if C was already in use or a key is now reserved.
  const used = new Set();
  const missing = [];
  for (const action of codes) {
    const code = saved?.keys?.[action];
    if (bindable(code) && !used.has(code)) {
      keys[action] = code;
      used.add(code);
    } else {
      missing.push(action);
    }
  }
  const spare = codes.filter(code => !used.has(code) && !missing.includes(code));
  for (const action of missing) {
    if (used.has(action)) keys[action] = spare.shift();
  }

  const dialog = document.createElement('dialog');
  window.Prefs = Object.freeze({
    get: key => values[key],
    code: code => keys[code] ?? code,
    label: code => keyLabel(keys[code] ?? code),
    active: () => dialog.open
  });

  const icons = {
    settings: '<path d="M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2"/><circle cx="13" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
    bus: '<rect x="4" y="2" width="16" height="18" rx="3"/><path d="M4 6h16M4 14h16M7 17h1m8 0h1M7 20v2m10-2v2M2 8v3m20-3v3"/>',
    mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
    audio: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
    graphics: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M12 18v3m-4 0h8"/>',
    controls: '<rect x="1.5" y="5" width="21" height="14" rx="2"/><path d="M5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15h8"/>',
    close: '<path d="M5 5l14 14M5 19 19 5"/>',
    reset: '<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>',
    check: '<path d="M4 12l5 5 11-11"/>'
  };
  const icon = name => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${icons[name]}</svg>`;

  // All templates use static copy. Stored values and key labels are applied as DOM properties.
  const group = title => `<h3>${title}</h3>`;
  function row(key, title, hint) {
    const description = hint ? `<span class="ls-hint" id="ls-hint-${key}">${hint}</span>` : '';
    const describedBy = hint ? `aria-describedby="ls-hint-${key}"` : '';
    const label = `<label for="ls-${key}">${title}</label>${description}`;
    let control;
    if (ranges[key]) {
      const [min, max, step] = ranges[key];
      control = `<div class="ls-range">
        <input type="range" id="ls-${key}" data-pref="${key}" min="${min}" max="${max}" step="${step}" ${describedBy}>
        <span class="ls-value" aria-hidden="true"></span></div>`;
    } else {
      control = `<input type="checkbox" role="switch" id="ls-${key}" data-pref="${key}" ${describedBy}>`;
    }
    return `<div class="ls-row"><div>${label}</div>${control}</div>`;
  }
  function options(key, title) {
    return `<div class="ls-row"><span id="ls-title-${key}">${title}</span>
      <div class="ls-options" role="radiogroup" aria-labelledby="ls-title-${key}">
        ${choices[key].map(([id, label]) => `<label>
          <input type="radio" name="ls-${key}" data-pref="${key}" value="${id}"><span>${label}</span>
        </label>`).join('')}
      </div></div>`;
  }
  function bindings(list) {
    return `<div>${list.map(code => `<div class="ls-binding">${actions[code]}
      <button type="button" data-bind="${code}" aria-describedby="ls-bind-help"></button></div>`).join('')}</div>`;
  }

  const panels = {
    Mouse: [
      group('Look'),
      row('sens', 'Sensitivity', 'Turning speed when looking around.'),
      row('smoothing', 'Mouse smoothing', 'Higher values soften sudden movements.'),
      row('invert', 'Invert vertical look', 'Move the mouse up to look down.'),
      group('Aiming'),
      row('adsSens', 'Aim sensitivity', 'Percentage of look speed while aiming.'),
      row('toggleAim', 'Toggle aim', 'Click the right mouse button instead of holding it.')
    ].join(''),
    Audio: [
      group('Volume'),
      row('master', 'Master volume', 'Overall level for all game audio.'),
      row('music', 'Ambience', 'Quiet horror textures in the background.'),
      row('rain', 'Rain', 'Rainfall and splashes.'),
      row('effects', 'Sound effects', 'Weapons, enemies and interactions.')
    ].join(''),
    Graphics: [
      group('Camera'),
      row('fov', 'Field of view', 'Vertical viewing angle.'),
      row('bob', 'Head bob', 'Camera movement while walking.'),
      group('Rendering'),
      options('detail', 'Rain detail'),
      options('scale', 'Render scale'),
      options('limit', 'Frame limit (FPS)'),
      options('gore', 'Gore')
    ].join(''),
    Controls: `
      ${group('Keyboard')}
      <div id="ls-bind-help" role="status"></div>
      <div class="ls-bindings">${bindings(codes.slice(0, 6))}${bindings(codes.slice(6))}</div>
      ${group('Fixed controls')}
      <div class="ls-bindings">
        <div><div class="ls-binding">Map (hold) <kbd>Tab</kbd></div>
          <div class="ls-binding">Purchases <kbd>1–6</kbd></div></div>
        <div><div class="ls-binding">Fire <kbd>LMB</kbd></div>
          <div class="ls-binding">Aim <kbd>RMB</kbd></div></div>
      </div>`
  };
  const tabs = Object.keys(panels);
  dialog.id = 'ls-settings';
  dialog.setAttribute('aria-labelledby', 'ls-title');
  dialog.innerHTML = `
    <div class="ls-head">
      <span class="ls-sign">${icon('bus')}</span>
      <div><div class="ls-depot">N03 &nbsp;/&nbsp; Depot 03</div><h2 id="ls-title">Settings</h2></div>
      <svg class="ls-map" aria-hidden="true" viewBox="0 0 340 100" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M0 84h64l52-52h118l40-40M46 108l69-69h51l32 32h88l62-62M120 106l62-62h53l48-48"/>
        <path d="M37 -6l72 72h99l48-48h90M248 106l-32-32V-6" opacity=".4"/>
        <g fill="#152229" stroke-width="3"><circle cx="87" cy="61" r="5"/><circle cx="152" cy="32" r="5"/>
          <circle cx="216" cy="71" r="6"/><circle cx="251" cy="15" r="5"/><circle cx="297" cy="60" r="4"/></g>
      </svg>
      <button type="button" class="ls-close" aria-label="Close settings">${icon('close')}</button>
    </div>
    <div role="tablist" aria-label="Settings categories">
      ${tabs.map(name => `<button type="button" role="tab" id="ls-tab-${name}" aria-controls="ls-panel-${name}">
        ${icon(name.toLowerCase())}${name}</button>`).join('')}
    </div>
    ${tabs.map(name => `<div role="tabpanel" id="ls-panel-${name}" aria-labelledby="ls-tab-${name}">${panels[name]}</div>`).join('')}
    <div class="ls-foot">
      <button type="button" class="ls-reset">${icon('reset')}Reset defaults</button>
      <span id="ls-save" role="status"></span>
      <button type="button" class="ls-primary ls-done">Done <kbd>Esc</kbd></button>
    </div>
    <dialog id="ls-confirm" aria-labelledby="ls-question" aria-describedby="ls-warning">
      <h2 id="ls-question">Reset all settings?</h2>
      <p id="ls-warning">This restores the defaults for every tab, including your key bindings.</p>
      <div><button type="button" class="ls-cancel" autofocus>Cancel</button>
      <button type="button" class="ls-primary">Reset all</button></div>
    </dialog>`;
  document.body.append(dialog);

  const find = selector => dialog.querySelector(selector);
  const confirmReset = find('#ls-confirm');
  const tabButtons = Array.from(dialog.querySelectorAll('[role=tab]'));
  const help = find('#ls-bind-help');
  const saveStatus = find('#ls-save');
  const bindHint = 'Select a key to reassign it. Choosing a key in use swaps the two bindings.';
  let listening = null;

  function showStorage() {
    saveStatus.innerHTML = canSave ? icon('check') + 'Saved locally' : 'Session only';
    saveStatus.title = canSave ? '' : 'Storage unavailable. Changes will be lost on reload.';
  }

  function save() {
    const wasSaving = canSave;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ values, keys }));
      canSave = true;
    } catch {
      canSave = false;
    }
    if (wasSaving !== canSave) showStorage();
    if (typeof window.onSettingsChange === 'function') window.onSettingsChange();
  }

  function display(key, value) {
    if (key === 'fov') return value + '°';
    if (key === 'smoothing') return value + ' ms';
    if (key === 'sens') return String(value);
    return Math.round(value * 100) + '%';
  }

  function paint(input) {
    const key = input.dataset.pref;
    const value = values[key];
    if (input.type === 'range') {
      input.value = value;
      input.style.setProperty('--fill', (value - input.min) * 100 / (input.max - input.min) + '%');
      input.setAttribute('aria-valuetext', display(key, value));
      input.nextElementSibling.textContent = display(key, value);
    } else {
      input.checked = input.type === 'radio' ? input.value === value : value;
    }
  }

  function refresh() {
    dialog.querySelectorAll('[data-pref]').forEach(paint);
    showBindings();
  }

  dialog.addEventListener('input', event => {
    const input = event.target;
    const key = input.dataset.pref;
    if (!key) return;
    const value = input.type === 'range' ? input.valueAsNumber :
      input.type === 'checkbox' ? input.checked : input.value;
    if (value === values[key]) return;
    values[key] = value;
    paint(input);
    save();
  });

  function showBindings(message = bindHint) {
    help.textContent = message;
    for (const hint of document.querySelectorAll('#menu [data-key]')) {
      const key = keys[hint.dataset.key];
      hint.textContent = key === 'ShiftLeft' ? 'Shift' : keyLabel(key);
    }
    for (const button of dialog.querySelectorAll('[data-bind]')) {
      const code = button.dataset.bind;
      const pending = button === listening;
      button.textContent = pending ? 'Press key…' : keyLabel(keys[code]);
      button.setAttribute('aria-label', actions[code] + ', ' + button.textContent);
      button.setAttribute('aria-pressed', pending);
    }
  }

  function stopListening() {
    if (!listening) return;
    listening = null;
    showBindings();
  }
  for (const button of dialog.querySelectorAll('[data-bind]')) {
    button.addEventListener('click', () => {
      if (button === listening) return stopListening();
      listening = button;
      button.focus();
      showBindings(`Press a key for ${actions[button.dataset.bind]}. Escape cancels.`);
    });
    button.addEventListener('blur', stopListening);
  }

  function assign(code) {
    if (/^Digit[1-6]$/.test(code)) {
      showBindings('Keys 1–6 are reserved for purchases. Choose another key or press Escape.');
      return;
    }
    if (!bindable(code)) {
      showBindings(`${keyLabel(code || 'This key')} is unavailable. Try another key or press Escape to cancel.`);
      return;
    }
    const action = listening.dataset.bind;
    const previous = keys[action];
    if (code === previous) return stopListening();
    const other = codes.find(id => keys[id] === code);
    if (other) keys[other] = previous;
    keys[action] = code;
    listening = null;
    let message = `${actions[action]} → ${keyLabel(code)}`;
    if (other) message += ` · ${actions[other]} → ${keyLabel(previous)}`;
    showBindings(message);
    save();
  }

  function selectTab(index) {
    stopListening();
    tabButtons.forEach((button, i) => {
      const selected = i === index;
      button.tabIndex = selected ? 0 : -1;
      button.setAttribute('aria-selected', selected);
      find('#' + button.getAttribute('aria-controls')).hidden = !selected;
    });
  }
  tabButtons.forEach((button, index) => {
    button.addEventListener('click', () => selectTab(index));
    button.addEventListener('keydown', event => {
      const count = tabButtons.length;
      const next = { ArrowLeft: (index + count - 1) % count, ArrowRight: (index + 1) % count,
        Home: 0, End: count - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      selectTab(next);
      tabButtons[next].focus();
    });
  });

  const launcher = document.createElement('button');
  launcher.id = 'ls-launch';
  launcher.type = 'button';
  launcher.innerHTML = icon('settings') + 'Settings';
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-controls', dialog.id);
  const start = document.querySelector('main #start');
  start.parentElement.classList.add('ls-menu-actions');
  start.after(launcher);

  // The game supplies a fresh shortcut string after a rebind. Lay it out on demand.
  const tips = document.getElementById('tips');
  const more = tips.closest('details');
  if (more) {
    more.addEventListener('toggle', () => {
      if (!more.open || tips.childElementCount) return;
      const rows = tips.textContent.split(/ {4}\/ {4}/).map(line => line.split(/ {2}/));
      if (!rows.every(row => row.length === 2)) return;
      tips.replaceChildren(...rows.map(([key, action]) => {
        const item = document.createElement('div');
        const cap = document.createElement('kbd');
        cap.textContent = key;
        item.append(action, cap);
        return item;
      }));
    });
    more.addEventListener('focusout', event => {
      if (!more.contains(event.relatedTarget)) more.open = false;
    });
    more.addEventListener('keydown', event => {
      if (event.key === 'Escape') more.open = false;
    });
  }

  const closeButton = find('.ls-close');
  const done = find('.ls-done');
  const cancel = find('.ls-cancel');
  const resetAll = find('#ls-confirm .ls-primary');
  launcher.addEventListener('click', () => {
    showBindings();
    dialog.showModal();
    find('[aria-selected=true]').focus();
  });
  closeButton.onclick = done.onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    stopListening();
    launcher.focus({ preventScroll: true });
  });
  find('.ls-reset').onclick = () => confirmReset.showModal();
  cancel.onclick = () => confirmReset.close();
  resetAll.onclick = () => {
    values = { ...defaults };
    keys = { ...defaultKeys };
    refresh();
    confirmReset.close();
    save();
  };

  // Keep gameplay shortcuts out of the modal. Escape normally uses native dialog dismissal.
  dialog.addEventListener('keydown', event => {
    event.stopPropagation();
    if (listening) {
      if (event.key === 'Tab') {
        stopListening();
      } else {
        event.preventDefault();
        if (event.repeat) return;
        if (event.key === 'Escape') stopListening();
        else assign(event.code);
        return;
      }
    }
    if (event.key === 'Tab') {
      const first = confirmReset.open ? cancel : closeButton;
      const last = confirmReset.open ? resetAll : done;
      if (event.target === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
  });
  dialog.addEventListener('keyup', event => event.stopPropagation());
  selectTab(0);
  refresh();
  showStorage();
})();
