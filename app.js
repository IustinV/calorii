// ===== Calorii – jurnal alimentar (PWA, date salvate local pe telefon) =====

const STORE_KEY = 'calorii.v1';
const MEALS = [
  { id: 'breakfast', name: 'Mic dejun' },
  { id: 'lunch', name: 'Prânz' },
  { id: 'dinner', name: 'Cină' },
  { id: 'snack', name: 'Gustări' },
];
const NUTR = [
  { k: 'kcal', label: 'Calorii', short: 'kcal', unit: 'kcal' },
  { k: 'carbs', label: 'Carbohidrați', short: 'Carbo', unit: 'g' },
  { k: 'protein', label: 'Proteine', short: 'Prot', unit: 'g' },
  { k: 'fat', label: 'Grăsimi', short: 'Grăs', unit: 'g' },
];
const MACROS = NUTR.slice(1);
const DEFAULT_GOALS = { kcal: 2000, carbs: 250, protein: 120, fat: 65 };

// ---------- Stocare ----------
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY));
    if (d && typeof d === 'object') {
      return {
        settings: { goals: { ...DEFAULT_GOALS, ...(d.settings?.goals || {}) } },
        days: d.days || {},
        products: d.products || {},
      };
    }
  } catch (e) { console.warn('Date corupte, pornesc de la zero', e); }
  return { settings: { goals: { ...DEFAULT_GOALS } }, days: {}, products: {} };
}
let db = load();
function save() {
  // curăță zilele goale fără obiective proprii
  for (const [k, d] of Object.entries(db.days)) {
    if (!d.entries?.length && !d.goals) delete db.days[k];
  }
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
}
function getDay(key, create = false) {
  let d = db.days[key];
  if (!d && create) d = db.days[key] = { entries: [] };
  return d || { entries: [] };
}
function goalsFor(key) { return db.days[key]?.goals || db.settings.goals; }

// ---------- Utilitare ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
const shiftKey = (key, n) => { const d = dateOf(key); d.setDate(d.getDate() + n); return keyOf(d); };
const todayKey = () => keyOf(new Date());
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Citește un număr scris cu virgulă sau punct; gol -> null */
function num(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim().replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
const nf1 = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 });
const fmt = (k, v) => (k === 'kcal' ? nf0 : nf1).format(v || 0);
const inputVal = (v) => (v === null || v === undefined || v === '' ? '' : String(Math.round(v * 100) / 100).replace('.', ','));

/** Valori pentru o cantitate dată, direct proporțional cu valorile la 100 g */
function scale(per100, grams) {
  const out = {};
  for (const { k } of NUTR) out[k] = ((per100?.[k] || 0) * grams) / 100;
  return out;
}
function sum(entries) {
  const t = { kcal: 0, carbs: 0, protein: 0, fat: 0 };
  for (const e of entries) {
    const v = scale(e.per100, e.grams);
    for (const { k } of NUTR) t[k] += v[k];
  }
  return t;
}

function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------- Ecranul principal ----------
let current = todayKey();
const RING_C = 2 * Math.PI * 52;

