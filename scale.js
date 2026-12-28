// Recipe size: cuts or grows the amounts marked by build.py, on the page and in cook mode.
(() => {
  const box = document.getElementById('scale');
  if (!box) return;
  const FRAC = { '⅛': 1 / 8, '¼': 1 / 4, '⅓': 1 / 3, '⅜': 3 / 8, '½': 1 / 2, '⅝': 5 / 8, '⅔': 2 / 3, '¾': 3 / 4, '⅞': 7 / 8 };
  const CUPS = [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4];
  // Words that follow an amount: [one, more than one]. Add new ones here; check.py says when one is missing.
  const WORDS = `cup cups|tablespoon tablespoons|teaspoon teaspoons|stick sticks|lb lb|oz oz|can cans|box boxes|bag bags|bottle bottles|package packages|packet packets|canister canisters
    |jar jars|bunch bunches|head heads|bulb bulbs|clove cloves|stalk stalks|slice slices|piece pieces|crack cracks|pinch pinches|dash dashes|squeeze squeezes|yolk yolks|egg eggs|onion onions
    |potato potatoes|carrot carrots|tomato tomatoes|pepper peppers|banana bananas|apple apples|lemon lemons|lime limes|breast breasts|thigh thighs|leaf leaves|chile chiles|bar bars|Oreo Oreos
    |loaf loaves|cookie cookies|meatball meatballs`.split('|').map((w) => w.trim().split(' '));
  const near = (a, b) => Math.abs(a - b) < 0.01;
  const read = (t) => t.split(' ').reduce((sum, p) => sum + (FRAC[p] || Number(p)), 0);
  const write = (n) => {
    const whole = Math.floor(n + 0.01), rest = n - whole;
    if (near(rest, 0)) return String(whole);
    const f = Object.keys(FRAC).find((k) => near(FRAC[k], rest));
    return f ? (whole ? whole + ' ' : '') + f : String(Math.round(n * 100) / 100);
  };
  const say = (n, unit) => write(n) + ' ' + unit + (n > 1.01 ? 's' : '');
  const both = (a, b) => [a, b].filter(Boolean).join(' + ');
  // Keeps to measures people own: ⅜ cup becomes ¼ cup + 2 tablespoons.
  const spoons = (t) => {
    if (t >= 3.99 && near(t % 4, 0)) return say(t / 16, 'cup');
    if (t >= 8) { const c = Math.floor(t / 4) * 4; return both(say(c / 16, 'cup'), say(t - c, 'tablespoon')); }
    if (t < 0.99) return say(t * 3, 'teaspoon');
    if (near((t * 2) % 1, 0) || near((t * 2) % 1, 1)) return say(t, 'tablespoon');
    return both(say(Math.floor(t), 'tablespoon'), say((t % 1) * 3, 'teaspoon'));
  };
  const big = (n, unit, size) => {
    const whole = Math.floor(n + 0.01);
    const part = [...CUPS].reverse().find((c) => { const left = (n - whole - c) * size; return left > -0.01 && near(left, Math.round(left)); });
    if (part === undefined) return spoons(n * size);
    const left = Math.round((n - whole - part) * size);
    return both(whole + part ? say(whole + part, unit) : '', left ? say(left, 'tablespoon') : '');
  };
  const measure = (n, unit) => unit === 'cup' ? big(n, 'cup', 16) : unit === 'stick' ? big(n, 'stick', 8)
    : unit === 'tablespoon' ? spoons(n) : n >= 2.99 && near(n % 1.5, 0) ? spoons(n / 3) : say(n, 'teaspoon');
  const noun = (rest, many) => {
    const size = rest.match(/^ \([^)]*\)/), from = size ? size[0].length : 0;
    const end = rest.slice(from).search(/[,({]/), stop = end < 0 ? rest.length : from + end;
    let found = false;
    const text = rest.slice(from, stop).replace(/[A-Za-z]+/g, (w) => {
      const pair = !found && WORDS.find((p) => p.includes(w));
      if (!pair) return w;
      found = true;
      return pair[many ? 1 : 0];
    });
    return { text: rest.slice(0, from) + text + rest.slice(stop), found };
  };
  const resize = (raw, by) => {
    let out = '', rest = raw, known = true;
    for (let m; (m = rest.match(/\{([^|}]*)(?:\|([^}]*))?\}/)); ) {
      out += rest.slice(0, m.index); rest = rest.slice(m.index + m[0].length);
      if (m[2] !== undefined) { out += m[2]; continue; }
      const sizes = m[1].split(' to ').map((t) => read(t) * by), unit = rest.match(/^ (cup|tablespoon|teaspoon|stick)s?\b/);
      if (unit && sizes.length === 1) { out += measure(sizes[0], unit[1]); rest = rest.slice(unit[0].length); continue; }
      const next = noun(rest, sizes[sizes.length - 1] > 1.01);
      out += sizes.map(write).join(' to '); rest = next.text; known = known && next.found;
    }
    return { text: out + rest, known };
  };
  const KEY = 'size:' + location.pathname, pick = document.getElementById('size');
  const show = (by) => {
    for (const n of document.querySelectorAll('[data-scale]')) {
      if (n.dataset.one === undefined) n.dataset.one = n.textContent;
      n.textContent = by === 1 ? n.dataset.one : resize(n.dataset.scale, by).text;
    }
    pick.value = String(by);
    for (const n of document.querySelectorAll('[data-size]')) n.textContent = by === 1 ? '' : pick.selectedOptions[0].textContent;
    document.getElementById('scale-note').hidden = by === 1;
  };
  pick.addEventListener('change', () => {
    const by = Number(pick.value);
    show(by);
    try { if (by === 1) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify({ by, at: Date.now() })); } catch {}
  });
  // Like checkmarks, the size lasts 12 hours, so a page that reloads mid-recipe keeps its amounts.
  let by = 1;
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.at > Date.now() - 432e5 && [...pick.options].some((o) => Number(o.value) === d.by)) by = d.by; } catch {}
  box.hidden = false;
  show(by);
  window.resizeAmounts = resize; // for check.py
})();
