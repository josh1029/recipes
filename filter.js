const pick = { meal: 'All', tag: 'All' };
const cards = [...document.querySelectorAll('.card')];
const buttons = [...document.querySelectorAll('button[data-key]')];
const search = document.getElementById('search');
const grid = document.querySelector('.grid');
const plain = (t) => t.toLowerCase().replace(/’/g, "'");
for (const c of cards) {
  c.main = plain(c.querySelector('.body').innerText || c.textContent);
  c.all = c.main + ' ' + plain(c.dataset.ingredients);
}
// Every word has to match, in any order. "eggs" also finds "egg".
const has = (text, word) => text.includes(word) || (word.length > 3 && word.endsWith('s') && text.includes(word.slice(0, -1)));
function update() {
  const words = plain(search.value).split(/[\s,]+/).filter(Boolean);
  let n = 0;
  for (const c of cards) {
    const show = (pick.meal === 'All' || c.dataset.meal === pick.meal)
      && (pick.tag === 'All' || c.dataset.tags.split('|').includes(pick.tag))
      && words.every((w) => has(c.all, w));
    c.hidden = !show;
    if (show) n++;
  }
  // Recipes that match by name or description come before ones that only use it as an ingredient.
  const first = (c) => (words.every((w) => has(c.main, w)) ? 0 : 1);
  grid.append(...[...cards].sort((a, b) => first(a) - first(b)));
  document.getElementById('count').textContent = n + (n === 1 ? ' recipe' : ' recipes');
  document.getElementById('empty').hidden = n > 0;
}
for (const b of buttons) b.addEventListener('click', () => {
  pick[b.dataset.key] = b.dataset.value;
  for (const o of buttons) if (o.dataset.key === b.dataset.key) o.setAttribute('aria-pressed', String(o === b));
  update();
});
search.addEventListener('input', update);
update();