function dateLabel(key) {
  const t = todayKey();
  if (key === t) return 'Azi';
  if (key === shiftKey(t, -1)) return 'Ieri';
  if (key === shiftKey(t, 1)) return 'Mâine';
  const s = dateOf(key).toLocaleDateString('ro-RO', { weekday: 'short', day: 'numeric', month: 'short', year: dateOf(key).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function render() {
  const day = getDay(current);
  const goals = goalsFor(current);
  const tot = sum(day.entries);

  $('#dateText').textContent = dateLabel(current) + (db.days[current]?.goals ? ' •' : '');
  $('#datePicker').value = current;

  // inel calorii
  const left = goals.kcal - tot.kcal;
  const pct = goals.kcal > 0 ? Math.min(tot.kcal / goals.kcal, 1) : 0;
  const ring = $('#ringFg');
  ring.style.strokeDasharray = RING_C;
  ring.style.strokeDashoffset = RING_C * (1 - pct);
  ring.classList.toggle('over', left < 0);
  $('#kcalLeft').textContent = fmt('kcal', Math.abs(left));
  $('#kcalLeft').classList.toggle('over', left < 0);
  $('#kcalLeftLabel').textContent = left < 0 ? 'kcal peste' : 'kcal rămase';
  $('#kcalEaten').textContent = fmt('kcal', tot.kcal);
  $('#kcalGoal').textContent = fmt('kcal', goals.kcal);

  $('#macroBars').innerHTML = MACROS.map(({ k, label }) => {
    const g = goals[k] || 0;
    const p = g > 0 ? Math.min((tot[k] / g) * 100, 100) : 0;
    const over = g > 0 && tot[k] > g * 1.0001;
    return `<div class="macro">
      <div class="macro-top"><span>${label}</span><span>${fmt(k, tot[k])} / ${fmt(k, g)} g</span></div>
      <div class="bar"><i class="${over ? 'over' : ''}" style="width:${p}%;background:var(--${k})"></i></div>
    </div>`;
  }).join('');

  // mese
  $('#meals').innerHTML = MEALS.map((m) => {
    const list = day.entries.filter((e) => e.meal === m.id);
    const mt = sum(list);
    return `<section class="card meal">
      <div class="meal-head">
        <h3>${m.name}</h3>
        <span class="meal-kcal">${list.length ? fmt('kcal', mt.kcal) + ' kcal' : ''}</span>
        <button class="add-mini" data-add="${m.id}" aria-label="Adaugă la ${m.name}">+</button>
      </div>
      ${list.length ? list.map(entryRow).join('') : ''}
    </section>`;
  }).join('') + weekCard();
}

function entryRow(e) {
  const v = scale(e.per100, e.grams);
  return `<button class="entry" data-entry="${e.id}">
    <div class="entry-main">
      <div class="entry-name">${esc(e.name)}</div>
      <div class="entry-sub">${fmt('g', e.grams)} g · C ${fmt('carbs', v.carbs)} · P ${fmt('protein', v.protein)} · G ${fmt('fat', v.fat)}</div>
    </div>
    <div class="entry-kcal">${fmt('kcal', v.kcal)}</div>
  </button>`;
}

function weekCard() {
  const days = [];
  for (let i = 6; i >= 0; i--) days.push(shiftKey(current, -i));
  const vals = days.map((k) => ({ k, kcal: sum(getDay(k).entries).kcal, goal: goalsFor(k).kcal }));
  const max = Math.max(...vals.map((v) => Math.max(v.kcal, v.goal)), 1);
  const avg = vals.filter((v) => v.kcal > 0);
  const avgK = avg.length ? avg.reduce((a, v) => a + v.kcal, 0) / avg.length : 0;
  return `<section class="card">
    <div class="meal-head"><h3>Ultimele 7 zile</h3><span class="meal-kcal">${avg.length ? 'medie ' + fmt('kcal', avgK) + ' kcal' : ''}</span></div>
    <div class="week">
      ${vals.map((v) => `<button class="col ${v.k === current ? 'cur' : ''}" data-goto="${v.k}" aria-label="${esc(dateLabel(v.k))}: ${fmt('kcal', v.kcal)} kcal">
        <div class="colbar ${v.kcal > v.goal ? 'over' : ''}" style="height:${(v.kcal / max) * 100}%"></div>
        <small>${dateOf(v.k).toLocaleDateString('ro-RO', { weekday: 'narrow' })}</small>
      </button>`).join('')}
    </div>
  </section>`;
}

// ---------- Foaie modală (bottom sheet) ----------
const sheet = $('#sheet');
let sheetStack = [];
function openSheet(title, html, mount, { push = false } = {}) {
  stopScanner();
  if (!push) sheetStack = [];
  sheetStack.push({ title, html, mount });
  showTop();
}
function showTop() {
  const top = sheetStack[sheetStack.length - 1];
  $('#sheetTitle').textContent = top.title;
  $('#sheetBody').innerHTML = top.html;
  $('#sheetBack').hidden = sheetStack.length < 2;
  sheet.hidden = false;
  document.body.style.overflow = 'hidden';
  $('#sheetBody').scrollTop = 0;
  top.mount?.($('#sheetBody'));
}
function back() {
  stopScanner();
  if (sheetStack.length > 1) { sheetStack.pop(); showTop(); } else closeSheet();
}
function closeSheet() {
  stopScanner();
  sheet.hidden = true;
  sheetStack = [];
  $('#sheetBody').innerHTML = '';
  document.body.style.overflow = '';
}
sheet.addEventListener('click', (ev) => { if (ev.target.closest('[data-close]')) closeSheet(); });
$('#sheetBack').addEventListener('click', back);
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !sheet.hidden) closeSheet(); });

