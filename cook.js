(() => {
  const btn = document.getElementById('cook');
  if (!btn || !window.HTMLDialogElement) return;
  btn.hidden = false;
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const checks = (list) => {
    const out = make(list.tagName, 'checks');
    for (const li of list.children) {
      const item = make('li'), label = make('label'), box = make('input'), text = make('span');
      box.type = 'checkbox';
      text.append(...[...li.childNodes].map((n) => n.cloneNode(true)));
      label.append(box, text); item.append(label); out.append(item);
    }
    return out;
  };
  let dialog, status, lock = null;
  const keepOn = async () => {
    try {
      lock = await navigator.wakeLock.request('screen');
      if (!dialog.open) { lock.release(); return; }
      status.textContent = 'Your screen will stay on';
      lock.addEventListener('release', () => { if (dialog.open) status.textContent = 'Your screen may turn off'; });
    } catch { status.textContent = 'Your screen may turn off'; }
  };
  const build = () => {
    dialog = make('dialog', 'cook');
    const title = document.querySelector('h1').textContent;
    dialog.setAttribute('aria-label', 'Cook mode: ' + title);
    const bar = make('div', 'cook-bar'), names = make('div'), done = make('button', '', 'Exit');
    status = make('p'); status.setAttribute('role', 'status');
    names.append(make('h2', '', title), status);
    done.type = 'button'; done.addEventListener('click', () => dialog.close());
    bar.append(names, done);
    const body = make('div', 'cook-body');
    const ing = make('details'); ing.open = true; ing.append(make('summary', '', 'Ingredients'));
    for (const n of document.querySelector('.ing').children) {
      if (n.tagName === 'UL') ing.append(checks(n)); else if (n.tagName === 'H3') ing.append(make('h4', '', n.textContent));
    }
    body.append(ing);
    const tags = btn.dataset.tags.split('|');
    const parts = [...document.querySelectorAll('.part')].map((p) => {
      const box = make('div', 'part'); box.dataset.name = p.dataset.name;
      for (const n of p.children) box.append(n.tagName === 'OL' ? checks(n) : n.cloneNode(true));
      return box;
    });
    const ways = parts.filter((p) => tags.includes(p.dataset.name));
    if (ways.length > 1) {
      const row = make('div', 'row'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Cooking method');
      const show = (name) => {
        for (const w of ways) w.hidden = w.dataset.name !== name;
        for (const b of row.children) b.setAttribute('aria-pressed', String(b.textContent === name));
      };
      for (const w of ways) { const b = make('button', '', w.dataset.name); b.type = 'button'; b.addEventListener('click', () => show(b.textContent)); row.append(b); }
      body.append(row); show(ways[0].dataset.name);
    }
    body.append(...parts);
    const note = document.querySelector('.note'); if (note) body.append(note.cloneNode(true));
    dialog.append(bar, body); document.body.append(dialog);
    dialog.addEventListener('close', () => { document.documentElement.style.overflow = ''; if (lock) lock.release(); lock = null; });
    document.addEventListener('visibilitychange', () => { if (dialog.open && document.visibilityState === 'visible') keepOn(); });
  };
  btn.addEventListener('click', () => {
    if (!dialog) build();
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal(); keepOn();
  });
})();
