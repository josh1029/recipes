const pick = { meal: 'All', tag: 'All' };
const cards = [...document.querySelectorAll('.card')];
const buttons = [...document.querySelectorAll('button[data-key]')];
const search = document.getElementById('search');
function update() {
  const q = search.value.trim().toLowerCase();
  let n = 0;
  for (const c of cards) {
    const show = (pick.meal === 'All' || c.dataset.meal === pick.meal)
      && (pick.tag === 'All' || c.dataset.tags.split('|').includes(pick.tag))
      && c.textContent.toLowerCase().replace(/’/g, "'").includes(q.replace(/’/g, "'"));
    c.hidden = !show;
    if (show) n++;
  }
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