// ---------- Adăugare aliment ----------
function defaultMeal() {
  const h = new Date().getHours();
  if (h < 11) return 'breakfast';
  if (h < 16) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snack';
}

function productsSorted() {
  return Object.entries(db.products)
    .map(([key, p]) => ({ key, ...p }))
    .sort((a, b) => (b.lastUsed || 0) - (a.lastUsed || 0));
}

function productRow(p) {
  return `<button class="list-item" data-prod="${esc(p.key)}">
    ${p.image ? `<img class="thumb" src="${esc(p.image)}" alt="" loading="lazy">` : ''}
    <div class="grow">
      <div class="t">${esc(p.name)}</div>
      <div class="s">${p.brand ? esc(p.brand) + ' · ' : ''}${fmt('kcal', p.per100.kcal)} kcal / 100 g</div>
    </div>
    <span class="muted">›</span>
  </button>`;
}

function openAdd(meal = defaultMeal()) {
  const html = `
    <div class="actions-row">
      <button class="btn primary" data-act="scan">▥ Scanează cod</button>
      <button class="btn" data-act="manual">✏️ Produs nou</button>
    </div>
    <input class="input" type="search" id="prodSearch" placeholder="Caută în produsele tale…" autocomplete="off">
    <div class="section-title" id="prodListTitle">Folosite recent</div>
    <div id="prodList"></div>`;
  openSheet('Adaugă la ' + MEALS.find((m) => m.id === meal).name, html, (body) => {
    const list = $('#prodList', body);
    const draw = () => {
      const q = norm($('#prodSearch', body).value);
      const items = productsSorted().filter((p) => !q || norm(p.name + ' ' + (p.brand || '') + ' ' + (p.barcode || '')).includes(q));
      $('#prodListTitle', body).textContent = q ? 'Rezultate' : 'Folosite recent';
      list.innerHTML = items.length
        ? items.slice(0, 60).map(productRow).join('')
        : `<p class="muted">${q ? 'Niciun produs găsit. Scanează-l sau adaugă-l ca produs nou.' : 'Încă nu ai produse salvate. Scanează un cod de bare sau adaugă un produs manual.'}</p>`;
    };
    draw();
    $('#prodSearch', body).addEventListener('input', draw);
    list.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-prod]');
      if (b) openPortion({ product: { key: b.dataset.prod, ...db.products[b.dataset.prod] }, meal, push: true });
    });
    body.addEventListener('click', (ev) => {
      const a = ev.target.closest('[data-act]')?.dataset.act;
      if (a === 'scan') openScanner(meal, true);
      if (a === 'manual') openManual({ meal, push: true, prefill: { name: $('#prodSearch', body).value.trim() } });
    });
  });
}

