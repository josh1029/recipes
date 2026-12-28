(() => {
  const btn = document.getElementById('cook');
  if (!btn || !window.HTMLDialogElement) return;
  btn.hidden = false;
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  // Timers: up to an hour counts down with a chime; longer cooks show when the food will be ready.
  const KEY = 'timers:' + location.pathname;
  let timers = [], tray, ticking, sound;
  try { timers = (JSON.parse(localStorage.getItem(KEY)) || []).filter((t) => t.end > Date.now() - 36e5); } catch { timers = []; }
  // Checkmarks last 12 hours, so a page that reloads mid-recipe picks up where it was.
  const DONE = 'checks:' + location.pathname;
  let done = { at: 0, marks: [], way: '' };
  try { const d = JSON.parse(localStorage.getItem(DONE)); if (d && d.at > Date.now() - 432e5) done = d; } catch {}
  const keep = () => { done.at = Date.now(); try { localStorage.setItem(DONE, JSON.stringify(done)); } catch {} btnText(); };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(timers.map(({ name, end, long }) => ({ name, end, long })))); } catch {} };
  const clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const left = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60);
    return (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0');
  };
  const wake = () => {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      sound = sound || new (window.AudioContext || window.webkitAudioContext)();
      sound.resume();
    } catch {}
  };
  const chime = () => {
    if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
    if (!sound) return;
    [880, 1109, 1319].forEach((hz, i) => {
      const at = sound.currentTime + i * 0.18, tone = sound.createOscillator(), vol = sound.createGain();
      tone.frequency.value = hz; vol.gain.setValueAtTime(0.0001, at);
      vol.gain.exponentialRampToValueAtTime(0.5, at + 0.02); vol.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
      tone.connect(vol).connect(sound.destination); tone.start(at); tone.stop(at + 0.55);
    });
  };
  const btnText = () => { btn.textContent = timers.length ? 'Back to cook mode (timer on)' : done.marks.length ? 'Back to cook mode' : 'Start cook mode'; };
  const tick = () => {
    const now = Date.now();
    let ringing = false;
    for (const t of timers) {
      const over = now >= t.end;
      if (over) ringing = true;
      if (over !== t.over) {
        t.over = over;
        t.row.classList.toggle('over', over);
        t.when.setAttribute('role', over ? 'alert' : 'timer');
        t.stop.textContent = over ? 'Stop' : 'Cancel';
        if (over && !dialog.open) open();
      }
      t.when.textContent = over ? 'Time’s up!' : t.long ? 'Ready around ' + clock(t.end) : left(t.end - now);
    }
    if (ringing && now - (tick.last || 0) > 1900) { tick.last = now; chime(); }
  };
  const drop = (t) => { t.row.remove(); timers = timers.filter((x) => x !== t); changed(); };
  const changed = () => {
    save(); btnText(); tray.hidden = !timers.length;
    clearInterval(ticking); ticking = timers.length ? setInterval(tick, 250) : null;
    if (timers.length) tick(); else if (!dialog.open && lock) { lock.release(); lock = null; }
  };
  const addRow = (t) => {
    t.row = make('div', 'timer'); t.when = make('strong');
    const words = make('div'); words.append(make('span', '', t.name), t.when);
    if (t.long) words.append(make('small', '', 'Set an alarm on your phone too'));
    const more = make('button', '', '+2 min'); t.stop = make('button', '', 'Cancel');
    more.type = t.stop.type = 'button';
    more.setAttribute('aria-label', 'Add 2 minutes to ' + t.name); 
    more.addEventListener('click', () => { t.end = Math.max(t.end, Date.now()) + 12e4; t.long = false; wake(); save(); tick(); });
    more.hidden = t.long;
    t.stop.addEventListener('click', () => drop(t));
    t.row.append(words, more, t.stop); tray.append(t.row);
  };
  const addTimes = (item, li) => {
    const main = [...li.childNodes].filter((n) => !(n.classList && n.classList.contains('tip'))).map((n) => n.textContent).join('');
    const row = make('div', 'times');
    for (const m of main.matchAll(/(?:on (high|low) for )?(\d+)(?: to (\d+))? (second|minute|hour)s?/g)) {
      const secs = m[2] * { second: 1, minute: 60, hour: 3600 }[m[4]], long = secs > 3600;
      const size = m[2] + ({ second: ' sec', minute: ' min', hour: ' hr' })[m[4]] + (m[1] ? ' on ' + m[1] : '');
      const b = make('button', 'time-btn', long ? 'Start ' + size : 'Start ' + size + ' timer');
      b.type = 'button';
      b.addEventListener('click', () => {
        wake(); const t = { name: size, end: Date.now() + secs * 1000, long };
        timers.push(t); addRow(t); changed();
      });
      row.append(b);
    }
    if (row.children.length) item.append(row);
  };
  // A checkmark belongs to the original words, so it stays put when the recipe size changes.
  const words = (li) => { const n = li.cloneNode(true); for (const s of n.querySelectorAll('[data-one]')) s.textContent = s.dataset.one; return n.textContent; };
  const checks = (list, part) => {
    const out = make(list.tagName, 'checks');
    for (const li of list.children) {
      const item = make('li'), label = make('label'), box = make('input'), text = make('span');
      box.type = 'checkbox';
      const mark = part + ': ' + words(li);
      box.checked = done.marks.includes(mark);
      box.addEventListener('change', () => {
        done.marks = done.marks.filter((m) => m !== mark); if (box.checked) done.marks.push(mark);
        clear.hidden = !done.marks.length; keep();
      });
      text.append(...[...li.childNodes].map((n) => n.cloneNode(true)));
      label.append(box, text); item.append(label);
      if (list.tagName === 'OL') addTimes(item, li);
      out.append(item);
    }
    return out;
  };
  let dialog, status, clear, lock = null;
  const keepOn = async () => {
    try {
      lock = await navigator.wakeLock.request('screen');
      if (!dialog.open && !timers.length) { lock.release(); return; }
      status.textContent = 'Your screen will stay on';
      lock.addEventListener('release', () => { if (dialog.open) status.textContent = 'Your screen may turn off'; });
    } catch { status.textContent = 'Your screen may turn off'; }
  };
  const build = () => {
    dialog = make('dialog', 'cook');
    const title = document.querySelector('h1').textContent;
    dialog.setAttribute('aria-label', 'Cook mode: ' + title);
    const bar = make('div', 'cook-bar'), names = make('div'), exit = make('button', '', 'Exit');
    status = make('p'); status.setAttribute('role', 'status');
    names.append(make('h2', '', title), status);
    exit.type = 'button'; exit.addEventListener('click', () => dialog.close());
    bar.append(names, exit);
    const body = make('div', 'cook-body');
    clear = make('button', 'clear', 'Clear checkmarks'); clear.type = 'button'; clear.hidden = !done.marks.length;
    clear.addEventListener('click', () => {
      for (const b of dialog.querySelectorAll('.checks input')) b.checked = false;
      done.marks = []; keep(); clear.hidden = true; ing.open = true; dialog.scrollTo(0, 0); exit.focus();
    });
    const ing = make('details'); ing.open = true; const sum = make('summary', '', 'Ingredients'), size = make('span', 'size', document.querySelector('#size option:checked:not([value="1"])')?.textContent);
    size.dataset.size = ''; sum.append(size); ing.append(sum);
    for (const n of document.querySelector('.ing').children) {
      if (n.tagName === 'UL') ing.append(checks(n, 'Ingredients')); else if (n.tagName === 'H3') ing.append(make('h4', '', n.textContent));
    }
    body.append(ing);
    const tags = btn.dataset.tags.split('|');
    const parts = [...document.querySelectorAll('.part')].map((p) => {
      const box = make('div', 'part'); box.dataset.name = p.dataset.name;
      for (const n of p.children) box.append(n.tagName === 'OL' ? checks(n, p.dataset.name) : n.cloneNode(true));
      return box;
    });
    const ways = parts.filter((p) => tags.includes(p.dataset.name));
    if (ways.length > 1) {
      const row = make('div', 'row'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Cooking method');
      const show = (name) => {
        for (const w of ways) w.hidden = w.dataset.name !== name;
        for (const b of row.children) b.setAttribute('aria-pressed', String(b.textContent === name));
      };
      for (const w of ways) { const b = make('button', '', w.dataset.name); b.type = 'button'; b.addEventListener('click', () => { show(b.textContent); done.way = b.textContent; keep(); }); row.append(b); }
      body.append(row); show(ways.some((w) => w.dataset.name === done.way) ? done.way : ways[0].dataset.name);
    }
    body.append(...parts);
    for (const note of document.querySelectorAll('.note')) body.append(note.cloneNode(true));
    body.append(clear);
    tray = make('div', 'tray'); tray.hidden = true;
    const top = make('div', 'cook-top'); top.append(bar, tray);
    dialog.append(top, body); document.body.append(dialog);
    dialog.addEventListener('close', () => { document.documentElement.style.overflow = ''; if (lock && !timers.length) { lock.release(); lock = null; } });
    document.addEventListener('visibilitychange', () => { if ((dialog.open || timers.length) && document.visibilityState === 'visible') keepOn(); });
  };
  const open = () => {
    if (dialog.open) return;
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal(); keepOn();
  };
  const start = () => { if (!dialog) { build(); timers.forEach(addRow); changed(); } };
  btn.addEventListener('click', () => { start(); wake(); open(); });
  btnText();
  if (timers.length) start();
})();