// ---------- Porție: cantitate în grame -> valori calculate ----------
function openPortion({ product, meal, entry, push = false }) {
  const editing = !!entry;
  const p = product;
  const startGrams = entry?.grams ?? p.lastGrams ?? 100;
  const chips = (vals, big) => `<div class="chips ${big ? 'big' : ''}">${NUTR.map(({ k, short, unit }) =>
    `<div class="chip ${k}"><b data-v="${k}">${fmt(k, vals[k])}</b><small>${short}${unit === 'g' ? ' (g)' : ''}</small></div>`).join('')}</div>`;

  const html = `
    <div class="prod-head">
      ${p.image ? `<img class="thumb" src="${esc(p.image)}" alt="">` : ''}
      <div>
        <div class="t">${esc(p.name)}</div>
        <div class="muted">${[p.brand, p.barcode].filter(Boolean).map(esc).join(' · ')}</div>
      </div>
    </div>
    <div class="section-title">La 100 g</div>
    ${chips(p.per100)}
    <label class="field"><span>Cantitate mâncată (grame)</span>
      <input class="input" id="grams" inputmode="decimal" value="${inputVal(startGrams)}" autocomplete="off">
    </label>
    <div class="quick">${[25, 50, 100, 150, 200, 250].map((g) => `<button data-g="${g}">${g} g</button>`).join('')}</div>
    <label class="field"><span>Masa</span>
      <select class="input" id="meal">${MEALS.map((m) => `<option value="${m.id}" ${m.id === (entry?.meal || meal) ? 'selected' : ''}>${m.name}</option>`).join('')}</select>
    </label>
    <div class="section-title">Pentru cantitatea aleasă</div>
    <div id="calc">${chips(scale(p.per100, startGrams), true)}</div>
    <div class="stack">
      <button class="btn primary block" id="savePortion">${editing ? 'Salvează modificările' : 'Adaugă în jurnal'}</button>
      ${editing ? '<button class="btn danger block" id="delEntry">Șterge din jurnal</button>' : ''}
      ${!editing ? '<button class="btn block" id="editProd">Corectează valorile produsului</button>' : ''}
    </div>`;

  openSheet(editing ? 'Editează' : 'Cantitate', html, (body) => {
    const gramsEl = $('#grams', body);
    const update = () => {
      const g = num(gramsEl.value) || 0;
      const v = scale(p.per100, g);
      for (const { k } of NUTR) $(`#calc [data-v="${k}"]`, body).textContent = fmt(k, v[k]);
      $('#savePortion', body).disabled = !(g > 0);
    };
    gramsEl.addEventListener('input', update);
    update();
    if (!editing) setTimeout(() => { gramsEl.focus(); gramsEl.select(); }, 250);
    $('.quick', body).addEventListener('click', (ev) => {
      const g = ev.target.closest('[data-g]')?.dataset.g;
      if (g) { gramsEl.value = g; update(); }
    });
    $('#savePortion', body).addEventListener('click', () => {
      const grams = num(gramsEl.value);
      if (!(grams > 0)) return;
      const mealId = $('#meal', body).value;
      const day = getDay(current, true);
      if (editing) {
        const e = day.entries.find((x) => x.id === entry.id);
        if (e) { e.grams = grams; e.meal = mealId; }
      } else {
        day.entries.push({
          id: uid(), meal: mealId, name: p.name, brand: p.brand || '', barcode: p.barcode || '',
          productKey: p.key, grams, per100: { ...p.per100 }, ts: Date.now(),
        });
        if (p.key && db.products[p.key]) {
          db.products[p.key].lastUsed = Date.now();
          db.products[p.key].lastGrams = grams;
        }
      }
      save(); render(); closeSheet();
      toast(editing ? 'Salvat' : `Adăugat: ${p.name} (${fmt('g', grams)} g)`);
    });
    $('#delEntry', body)?.addEventListener('click', () => {
      const day = getDay(current, true);
      const idx = day.entries.findIndex((x) => x.id === entry.id);
      if (idx < 0) return;
      const [removed] = day.entries.splice(idx, 1);
      save(); render(); closeSheet();
      toastUndo('Șters din jurnal', () => { getDay(current, true).entries.splice(idx, 0, removed); save(); render(); });
    });
    $('#editProd', body)?.addEventListener('click', () => openManual({ meal: $('#meal', body).value, prefill: p, push: true }));
  }, { push });
}

function toastUndo(msg, undo) {
  const t = $('#toast');
  t.innerHTML = `${esc(msg)} &nbsp;<u style="pointer-events:auto;cursor:pointer;font-weight:700">Anulează</u>`;
  t.classList.add('show');
  const u = t.querySelector('u');
  u.onclick = () => { undo(); t.classList.remove('show'); };
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 5000);
}

// ---------- Produs nou / corectare valori (la 100 g) ----------
function openManual({ meal, prefill = {}, notice = '', warn = false, push = false, afterSave = null }) {
  const pp = prefill.per100 || {};
  const html = `
    ${notice ? `<div class="notice ${warn ? 'warn' : ''}">${esc(notice)}</div>` : ''}
    <form id="manualForm" novalidate>
      <label class="field"><span>Nume produs *</span>
        <input class="input" name="name" value="${esc(prefill.name || '')}" required autocomplete="off"></label>
      <div class="grid2">
        <label class="field"><span>Marcă</span><input class="input" name="brand" value="${esc(prefill.brand || '')}" autocomplete="off"></label>
        <label class="field"><span>Cod de bare</span><input class="input" name="barcode" inputmode="numeric" value="${esc(prefill.barcode || '')}" autocomplete="off"></label>
      </div>
      <div class="section-title">Valori nutriționale la 100 g</div>
      <div class="grid2">
        ${NUTR.map(({ k, label, unit }) => `<label class="field"><span>${label} (${unit})</span>
          <input class="input" name="${k}" inputmode="decimal" value="${inputVal(pp[k])}" placeholder="0" autocomplete="off"></label>`).join('')}
      </div>
      <p class="hint">Dacă lași caloriile goale, le calculez din macronutrienți (4 kcal/g carbohidrați și proteine, 9 kcal/g grăsimi).</p>
      <button class="btn primary block" type="submit">Salvează produsul</button>
    </form>`;
  openSheet(prefill.key ? 'Corectează produsul' : 'Produs nou', html, (body) => {
    const form = $('#manualForm', body);
    const F = form.elements;
    if (!prefill.name) setTimeout(() => F.name.focus(), 250);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const name = F.name.value.trim();
      if (!name) { F.name.focus(); toast('Scrie numele produsului'); return; }
      const per100 = {};
      for (const { k } of MACROS) per100[k] = Math.max(0, num(F[k].value) || 0);
      const kcal = num(F.kcal.value);
      per100.kcal = kcal !== null ? Math.max(0, kcal) : Math.round(per100.carbs * 4 + per100.protein * 4 + per100.fat * 9);
      if (!per100.kcal && !per100.carbs && !per100.protein && !per100.fat) {
        toast('Completează cel puțin o valoare nutrițională'); return;
      }
      for (const { k } of MACROS) if (per100[k] > 100) { toast('Valorile la 100 g nu pot depăși 100 g'); return; }
      const barcode = F.barcode.value.replace(/\D/g, '');
      // cheia: codul de bare (ca la următoarea scanare să fie găsit) sau un id local
      let key = barcode || (prefill.key && !prefill.key.match(/^\d+$/) ? prefill.key : 'm:' + uid());
      if (prefill.key && prefill.key !== key && db.products[prefill.key]) delete db.products[prefill.key];
      const product = {
        name, brand: F.brand.value.trim(), barcode, per100,
        source: 'manual', image: prefill.image || '',
        lastUsed: Date.now(), lastGrams: prefill.lastGrams,
      };
      db.products[key] = product;
      save();
      toast('Produs salvat');
      if (afterSave) afterSave();
      else openPortion({ product: { key, ...product }, meal });
    });
  }, { push });
}

// ---------- Căutare cod de bare ----------
async function fetchOFF(code) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=code,product_name,product_name_ro,generic_name,brands,nutriments,image_front_small_url`;
    const r = await fetch(url, { signal: ctrl.signal });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (j.status !== 1 || !j.product) return null;
    const p = j.product;
    const n = p.nutriments || {};
    const g = (...keys) => { for (const k of keys) { const v = num(n[k]); if (v !== null) return v; } return null; };
    let kcal = g('energy-kcal_100g');
    if (kcal === null) { const kj = g('energy-kj_100g', 'energy_100g'); if (kj !== null) kcal = kj / 4.184; }
    const per100 = { kcal, carbs: g('carbohydrates_100g'), protein: g('proteins_100g'), fat: g('fat_100g') };
    return {
      name: (p.product_name_ro || p.product_name || p.generic_name || '').trim(),
      brand: (p.brands || '').split(',')[0].trim(),
      barcode: code,
      image: p.image_front_small_url || '',
      per100,
    };
  } finally { clearTimeout(timer); }
}

async function lookup(code, meal) {
  code = String(code).replace(/\D/g, '');
  if (!code) return;
  // 1) produsele tale (inclusiv cele adăugate manual)
  if (db.products[code]) {
    openPortion({ product: { key: code, ...db.products[code] }, meal, push: true });
    toast('Găsit în produsele tale');
    return;
  }
  // 2) Open Food Facts
  openSheet('Caut produsul…', `<div class="spinner"></div><p class="muted" style="text-align:center">Cod ${esc(code)}</p>`, null, { push: true });
  let found;
  try {
    found = await fetchOFF(code);
  } catch (e) {
    console.warn(e);
    if (sheet.hidden) return;
    sheetStack.pop();
    openManual({ meal, push: true, prefill: { barcode: code }, warn: true,
      notice: 'Nu am putut verifica produsul online (fără internet?). Introdu valorile de pe etichetă, la 100 g.' });
    return;
  }
  if (sheet.hidden) return; // utilizatorul a închis între timp
  sheetStack.pop(); // scoate ecranul de încărcare
  if (!found) {
    openManual({ meal, push: true, prefill: { barcode: code }, warn: true,
      notice: 'Produsul nu a fost găsit în baza de date. Introdu valorile de pe etichetă, la 100 g — data viitoare îl recunosc automat.' });
    return;
  }
  const v = found.per100;
  const complete = v.kcal !== null && v.carbs !== null && v.protein !== null && v.fat !== null && found.name;
  if (!complete) {
    openManual({ meal, push: true, prefill: found, warn: true,
      notice: 'Am găsit produsul, dar îi lipsesc unele valori. Completează-le de pe etichetă (la 100 g).' });
    return;
  }
  for (const { k } of NUTR) v[k] = Math.round(v[k] * 10) / 10;
  const product = { ...found, source: 'off', lastUsed: Date.now() };
  db.products[code] = product;
  save();
  openPortion({ product: { key: code, ...product }, meal, push: true });
}

// ---------- Scanner ----------
let scanCtl = null;
function stopScanner() {
  if (scanCtl) { try { scanCtl.stop(); } catch {} scanCtl = null; }
}

async function startScanner(video, status, onCode) {
  stopScanner();
  const ctl = { stopped: false, stop() { this.stopped = true; } };
  scanCtl = ctl;
  const done = (code) => {
    if (ctl.stopped) return;
    if (navigator.vibrate) navigator.vibrate(60);
    stopScanner();
    onCode(code);
  };

  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    status.textContent = 'Camera funcționează doar dacă aplicația e deschisă prin HTTPS. Poți introduce codul manual mai jos.';
    return;
  }
  const constraints = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };

  try {
    let native = false;
    if ('BarcodeDetector' in window) {
      try {
        const fm = await window.BarcodeDetector.getSupportedFormats();
        native = ['ean_13', 'ean_8', 'upc_a'].some((f) => fm.includes(f));
      } catch {}
    }

    if (native) {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      ctl.stop = function () { this.stopped = true; stream.getTracks().forEach((t) => t.stop()); video.srcObject = null; };
      if (ctl.stopped || scanCtl !== ctl) { ctl.stop(); return; }
      video.srcObject = stream;
      await video.play();
      const fm = await window.BarcodeDetector.getSupportedFormats();
      const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf'].filter((f) => fm.includes(f)) });
      status.textContent = 'Îndreaptă camera spre codul de bare';
      const tick = async () => {
        if (ctl.stopped) return;
        try {
          if (video.readyState >= 2) {
            const codes = await det.detect(video);
            if (codes.length) return done(codes[0].rawValue);
          }
        } catch {}
        setTimeout(tick, 120);
      };
      tick();
    } else {
      // iPhone / browsere fără BarcodeDetector: folosesc biblioteca ZXing
      status.textContent = 'Pornesc scannerul…';
      const { BrowserMultiFormatReader } = await import('https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/+esm');
      if (ctl.stopped || scanCtl !== ctl) return;
      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromConstraints(constraints, video, (result) => {
        if (result) done(result.getText());
      });
      ctl.stop = function () { this.stopped = true; try { controls.stop(); } catch {} };
      if (scanCtl !== ctl) { ctl.stop(); return; }
      status.textContent = 'Îndreaptă camera spre codul de bare';
    }
  } catch (e) {
    console.warn(e);
    if (ctl.stopped) return;
    status.textContent = e?.name === 'NotAllowedError'
      ? 'Accesul la cameră a fost refuzat. Permite-l din setările browserului sau introdu codul manual.'
      : e?.name === 'NotFoundError'
        ? 'Nu am găsit nicio cameră. Introdu codul manual.'
        : 'Nu am putut porni camera. Introdu codul manual mai jos.';
  }
}

function openScanner(meal = defaultMeal(), push = false) {
  const html = `
    <div class="scanner">
      <video playsinline muted autoplay></video>
      <div class="scan-frame"></div><div class="scan-line"></div>
    </div>
    <p class="muted" id="scanStatus">Pornesc camera…</p>
    <form class="row" id="codeForm">
      <input class="input" name="code" inputmode="numeric" placeholder="sau scrie codul de bare" autocomplete="off">
      <button class="btn primary" type="submit">Caută</button>
    </form>
    <label class="field" style="margin-top:12px"><span>Adaug la</span>
      <select class="input" id="scanMeal">${MEALS.map((m) => `<option value="${m.id}" ${m.id === meal ? 'selected' : ''}>${m.name}</option>`).join('')}</select>
    </label>`;
  openSheet('Scanează codul de bare', html, (body) => {
    const mealSel = $('#scanMeal', body);
    startScanner($('video', body), $('#scanStatus', body), (code) => lookup(code, mealSel.value));
    $('#codeForm', body).addEventListener('submit', (ev) => {
      ev.preventDefault();
      const code = ev.target.code.value.replace(/\D/g, '');
      if (code.length < 6) { toast('Cod de bare invalid'); return; }
      stopScanner();
      lookup(code, mealSel.value);
    });
  }, { push });
}

// ---------- Obiective ----------
function openGoals() {
  const own = db.days[current]?.goals;
  const g = goalsFor(current);
  const html = `
    <p class="muted" style="margin-top:0">${own
      ? `Ziua <b>${esc(dateLabel(current))}</b> are obiective proprii.`
      : `Ziua <b>${esc(dateLabel(current))}</b> folosește obiectivele implicite.`}</p>
    <form id="goalsForm" novalidate>
      <div class="grid2">
        ${NUTR.map(({ k, label, unit }) => `<label class="field"><span>${label} (${unit})</span>
          <input class="input" name="${k}" inputmode="decimal" value="${inputVal(g[k])}" autocomplete="off"></label>`).join('')}
      </div>
      <p class="hint" id="macroKcal"></p>
      <div class="stack">
        <button class="btn primary block" type="submit" data-scope="day">Salvează doar pentru ${esc(dateLabel(current).toLowerCase())}</button>
        <button class="btn block" type="submit" data-scope="default">Salvează ca implicit (toate zilele)</button>
        ${own ? '<button class="btn danger block" type="button" id="resetDay">Revino la obiectivele implicite</button>' : ''}
      </div>
    </form>`;
  openSheet('Obiectivele zilei', html, (body) => {
    const form = $('#goalsForm', body);
    const info = () => {
      const F = form.elements;
      const c = num(F.carbs.value) || 0, p = num(F.protein.value) || 0, f = num(F.fat.value) || 0;
      const k = c * 4 + p * 4 + f * 9;
      $('#macroKcal', body).textContent = k ? `Macronutrienții aleși înseamnă ~${fmt('kcal', k)} kcal (C ${Math.round(c * 400 / k)}% · P ${Math.round(p * 400 / k)}% · G ${Math.round(f * 900 / k)}%).` : '';
    };
    form.addEventListener('input', info); info();
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const scope = ev.submitter?.dataset.scope || 'day';
      const goals = {};
      for (const { k } of NUTR) {
        const v = num(form.elements[k].value);
        if (v === null || v < 0) { toast('Completează toate obiectivele'); form.elements[k].focus(); return; }
        goals[k] = v;
      }
      if (scope === 'default') {
        db.settings.goals = goals;
        if (db.days[current]) delete db.days[current].goals;
        toast('Obiective implicite salvate');
      } else {
        getDay(current, true).goals = goals;
        toast('Obiective salvate pentru ' + dateLabel(current).toLowerCase());
      }
      save(); render(); closeSheet();
    });
    $('#resetDay', body)?.addEventListener('click', () => {
      delete db.days[current].goals;
      save(); render(); closeSheet();
      toast('Ziua folosește acum obiectivele implicite');
    });
  });
}

// ---------- Setări ----------
function openSettings() {
  const prods = productsSorted();
  const html = `
    <div class="section-title" style="margin-top:0">Copie de siguranță</div>
    <p class="muted">Datele sunt salvate doar pe acest telefon. Exportă-le din când în când.</p>
    <div class="actions-row">
      <button class="btn" id="exportBtn">⬇ Exportă</button>
      <label class="btn" style="text-align:center">⬆ Importă<input type="file" id="importFile" accept="application/json,.json" hidden></label>
    </div>
    <div class="section-title">Ziua curentă</div>
    <button class="btn block" id="copyPrev">Copiază alimentele de ieri în ${esc(dateLabel(current).toLowerCase())}</button>
    <div class="section-title">Produsele tale (${prods.length})</div>
    <div id="prodManage">${prods.length ? prods.map((p) => `
      <div class="list-item">
        <div class="grow"><div class="t">${esc(p.name)}</div>
        <div class="s">${p.barcode ? esc(p.barcode) + ' · ' : ''}${fmt('kcal', p.per100.kcal)} kcal · C ${fmt('carbs', p.per100.carbs)} · P ${fmt('protein', p.per100.protein)} · G ${fmt('fat', p.per100.fat)}</div></div>
        <button class="icon-btn small" data-edit="${esc(p.key)}" aria-label="Editează">✎</button>
        <button class="icon-btn small" data-del="${esc(p.key)}" aria-label="Șterge">🗑</button>
      </div>`).join('') : '<p class="muted">Niciun produs salvat încă.</p>'}</div>`;
  openSheet('Setări', html, (body) => {
    $('#exportBtn', body).addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `calorii-backup-${todayKey()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    $('#importFile', body).addEventListener('change', async (ev) => {
      const f = ev.target.files[0];
      if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (!d || typeof d.days !== 'object') throw new Error('format');
        if (!confirm('Importul înlocuiește toate datele actuale de pe telefon. Continui?')) return;
        localStorage.setItem(STORE_KEY, JSON.stringify(d));
        db = load(); save(); render(); closeSheet();
        toast('Date importate');
      } catch { toast('Fișierul nu este o copie validă'); }
    });
    $('#copyPrev', body).addEventListener('click', () => {
      const prev = getDay(shiftKey(current, -1)).entries;
      if (!prev.length) { toast('Ziua anterioară e goală'); return; }
      const day = getDay(current, true);
      for (const e of prev) day.entries.push({ ...e, per100: { ...e.per100 }, id: uid(), ts: Date.now() });
      save(); render(); closeSheet();
      toast(`Copiate ${prev.length} alimente`);
    });
    $('#prodManage', body).addEventListener('click', (ev) => {
      const del = ev.target.closest('[data-del]')?.dataset.del;
      const edit = ev.target.closest('[data-edit]')?.dataset.edit;
      if (del && confirm(`Ștergi „${db.products[del]?.name}” din produsele tale? (Jurnalul rămâne neschimbat.)`)) {
        delete db.products[del]; save(); openSettings();
      }
      if (edit) openManual({ meal: defaultMeal(), prefill: { key: edit, ...db.products[edit] }, push: true, afterSave: openSettings });
    });
  });
}

// ---------- Evenimente ----------
$('#prevDay').addEventListener('click', () => { current = shiftKey(current, -1); render(); });
$('#nextDay').addEventListener('click', () => { current = shiftKey(current, 1); render(); });
$('#datePicker').addEventListener('change', (ev) => { if (ev.target.value) { current = ev.target.value; render(); } });
$('#goalsBtn').addEventListener('click', openGoals);
$('#settingsBtn').addEventListener('click', openSettings);
$('#addBtn').addEventListener('click', () => openAdd());
$('#scanBtn').addEventListener('click', () => openScanner());
$('#meals').addEventListener('click', (ev) => {
  const add = ev.target.closest('[data-add]')?.dataset.add;
  if (add) return openAdd(add);
  const go = ev.target.closest('[data-goto]')?.dataset.goto;
  if (go) { current = go; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const id = ev.target.closest('[data-entry]')?.dataset.entry;
  if (id) {
    const e = getDay(current).entries.find((x) => x.id === id);
    if (e) openPortion({ product: { key: e.productKey, name: e.name, brand: e.brand, barcode: e.barcode, per100: e.per100, image: db.products[e.productKey]?.image }, meal: e.meal, entry: e });
  }
});
// când aplicația revine în prim-plan a doua zi, sare la ziua curentă
let lastToday = todayKey();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && todayKey() !== lastToday) {
    if (current === lastToday) current = todayKey();
    lastToday = todayKey();
    render();
  }
  if (document.visibilityState === 'hidden') stopScanner();
});
window.addEventListener('storage', (ev) => { if (ev.key === STORE_KEY) { db = load(); render(); } });

render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
}
